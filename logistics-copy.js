/*!
 * CalcLex (calclex.com) | Copyright (c) 2026 CalcLex. All rights reserved.
 * Proprietary source code. Unauthorized copying, scraping, redistribution, or AI-assisted reproduction is strictly prohibited.
 */
/* 결과 요약 1클릭 복사 (컨테이너·파렛트 계산기 전용 추가 기능)
 * logistics.js / logistics-en.js 는 건드리지 않고, 렌더링된 #calcResult 를 읽어
 * 카톡·메일·슬랙에 붙여넣기 좋은 텍스트를 만든다.
 * 결과 영역은 입력이 바뀔 때마다 통째로 다시 그려지므로, 버튼은 위임 클릭으로 처리하고
 * "복사됨" 표시도 모듈 상태로 들고 있다가 새로 그려진 버튼에 다시 적용한다. */
!function () {
  "use strict";

  var path = location.pathname;
  var isContainer = /container\.html$/i.test(path);
  var isPallet = /pallet\.html$/i.test(path);
  if (!isContainer && !isPallet) return;

  var isKO = /^ko/i.test(document.documentElement.lang || "") || !/^\/en\//i.test(path);

  var L = isKO
    ? {
        button: "📋 결과 요약 복사",
        done: "복사됐어요 ✓",
        fail: "복사 실패",
        promptTitle: "자동 복사가 안 됐어요. 아래 내용을 직접 복사해 주세요.",
        title: isContainer ? "[CalcLex] 🚢 컨테이너 적입 계산 결과" : "[CalcLex] 📦 파렛트 적재 계산 결과"
      }
    : {
        button: "📋 Copy summary",
        done: "Copied ✓",
        fail: "Copy failed",
        promptTitle: "Automatic copy failed. Please copy the text below.",
        title: isContainer ? "[CalcLex] 🚢 Container Loading Summary" : "[CalcLex] 📦 Pallet Loading Summary"
      };

  function clean(el) {
    if (!el) return "";
    return (el.textContent || "").replace(/\s+/g, " ").trim();
  }

  /* #calcResult 바로 아래 자식만 순서대로 읽는다(도면·안내문·광고는 제외). */
  function buildSummary() {
    var root = document.getElementById("calcResult");
    if (!root) return "";
    var hero = root.querySelector(".rs-hero");
    if (!hero) return "";

    var lines = [L.title];
    var cap = clean(hero.querySelector(".cap"));
    if (cap) lines.push(cap);

    var big = clean(hero.querySelector(".big"));
    var sub = clean(hero.querySelector(".sub"));
    var head = "";
    if (big) head = "▶ " + big;
    if (sub) head += head ? " (" + sub + ")" : "▶ " + sub;
    if (head) lines.push(head);

    lines.push("");

    var children = root.children;
    for (var i = 0; i < children.length; i++) {
      var node = children[i];
      if (node.classList.contains("rs-row")) {
        var k = clean(node.querySelector(".k"));
        var v = clean(node.querySelector(".v"));
        if (!k && !v) continue;
        lines.push("- " + k + (v ? ": " + v : ""));
      } else if (node.classList.contains("mile-head")) {
        var sec = clean(node);
        if (sec && lines[lines.length - 1] !== "") lines.push("");
        if (sec) lines.push("· " + sec);
      }
    }

    var body = [];
    for (var j = 0; j < lines.length; j++) {
      var ln = lines[j];
      if (ln === "" && (body.length === 0 || body[body.length - 1] === "")) continue;
      body.push(ln);
    }
    while (body.length && body[body.length - 1] === "") body.pop();

    return body.join("\n") + "\n\n🔗 " + location.href;
  }

  function legacyCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.left = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    var sel = document.getSelection ? document.getSelection() : null;
    var prev = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
    ta.select();
    try {
      ta.setSelectionRange(0, ta.value.length);
    } catch (e) {}
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    if (prev && sel) {
      sel.removeAllRanges();
      sel.addRange(prev);
    }
    return ok;
  }

  function copyText(text, cb) {
    var settle = function (ok) {
      if (!ok) ok = legacyCopy(text);
      cb(ok);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        navigator.clipboard.writeText(text).then(function () {
          settle(true);
        }, function () {
          settle(false);
        });
      } catch (e) {
        settle(false);
      }
    } else {
      settle(false);
    }
  }

  /* ---- 버튼 상태 (결과 영역이 다시 그려져도 유지) ---- */
  var flashMsg = "";
  var flashTimer = null;

  function liveButton() {
    return document.getElementById("lgCopyText");
  }

  function paint(btn) {
    if (!btn) return;
    var want = flashMsg || L.button;
    var off = !!flashMsg;
    /* 같은 값을 다시 쓰면 MutationObserver 가 계속 되돌아오므로 바뀔 때만 건드린다. */
    if (btn.textContent !== want) btn.textContent = want;
    if (btn.disabled !== off) btn.disabled = off;
  }

  function applyFlashState() {
    paint(liveButton());
  }

  function setFlash(msg) {
    flashMsg = msg;
    applyFlashState();
    if (flashTimer) clearTimeout(flashTimer);
    flashTimer = setTimeout(function () {
      flashMsg = "";
      flashTimer = null;
      applyFlashState();
    }, 1500);
  }

  function handleCopy() {
    var text = buildSummary();
    if (!text) return;
    copyText(text, function (ok) {
      if (ok) {
        setFlash(L.done);
      } else {
        setFlash(L.fail);
        try {
          window.prompt(L.promptTitle, text);
        } catch (e) {}
      }
    });
  }

  /* 버튼은 결과영역과 함께 계속 새로 만들어지므로 클릭은 문서 위임으로 받는다.
   * 캡처 단계에서 받아야 페이지 쪽 클릭 처리(전파 중단)에 가로채이지 않는다. */
  document.addEventListener(
    "click",
    function (e) {
      var t = e.target;
      if (!t || typeof t.closest !== "function") return;
      if (!t.closest("#lgCopyText")) return;
      e.preventDefault();
      handleCopy();
    },
    true
  );

  /* 입력칸에 포커스가 남아 있을 때 툴바 버튼을 누르면, blur 로 결과가 다시 그려지면서
   * 첫 클릭이 사라진다(기존 새로 입력·공유 버튼도 같은 증상). 복사 버튼에서만
   * 포커스를 유지시켜 한 번에 눌리게 한다. */
  document.addEventListener(
    "pointerdown",
    function (e) {
      var t = e.target;
      if (!t || typeof t.closest !== "function" || !t.closest("#lgCopyText")) return;
      var ae = document.activeElement;
      if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) && e.cancelable) e.preventDefault();
    },
    true
  );

  /* 결과 영역이 다시 그려질 때마다(입력 변경·초기 렌더링) 툴바 상태를 맞춘다. */
  function sync() {
    var root = document.getElementById("calcResult");
    if (!root) return;
    var toolbar = root.querySelector(".calc-toolbar");
    var share = root.querySelector("#lgShare");
    var hero = root.querySelector(".rs-hero");
    var btn = liveButton();

    if (!toolbar || !share || !hero) {
      if (btn && btn.parentNode) btn.parentNode.removeChild(btn);
      return;
    }
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ctool";
      btn.id = "lgCopyText";
      btn.textContent = L.button;
      share.parentNode.insertBefore(btn, share);
    }
    paint(btn);
  }

  function boot() {
    var root = document.getElementById("calcResult");
    if (!root) return;
    sync();
    if (window.MutationObserver) {
      new MutationObserver(sync).observe(root, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
}();
