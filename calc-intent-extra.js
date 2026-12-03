/*!
 * CalcLex (calclex.com) | 검색 의도 데이터 추가분 (화장품 소분 용기 적합성 계산기)
 * calc-intent-data.js(난독화 원본)는 그대로 두고, 이 파일에서 항목만 덧붙입니다.
 * calc-intent-data.js 다음, calc-intent.js 앞에서 로드해야 합니다.
 */
(function () {
  if (!window.CALC_INTENT) return;
  window.CALC_INTENT['cosmetic-container.html'] = {
    kw: [
      '화장품 소분', '소분 용기', '공병', '화장품 공병', '여행용 공병', '리필 용기',
      '화장품 용기 재질', 'PET 공병', 'PP 공병', '아크릴 공병', '유리 공병',
      '클렌징오일 소분', '토너 소분', '향수 소분', '선크림 소분', '레티놀 용기',
      '화장품 통에 담아도', 'cosmetic container', 'decant cosmetics', 'travel bottle',
      'skincare container material', 'is my bottle safe', 'resin code', 'PET bottle cosmetic'
    ],
    ko: {
      s: [
        '화장품 여행용 공병에 담아도 될까',
        '클렌징 오일 다이소 공병에 넣어도 돼',
        '토너 소분할 때 어떤 용기 써야 해',
        '향수 소분 용기 재질',
        '내 화장품이랑 공병 재질이 맞는지 보고 싶어'
      ],
      r: '제품과 공병 재질을 고르면 소분 적합성과 이유를 알려드려요'
    },
    en: {
      s: [
        'can I put my toner in a travel bottle',
        'is this bottle safe for cleansing oil',
        'what container material for my serum',
        'decanting sunscreen into a smaller bottle',
        'cosmetic container compatibility'
      ],
      r: 'Check whether a product can go into a given container resin'
    }
  };
})();
