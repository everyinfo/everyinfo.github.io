/*!
 * CalcLex (calclex.com) | Copyright (c) 2026 CalcLex. All rights reserved.
 * Proprietary source code. Unauthorized copying, scraping, redistribution, or AI-assisted reproduction is strictly prohibited.
 */
/* 한국어 파렛트 계산기 — 박스 치수 기본 단위(mm) 보정
 *
 * logistics.js(난독화)는 박스 단위 기본값을 "브라우저 언어"로 고른다.
 *   navigator.language가 en* → inch, 그 밖의 언어 → mm
 * 그래서 한국어 페이지라도 영어 브라우저로 열면 inch로 시작해,
 * 입력칸 안내(예: 400 = mm)대로 400을 넣으면 400인치로 계산돼 오류가 난다.
 *
 * 이 파일은 한국어 파렛트 페이지에서만 불러오며,
 *  1) 브라우저 언어와 상관없이 기본 단위가 mm가 되도록 언어 힌트를 고정하고,
 *  2) 공유 링크의 ?plBUnit= 값(mm·cm·m·in·inch)이 있으면 그 단위를 복원한다.
 * 영문 페이지(/en/calculators/pallet.html)에는 넣지 않는다(inch 기본 유지).
 */
(function () {
  "use strict";

  var CHIP_ID = "plBUnit_u";
  var DIM_IDS = ["plBL", "plBW", "plBH"];

  function normalizeUnit(raw) {
    var u = String(raw || "").toLowerCase();
    if (u === "in" || u === "inch") return "inch";
    if (u === "mm" || u === "cm" || u === "m") return u;
    return null;
  }

  var paramUnit = normalizeUnit(new URLSearchParams(location.search).get("plBUnit"));
  /* 공유 링크에 단위가 있으면 그 값을, 없으면 한국어 페이지 기본값 mm를 쓴다. */
  var wantUnit = paramUnit || "mm";

  /* logistics.js 는 en* 언어일 때만 inch를 고른다. 기본 렌더 단계에서
   * 원하는 단위가 나오도록 언어 힌트를 맞춰 두면, URL로 복원된 치수도
   * 처음부터 그 단위로 해석되어 값 변환(400 → 10160 같은)이 생기지 않는다. */
  var langHint = wantUnit === "inch" ? "en-US" : "ko-KR";
  try {
    Object.defineProperty(navigator, "language", {
      get: function () { return langHint; },
      configurable: true
    });
    Object.defineProperty(navigator, "languages", {
      get: function () { return [langHint]; },
      configurable: true
    });
  } catch (e) { /* 구형 브라우저: 기본 동작 유지 */ }

  /* cm·m 는 기본 후보값이 아니라(mm/inch만 지원) 칩을 직접 바꿔야 한다.
   * 그런데 계산기는 처음 렌더에서 URL의 치수를 기본 단위(mm)로 먼저 계산하므로,
   * '40cm' 같은 값이 '40mm'로 읽혀 도면 계산이 오래 걸릴 수 있다.
   * 그래서 cm·m 링크는 치수 파라미터를 잠시 떼어 두었다가, 단위를 바꾼 뒤
   * 그 숫자를 다시 넣는다("링크에 적힌 숫자 = 링크에 적힌 단위"). */
  var stashedDims = null;
  if (paramUnit === "cm" || paramUnit === "m") {
    var params = new URLSearchParams(location.search);
    stashedDims = {};
    var touched = false;
    DIM_IDS.forEach(function (id) {
      if (params.has(id)) {
        stashedDims[id] = params.get(id);
        params.delete(id);
        touched = true;
      }
    });
    if (touched) {
      var qs = params.toString();
      history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
    }
  }

  function chip() {
    return document.getElementById(CHIP_ID);
  }

  /* 단위 메뉴를 열어 원하는 단위를 고른다. 이때 계산기가 입력돼 있던 값을
   * 새 단위로 환산해 버리므로, 원래 숫자를 다시 넣어 준다. */
  function switchUnit(target) {
    var el = chip();
    if (!el || el.dataset.val === target) return true;
    var saved = DIM_IDS.map(function (id) {
      var input = document.getElementById(id);
      return input ? input.value : "";
    });

    el.click(); // 단위 메뉴는 클릭할 때 만들어진다
    var opt = el.querySelector('.unit-menu [data-u="' + target + '"]');
    if (!opt) return false;
    opt.click();

    DIM_IDS.forEach(function (id, i) {
      var input = document.getElementById(id);
      if (input && saved[i] && input.value !== saved[i]) {
        input.value = saved[i];
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });
    return el.dataset.val === target;
  }

  function fillStashed() {
    if (!stashedDims) return;
    var dims = stashedDims;
    stashedDims = null;
    DIM_IDS.forEach(function (id) {
      var input = document.getElementById(id);
      if (!input || dims[id] == null) return;
      input.value = dims[id];
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }

  function apply() {
    if (!chip()) return false;
    if (!switchUnit(wantUnit)) return false;
    fillStashed();
    return true;
  }

  function boot() {
    if (apply()) return;
    var tries = 0;
    var timer = setInterval(function () {
      if (apply() || ++tries > 20) clearInterval(timer);
    }, 100);
  }

  if (document.readyState === "loading") {
    /* 이 파일은 initLogistics() 인라인 스크립트보다 먼저 실행되므로,
     * 계산기 렌더가 끝난 뒤(DOMContentLoaded)에 단위를 확인한다. */
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
