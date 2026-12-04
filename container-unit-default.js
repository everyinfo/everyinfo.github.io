/*!
 * CalcLex (calclex.com) | Copyright (c) 2026 CalcLex. All rights reserved.
 * Proprietary source code. Unauthorized copying, scraping, redistribution, or AI-assisted reproduction is strictly prohibited.
 */
/* 한국어 컨테이너 계산기 — 기본 단위(mm) 고정
 *
 * logistics.js(난독화)는 치수 입력의 기본 단위를 "브라우저 언어"로 고른다.
 *   /^en/i.test(navigator.language) → inch, 그 밖의 언어 → mm
 * 그래서 한국어 페이지라도 영어 브라우저(en-US 등)로 열면 inch로 시작해,
 * 입력칸 안내(예: 1600 = mm)대로 넣은 값이 인치로 계산되거나,
 * 인치↔mm 왕복 환산에서 1mm 오차(2,698 → 2,697)가 생긴다.
 *
 * 이 파일은 한국어 컨테이너 페이지에서만 logistics.js보다 먼저 불러오며,
 *  1) 공유 링크에 단위 파라미터가 없으면 언어 힌트를 한국어로 고정해
 *     처음부터 mm로 렌더되게 하고,
 *  2) 그래도 inch로 그려졌으면(구형 브라우저에서 속성 재정의 실패)
 *     렌더 후 단위 칩을 mm로 한 번 바꿔 준다.
 * 공유 링크에 단위가 적혀 있으면(?ctCL_u=inch 등) 그 단위를 그대로 존중한다.
 * 영문 페이지(/en/calculators/container.html)에는 넣지 않는다(inch 기본 유지).
 */
(function () {
  "use strict";

  var UNIT_KEYS = ["ctCL_u", "ctCW_u", "ctCH_u", "ctPH_u", "ctDU"];
  var params = new URLSearchParams(location.search);
  var hasUnit = UNIT_KEYS.some(function (k) { return params.has(k); });
  if (hasUnit) return;

  /* 1) 렌더 단계에서 mm가 선택되도록 언어 힌트를 고정한다. */
  var forced = false;
  try {
    Object.defineProperty(navigator, "language", {
      get: function () { return "ko-KR"; },
      configurable: true
    });
    Object.defineProperty(navigator, "languages", {
      get: function () { return ["ko-KR"]; },
      configurable: true
    });
    forced = true;
  } catch (e) { /* 구형 브라우저: 2)의 후처리로 보정 */ }

  /* 2) 후처리 보정 — 단위 칩이 inch로 그려졌으면 mm로 바꾼다.
   *    logistics.js 는 단위를 바꿀 때 입력값을 환산하므로, 원래 숫자를 되돌려 넣는다. */
  function chipUnit(id) {
    var el = document.getElementById(id);
    return el && el.dataset.val ? el.dataset.val : null;
  }

  function switchToMM(id) {
    var el = document.getElementById(id);
    if (!el || el.dataset.val === "mm") return true;
    var inputs = ["ctCL", "ctCW", "ctCH", "ctPH"];
    var saved = {};
    inputs.forEach(function (k) {
      var inp = document.getElementById(k);
      if (inp) saved[k] = inp.value;
    });

    el.click(); // 단위 메뉴는 클릭할 때 만들어진다
    var opt = el.querySelector('.unit-menu [data-u="mm"]');
    if (!opt) return false;
    opt.click();

    inputs.forEach(function (k) {
      var inp = document.getElementById(k);
      if (inp && saved[k] && inp.value !== saved[k]) {
        inp.value = saved[k];
        inp.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });
    return el.dataset.val === "mm";
  }

  function fix() {
    if (chipUnit("ctPH_u") === null && chipUnit("ctCL_u") === null) return false;
    var ok = true;
    ["ctPH_u", "ctCL_u", "ctCW_u", "ctCH_u"].forEach(function (id) {
      if (!switchToMM(id)) ok = false;
    });
    return ok;
  }

  if (forced) return; // 언어 힌트가 먹었으면 그대로 둔다

  function boot() {
    if (fix()) return;
    var tries = 0;
    var timer = setInterval(function () {
      if (fix() || ++tries > 20) clearInterval(timer);
    }, 100);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
