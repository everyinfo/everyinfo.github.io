/*!
 * 피아노 톡톡 — 피치 검출 엔진
 * 실제 피아노(C3~C6) 대응: NSDF 자기상관 + 배음(하모닉) 보정
 * 민감도 3단계(낮음/보통/높음)에 따라 음량 문턱값·확실도 기준이 달라진다.
 */
(function (global) {
  'use strict';

  /* 민감도 프리셋 — gate: RMS 문턱값, clarity: NSDF 최고 봉우리 기준 */
  var SENS = [
    { id: 0, name: '낮음', desc: '시끄러운 곳에서', gate: 0.030, clarity: 0.62 },
    { id: 1, name: '보통', desc: '보통 방에서',     gate: 0.010, clarity: 0.50 },
    { id: 2, name: '높음', desc: '작은 소리도',     gate: 0.0035, clarity: 0.40 }
  ];

  var NOTE_KO = ['도', '도♯', '레', '레♯', '미', '파', '파♯', '솔', '솔♯', '라', '라♯', '시'];
  var NOTE_EN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  /* 흰건반(도레미파솔라시) → 배열 위치. 도=C(0), 레=D(2), … 시=B(11) */
  var NAT_IDX = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6 };
  var LANE_PC = [0, 2, 4, 5, 7, 9, 11, 0];   // 건반 0~7의 음이름(높은 도는 다시 C)

  var MIN_FREQ = 90;      // C3(130.8)보다 조금 아래까지
  var MAX_FREQ = 1350;    // C6(1046)보다 조금 위까지
  var MAX_CENTS = 55;     // 반음의 55% 이상 벗어나면 다른 음으로 본다

  /* 재사용 버퍼(프레임마다 새로 만들지 않는다) */
  var dsBuf = null;
  var nsdfBuf = null;

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function sensOf(idx) {
    var i = Math.round(Number(idx));
    return SENS[i] || SENS[1];
  }

  /* 특정 주파수의 진폭(Goertzel) — 배음 보정에 사용 */
  function magAt(x, n, sr, f) {
    if (f <= 0 || f >= sr * 0.48) return 0;
    var w = 2 * Math.PI * f / sr;
    var cw = 2 * Math.cos(w);
    var s0 = 0, s1 = 0, s2 = 0, i;
    for (i = 0; i < n; i++) {
      s0 = x[i] + cw * s1 - s2;
      s2 = s1;
      s1 = s0;
    }
    var re = s1 - s2 * Math.cos(w);
    var im = s2 * Math.sin(w);
    return Math.sqrt(re * re + im * im) / n;
  }

  /* 기본음 + 2·3배음 에너지 합 — 옥타브 오인 판단 */
  function series(x, n, sr, f) {
    return magAt(x, n, sr, f) + 0.5 * magAt(x, n, sr, f * 2) + 0.3 * magAt(x, n, sr, f * 3);
  }

  /**
   * 마이크 파형에서 음 하나를 찾는다.
   * @param {Float32Array} buf  getFloatTimeDomainData 값 (가장 최근 샘플이 뒤)
   * @param {number} sampleRate AudioContext.sampleRate
   * @param {number} sensIndex  0 낮음 / 1 보통 / 2 높음
   */
  function detect(buf, sampleRate, sensIndex) {
    var sens = sensOf(sensIndex);
    var out = {
      rms: 0, level: 0, gate: sens.gate, sens: sens,
      freq: 0, clarity: 0, midi: -1, pc: -1, octave: -1,
      ko: '', en: '', name: '', cents: 0, white: -1, inTune: false
    };

    var total = buf ? buf.length : 0;
    if (!total || !sampleRate) return out;

    /* 1) 음량 */
    var i, v, sum = 0;
    for (i = 0; i < total; i++) { v = buf[i]; sum += v * v; }
    var rms = Math.sqrt(sum / total);
    out.rms = rms;
    out.level = clamp(Math.sqrt(rms / 0.05), 0, 1);

    /* 문턱값보다 확실히 작으면 계산 생략 (레벨 미터는 위에서 갱신됨) */
    if (rms < sens.gate * 0.55) return out;

    /* 2) 2:1 다운샘플 → 계산량 절반, 피치 분해능은 유지 */
    var N = Math.min(2048, total) & ~1;
    var off = total - N;
    var n = N >> 1;
    if (!dsBuf || dsBuf.length < n) dsBuf = new Float32Array(n);
    var x = dsBuf;
    for (i = 0; i < n; i++) x[i] = (buf[off + 2 * i] + buf[off + 2 * i + 1]) * 0.5;

    var sr = sampleRate / 2;

    /* 3) NSDF(정규화 제곱차) — 겹치지 않게 지연 구간만 계산 */
    var minLag = Math.max(2, Math.floor(sr / MAX_FREQ));
    var maxLag = Math.min(n - 4, Math.ceil(sr / MIN_FREQ));
    if (maxLag <= minLag + 2) return out;
    if (!nsdfBuf || nsdfBuf.length < maxLag + 2) nsdfBuf = new Float32Array(maxLag + 2);
    var r = nsdfBuf;
    var lag, k, acf, norm, a, b, cnt;
    for (lag = minLag; lag <= maxLag; lag++) {
      acf = 0; norm = 0; cnt = n - lag;
      for (k = 0; k < cnt; k++) {
        a = x[k]; b = x[k + lag];
        acf += a * b; norm += a * a + b * b;
      }
      r[lag] = norm > 1e-12 ? (2 * acf) / norm : 0;
    }

    /* 4) 봉우리 고르기 — 가장 큰 봉우리의 87% 이상인 '첫' 봉우리 = 기본음 우선 */
    var maxv = -1;
    for (lag = minLag + 1; lag < maxLag; lag++) if (r[lag] > maxv) maxv = r[lag];
    if (maxv < sens.clarity) return out;

    var need = maxv * 0.87;
    var best = -1;
    for (lag = minLag + 1; lag < maxLag; lag++) {
      if (r[lag] >= r[lag - 1] && r[lag] >= r[lag + 1] && r[lag] >= need) { best = lag; break; }
    }
    if (best < 0) return out;

    /* 5) 포물선 보간으로 소수 지연 → 정밀 주파수 */
    var y0 = r[best - 1], y1 = r[best], y2 = r[best + 1];
    var den = y0 - 2 * y1 + y2;
    var delta = den !== 0 ? 0.5 * (y0 - y2) / den : 0;
    delta = clamp(delta, -0.5, 0.5);

    var freq = sr / (best + delta);
    if (!isFinite(freq) || freq < MIN_FREQ || freq > MAX_FREQ) return out;

    /* 6) 배음 보정 — 2배음만 크게 들려 한 옥타브 위로 튀는 경우 / 반대 경우 */
    var sF = series(x, n, sr, freq);
    var sHalf = freq / 2 >= MIN_FREQ ? series(x, n, sr, freq / 2) : 0;
    var sDouble = freq * 2 <= MAX_FREQ ? series(x, n, sr, freq * 2) : 0;
    if (sHalf > sF * 1.15) freq = freq / 2;
    else if (sDouble > sF * 1.9) freq = freq * 2;

    if (freq < MIN_FREQ || freq > MAX_FREQ) return out;

    /* 7) 음이름 · 센트 오차 */
    var exact = 69 + 12 * Math.log2(freq / 440);
    var midi = Math.round(exact);
    if (midi < 36 || midi > 96) return out;
    var noteFreq = 440 * Math.pow(2, (midi - 69) / 12);
    var cents = Math.round(1200 * Math.log2(freq / noteFreq));

    out.freq = freq;
    out.clarity = clamp(y1, 0, 1);
    out.midi = midi;
    out.pc = ((midi % 12) + 12) % 12;
    out.octave = Math.floor(midi / 12) - 1;
    out.ko = NOTE_KO[out.pc];
    out.en = NOTE_EN[out.pc] + out.octave;
    out.name = out.ko + ' (' + out.en + ')';
    out.cents = cents;
    out.white = Object.prototype.hasOwnProperty.call(NAT_IDX, out.pc) ? NAT_IDX[out.pc] : -1;
    out.inTune = Math.abs(cents) <= MAX_CENTS;
    return out;
  }

  /**
   * 인식된 음 → 연주 화면 건반 번호(0~7)
   * octaveFree=true면 어느 옥타브든 도~시를 자기 건반으로 보낸다.
   * false면 C4(도)~C5(높은 도)만 그대로 인정한다.
   */
  function laneFor(note, octaveFree) {
    if (!note || note.white < 0 || !note.inTune) return -1;
    if (octaveFree) return note.white;
    if (note.midi >= 60 && note.midi <= 72) return LANE_PC.indexOf(note.pc) >= 0 ? laneOfMidi(note.midi) : -1;
    return -1;
  }

  function laneOfMidi(midi) {
    if (midi === 60) return 0;
    if (midi === 62) return 1;
    if (midi === 64) return 2;
    if (midi === 65) return 3;
    if (midi === 67) return 4;
    if (midi === 69) return 5;
    if (midi === 71) return 6;
    if (midi === 72) return 7;
    return -1;
  }

  function pcOfLane(lane) {
    return LANE_PC[lane] === undefined ? -1 : LANE_PC[lane];
  }

  global.PianoPitch = {
    SENS: SENS,
    MAX_CENTS: MAX_CENTS,
    detect: detect,
    laneFor: laneFor,
    laneOfMidi: laneOfMidi,
    pcOfLane: pcOfLane,
    sensOf: sensOf
  };
})(typeof window !== 'undefined' ? window : this);
