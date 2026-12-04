/*!
 * CalcLex (calclex.com) | Copyright (c) 2026 CalcLex. All rights reserved.
 * Proprietary source code. Unauthorized copying, scraping, redistribution, or AI-assisted reproduction is strictly prohibited.
 */
/* 컨테이너 적입 계산기 — 프리셋 규격 + 내부 치수 즉시 수정 통합 (국문·영문)
 *
 * 기존 계산기는 '프리셋 선택 / 직접 입력' 탭을 오가야 했다.
 *   - 프리셋 선택: 컨테이너 규격을 고르기만 가능(치수 수정 불가)
 *   - 직접 입력: 길이·폭·높이를 고칠 수 있지만 프리셋 목록이 사라짐
 * 현장에서는 53ft 트레일러 같은 프리셋을 고른 뒤 수십 mm만 고쳐 쓰는 일이 많아,
 * 두 화면을 오가며 같은 값을 다시 입력해야 했다.
 *
 * 이 파일은 logistics.js(난독화)를 건드리지 않고 DOM/이벤트만으로 두 화면을 합친다.
 *  1) '직접 입력' 상태로 계산기를 옮겨 내부 치수 입력칸(ctCL·ctCW·ctCH)을 항상 띄우고,
 *  2) 그 위에 프리셋 드롭다운을 붙여 프리셋을 고르면 그 규격 치수가 입력칸에 채워지고,
 *  3) 숫자를 고치면 기존 계산 로직이 즉시 다시 계산하며,
 *  4) '↺ 프리셋 치수로' 버튼으로 원래 프리셋 치수를 복원한다.
 * 공유 URL·결과 복사·초기화·적입 단위 전환 등 기존 기능은 그대로 동작한다.
 */
