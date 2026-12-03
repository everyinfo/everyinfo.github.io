/*!
 * CalcLex (calclex.com) | 화장품 소분 용기 적합성 계산기 — 핵심 증상 화인(픽토그램)
 * 물류 취급주의 마크처럼 정사각형 박스 안에 단색 라인 그림만 넣고,
 * 박스 아래에 짧은 요약 문구를 붙입니다. 박스 안에는 글자를 넣지 않습니다.
 * cosmetic-data.js 뒤, cosmetic.js 앞에서 불러옵니다.
 */
(function () {
  'use strict';

  var IS_EN = (window.COSMETIC_LOCALE === 'en');

  /* ---------------- 증상 순서 ---------------- */
  var ORDER = ['crack', 'melt', 'cloud', 'seep', 'scent', 'light', 'deform', 'rust', 'stick'];

  /* ---------------- 요약 문구 (박스 아래) ---------------- */
  var LABEL = {
    ko: {
      crack: '균열·금감',
      melt: '녹음·끈적임',
      cloud: '백화·탁해짐',
      seep: '스며나옴·미끈',
      scent: '향 날아감',
      light: '빛 변질·산화',
      deform: '열 변형·휘어짐',
      rust: '금속 펌프 부식',
      stick: '스틱 제형 분리'
    },
    en: {
      crack: 'Cracking',
      melt: 'Melting / Tacky',
      cloud: 'Clouding / Haze',
      seep: 'Oil Seepage',
      scent: 'Scent Loss',
      light: 'UV Oxidation',
      deform: 'Heat Warping',
      rust: 'Metal Pump Rust',
      stick: 'Wax Separation'
    }
  };

  /* ---------------- 그림 (24×24 · 단색 라인 · stroke 2) ---------------- */
  var ICON = {
    /* 용기 벽에 금이 간 모양 */
    crack: '<path d="M8.6 3.4h6.8v1.7H8.6z"/>' +
      '<path d="M9.5 5.1v3.4h5V5.1"/>' +
      '<path d="M7.8 8.5h8.4v10.8a2 2 0 0 1-2 2H9.8a2 2 0 0 1-2-2z"/>' +
      '<path d="M12.5 10.9l-2.4 3.4h3.3l-2.3 3.5"/>',

    /* 아래로 축 처지고 한 방울 흘러내리는 용기 */
    melt: '<path d="M8.6 3.4h6.8v1.7H8.6z"/>' +
      '<path d="M9.5 5.1v3.4h5V5.1"/>' +
      '<path d="M7.8 8.5h8.4v6.4c0 2.8-1.8 4.9-4.2 4.9s-4.2-2.1-4.2-4.9z"/>' +
      '<path d="M18.6 13.4c0 0 1.6 2 1.6 3.1a1.6 1.6 0 0 1-3.2 0c0-1.1 1.6-3.1 1.6-3.1z"/>' +
      '<path d="M5.2 20.8h3.2"/>',

    /* 안쪽이 뿌옇게 흐려진 용기 */
    cloud: '<path d="M7.6 4.2h8.8v2.2H7.6z"/>' +
      '<path d="M8.4 6.4h7.2v11.2a2 2 0 0 1-2 2h-3.2a2 2 0 0 1-2-2z"/>' +
      '<path d="M9.6 10.4c.7-.8 1.4-.8 2.1 0s1.4.8 2.1 0"/>' +
      '<path d="M9.6 13.2c.7-.8 1.4-.8 2.1 0s1.4.8 2.1 0"/>' +
      '<path d="M9.6 16c.7-.8 1.4-.8 2.1 0s1.4.8 2.1 0"/>',

    /* 벽을 뚫고 내용물이 배어 나와 맺힌 모양 */
    seep: '<path d="M8.2 3.6v16.8"/>' +
      '<path d="M3.6 7.6h3.2"/>' +
      '<path d="M3.6 12h3.2"/>' +
      '<path d="M3.6 16.4h3.2"/>' +
      '<circle cx="11.2" cy="10.2" r=".7" fill="currentColor" stroke="none"/>' +
      '<circle cx="13" cy="12.4" r=".7" fill="currentColor" stroke="none"/>' +
      '<circle cx="14.6" cy="14.4" r=".7" fill="currentColor" stroke="none"/>' +
      '<path d="M17.8 12.4c0 0 2.2 2.7 2.2 4a2.2 2.2 0 0 1-4.4 0c0-1.3 2.2-4 2.2-4z"/>',

    /* 향이 용기 밖으로 빠져나가는 모양 */
    scent: '<path d="M5.6 12.6h7.2v6.6a1.5 1.5 0 0 1-1.5 1.5H7.1a1.5 1.5 0 0 1-1.5-1.5z"/>' +
      '<path d="M8 12.6c-1.6-1.4-1.6-3.4 0-4.8s1.6-3.4 0-4.8"/>' +
      '<path d="M12.4 12.6c-1.6-1.4-1.6-3.4 0-4.8s1.6-3.4 0-4.8" transform="translate(-1.6 0)"/>' +
      '<circle cx="16.8" cy="6.6" r=".8" fill="currentColor" stroke="none"/>' +
      '<circle cx="16.2" cy="10.2" r=".8" fill="currentColor" stroke="none"/>',

    /* 햇빛 아래 놓인 용기 */
    light: '<circle cx="16.4" cy="6.8" r="2.5"/>' +
      '<path d="M16.4 1.6v1.3M16.4 10.7v1.3M21.6 6.8h-1.3M12.6 6.8h-1.3M20.1 3.1l-.9.9M13.6 9.6l-.9.9M20.1 10.5l-.9-.9M13.6 4l-.9-.9"/>' +
      '<path d="M4.2 13.4h6.6v1.8H4.2z"/>' +
      '<path d="M4.9 15.2h5.2v4.4a1.5 1.5 0 0 1-1.5 1.5H6.4a1.5 1.5 0 0 1-1.5-1.5z"/>',

    /* 열에 눌어 휘어 버린 용기 */
    deform: '<path d="M9.2 3.6h5.6v1.6H9.2z"/>' +
      '<path d="M9.9 5.2v3.2h4.2V5.2"/>' +
      '<path d="M8.4 8.4h7.2l-.7 7.2c-.3 2.1-1.4 3.4-2.9 3.4s-2.6-1.3-2.9-3.4z"/>' +
      '<path d="M4.6 20.4c.9-1.1 1.8-1.1 2.7 0"/>' +
      '<path d="M11.2 21c.9-1.1 1.8-1.1 2.7 0"/>' +
      '<path d="M17.4 19.8c.9-1.1 1.8-1.1 2.7 0"/>',

    /* 펌프 머리 속 금속 부품이 상한 모양 */
    rust: '<path d="M8 12.2h8v6.2a1.6 1.6 0 0 1-1.6 1.6H9.6A1.6 1.6 0 0 1 8 18.4z"/>' +
      '<path d="M10 12.2V9.4h4v2.8"/>' +
      '<path d="M11 9.4V6.2h2v3.2"/>' +
      '<path d="M13 6.2h3.6v2.2H13"/>' +
      '<circle cx="10.3" cy="15.2" r=".75" fill="currentColor" stroke="none"/>' +
      '<circle cx="12.7" cy="17.2" r=".75" fill="currentColor" stroke="none"/>' +
      '<circle cx="14.5" cy="14.4" r=".75" fill="currentColor" stroke="none"/>',

    /* 끊어져 제형이 갈라진 스틱 */
    stick: '<path d="M8.8 13.6h6.4v5.2a1.4 1.4 0 0 1-1.4 1.4h-3.6a1.4 1.4 0 0 1-1.4-1.4z"/>' +
      '<path d="M10.2 13.6v-2.4"/>' +
      '<path d="M13.8 13.6v-2.4"/>' +
      '<path d="M10.2 11.2l.9.6.9-.6.9.6.9-.6"/>' +
      '<path d="M11 9.2l1.6-4.6c.2-.6.9-.9 1.5-.7.6.2.9.9.7 1.5l-1.6 4.6"/>'
  };

  /* ---------------- 판정 → 증상 매핑 ----------------
   * key: HAZARDS 키('light' 포함) / 값: 재질별 증상, '*'는 기본값
   * 실제 cosmetic-data.js의 attack 설명(왜·어떻게)을 기준으로 고른 매핑입니다.
   */
  var MAP = {
    ethanolHigh: {
      '*': ['crack'],
      pet: ['cloud'],
      petg: ['cloud'],
      hdpe: ['scent'],
      ldpe: ['melt'],
      silicone: ['scent']
    },
    ethanolMid: {
      '*': ['cloud'],
      ldpe: ['seep'],
      silicone: ['scent']
    },
    oilHigh: {
      '*': ['seep'],
      pet: ['scent', 'cloud'],
      ps: ['melt', 'crack'],
      acrylic: ['crack'],
      petg: ['crack', 'seep'],
      hdpe: ['seep'],
      ldpe: ['seep'],
      silicone: ['seep']
    },
    oilMid: {
      '*': ['seep'],
      pet: ['scent'],
      ps: ['crack'],
      silicone: ['seep']
    },
    essential: {
      '*': ['crack'],
      acrylic: ['cloud'],
      petg: ['cloud'],
      hdpe: ['scent'],
      ldpe: ['scent'],
      silicone: ['scent']
    },
    acetone: {
      '*': ['melt'],
      ldpe: ['cloud'],
      silicone: ['melt']
    },
    surfactant: { '*': ['crack'] },
    heat: { '*': ['deform'] },
    light: { '*': ['light'] }
  };

  function idsFor(key, mat) {
    var m = MAP[key];
    if (!m) return [];
    return m[mat] || m['*'] || [];
  }

  /* opt = { subs:[judge 결과], level, heat:bool, acid:bool, stick:bool } */
  function symptoms(opt) {
    var o = opt || {};
    var best = {};
    function add(id, rating) {
      if (!best[id] || rating > best[id]) best[id] = rating;
    }
    (o.subs || []).forEach(function (s) {
      (s.reasons || []).forEach(function (r) {
        idsFor(r.key, s.mat).forEach(function (id) {
          add(id, r.rating || 2);
        });
      });
    });
    if (o.heat) add('deform', 3);
    if (o.acid) add('rust', 3);
    if (o.stick) add('stick', 3);

    var green = o.level === 'green';
    var red = o.level === 'red';
    var out = [];
    ORDER.forEach(function (id) {
      if (!best[id]) return;
      /* 판정이 적합이면 잠재 위험 화인은 숨기고, 따로 안내하는 주의(산성·스틱·뜨거운 충진)만 남깁니다. */
      var special = ((id === 'rust' && o.acid) || (id === 'stick' && o.stick) || (id === 'deform' && o.heat));
      if (green && !special) return;
      var danger = special ? false : (best[id] >= 4 || (best[id] >= 3 && red));
      out.push({ id: id, level: danger ? 'danger' : 'caution' });
    });
    return out;
  }

  function label(id) {
    var t = (IS_EN ? LABEL.en : LABEL.ko)[id];
    return t || id;
  }

  function svg(id) {
    if (!ICON[id]) return '';
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      ICON[id] + '</svg>';
  }

  /* 화인 스트립 HTML */
  function html(list) {
    if (!list || !list.length) return '';
    var items = list.map(function (s) {
      return '<div class="haz-item hz-' + s.level + '">' +
        '<div class="haz-box">' + svg(s.id) + '</div>' +
        '<div class="haz-lab">' + label(s.id) + '</div>' +
        '</div>';
    }).join('');
    var names = list.map(function (s) { return label(s.id); }).join(', ');
    return '<div class="haz-strip" role="group" aria-label="' +
      (IS_EN ? 'What can happen — ' : '쓰면 생길 수 있는 일 — ') + names + '">' + items + '</div>';
  }

  window.COSMETIC_PICTO = {
    order: ORDER, symptoms: symptoms, html: html, label: label, svg: svg, labels: LABEL
  };
})();
