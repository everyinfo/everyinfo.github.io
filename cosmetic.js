/*!
 * CalcLex (calclex.com) | 화장품 소분 용기 적합성 계산기 — 동작 (v4)
 * 정적 JS. 서버·API 호출 없음.
 * v4: 제품 DB 361종(영문 253종) · 스틱/산성 안내 · 영문 페이지 지원 · 자동완성 상위 12개
 */
(function () {
  'use strict';

  var L = (window.COSMETIC_LOCALE === 'en') ? 'en' : 'ko';
  var IS_EN = L === 'en';
  var EXT = window.COSMETIC_EN || {};
  var EXTU = EXT.ui || {};

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  /* ---------------- 문구 ---------------- */
  var KO_UI = {
    searchPlaceholder: '제품명으로 찾기 — 아쿠아퍼 · Aquaphor · 설화수 · Sulwhasoo',
    searchHint: '인기 제품 · 한글·영문 모두 OK · 띄어쓰기 몰라도 돼요',
    step1Head: '내 화장품 찾기', step1Sub: '제품명을 치면 바로 추천이 나와요',
    formToggle: '제품을 모르면 <b>제형으로 직접 고르기</b> ▾', formToggleOpen: '▲ 제형 선택 접기',
    formNote: '내 제품이 어떤 제형인지 모르겠으면 <b>쓰는 느낌이 비슷한 것</b>을 고르세요. 하나만 누르면 바로 추천이 나와요.',
    advClosed: '⚙️ 용량·보관기간·전성분 바꾸기 ▾', advOpened: '▲ 고급 입력 접기',
    advIntro: '전성분을 붙여넣으면 에탄올·비타민C·레티놀·아세톤·향료를 자동으로 찾아 판정에 반영해요.',
    pasteBtn: '📋 클립보드에서 바로 붙여넣기', googleBtn: '🔍 구글에서 전성분 가져오기',
    googleNote: '구글 AI 개요의 코드블록에 있는 <b>복사 버튼</b>을 누른 뒤, 여기에서 <b>[📋 클립보드에서 바로 붙여넣기]</b>를 눌러주세요.',
    googleBlocked: '팝업이 차단되었나요? <a id="googleFallbackLink" href="#" target="_blank" rel="noopener noreferrer">새 탭으로 구글 검색 열기 ↗</a>',
    ingPlaceholder: '예) 정제수, 변성알코올, 부틸렌글라이콜, 글리세린, 리모넨, 향료 …',
    volLabel: '소분 용량', periodLabel: '보관 기간', periodShort: '1주 이내', periodLong: '한 달 이상',
    travelLabel: '여행 기내 반입', travelNo: '아니요', travelYes: '네',
    step2Head: '갖고 있는 공병 재질 고르기', step2Sub: '용기 바닥을 뒤집으면 삼각형 화살표 마크가 있어요',
    rmImportTitle: '<b>수입·해외 공병</b> — 삼각형 <b>안의 숫자</b>를 보세요.', rmImportMap: '1 PET · 2 HDPE · 4 LDPE · 5 PP · 6 PS · 7 기타',
    rmKrTitle: '<b>한국 제품</b> — 삼각형 <b>아래 영문</b>이 재질 이름이에요.', rmKrMap: 'PET · PP · HDPE · LDPE · PS',
    guideBtn: '숫자를 못 찾겠어요 · 재질 확인 가이드', guideClose: '가이드 닫기',
    guideRows: [['손으로 눌러서 말랑하다', 'LDPE · 실리콘'], ['유리처럼 맑고 딱딱한데 가볍다', 'PS · 아크릴 · PET'], ['반투명하고 뿌옇다', 'PP · HDPE'], ['무겁고 차갑다', '유리']],
    guideNote: '숫자가 없으면 <b>삼각형 표시가 없는 용기</b>일 수 있어요. 그런 용기는 대부분 PP·PS이고, 화장품 원래 용기(정품 공병)를 그대로 쓰는 게 가장 안전해요.',
    selectedClear: '선택 해제',
    basis: '적용 기준', basisForm: '제형을 직접 골랐어요', basisIng: '+ 직접 붙여넣은 전성분',
    step1Tag: '1단계 · 추천 용기', step2Tag: '2단계 · 내 공병 판정',
    capDecant: ' 소분용',
    heroDesc: '용기 재질은 {list} 중에서 고르세요.',
    heroDescOne: '용기 재질은 {list} 하나면 충분해요.',
    heroDescNone: '이 제형은 원래 용기(정품 공병)를 그대로 쓰는 게 가장 안전해요.',
    stickVessel: '스틱 원용기',
    rsMat: '추천 용기 재질', rsDisp: '추천 토출구', rsWeight: '예상 충진 중량',
    matCta: '내 공병 재질 확인하기 ↓',
    vGreenLine: '큰 문제는 없어요. 아래 주의점만 확인하세요.',
    vYellowLine: '1주일 안에 쓰면 괜찮아요. 한 달을 넘기면 용기가 상할 수 있어요.',
    vRedHard: '쓰면 내용물이 새거나 용기가 갈라져요. 다른 재질로 바꾸세요.',
    vRedSoft: '한 달 넘게 두면 서서히 상해요. 길게 쓸 거라면 다른 재질로 바꾸세요.',
    mixedNote: '이 버튼은 재질이 두 가지예요. 어느 쪽인지 모르면 <b>두 판정 중 나쁜 쪽</b>을 기준으로 보세요.',
    whyHead: '왜 이렇게 판정했나요', whyHeadGreen: '알아두세요', whyEffect: '👉 쓰면 이렇게 돼요 — ',
    noneNote: '이 제형과 재질은 <b>부딪히는 성분이 없어요</b>. 그래도 처음 쓸 때는 하루 정도 세워 두고 새는지 봐 주세요.',
    heatNote: '뜨거운 상태로 붓지 마세요', heatTail: '밤·연고는 식힌 뒤 스패출러로 눌러 담으면 이 문제가 없어요.',
    periodSwitch: '보관 기간을 <b>1주 이내</b>로 바꾸면 판정이 {grade} 쪽으로 바뀌어요. 여행용이라면 참고하세요.',
    altHead: '대신 이걸 쓰세요', travelKey: '기내 반입',
    travelOkShort: '{v}mL — 100mL 이하라 기내 반입 가능',
    travelOkBag: '{v}mL — 1L 지퍼백에 담아 기내 반입 가능',
    travelBad: '{v}mL — 100mL 초과로 기내 반입 불가 ({n}개로 나누기)',
    cleanHead: '세척·소독',
    noAlcWipe: '알코올·아세톤으로 소독하지 마세요. 이 재질은 소독하려고 닦은 알코올에 실금이 생겨요.',
    balmNote: '밤·연고는 <b>데워 붓지 마세요</b>. 스패출러로 눌러 담으면 용기를 상하게 하지 않아요.',
    acetoneNote: '아세톤은 뚜껑 안쪽 고무 패킹도 녹일 수 있어요. <b>안쪽이 실리콘 코팅된 뚜껑</b>은 피하세요.',
    copyBtn: '결과 공유하기', copied: '공유 내용 복사했어요', printBtn: '인쇄', resetBtn: '다시 하기',
    shareTitle: '화장품 소분 용기 적합성 결과',
    srEmptyTitle: '<b>“{q}”</b>와 맞는 인기 제품이 없어요.',
    srEmptySub: '제형으로 골라도 판정은 똑같이 나와요. 전성분까지 반영하려면 구글에서 찾아 붙여넣어 주세요.',
    srGoogleLabel: '🔍 “{q}” 전성분 가져오기', srOpenForm: '제형으로 직접 고르기',
    formShort: { toner: '토너', cream: '크림', serum: '세럼', oil: '오일', sun: '선크림', perfume: '향수', wash: '로션·워시', balm: '밤·연고', remover: '리무버' },
    tagRetinol: '레티놀', tagPhoto: '빛에 예민', tagEssential: '향료', tagAlcohol: '알코올', tagAcid: '산성',
    selNoTags: '성분 특성 반영됨', selTags: ' 반영됨',
    detectHead: '감지된 성분', detectSub: '판정에 반영했어요',
    detectNote: '함량은 표시되지 않아 <b>순서(앞일수록 많음)</b>로만 판단했어요. 지방알코올(세테아릴알코올 등)은 에탄올로 세지 않았어요.',
    pasteBlocked: '이 브라우저는 자동 붙여넣기를 막아요. 입력칸을 길게 눌러 직접 붙여넣어 주세요.',
    pasteEmpty: '클립보드가 비어 있어요. 구글에서 전성분을 복사한 뒤 다시 눌러 주세요.',
    pasteReadBlocked: '브라우저가 클립보드 읽기를 막았어요. 입력칸을 길게 눌러 직접 붙여넣어 주세요.',
    pasteFound: '붙여넣은 전성분에서 {n}가지를 찾아 바로 판정에 반영했어요.',
    pasteNone: '붙여넣었지만 판정에 쓸 성분(에탄올·향료·오일 등)을 찾지 못했어요. 제품명만으로 판정해요.',
    changedProduct: '제품을 바꿔서 이전에 붙여넣은 전성분은 지웠어요. 지금 고른 제품 기준으로 판정합니다.',
    googleSearchSuffix: ' 전성분 전체 목록을 쉼표로 구분해서 코드블록으로 적어줘',
    touchMaterialFirst: '재질을 골랐어요. <b>제품(또는 제형)을 먼저 골라주세요</b> — 그래야 그 재질이 맞는지 판정할 수 있어요.',
    stickTitle: '고체 스틱 — 원용기를 그대로 쓰세요',
    stickNote: '고체 스틱 형태라 녹여서 소분하면 제형이 무너질 수 있어요. 본품 그대로 휴대하는 편이 안전해요.',
    stickDispense: '원용기 그대로(스틱)',
    acidTitle: '산성 성분 주의',
    acidNote: 'AHA·BHA·비타민C는 pH가 낮아요. PET·PP·HDPE·유리는 한두 달은 견디지만, 펌프·스프레이 안의 금속 스프링은 오래 닿으면 녹슬 수 있어요. 금속 부품이 없는 용기나 원용기를 쓰세요.',
    shareHeader: '[화장품 소분 용기 적합성]',
    shareBasis: '적용 기준', shareVerdict: '판정', shareDisp: '추천 토출구', shareFill: '예상 충진', shareClean: '세척'
  };

  function u(key, vars) {
    var src = IS_EN ? EXTU : KO_UI;
    var s = (src && src[key] != null) ? src[key] : KO_UI[key];
    if (s == null) s = '';
    if (vars && typeof s === 'string') {
      Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(vars[k]); });
    }
    return s;
  }

  var LEVEL_META = {
    green: { icon: '🟢', grade: IS_EN ? 'Safe' : '적합' },
    yellow: { icon: '🟡', grade: IS_EN ? '1 week only' : '1주 이내만' },
    red: { icon: '🔴', grade: IS_EN ? 'Not recommended' : '절대 비추천' }
  };

  var state = { form: null, product: null, mat: null, volume: 50, period: 'long', travel: false, ing: '' };
  var HARD_KEYS = ['ethanolHigh', 'ethanolMid', 'oilHigh', 'essential', 'acetone', 'surfactant', 'heat'];
  var PAGE_URL = IS_EN ? 'https://calclex.com/en/calculators/cosmetic-container.html'
                       : 'https://calclex.com/calculators/cosmetic-container.html';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------------- 로케일 헬퍼 ---------------- */
  function formT(k) {
    var f = FORMULATIONS[k];
    if (IS_EN && EXT.formulations && EXT.formulations[k]) return EXT.formulations[k];
    return { label: f.label, desc: f.desc, form: f.dispense.form, short: (KO_UI.formShort[k] || ''), note: f.dispense.note };
  }
  /* 히어로 큰 제목 = 용기 형태 (재질 이름을 붙이지 않아 'PP 크림' 같은 표기가 나오지 않음) */
  function formVessel(k) {
    var f = FORMULATIONS[k];
    if (!f || !f.vessel) return '';
    return IS_EN ? (f.vessel.en || f.vessel.ko) : f.vessel.ko;
  }
  /* 재질 약어 옆에 붙는 플라스틱 번호·성상 */
  var MAT_GLOSS = {
    pet: { ko: '플라스틱 1번·투명', en: 'Plastic #1 · clear' },
    hdpe: { ko: '플라스틱 2번·불투명', en: 'Plastic #2 · opaque' },
    ldpe: { ko: '플라스틱 4번·말랑한', en: 'Plastic #4 · squeezable' },
    pp: { ko: '플라스틱 5번·반투명', en: 'Plastic #5 · translucent' },
    ps: { ko: '플라스틱 6번', en: 'Plastic #6' },
    acrylic: { ko: '플라스틱 7번', en: 'Plastic #7' },
    petg: { ko: '플라스틱 7번', en: 'Plastic #7' },
    silicone: { ko: '플라스틱 7번', en: 'Plastic #7' }
  };
  function matGloss(k, muted) {
    var name = esc(matT(k).name);
    var g = MAT_GLOSS[k];
    if (!g) return name;
    var note = esc(IS_EN ? g.en : g.ko);
    if (muted) return '<b>' + name + '</b> <span class="muted">(' + note + ')</span>';
    return name + ' (' + note + ')';
  }
  /* 문장 안에 들어가는 재질 이름: 영문은 두문자(PET·PP)가 아닌 말만 소문자로 */
  function listName(k) {
    var s = matGloss(k);
    if (!IS_EN) return s;
    return s.replace(/^([A-Z])(?=[a-z])/, function (c) { return c.toLowerCase(); });
  }
  function matT(k) {
    var m = MATERIALS[k];
    if (IS_EN && EXT.materials && EXT.materials[k]) return EXT.materials[k];
    return { name: m.name, look: m.look, clean: m.clean, attack: m.attack };
  }
  function hazT(k) { return (IS_EN && EXT.hazards && EXT.hazards[k]) || HAZARDS[k].label; }
  function matOptT(o) {
    if (IS_EN && EXT.materialOptions && EXT.materialOptions[o.id]) return EXT.materialOptions[o.id];
    return { code: o.code, look: o.look, ex: o.ex };
  }
  function prodLabel(pr) {
    if (!pr) return '';
    if (IS_EN) return pr.en || (pr.brand + ' ' + pr.name);
    return pr.brand + ' ' + pr.name;
  }
  function visibleProducts() {
    return IS_EN ? PRODUCTS.filter(function (p) { return p.g; }) : PRODUCTS;
  }

  /* ---------------- 선택 상태 ---------------- */
  function productById(id) {
    for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].id === id) return PRODUCTS[i];
    return null;
  }
  function materialByOption(id) {
    for (var i = 0; i < MATERIAL_OPTIONS.length; i++) if (MATERIAL_OPTIONS[i].id === id) return MATERIAL_OPTIONS[i];
    return null;
  }

  /* ---------------- 프로필 ---------------- */
  function currentProfile() {
    if (!state.form) return null;
    var f = FORMULATIONS[state.form];
    var p = {
      ethanol: f.profile.ethanol, oil: f.profile.oil, essential: !!f.profile.essential,
      acetone: !!f.profile.acetone, heat: f.profile.heat, surfactant: !!f.profile.surfactant,
      photo: !!f.profile.photo, water: !!f.profile.water, acid: false
    };

    var prod = productById(state.product);
    if (prod) {
      (prod.tags || []).forEach(function (t) {
        if (t === 'retinol' || t === 'photo') p.photo = true;
        if (t === 'essential') p.essential = true;
        if (t === 'alcohol') p.ethanol = p.ethanol === 'low' ? 'mid' : p.ethanol;
        if (t === 'acid') p.acid = true;   /* 산성은 판정이 아니라 별도 안내로만 반영 */
        if (t === 'surfactant') p.surfactant = true;
      });
    }

    var found = parseIngredients(state.ing);
    found.list.forEach(function (it) {
      if (it.key === 'ethanol') {
        if (p.ethanol === 'none' || p.ethanol === 'low') {
          p.ethanol = (it.pos >= 0 && it.pos <= 3) ? 'mid' : 'low';
        }
      }
      if (it.key === 'acetone') p.acetone = true;
      if (it.key === 'essential') p.essential = true;
      if (it.key === 'vitc' || it.key === 'retinol') { p.photo = true; p.acid = true; }
      if (it.key === 'acid') p.acid = true;
      if (it.key === 'surfactant') p.surfactant = true;
      if (it.key === 'oil' && p.oil === 'none') p.oil = 'low';
    });

    p.ingList = found.list;
    return p;
  }

  function activeHazards(p) {
    var hz = [];
    if (p.ethanol === 'high') hz.push('ethanolHigh');
    else if (p.ethanol === 'mid') hz.push('ethanolMid');
    if (p.oil === 'high') hz.push('oilHigh');
    else if (p.oil === 'mid') hz.push('oilMid');
    if (p.essential) hz.push('essential');
    if (p.acetone) hz.push('acetone');
    if (p.surfactant) hz.push('surfactant');   /* 산성(acid)은 판정이 아니라 별도 안내로 보여줍니다 */
    return hz;
  }

  /* ---------------- 판정 ---------------- */
  var LIGHT_REASON = {
    ko: { why: '비타민C·레티놀·자외선차단제는 빛을 받으면 산화해요.', effect: '투명 용기에 담으면 며칠 만에 누렇게 변하고, 비타민C는 갈색으로 변해요.' },
    en: { why: 'Vitamin C, retinol and UV filters oxidise when light reaches them.', effect: 'In a clear container they yellow within days — vitamin C turns brown.' }
  };

  function judge(matKey, p, period) {
    var m = MATERIALS[matKey];
    var mt = matT(matKey);
    var hz = activeHazards(p);
    var rating = 1, worstKey = null, reasons = [];

    hz.forEach(function (h) {
      var r = m.limits[h] || 1;
      var atk = mt.attack && mt.attack[h];
      if (r >= 2 && atk) {
        reasons.push({ key: h, rating: r, title: hazT(h) + ' × ' + mt.name, why: atk.why, effect: atk.effect });
      }
      if (r > rating) { rating = r; worstKey = h; }
    });

    if (p.photo && m.transparent) {
      if (reasons.map(function (x) { return x.key; }).indexOf('light') < 0) {
        reasons.push({
          key: 'light', rating: 3,
          title: (IS_EN ? 'Light-sensitive actives × clear container' : '빛에 예민한 성분 × 투명 용기'),
          why: LIGHT_REASON[L].why, effect: LIGHT_REASON[L].effect
        });
      }
      if (3 > rating) { rating = 3; worstKey = 'light'; }
    }

    reasons.sort(function (a, b) {
      if (b.rating !== a.rating) return b.rating - a.rating;
      return (HAZARDS[b.key] ? HAZARDS[b.key].sort : 0) - (HAZARDS[a.key] ? HAZARDS[a.key].sort : 0);
    });

    var heatNote = null;
    if (p.heat >= 60 && m.limits.heat >= 3) {
      heatNote = (mt.attack && mt.attack.heat) || { why: (IS_EN ? 'This material dislikes hot contents.' : '이 재질은 뜨거운 내용물에 약해요.'), effect: (IS_EN ? 'Pouring something hot warps or deforms it.' : '뜨거운 것을 부으면 용기가 휘거나 변형돼요.') };
    }

    var level;
    if (rating >= 4) level = 'red';
    else if (rating === 3) level = (period === 'long' && HARD_KEYS.indexOf(worstKey) >= 0) ? 'red' : 'yellow';
    else level = 'green';

    return { mat: matKey, level: level, rating: rating, worstKey: worstKey, reasons: reasons.slice(0, 3), heat: heatNote };
  }

  /* ---------------- 전성분 파싱 ---------------- */
  function parseIngredients(text) {
    var out = { list: [], has: {} };
    if (!text || !text.trim()) return out;
    var tokens = text.split(/[,，\n\r\/·]/).map(function (t) { return t.trim(); }).filter(Boolean);
    var seen = {};
    tokens.forEach(function (tok, idx) {
      var low = tok.toLowerCase();
      INGREDIENT_RULES.forEach(function (rule) {
        if (seen[rule.key]) return;
        for (var i = 0; i < rule.words.length; i++) {
          var w = rule.words[i].toLowerCase();
          if (low.indexOf(w) >= 0) {
            if (rule.key === 'ethanol') {
              var isFatty = INGREDIENT_RULES[1].words.some(function (fw) { return low.indexOf(fw.toLowerCase()) >= 0; });
              if (isFatty) return;
            }
            seen[rule.key] = true;
            out.has[rule.key] = true;
            out.list.push({ key: rule.key, label: rule.label, word: tok, pos: idx, posLabel: IS_EN ? ('#' + (idx + 1)) : ((idx + 1) + '번째') });
            return;
          }
        }
      });
    });
    return out;
  }

  /* ---------------- 추천 재질 ---------------- */
  function recommendedFor(p, exclude) {
    var keys = Object.keys(MATERIALS).filter(function (k) { return k !== exclude; });
    var scored = keys.map(function (k) {
      var j = judge(k, p, 'long');
      return { key: k, level: j.level, rank: MATERIALS[k].rank };
    }).filter(function (x) { return x.level === 'green'; });
    scored.sort(function (a, b) { return b.rank - a.rank; });
    return scored;
  }

  /* ---------------- 재활용 마크 SVG ---------------- */
  function recMark(num, cls) {
    var label = '';
    if (num != null) {
      var two = String(num).length > 1 ? ' two' : '';
      label = '<text class="rm-num' + two + '" x="24" y="31" text-anchor="middle">' + esc(num) + '</text>';
    }
    return '<svg class="' + (cls || 'rm-svg') + '" viewBox="0 0 48 48" aria-hidden="true">' +
      '<use href="#rec-arrows"/>' + label + '</svg>';
  }
  function bottleIcon(cls) {
    return '<svg class="' + (cls || 'rm-svg') + '" viewBox="0 0 48 48" aria-hidden="true"><use href="#glass-bottle"/></svg>';
  }

  /* ---------------- 렌더: 제형 버튼 ---------------- */
  function renderFormGrid() {
    var box = $('#formGrid');
    box.innerHTML = Object.keys(FORMULATIONS).map(function (k) {
      var f = FORMULATIONS[k], t = formT(k);
      return '<button type="button" class="pick-btn' + (state.form === k ? ' on' : '') + '" data-form="' + k + '">' +
        '<span class="pick-emoji">' + f.emoji + '</span>' +
        '<span class="pick-txt"><b>' + t.label + '</b><i>' + t.desc + '</i></span>' +
        '</button>';
    }).join('');
    $$('.pick-btn', box).forEach(function (b) {
      b.addEventListener('click', function () {
        clearIngredientsForNewPick();
        state.form = b.getAttribute('data-form');
        state.product = null;
        $('#selectedProd').hidden = true;
        $('#prodSearch').value = '';
        $('#searchResults').hidden = true;
        updateIngLinks();
        renderAll();
        var out1 = $('#step1Out');
        if (out1 && out1.getBoundingClientRect().top > window.innerHeight * 0.8) {
          out1.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  /* ---------------- 렌더: 재질 버튼 ---------------- */
  function renderMatGrid() {
    var box = $('#matGrid');
    box.innerHTML = MATERIAL_OPTIONS.map(function (o) {
      var mark = o.num == null ? bottleIcon() : recMark(o.num);
      var t = matOptT(o);
      return '<button type="button" class="pick-btn mat' + (state.mat === o.id ? ' on' : '') + '" data-mat="' + o.id + '" title="' + esc(t.code) + '">' +
        '<span class="rmark">' + mark + '</span>' +
        '<span class="pick-txt"><b>' + esc(t.code) + '</b><i>' + esc(t.look) + ' · ' + esc(t.ex) + '</i></span>' +
        '</button>';
    }).join('');
    $$('.pick-btn.mat', box).forEach(function (b) {
      b.addEventListener('click', function () {
        state.mat = b.getAttribute('data-mat');
        renderAll();
        var res = $('#calcResult');
        if (res && res.getBoundingClientRect().top > window.innerHeight * 0.8) {
          res.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  /* ---------------- 적용 기준 (한 줄) ---------------- */
  function basisBar() {
    var prod = productById(state.product);
    var name = prod ? prodLabel(prod) : (state.form ? formT(state.form).label : '');
    if (!name) return '';
    var hasIng = !!(state.ing && state.ing.trim());
    var sub = prod
      ? (IS_EN ? '' : (prod.en ? '<span class="basis-sub">' + esc(prod.en) + '</span>' : ''))
      : '<span class="basis-sub">' + u('basisForm') + '</span>';
    return '<div class="basis-bar">' +
      '<span class="basis-label">' + u('basis') + '</span>' +
      '<span class="basis-value">' + esc(name) + sub +
      (hasIng ? '<span class="basis-sub">' + u('basisIng') + '</span>' : '') +
      '</span></div>';
  }

  function specRow(k, v) {
    return '<div class="spec-row"><span class="spec-k">' + k + '</span><span class="spec-v">' + v + '</span></div>';
  }

  function stickNote() {
    return '<div class="cnote warn stick-note"><b>' + u('stickTitle') + '</b> ' + u('stickNote') + '</div>';
  }
  function acidNote() {
    var p = currentProfile();
    if (!p || !p.acid) return '';
    return '<div class="cnote acid-note"><b>🧪 ' + u('acidTitle') + '</b> ' + u('acidNote') + '</div>';
  }

  /* ---------------- 렌더: 결과 ---------------- */
  /* 하단 CTA — 꽉 찬 남색 버튼 하나 (노란 배너 대신) */
  function renderCta() {
    return '<button type="button" class="cta-btn" id="matCtaBtn">' + u('matCta') + '</button>';
  }

  function renderResult() {
    var box = $('#calcResult');
    var out1 = $('#step1Out');
    var step2 = $('#step2');
    if (step2) step2.hidden = !state.form;
    var p = currentProfile();
    if (!p) {
      box.className = '';
      out1.innerHTML = '';
      out1.style.display = 'none';
      if (state.mat) {
        box.innerHTML = '<div class="cnote">' + u('touchMaterialFirst') + '</div>';
        box.style.display = 'block';
      } else {
        box.innerHTML = '';
        box.style.display = 'none';
      }
      return;
    }

    var f = FORMULATIONS[state.form], ft = formT(state.form);
    var prod0 = productById(state.product);
    var isStick = !!(prod0 && prod0.stick);
    var html = '';

    /* --- 1단계 : 추천 용기 (용기 형태를 제목으로, 재질은 설명·표에서) --- */
    var recs = recommendedFor(p, null);
    var recTop = recs.length ? recs[0].key : null;
    var recKeys = recs.slice(0, 3).map(function (r) { return r.key; });
    var recRest = recKeys.slice(1);

    html += basisBar();
    html += '<div class="step-kicker">' + u('step1Tag') + '</div>';
    html += '<div class="hero-block">';
    html += '<div class="hero-cap">' + f.emoji + ' ' + ft.label + u('capDecant') + '</div>';
    html += '<h2 class="hero-title">' + esc(isStick ? u('stickVessel') : formVessel(state.form)) + '</h2>';
    if (isStick) {
      html += '<p class="hero-desc">' + u('stickNote') + '</p>';
    } else if (recTop) {
      var recList = '<strong>' + listName(recTop) + '</strong>' +
        (recRest.length ? ', ' + recRest.map(listName).join(', ') : '');
      html += '<p class="hero-desc">' + u(recRest.length ? 'heroDesc' : 'heroDescOne', { list: recList }) + '</p>';
    } else {
      html += '<p class="hero-desc">' + u('heroDescNone') + '</p>';
    }
    html += '</div>';

    html += '<div class="spec-list">';
    var matVal;
    if (isStick) {
      matVal = esc(u('stickDispense'));
    } else if (recTop) {
      matVal = recKeys.map(function (k, i) {
        return '<span class="spec-line">' + matGloss(k, i === 0) + '</span>';
      }).join('');
    } else {
      matVal = '—';
    }
    html += specRow(u('rsMat'), matVal);
    html += specRow(u('rsDisp'), esc(isStick ? u('stickDispense') : ft.form));
    html += specRow(u('rsWeight'), state.volume + 'mL ≈ ' + Math.round(state.volume * f.density) + 'g');
    html += '</div>';

    html += acidNote();
    html += renderCta();

    out1.innerHTML = html;
    out1.style.display = 'block';
    var ctaBtn = $('#matCtaBtn');
    if (ctaBtn) {
      ctaBtn.addEventListener('click', function () {
        var s2 = $('#step2');
        if (s2) s2.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    html = '';

    /* --- 2단계 : 내 공병 판정 --- */
    if (state.mat) {
      var opt = materialByOption(state.mat);
      var subs = opt.members.map(function (k) { return judge(k, p, state.period); });
      var worst = subs.slice().sort(function (a, b) { return b.rating - a.rating; })[0];
      var meta = LEVEL_META[worst.level];
      var vline = worst.level === 'red'
        ? (worst.rating >= 4 ? u('vRedHard') : u('vRedSoft'))
        : (worst.level === 'yellow' ? u('vYellowLine') : u('vGreenLine'));
      var shortJudge = subs.slice().map(function (k) { return judge(k.mat, p, 'short'); })
        .sort(function (a, b) { return b.rating - a.rating; })[0];
      var titleName = opt.members.map(function (k) { return matT(k).name; }).join('·');
      var prod = productById(state.product);
      var target = prod ? prodLabel(prod) : ft.label;

      html += '<div class="step-kicker">' + u('step2Tag') + '</div>';
      html += '<div class="verdict-head v-' + worst.level + '">' +
        '<span class="v-icon">' + meta.icon + '</span><span class="v-grade">' + meta.grade + '</span></div>' +
        '<h3 class="v-title">' + esc(titleName) + ' × ' + esc(target) + '</h3>' +
        (prod ? '<div class="v-cat">' + f.emoji + ' ' + ft.label + '</div>' : '') +
        '<p class="v-line">' + vline + '</p>';

      /* 핵심 증상 화인 — 해당되는 증상을 빠짐없이 그림으로 */
      if (window.COSMETIC_PICTO) {
        var hazList = window.COSMETIC_PICTO.symptoms({
          subs: subs, level: worst.level, heat: !!worst.heat,
          acid: !!p.acid, stick: !!(prod && prod.stick)
        });
        html += window.COSMETIC_PICTO.html(hazList);
      }

      if (prod && prod.stick) html += stickNote();
      if (p.acid) html += acidNote();

      if (opt.members.length > 1) {
        html += '<div class="judge-list">' + subs.map(function (s) {
          var mm = LEVEL_META[s.level];
          return '<div class="judge-row"><span class="judge-k">' + matT(s.mat).name + '</span><span class="judge-v s-' + s.level + '">' + mm.icon + ' ' + mm.grade + '</span></div>';
        }).join('') + '</div>';
        html += '<div class="cnote">' + u('mixedNote') + '</div>';
      }

      var mergedReasons = [];
      subs.forEach(function (s) {
        s.reasons.forEach(function (r) {
          if (!mergedReasons.some(function (x) { return x.title === r.title; })) mergedReasons.push(r);
        });
      });
      mergedReasons.sort(function (a, b) { return b.rating - a.rating; });
      var showReasons = mergedReasons.slice(0, 3);

      if (showReasons.length) {
        html += '<div class="why-head">' + (worst.level === 'green' ? u('whyHeadGreen') : u('whyHead')) + '</div>';
        html += showReasons.map(function (r) {
          return '<div class="why">' +
            '<div class="why-t">' + r.title + '</div>' +
            '<div class="why-w">' + r.why + '</div>' +
            '<div class="why-e">' + u('whyEffect') + r.effect + '</div>' +
            '</div>';
        }).join('');
      } else {
        html += '<div class="cnote ok">' + u('noneNote') + '</div>';
      }

      if (worst.heat) {
        html += '<div class="cnote warn"><b>' + u('heatNote') + '</b> — ' + worst.heat.why + ' ' + worst.heat.effect + ' ' + u('heatTail') + '</div>';
      }

      if (shortJudge.level !== worst.level) {
        html += '<div class="cnote">' + u('periodSwitch', { grade: LEVEL_META[shortJudge.level].icon + ' <b>' + LEVEL_META[shortJudge.level].grade + '</b>' }) + '</div>';
      }

      var alts = recommendedFor(p, opt.members[0]).slice(0, 2);
      if (alts.length && worst.level !== 'green') {
        html += '<div class="alt-head">' + u('altHead') + '</div><div class="chips">' +
          alts.map(function (a) { return '<span class="chip alt">' + matGloss(a.key) + '</span>'; }).join('') + '</div>';
      }

      var travel = travelInfo();
      html += '<div class="spec-list">' +
        specRow(u('travelKey'), '<span class="' + (travel.ok ? '' : 'bad') + '">' + travel.text + '</span>') +
        '</div>';

      html += '<div class="info-block"><div class="info-k">' + u('cleanHead') + '</div>' +
        '<p class="info-t">' + matT(opt.members[0]).clean + '</p></div>';

      if (opt.members[0] === 'pet' || opt.members[0] === 'acrylic' || opt.members[0] === 'petg') {
        html += '<div class="cnote warn">' + u('noAlcWipe') + '</div>';
      }
      if (state.form === 'balm' && !worst.heat) {
        html += '<div class="cnote">' + u('balmNote') + '</div>';
      }
      if (state.form === 'remover' && (opt.members[0] === 'pp' || opt.members[0] === 'hdpe' || opt.members[0] === 'glass')) {
        html += '<div class="cnote">' + u('acetoneNote') + '</div>';
      }

      html += '<div class="calc-toolbar">' +
        '<button type="button" class="ctool primary" id="copyBtn">' + u('copyBtn') + '</button>' +
        '<button type="button" class="ctool" id="printBtn">' + u('printBtn') + '</button>' +
        '<button type="button" class="ctool" id="resetBtn2">' + u('resetBtn') + '</button>' +
        '</div>';
    }

    if (html) {
      box.innerHTML = html;
      box.style.display = 'block';
      bindResultButtons();
    } else {
      box.innerHTML = '';
      box.style.display = 'none';
    }
  }

  function travelInfo() {
    var v = state.volume;
    if (!state.travel && v <= 100) return { ok: true, text: u('travelOkShort', { v: v }) };
    if (v <= 100) return { ok: true, text: u('travelOkBag', { v: v }) };
    var need = Math.ceil(v / 100);
    return { ok: false, text: u('travelBad', { v: v, n: need }) };
  }

  function bindResultButtons() {
    var c = $('#copyBtn');
    if (c) c.addEventListener('click', copyResult);
    var pr = $('#printBtn');
    if (pr) pr.addEventListener('click', function () { window.print(); });
    var r2 = $('#resetBtn2');
    if (r2) r2.addEventListener('click', resetAll);
  }

  function copyResult() {
    var p = currentProfile();
    if (!p || !state.mat) return;
    var f = FORMULATIONS[state.form], ft = formT(state.form);
    var opt = materialByOption(state.mat);
    var j = judge(opt.members[0], p, state.period);
    var meta = LEVEL_META[j.level];
    var prod = productById(state.product);
    var name = prod ? prodLabel(prod) : ft.label;
    var lines = [
      u('shareHeader') + ' ' + opt.members.map(function (k) { return matT(k).name; }).join('·') + ' × ' + name,
      u('shareBasis') + ': ' + name + ((state.ing && state.ing.trim()) ? ' + ' + u('basisIng').replace(/^\+\s*/, '') : ''),
      u('shareVerdict') + ': ' + meta.icon + ' ' + meta.grade,
      u('shareDisp') + ': ' + (prod && prod.stick ? u('stickDispense') : ft.form),
      u('shareFill') + ': ' + state.volume + 'mL ≈ ' + Math.round(state.volume * f.density) + 'g'
    ];
    j.reasons.forEach(function (r) { lines.push('· ' + r.title + ' — ' + r.why); });
    if (prod && prod.stick) lines.push('· ' + u('stickNote'));
    if (p.acid) lines.push('· ' + u('acidNote'));
    lines.push(u('shareClean') + ': ' + matT(opt.members[0]).clean);
    lines.push(PAGE_URL);
    var text = lines.join('\n');
    var btn = $('#copyBtn');
    if (navigator.share) {
      navigator.share({ title: u('shareTitle'), text: text, url: PAGE_URL }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        copyTextFallback(text, btn);
      });
      return;
    }
    copyTextFallback(text, btn);
  }

  function copyTextFallback(text, btn) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (btn) { btn.textContent = u('copied'); setTimeout(function () { btn.textContent = u('copyBtn'); }, 1400); }
      }, function () { fallbackCopy(text, btn); });
    } else fallbackCopy(text, btn);
  }

  function fallbackCopy(text, btn) {
    var ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) { }
    document.body.removeChild(ta);
    if (btn) { btn.textContent = u('copied'); setTimeout(function () { btn.textContent = u('copyBtn'); }, 1400); }
  }

  /* ---------------- 검색 ---------------- */
  function norm(s) {
    var t = String(s == null ? '' : s);
    try { t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC'); } catch (e) { }
    return t.toLowerCase().replace(/[^0-9a-z\uac00-\ud7a3]/g, '');
  }
  function productHay(pr) {
    return [pr.brand, pr.name, pr.en || '', (pr.aliases || []).join(' ')].map(norm);
  }

  function searchProducts(q) {
    var nq = norm(q);
    if (!nq) return [];
    var toks = String(q).trim().toLowerCase().split(/\s+/).filter(Boolean).map(norm).filter(Boolean);
    var hits = [];
    visibleProducts().forEach(function (pr) {
      var hay = productHay(pr);
      var all = hay.join('|');
      var score = -1;
      if (hay[0].indexOf(nq) === 0 || hay[2].indexOf(nq) === 0) score = 100;
      else if (hay[0].indexOf(nq) >= 0) score = 85;
      else if (hay[1].indexOf(nq) >= 0) score = 70;
      else if (hay[2].indexOf(nq) >= 0) score = 65;
      else if (all.indexOf(nq) >= 0) score = 45;
      else if (toks.length > 1 && toks.every(function (t) { return all.indexOf(t) >= 0; })) score = 30;
      if (score >= 0) hits.push({ pr: pr, score: score });
    });
    hits.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return PRODUCTS.indexOf(a.pr) - PRODUCTS.indexOf(b.pr);
    });
    return hits.slice(0, 12).map(function (h) { return h.pr; });
  }

  function renderSearch(q) {
    var box = $('#searchResults');
    if (!q) { box.hidden = true; box.innerHTML = ''; return; }
    var hits = searchProducts(q);
    if (!hits.length) {
      box.innerHTML = '<div class="sr-empty">' +
        '<p>' + u('srEmptyTitle', { q: esc(q) }) + '</p>' +
        '<p class="sr-empty-sub">' + u('srEmptySub') + '</p>' +
        '<div class="sr-empty-btns">' +
        '<button type="button" class="itool" data-google-ing="' + esc(String(q).trim()) + '">' + googleBtnLabel(q) + '</button>' +
        '</div>' +
        '<button type="button" class="itool ghost" data-open-form="1">' + u('srOpenForm') + '</button>' +
        '</div>';
    } else {
      box.innerHTML = hits.map(function (pr) {
        var ft = formT(pr.form);
        return '<button type="button" class="sr-item" data-id="' + pr.id + '">' +
          '<span class="sr-name">' + (IS_EN ? '<b>' + esc(pr.en || (pr.brand + ' ' + pr.name)) + '</b>'
            : '<b>' + esc(pr.brand) + '</b> ' + esc(pr.name)) + '</span>' +
          '<span class="sr-meta">' +
          (IS_EN ? '' : (pr.en ? '<span class="sr-en">' + esc(pr.en) + '</span>' : '')) +
          '<span class="sr-form">' + FORMULATIONS[pr.form].emoji + ' ' + ft.short + '</span>' +
          '</span>' +
          '</button>';
      }).join('');
      $$('.sr-item', box).forEach(function (b) {
        b.addEventListener('click', function () { selectProduct(productById(b.getAttribute('data-id'))); });
      });
    }
    box.hidden = false;
  }

  function selectProduct(pr) {
    if (!pr) return;
    clearIngredientsForNewPick();
    state.product = pr.id;
    state.form = pr.form;
    var inp = $('#prodSearch');
    inp.value = IS_EN ? (pr.en || (pr.brand + ' ' + pr.name)) : (pr.brand + ' ' + pr.name);
    $('#searchClear').style.visibility = 'visible';
    $('#searchResults').hidden = true;
    setDrawer(false);
    renderAll();
    showSelected(pr);
    updateIngLinks();
    var out1 = $('#step1Out');
    if (out1 && out1.getBoundingClientRect().top > window.innerHeight * 0.85) {
      out1.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function showSelected(pr) {
    var el = $('#selectedProd');
    var tags = (pr.tags || []).map(function (t) {
      if (t === 'retinol') return u('tagRetinol');
      if (t === 'photo') return u('tagPhoto');
      if (t === 'essential') return u('tagEssential');
      if (t === 'alcohol') return u('tagAlcohol');
      if (t === 'acid') return u('tagAcid');
      return t;
    });
    var ft = formT(pr.form);
    el.innerHTML = '<div class="sel-main">' +
      '<span class="sel-emoji">' + FORMULATIONS[pr.form].emoji + '</span>' +
      '<span class="sel-txt"><b>' + esc(prodLabel(pr)) + '</b>' +
      '<i>' + ft.label + (tags.length ? ' · ' + tags.join(', ') + u('selTags') : ' · ' + u('selNoTags')) + '</i>' +
      (IS_EN ? '' : (pr.en ? '<i class="sel-en">' + esc(pr.en) + '</i>' : '')) +
      '</span>' +
      '<button type="button" class="sel-x" aria-label="' + u('selectedClear') + '">✕</button>' +
      '</div>';
    el.hidden = false;
    var fd = $('#formDrawer'); if (fd) fd.hidden = true;

    $('.sel-x', el).addEventListener('click', function () {
      state.product = null;
      el.hidden = true;
      var fd2 = $('#formDrawer'); if (fd2) fd2.hidden = false;
      $('#prodSearch').value = '';
      $('#searchClear').style.visibility = 'hidden';
      renderAll();
      updateIngLinks();
    });
  }

  /* ---------------- 구글 전성분 ---------------- */
  function ingTargetName() {
    var prod = productById(state.product);
    if (prod) return prodLabel(prod);
    return ($('#prodSearch').value || '').trim();
  }
  function googleIngredientsUrl(query) {
    var q = String(query == null ? '' : query).replace(/\s+/g, ' ').trim();
    if (!q) q = ingTargetName();
    return 'https://www.google.com/search?q=' + encodeURIComponent((q || (IS_EN ? 'cosmetic' : '화장품')) + u('googleSearchSuffix'));
  }
  function googleBtnLabel(query) {
    var n = String(query == null ? '' : query).replace(/\s+/g, ' ').trim();
    var max = IS_EN ? 18 : 12;
    if (n.length > max) n = n.slice(0, max) + '…';
    if (IS_EN) return n ? '🔍 Get “' + esc(n) + '” ingredients' : u('googleBtn');
    return n ? '🔍 “' + esc(n) + '” 전성분 가져오기' : u('googleBtn');
  }
  function openGoogleIngredients(query) {
    var url = googleIngredientsUrl(query);
    var win = null;
    try { win = window.open(url, 'calclex_google_ing', 'width=540,height=760,scrollbars=yes,resizable=yes'); }
    catch (e) { win = null; }
    if (win) { try { win.opener = null; } catch (e) { } }
    expandAdvForGoogle();
    if (!win || win.closed) showGoogleFallback(url);
    else hideGoogleFallback();
    return win;
  }
  function showGoogleFallback(url) {
    var box = $('#googleFallback'), a = $('#googleFallbackLink');
    if (!box || !a) return;
    a.href = url;
    box.hidden = false;
  }
  function hideGoogleFallback() {
    var box = $('#googleFallback');
    if (box) box.hidden = true;
  }
  function expandAdvForGoogle() {
    var d = $('#advBox');
    if (d && !d.open) d.open = true;
    var note = $('#googleNote');
    if (note) note.hidden = false;
    if (d) {
      setTimeout(function () {
        if (d.getBoundingClientRect().top > window.innerHeight * 0.7) {
          d.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 80);
    }
  }
  function hideGoogleNote() {
    var note = $('#googleNote');
    if (note) note.hidden = true;
  }
  function updateIngLinks() {
    var name = ingTargetName();
    var box = $('#searchIng');
    if (box) {
      var adv = $('#advBox');
      box.hidden = !name || !!(adv && adv.open);
      var lab = $('.si-label', box);
      if (lab) {
        var short = name.replace(/\s*\([^)]*\)\s*$/, '').trim();
        var max = IS_EN ? 32 : 22;
        if (short.length > max) short = short.slice(0, max) + '…';
        lab.textContent = short
          ? (IS_EN ? 'Include the ingredients · ' + short : '전성분까지 반영하려면 · ' + short)
          : (IS_EN ? 'Include the ingredients' : '전성분까지 반영하려면');
      }
    }
  }

  function pasteFromClipboard() {
    if (!(navigator.clipboard && navigator.clipboard.readText)) {
      showPasteNote(u('pasteBlocked'), false);
      $('#ingText').focus();
      return;
    }
    navigator.clipboard.readText().then(function (t) {
      t = (t || '').trim();
      if (!t) { showPasteNote(u('pasteEmpty'), false); return; }
      applyIngredients(t);
    }, function () {
      showPasteNote(u('pasteReadBlocked'), false);
      $('#ingText').focus();
    });
  }

  function applyIngredients(text) {
    state.ing = text;
    $('#ingText').value = text;
    hideGoogleNote(); hideGoogleFallback();
    renderDetect();
    renderResult();
    var n = parseIngredients(text).list.length;
    showPasteNote(n ? u('pasteFound', { n: n }) : u('pasteNone'), n > 0);
    var res = $('#calcResult');
    if (res && res.getBoundingClientRect().top > window.innerHeight * 0.9) {
      res.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function showPasteNote(msg, ok) {
    var el = $('#pasteNote');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    el.classList.toggle('ok', !!ok);
  }

  function flashAdv(msg) {
    var el = $('#advFlash');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(flashAdv._t);
    flashAdv._t = setTimeout(function () { el.hidden = true; }, 6000);
  }

  function clearIngredientsForNewPick() {
    if (!state.ing || !state.form) return;
    state.ing = '';
    var t = $('#ingText');
    if (t) t.value = '';
    var pn = $('#pasteNote');
    if (pn) pn.hidden = true;
    renderDetect();
    flashAdv(u('changedProduct'));
  }

  function setDrawer(open) {
    var panel = $('#formPanel'), btn = $('#formToggle'), wrap = $('#formDrawer');
    if (!panel || !btn) return;
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (wrap) wrap.classList.toggle('open', open);
  }

  function renderDetect() {
    var box = $('#detect');
    if (!box) return;
    var found = parseIngredients(state.ing);
    var shown = found.list.filter(function (it) { return it.key !== 'water'; });
    if (!shown.length) { box.innerHTML = ''; box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = '<div class="detect-head">' + u('detectHead') + ' <span>' + u('detectSub') + '</span></div>' +
      '<div class="chips">' + shown.map(function (it) {
        var warn = ['ethanol', 'acetone', 'essential', 'vitc', 'retinol', 'acid'].indexOf(it.key) >= 0;
        var word = it.word.length > 14 ? it.word.slice(0, 14) + '…' : it.word;
        return '<span class="chip' + (warn ? ' warn' : '') + ' ">' + esc(word) + ' <i>' + it.posLabel + '</i></span>';
      }).join('') + '</div>' +
      '<div class="detect-note">' + u('detectNote') + '</div>';
  }

  function renderAll() {
    renderFormGrid();
    renderMatGrid();
    renderResult();
    renderDetect();
  }

  function resetAll() {
    state.form = null; state.product = null; state.mat = null;
    state.volume = 50; state.period = 'long'; state.travel = false; state.ing = '';
    $('#prodSearch').value = '';
    $('#searchClear').style.visibility = 'hidden';
    $('#selectedProd').hidden = true;
    $('#searchResults').hidden = true;
    $('#ingText').value = '';
    $('#volInput').value = '50';
    var pn = $('#pasteNote'); if (pn) pn.hidden = true;
    var fl = $('#advFlash'); if (fl) fl.hidden = true;
    hideGoogleNote(); hideGoogleFallback();
    var fd = $('#formDrawer'); if (fd) fd.hidden = false;
    setDrawer(false);
    $$('#periodSeg button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-v') === 'long'); });
    $$('#travelSeg button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-v') === 'no'); });
    updateIngLinks();
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------------- 초기화 ---------------- */
  document.addEventListener('DOMContentLoaded', function () {
    var hint = $('#srchHint');
    if (hint) {
      var n = visibleProducts().length;
      hint.textContent = IS_EN
        ? (n + ' products · English or Korean name · spaces do not matter')
        : ('인기 제품 ' + n + '종 · 한글·영문 모두 OK · 띄어쓰기 몰라도 돼요');
    }
    renderAll();
    updateIngLinks();

    var input = $('#prodSearch');
    var timer = null;
    input.addEventListener('input', function () {
      clearTimeout(timer);
      var v = input.value;
      $('#searchClear').style.visibility = v ? 'visible' : 'hidden';
      updateIngLinks();
      timer = setTimeout(function () { renderSearch(v.trim()); }, 120);
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { $('#searchResults').hidden = true; }
      if (e.key === 'Enter') {
        var first = $('#searchResults .sr-item');
        if (first) { e.preventDefault(); first.click(); }
      }
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.search-hero')) $('#searchResults').hidden = true;
      if (e.target.closest('[data-open-form]')) { setDrawer(true); var p = $('#formPanel'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      var g = e.target.closest('[data-google-ing]');
      if (g) {
        openGoogleIngredients(g.getAttribute('data-google-ing'));
        $('#searchResults').hidden = true;
      }
    });
    $('#searchClear').addEventListener('click', function () {
      input.value = '';
      $('#searchClear').style.visibility = 'hidden';
      $('#searchResults').hidden = true;
      updateIngLinks();
      input.focus();
    });
    $('#searchClear').style.visibility = 'hidden';

    $('#formToggle').addEventListener('click', function () {
      setDrawer($('#formPanel').hidden);
    });

    var ingTimer = null;
    $('#ingText').addEventListener('input', function (e) {
      state.ing = e.target.value;
      clearTimeout(ingTimer);
      ingTimer = setTimeout(function () { renderDetect(); renderResult(); }, 220);
    });
    $('#volInput').addEventListener('input', function (e) {
      var v = parseInt(e.target.value, 10);
      state.volume = (isNaN(v) || v < 1) ? 1 : Math.min(v, 1000);
      renderResult();
    });
    $$('#periodSeg button').forEach(function (b) {
      b.addEventListener('click', function () {
        state.period = b.getAttribute('data-v');
        $$('#periodSeg button').forEach(function (x) { x.classList.toggle('on', x === b); });
        renderResult();
      });
    });
    $$('#travelSeg button').forEach(function (b) {
      b.addEventListener('click', function () {
        state.travel = b.getAttribute('data-v') === 'yes';
        $$('#travelSeg button').forEach(function (x) { x.classList.toggle('on', x === b); });
        renderResult();
      });
    });

    $('#pasteBtn').addEventListener('click', pasteFromClipboard);

    ['googleLinkTop', 'googleLinkIng'].forEach(function (id) {
      var g = $('#' + id);
      if (g) g.addEventListener('click', function () { openGoogleIngredients(''); });
    });

    var adv = $('#advBox');
    if (adv) adv.addEventListener('toggle', updateIngLinks);

    var gb = $('#guideBtn'), guide = $('#matGuide');
    if (gb && guide) {
      gb.addEventListener('click', function () {
        var open = guide.hidden;
        guide.hidden = !open;
        gb.setAttribute('aria-expanded', open ? 'true' : 'false');
        gb.textContent = open ? u('guideClose') : u('guideBtn');
      });
    }

    $('#resetBtn').addEventListener('click', resetAll);
  });
})();