(function () {
  "use strict";

  var PATH = location.pathname;
  if (!/\/(en\/)?calculators\/container\.html$/i.test(PATH)) return;
  var IS_EN = /^\/en\//i.test(PATH);

  var DIMS = ["ctCL", "ctCW", "ctCH"];

  /* 컨테이너 규격별 내부 치수(mm) — logistics.js 프리셋과 같은 값 */
  var PRESETS = {
    "20dv": [5898, 2352, 2393],
    "40dv": [12032, 2352, 2393],
    "40hq": [12032, 2352, 2698],
    "45hq": [13556, 2352, 2698],
    "53hq": [16000, 2489, 2698],
    "20rf": [5444, 2260, 2260],
    "40rf": [11570, 2286, 2496]
  };
  var ORDER = ["20dv", "40dv", "40hq", "45hq", "53hq", "20rf", "40rf"];
  /* #ctType 이 화면에 없을 때(공유 링크로 직접 진입) 쓰는 표기 */
  var LABELS = IS_EN
    ? {
        "20dv": "20ft Dry (DV)",
        "40dv": "40ft Dry (DV)",
        "40hq": "40ft High Cube (HQ)",
        "45hq": "45ft High Cube (HQ)",
        "53hq": "53ft High Cube (US Domestic)",
        "20rf": "20ft Reefer",
        "40rf": "40ft Reefer HQ"
      }
    : {
        "20dv": "20ft Dry (DV)",
        "40dv": "40ft Dry (DV)",
        "40hq": "40ft High Cube (HQ)",
        "45hq": "45ft High Cube (HQ)",
        "53hq": "53ft High Cube (미국 국내)",
        "20rf": "20ft Reefer",
        "40rf": "40ft Reefer HQ"
      };

  var T = IS_EN
    ? {
        label: "Container size",
        reset: "↺ Restore preset size",
        dimHint: "· edit any number to recalculate",
        custom: "Custom size",
        edited: " (modified)",
        customName: "Custom container"
      }
    : {
        label: "컨테이너 규격",
        reset: "↺ 프리셋 치수로",
        dimHint: "· 숫자만 고치면 바로 다시 계산돼요",
        custom: "직접 입력",
        edited: " (수정)",
        customName: "맞춤 컨테이너"
      };

  var current = null;      /* 지금 기준이 되는 프리셋 키 또는 "__custom" */
  var pendingFill = false; /* 프리셋 → 직접 입력으로 넘어온 직후 한 번 채우기 */
  var switching = false;
  var rafPending = false;

  function $(id) { return document.getElementById(id); }

  function unitOf(id) {
    var c = $(id + "_u");
    return c && c.dataset.val ? c.dataset.val : "mm";
  }

  function factor(u) {
    return u === "cm" ? 10 : u === "m" ? 1000 : u === "inch" ? 25.4 : 1;
  }

  function toMM(v, u) {
    var n = parseFloat(String(v).replace(/,/g, ""));
    return isFinite(n) ? n * factor(u) : NaN;
  }

  /* 단위에 맞는 입력 문자열. 인치처럼 나누어떨어지지 않는 단위도
   * 다시 mm로 되돌렸을 때 같은 값이 나오는 가장 짧은 소수로 쓴다
   * (예: 2,698mm = 106.2in 는 2,697mm 로 돌아오므로 106.22in 를 쓴다). */
  function fmt(mm, u) {
    if (u === "mm") return String(Math.round(mm));
    var f = factor(u);
    for (var d = 1; d <= 4; d++) {
      var s = (mm / f).toFixed(d).replace(/\.?0+$/, "");
      if (Math.round(parseFloat(s) * f) === mm) return s;
    }
    return String(Math.round((mm / f) * 10000) / 10000);
  }

  function labelOf(key) {
    var sel = $("ctType");
    if (sel) {
      var o = sel.querySelector('option[value="' + key + '"]');
      if (o) return o.textContent.trim();
    }
    return LABELS[key] || key;
  }

  function isModified() {
    var d = PRESETS[current];
    if (!d) return false;
    for (var i = 0; i < 3; i++) {
      var el = $(DIMS[i]);
      if (!el) continue;
      var mm = toMM(el.value, unitOf(DIMS[i]));
      if (!isFinite(mm)) continue;
      if (Math.abs(mm - d[i]) > 0.5) return true;
    }
    return false;
  }

  function paint() {
    var btn = $("ctpReset"), sel = $("ctpPreset");
    if (btn) btn.disabled = !(PRESETS[current] && isModified());
    if (sel && current && sel.value !== current) sel.value = current;
  }

  function fillPreset(key) {
    var d = PRESETS[key];
    if (!d) return;
    DIMS.forEach(function (id, i) {
      var el = $(id);
      if (!el) return;
      var s = fmt(d[i], unitOf(id));
      if (el.value === s) return;
      el.value = s;
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }

  /* 결과 헤드라인의 "맞춤 컨테이너"를 실제 프리셋 이름으로 바꿔,
   * 결과 요약 복사(logistics-copy.js)에도 어떤 규격을 썼는지 남긴다. */
  function fixResult() {
    if (!current) return;
    var cap = document.querySelector("#calcResult .rs-hero .cap");
    if (cap) {
      var txt = cap.textContent;
      var idx = txt.indexOf(" · ");
      var rest = idx >= 0 ? txt.slice(idx) : "";
      var label = current === "__custom" ? T.customName : labelOf(current);
      var want = label + (isModified() ? T.edited : "") + rest;
      if (txt !== want) cap.textContent = want;
    }
    var sum = document.querySelector("#calcResult .ct-sum");
    if (sum) {
      var t = sum.textContent;
      if (t.indexOf(T.customName + " ") === 0) {
        sum.textContent = labelOf(current) + t.slice(T.customName.length);
      }
    }
  }

  function scheduleResult() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(function () {
      rafPending = false;
      fixResult();
      paint();
    });
  }

  function buildOptions(sel) {
    var pairs = [], typeSel = $("ctType");
    if (typeSel) {
      Array.prototype.forEach.call(typeSel.options, function (o) {
        if (PRESETS[o.value]) pairs.push([o.value, o.textContent.trim()]);
      });
    }
    if (!pairs.length) {
      pairs = ORDER.map(function (k) { return [k, LABELS[k] || k]; });
    }
    sel.innerHTML = pairs.map(function (p) {
      return '<option value="' + p[0] + '">' + p[1] + "</option>";
    }).join("") + '<option value="__custom">' + T.custom + "</option>";
  }

  function tuneLabel(host) {
    var lab = host.querySelector(".cf > label");
    if (!lab || lab.getAttribute("data-ctp") === "1") return;
    var sub = lab.querySelector(".sub");
    if (sub) sub.textContent = T.dimHint;
    lab.setAttribute("data-ctp", "1");
  }

  function ensureRow() {
    var host = $("ctTypeWrap");
    if (!host) return; /* 혼적 모드: 컨테이너 치수 칸 자체가 없는 화면 */
    tuneLabel(host);
    /* 혼적 모드에서는 치수 입력칸이 없어 프리셋을 바꿔도 적용할 곳이 없다 → 목록을 띄우지 않는다 */
    if (!$("ctCL")) {
      var old = $("ctpRow");
      if (old) old.style.display = "none";
      return;
    }
    if ($("ctpPreset")) return;

    var wrap = document.createElement("div");
    wrap.className = "cf ctp";
    wrap.id = "ctpRow";

    var head = document.createElement("div");
    head.className = "ctp-head";

    var lab = document.createElement("label");
    lab.setAttribute("for", "ctpPreset");
    lab.textContent = T.label;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.id = "ctpReset";
    btn.className = "ctp-reset";
    btn.textContent = T.reset;

    head.appendChild(lab);
    head.appendChild(btn);

    var sel = document.createElement("select");
    sel.id = "ctpPreset";

    wrap.appendChild(head);
    wrap.appendChild(sel);
    host.parentNode.insertBefore(wrap, host);

    buildOptions(sel);
    sel.value = current || "40hq";
    paint();
  }

  function syncBody() {
    var body = $("calcBody");
    if (!body) return;
    var src = $("ctSrc");
    var onCustom = src && src.querySelector('button.on[data-v="custom"]');

    /* 아직 '프리셋 선택' 화면이면 '직접 입력'으로 옮겨 치수 칸을 띄운다.
     * 이때 고른 규격은 선택 목록의 값에서 가져온다(초기화 후에도 맞도록). */
    if (src && !onCustom) {
      if (switching) return;
      var t = $("ctType");
      if (t && PRESETS[t.value]) current = t.value;
      else if (!current) current = "40hq";
      switching = true;
      pendingFill = true;
      var b = src.querySelector('button[data-v="custom"]');
      if (b) b.click();
      else switching = false;
      return;
    }
    switching = false;

    var tabs = $("ctSrcWrap");
    if (tabs && onCustom) tabs.style.display = "none";

    if (onCustom) {
      ensureRow();
      if (pendingFill) {
        pendingFill = false;
        if (PRESETS[current]) fillPreset(current);
      }
    }
    paint();
    scheduleResult();
  }

  function matchPreset(mms) {
    for (var i = 0; i < ORDER.length; i++) {
      var d = PRESETS[ORDER[i]];
      if (Math.abs(mms[0] - d[0]) <= 0.5 &&
          Math.abs(mms[1] - d[1]) <= 0.5 &&
          Math.abs(mms[2] - d[2]) <= 0.5) return ORDER[i];
    }
    return null;
  }

  /* 가까운 프리셋(각 치수 20% 이내)을 기준으로 삼고, 아니면 직접 입력으로 둔다. */
  function nearestPreset(mms) {
    var best = null, bestErr = Infinity;
    ORDER.forEach(function (k) {
      var d = PRESETS[k], err = 0;
      for (var i = 0; i < 3; i++) {
        if (!isFinite(mms[i]) || !d[i]) return;
        var rel = Math.abs(mms[i] - d[i]) / d[i];
        if (rel > 0.2) return;
        err = Math.max(err, rel);
      }
      if (err < bestErr) { bestErr = err; best = k; }
    });
    return best;
  }

  function initCurrent() {
    var p = new URLSearchParams(location.search);
    var type = p.get("ctType");
    if (p.get("ctSrc") !== "custom" && type && PRESETS[type]) {
      current = type;
      return;
    }
    var v = [p.get("ctCL"), p.get("ctCW"), p.get("ctCH")];
    if (v[0] != null && v[1] != null && v[2] != null) {
      var mms = v.map(function (x, i) {
        return toMM(x, p.get(DIMS[i] + "_u") || "mm");
      });
      current = matchPreset(mms) || nearestPreset(mms) || "__custom";
      return;
    }
    current = "40hq";
  }

  /* ---- 이벤트 (본문이 다시 그려져도 살아 있게 문서 위임) ---- */
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (!t || t.id !== "ctpPreset") return;
    var v = t.value;
    if (v === "__custom") {
      current = "__custom";
      paint();
      scheduleResult();
      return;
    }
    if (!PRESETS[v]) return;
    current = v;
    fillPreset(v);
    paint();
    scheduleResult();
  }, true);

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || typeof t.closest !== "function") return;
    if (t.closest("#ctpReset")) {
      e.preventDefault();
      if (PRESETS[current]) fillPreset(current);
      paint();
      scheduleResult();
      return;
    }
    /* 계산기 자체 '새로 입력'은 프리셋 화면으로 돌아가므로, 새 화면에서 다시 합친다 */
    if (t.closest("#lgReset")) {
      setTimeout(syncBody, 0);
    }
  }, true);

  document.addEventListener("input", function (e) {
    var t = e.target;
    if (!t || (t.id !== "ctCL" && t.id !== "ctCW" && t.id !== "ctCH")) return;
    paint();
    scheduleResult();
  }, true);

  function boot() {
    var body = $("calcBody");
    if (!body) return;
    initCurrent();
    /* 감시자를 먼저 붙여야 첫 화면 전환(프리셋 → 직접 입력)의 다시 그리기도 잡는다. */
    if (window.MutationObserver) {
      new MutationObserver(syncBody).observe(body, { childList: true, subtree: true });
      var res = $("calcResult");
      if (res) new MutationObserver(scheduleResult).observe(res, { childList: true, subtree: true });
    }
    syncBody();
    setTimeout(syncBody, 0);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
