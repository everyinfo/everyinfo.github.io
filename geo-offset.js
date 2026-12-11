/*!
 * CalcLex (calclex.com) | Copyright (c) 2026 CalcLex. All rights reserved.
 * Proprietary source code. Unauthorized copying, scraping, redistribution, or AI-assisted reproduction is strictly prohibited.
 *
 * Offset-input geometry calculators.
 *   - pythagoras : labels around the right triangle (height a / base b / hypotenuse c)
 *   - trigratio  : angle A / opposite a / adjacent b / hypotenuse c
 * Any two filled boxes solve the rest. Only used by
 * /calculators/{pythagoras,trigratio}.html and their /en/ twins.
 */
(function () {
  'use strict';

  var LANG = (document.documentElement.lang || 'ko').toLowerCase().indexOf('ko') === 0 ? 'ko' : 'en';

  var T = LANG === 'ko' ? {
    pythTitle: '알고 있는 값 2곳을 그림 위 칸에 바로 입력하세요',
    pythSub: '2칸만 채우면 나머지 1칸은 자동으로 계산돼요',
    trigTitle: '각 A와 변 하나, 또는 변 두 개를 입력하세요',
    trigSub: '2칸만 채우면 나머지 2칸과 sin·cos·tan이 자동 계산돼요',
    known: '입력한 값',
    calc: '계산된 값',
    reset: '↻ 초기화',
    share: '🔗 결과 공유하기',
    copied: '공유 링크를 복사했어요',
    steps: '풀이',
    ePos: '0보다 큰 숫자를 입력해 주세요.',
    eTwo: '값 2개를 입력하면 나머지가 계산돼요.',
    ePythHyp: '빗변 c는 가장 긴 변이에요. 높이 a, 밑변 b보다 커야 계산할 수 있어요.',
    eA: '각 A는 0°보다 크고 90°보다 작아야 해요.',
    eCA: '빗변 c는 대변 a보다 길어야 해요.',
    eCB: '빗변 c는 인접변 b보다 길어야 해요.',
    lblSin: 'sin A (대변/빗변)',
    lblCos: 'cos A (인접변/빗변)',
    lblTan: 'tan A (대변/인접변)',
    lblB: '∠B (90° − A)',
    lblC: '∠C (직각)'
  } : {
    pythTitle: 'Enter any two known values on the diagram',
    pythSub: 'Fill two boxes and the third side is calculated for you',
    trigTitle: 'Enter angle A plus one side, or any two sides',
    trigSub: 'Fill two boxes and the other two sides plus sin·cos·tan follow',
    known: 'Your input',
    calc: 'Calculated',
    reset: '↻ Reset',
    share: '🔗 Share result',
    copied: 'Share link copied',
    steps: 'Working',
    ePos: 'Please enter numbers greater than 0.',
    eTwo: 'Enter two values to see the calculation.',
    ePythHyp: 'The hypotenuse c must be the longest side — longer than height a and base b.',
    eA: 'Angle A must be greater than 0° and less than 90°.',
    eCA: 'The hypotenuse c must be longer than opposite side a.',
    eCB: 'The hypotenuse c must be longer than adjacent side b.',
    lblSin: 'sin A (opposite/hypotenuse)',
    lblCos: 'cos A (adjacent/hypotenuse)',
    lblTan: 'tan A (opposite/adjacent)',
    lblB: '∠B (90° − A)',
    lblC: '∠C (right angle)'
  };

  var SPECS = {
    pythagoras: {
      keys: ['a', 'b', 'c'],
      order: ['c', 'a', 'b'],
      labels: LANG === 'ko'
        ? { a: '높이 a', b: '밑변 b', c: '빗변 c' }
        : { a: 'Height a', b: 'Base b', c: 'Hypotenuse c' },
      ph: { a: '3', b: '4', c: '?' },
      param: { a: 'pa', b: 'pb', c: 'pc' },
      title: T.pythTitle,
      sub: T.pythSub,
      stage: 'geo-pyth'
    },
    trigratio: {
      keys: ['A', 'a', 'b', 'c'],
      order: ['c', 'a', 'A', 'b'],
      labels: LANG === 'ko'
        ? { A: '각 A (°)', a: '대변 a', b: '인접변 b', c: '빗변 c' }
        : { A: 'Angle A (°)', a: 'Opposite a', b: 'Adjacent b', c: 'Hypotenuse c' },
      ph: { A: '30', a: '?', b: '?', c: '10' },
      param: { A: 'gA', a: 'ga', b: 'gb', c: 'gc' },
      title: T.trigTitle,
      sub: T.trigSub,
      stage: 'geo-trig'
    }
  };

  /* ---------- helpers ---------- */

  function fmt(n, d) {
    if (typeof n !== 'number' || !isFinite(n)) return '';
    var s = n.toFixed(d == null ? 2 : d);
    return s.replace(/\.(\d*?)0+$/, '.$1').replace(/\.$/, '');
  }

  function num(v) {
    if (v == null) return NaN;
    var s = String(v).replace(/,/g, '').trim();
    if (!s) return NaN;
    var n = parseFloat(s);
    return isFinite(n) ? n : NaN;
  }

  function rad(deg) { return deg * Math.PI / 180; }
  function deg(r) { return r * 180 / Math.PI; }

  function figSvg(angle) {
    var ang = (angle > 2 && angle < 88) ? angle : 30;
    var baseL = 16, baseR = 204, baseY = 132, maxH = 106;
    var h = Math.max(26, Math.min(maxH, (baseR - baseL) * Math.tan(rad(ang))));
    var topY = baseY - h;
    var arcR = 24;
    var ax = (baseL + arcR * Math.cos(rad(ang))).toFixed(1);
    var ay = (baseY - arcR * Math.sin(rad(ang))).toFixed(1);
    var cMidX = (baseL + baseR) / 2 - 14;
    var cMidY = (baseY + topY) / 2 - 6;
    var s = '<svg viewBox="0 0 232 158" role="img" aria-label="right triangle">';
    s += '<polygon points="' + baseL + ',' + baseY + ' ' + baseR + ',' + baseY + ' ' + baseR + ',' + topY.toFixed(1) + '" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5"/>';
    s += '<rect x="' + (baseR - 10) + '" y="' + (baseY - 10) + '" width="10" height="10" fill="none" stroke="#94A3B8" stroke-width="1.2"/>';
    s += '<line x1="' + baseL + '" y1="' + baseY + '" x2="' + baseR + '" y2="' + baseY + '" stroke="#6B7280" stroke-width="4" stroke-linecap="round"/>';
    s += '<line x1="' + baseR + '" y1="' + baseY + '" x2="' + baseR + '" y2="' + topY.toFixed(1) + '" stroke="#1E3A6D" stroke-width="4" stroke-linecap="round"/>';
    s += '<line x1="' + baseL + '" y1="' + baseY + '" x2="' + baseR + '" y2="' + topY.toFixed(1) + '" stroke="#64748B" stroke-width="3.5" stroke-dasharray="8 5" stroke-linecap="round"/>';
    s += '<text x="' + (baseL + (baseR - baseL) / 2) + '" y="151" text-anchor="middle" font-size="12" font-weight="800" fill="#6B7280">b</text>';
    s += '<text x="211" y="' + (baseY - h / 2 + 4).toFixed(1) + '" font-size="12" font-weight="800" fill="#1E3A6D">a</text>';
    s += '<text x="' + cMidX.toFixed(1) + '" y="' + cMidY.toFixed(1) + '" text-anchor="end" font-size="12" font-weight="800" fill="#64748B">c</text>';
    s += '<path d="M ' + (baseL + arcR) + ' ' + baseY + ' A ' + arcR + ' ' + arcR + ' 0 0 0 ' + ax + ' ' + ay + '" fill="none" stroke="#A8862F" stroke-width="2"/>';
    s += '<text x="' + (baseL + 32) + '" y="' + (baseY - 7) + '" font-size="10.5" font-weight="800" fill="#A8862F">A</text>';
    return s + '</svg>';
  }

  function panelHtml(spec) {
    var chips = spec.order.map(function (k) {
      var unit = k === 'A' ? '<span class="geo-unit">°</span>' : '';
      return '<label class="geo-chip" data-k="' + k + '">' +
        '<span class="geo-chip-lab">' + spec.labels[k] + '</span>' +
        '<span class="geo-chip-in"><input type="text" inputmode="decimal" autocomplete="off" ' +
        'data-k="' + k + '" placeholder="' + spec.ph[k] + '" aria-label="' + spec.labels[k] + '">' + unit + '</span>' +
        '</label>';
    }).join('');
    return '<div class="geo-head"><div class="geo-title">' + spec.title + '</div>' +
      '<div class="geo-sub">' + spec.sub + '</div></div>' +
      '<div class="geo-stage ' + spec.stage + '">' + chips +
      '<div class="geo-fig">' + figSvg(30) + '</div></div>' +
      '<div class="geo-legend"><span class="geo-dot known"></span>' + T.known +
      '<span class="geo-dot calc"></span>' + T.calc + '</div>' +
      '<p class="geo-msg" role="alert"></p>' +
      '<div class="geo-actions"><button type="button" class="ctool" data-geo="reset">' + T.reset + '</button></div>';
  }

  /* ---------- result markup ---------- */

  function toolbar() {
    return '<div class="calc-toolbar">' +
      '<button type="button" class="ctool" data-geo="reset">' + T.reset + '</button>' +
      '<button type="button" class="ctool primary" data-geo="share">' + T.share + '</button>' +
      '</div>';
  }

  function rows(items) {
    return items.map(function (it) {
      return '<div class="rs-row"><span class="k">' + it[0] + '</span><span class="v">' + it[1] + '</span></div>';
    }).join('');
  }

  function steps(list) {
    return '<div class="el-steps"><div class="el-steps-t">' + T.steps + '</div>' +
      list.map(function (t, i) {
        return '<div class="el-step"><span class="n">' + (i + 1) + '</span><div class="t">' + t + '</div></div>';
      }).join('') + '</div>';
  }

  function pythResultHtml(spec, v, target) {
    var lab = spec.labels;
    var a2 = v.a * v.a, b2 = v.b * v.b, c2 = v.c * v.c;
    var st;
    if (target === 'c') {
      st = ['a² + b² = ' + fmt(v.a) + '² + ' + fmt(v.b) + '² = ' + fmt(a2) + ' + ' + fmt(b2) + ' = ' + fmt(a2 + b2),
        'c = √' + fmt(a2 + b2) + ' = <b>' + fmt(v.c) + '</b>'];
    } else if (target === 'b') {
      st = ['c² − a² = ' + fmt(v.c) + '² − ' + fmt(v.a) + '² = ' + fmt(c2) + ' − ' + fmt(a2) + ' = ' + fmt(c2 - a2),
        'b = √' + fmt(c2 - a2) + ' = <b>' + fmt(v.b) + '</b>'];
    } else {
      st = ['c² − b² = ' + fmt(v.c) + '² − ' + fmt(v.b) + '² = ' + fmt(c2) + ' − ' + fmt(b2) + ' = ' + fmt(c2 - b2),
        'a = √' + fmt(c2 - b2) + ' = <b>' + fmt(v.a) + '</b>'];
    }
    return '<div class="rs-hero"><div class="cap">' + lab[target] + '</div>' +
      '<div class="big">' + fmt(v[target]) + '</div>' +
      '<div class="sub">a² + b² = c²</div></div>' +
      '<div class="eng-formula">a² + b² = c²</div>' +
      steps(st) +
      rows([[lab.a, fmt(v.a)], [lab.b, fmt(v.b)], [lab.c, fmt(v.c)]]) +
      toolbar();
  }

  function trigResultHtml(spec, v, pair) {
    var lab = spec.labels;
    var s = Math.sin(rad(v.A)), co = Math.cos(rad(v.A)), ta = Math.tan(rad(v.A));
    var st = [];
    var hasA = pair.indexOf('A') >= 0;
    var f2 = function (n) { return fmt(n, 2); };
    var f4 = function (n) { return fmt(n, 4); };
    if (hasA && pair.indexOf('c') >= 0) {
      st = ['a = c × sin A = ' + f2(v.c) + ' × ' + f4(s) + ' = <b>' + f2(v.a) + '</b>',
        'b = c × cos A = ' + f2(v.c) + ' × ' + f4(co) + ' = <b>' + f2(v.b) + '</b>'];
    } else if (hasA && pair.indexOf('a') >= 0) {
      st = ['c = a ÷ sin A = ' + f2(v.a) + ' ÷ ' + f4(s) + ' = <b>' + f2(v.c) + '</b>',
        'b = a ÷ tan A = ' + f2(v.a) + ' ÷ ' + f4(ta) + ' = <b>' + f2(v.b) + '</b>'];
    } else if (hasA) {
      st = ['c = b ÷ cos A = ' + f2(v.b) + ' ÷ ' + f4(co) + ' = <b>' + f2(v.c) + '</b>',
        'a = b × tan A = ' + f2(v.b) + ' × ' + f4(ta) + ' = <b>' + f2(v.a) + '</b>'];
    } else if (pair.indexOf('c') < 0) {
      st = ['c = √(a² + b²) = √(' + f2(v.a * v.a) + ' + ' + f2(v.b * v.b) + ') = <b>' + f2(v.c) + '</b>',
        'A = arctan(a ÷ b) = arctan(' + f4(v.a / v.b) + ') = <b>' + f2(v.A) + '°</b>'];
    } else if (pair.indexOf('a') >= 0) {
      st = ['b = √(c² − a²) = √(' + f2(v.c * v.c) + ' − ' + f2(v.a * v.a) + ') = <b>' + f2(v.b) + '</b>',
        'A = arcsin(a ÷ c) = arcsin(' + f4(v.a / v.c) + ') = <b>' + f2(v.A) + '°</b>'];
    } else {
      st = ['a = √(c² − b²) = √(' + f2(v.c * v.c) + ' − ' + f2(v.b * v.b) + ') = <b>' + f2(v.a) + '</b>',
        'A = arccos(b ÷ c) = arccos(' + f4(v.b / v.c) + ') = <b>' + f2(v.A) + '°</b>'];
    }
    return '<div class="rs-hero"><div class="cap">∠A = ' + f2(v.A) + '°</div>' +
      '<div class="big">sin A = ' + f4(s) + '</div>' +
      '<div class="sub">a=' + f2(v.a) + ', b=' + f2(v.b) + ', c=' + f2(v.c) + '</div></div>' +
      '<div class="eng-formula">sin A = a / c &nbsp;·&nbsp; cos A = b / c &nbsp;·&nbsp; tan A = a / b</div>' +
      steps(st) +
      rows([
        [T.lblSin, f4(s)], [T.lblCos, f4(co)], [T.lblTan, f4(ta)],
        [lab.a, f2(v.a)], [lab.b, f2(v.b)], [lab.c, f2(v.c)],
        ['∠A', f2(v.A) + '°'], [T.lblB, f2(90 - v.A) + '°'], [T.lblC, '90°']
      ]) +
      toolbar();
  }

  /* ---------- solving ---------- */

  function solvePyth(pair, v, spec) {
    var out = { a: v.a, b: v.b, c: v.c };
    if (pair.indexOf('c') < 0) {
      out.c = Math.sqrt(v.a * v.a + v.b * v.b);
    } else if (pair.indexOf('a') < 0) {
      if (v.c <= v.b) return { err: T.ePythHyp };
      out.a = Math.sqrt(v.c * v.c - v.b * v.b);
    } else {
      if (v.c <= v.a) return { err: T.ePythHyp };
      out.b = Math.sqrt(v.c * v.c - v.a * v.a);
    }
    return { v: out };
  }

  function solveTrig(pair, v) {
    var out = { A: v.A, a: v.a, b: v.b, c: v.c };
    var hasA = pair.indexOf('A') >= 0;
    if (hasA && !(v.A > 0 && v.A < 90)) return { err: T.eA };
    if (hasA && pair.indexOf('c') >= 0) {
      var s = Math.sin(rad(v.A)), co = Math.cos(rad(v.A));
      out.a = v.c * s;
      out.b = v.c * co;
    } else if (hasA && pair.indexOf('a') >= 0) {
      var s2 = Math.sin(rad(v.A)), t2 = Math.tan(rad(v.A));
      out.c = v.a / s2;
      out.b = v.a / t2;
    } else if (hasA) {
      var co3 = Math.cos(rad(v.A)), t3 = Math.tan(rad(v.A));
      out.c = v.b / co3;
      out.a = v.b * t3;
    } else if (pair.indexOf('c') < 0) {
      out.c = Math.sqrt(v.a * v.a + v.b * v.b);
      out.A = deg(Math.atan2(v.a, v.b));
    } else if (pair.indexOf('a') >= 0) {
      if (v.c <= v.a) return { err: T.eCA };
      out.b = Math.sqrt(v.c * v.c - v.a * v.a);
      out.A = deg(Math.asin(v.a / v.c));
    } else {
      if (v.c <= v.b) return { err: T.eCB };
      out.a = Math.sqrt(v.c * v.c - v.b * v.b);
      out.A = deg(Math.acos(v.b / v.c));
    }
    return { v: out };
  }

  /* ---------- wiring ---------- */

  function init(kind) {
    var spec = SPECS[kind];
    if (!spec) return;
    var body = document.getElementById('calcBody');
    var res = document.getElementById('calcResult');
    if (!body || !res) return;

    var st = { v: {}, edited: [], solved: '' };
    var inp = {};
    var chip = {};

    if (kind === 'pythagoras') body.innerHTML = '';
    var panel = document.createElement('div');
    panel.className = 'geo-panel';
    panel.innerHTML = panelHtml(spec);
    body.appendChild(panel);

    var msg = panel.querySelector('.geo-msg');
    var fig = panel.querySelector('.geo-fig');

    spec.keys.forEach(function (k) {
      var el = panel.querySelector('input[data-k="' + k + '"]');
      inp[k] = el;
      chip[k] = panel.querySelector('.geo-chip[data-k="' + k + '"]');
      el.addEventListener('input', function () { edit(k); });
    });

    function showMsg(t) { msg.textContent = t; msg.classList.add('show'); }
    function hideMsg() { msg.textContent = ''; msg.classList.remove('show'); }

    function hideResult() {
      res.innerHTML = '';
      res.style.display = 'none';
      st.solved = '';
    }

    function showResult(html) {
      st.solved = html;
      res.innerHTML = html;
      res.style.display = 'block';
    }

    function clearComputed() {
      spec.keys.forEach(function (k) {
        if (st.edited.indexOf(k) < 0) {
          st.v[k] = '';
          inp[k].value = '';
          chip[k].classList.remove('calc');
        }
      });
    }

    function recompute() {
      hideMsg();
      var keys = spec.keys.filter(function (k) {
        return st.edited.indexOf(k) >= 0 && !isNaN(num(st.v[k]));
      });
      if (keys.length < 2) {
        clearComputed();
        hideResult();
        if (keys.length === 1) showMsg(T.eTwo);
        return;
      }
      var pair = keys.slice(-2);
      var target = spec.keys.filter(function (k) { return pair.indexOf(k) < 0; });
      var src = {};
      for (var i = 0; i < pair.length; i++) {
        src[pair[i]] = num(st.v[pair[i]]);
        if (!(src[pair[i]] > 0)) {
          clearComputed();
          hideResult();
          showMsg(T.ePos);
          return;
        }
      }
      var out = kind === 'pythagoras' ? solvePyth(pair, src, spec) : solveTrig(pair, src);
      if (out.err) {
        clearComputed();
        hideResult();
        showMsg(out.err);
        return;
      }
      target.forEach(function (k) {
        var idx = st.edited.indexOf(k);
        if (idx >= 0) st.edited.splice(idx, 1);
      });
      clearComputed();
      target.forEach(function (k) {
        var d = (k === 'A') ? 2 : 2;
        var txt = fmt(out.v[k], d);
        st.v[k] = txt;
        inp[k].value = txt;
        chip[k].classList.add('calc');
      });
      fig.innerHTML = figSvg(kind === 'trigratio' ? out.v.A : 30);
      showResult(kind === 'pythagoras'
        ? pythResultHtml(spec, out.v, target[0])
        : trigResultHtml(spec, out.v, pair));
    }

    function edit(k) {
      var raw = inp[k].value;
      st.v[k] = raw;
      var idx = st.edited.indexOf(k);
      if (idx >= 0) st.edited.splice(idx, 1);
      chip[k].classList.remove('calc');
      if (String(raw).trim() !== '') st.edited.push(k);
      recompute();
    }

    function reset() {
      spec.keys.forEach(function (k) {
        st.v[k] = '';
        inp[k].value = '';
        chip[k].classList.remove('calc');
      });
      st.edited = [];
      hideMsg();
      hideResult();
      if (history.replaceState) history.replaceState(null, '', location.pathname);
    }

    function share() {
      var q = spec.keys.filter(function (k) {
        return st.edited.indexOf(k) >= 0 && st.v[k] !== '';
      }).map(function (k) {
        return spec.param[k] + '=' + encodeURIComponent(st.v[k]);
      }).join('&');
      var url = location.origin + location.pathname + (q ? '?' + q : '');
      if (navigator.share) {
        navigator.share({ title: document.title, url: url })['catch'](function () {});
        return;
      }
      var done = function () {
        var b = res.querySelector('[data-geo="share"]');
        if (!b) return;
        var old = b.textContent;
        b.textContent = T.copied;
        setTimeout(function () { b.textContent = old; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done, done);
        return;
      }
      var ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      done();
    }

    res.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== res) {
        if (t.getAttribute && t.getAttribute('data-geo')) {
          var a = t.getAttribute('data-geo');
          if (a === 'reset') reset();
          else if (a === 'share') share();
          return;
        }
        t = t.parentNode;
      }
    });
    panel.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== panel) {
        if (t.getAttribute && t.getAttribute('data-geo') === 'reset') { reset(); return; }
        t = t.parentNode;
      }
    });

    /* restore a shared link */
    try {
      var sp = new URLSearchParams(location.search);
      spec.keys.forEach(function (k) {
        var v = sp.get(spec.param[k]);
        if (v !== null && !isNaN(num(v)) && num(v) > 0) {
          st.v[k] = v;
          inp[k].value = v;
          st.edited.push(k);
        }
      });
    } catch (e) {}
    if (st.edited.length >= 2) recompute();

    /* trigonometry page keeps the native 라디안·주기·그래프 mode */
    if (kind === 'trigratio') {
      var syncMode = function () {
        var func = !!document.getElementById('tfVal');
        document.body.classList.toggle('geo-ratio', !func);
        document.body.classList.toggle('geo-func', func);
        if (func) {
          res.style.display = 'none';
        } else if (st.solved) {
          res.innerHTML = st.solved;
          res.style.display = 'block';
        } else {
          res.style.display = 'none';
        }
      };
      syncMode();
      var mo = new MutationObserver(function () { setTimeout(syncMode, 0); });
      mo.observe(body, { childList: true, subtree: true });
    }
  }

  window.initGeoCalc = init;
})();
