/*!
 * 피아노 톡톡 — 실제 피아노 소리로 하는 리듬 연습
 * 마이크 피치 인식(자기상관) + 화면 건반 + Web Audio
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   * 0. 상수
   * ------------------------------------------------------------------ */
  var WHITE = [
    { ko: '도', en: 'C4', freq: 261.63, color: '#ef4444', code: 'KeyA', kbd: 'A' },
    { ko: '레', en: 'D4', freq: 293.66, color: '#f97316', code: 'KeyS', kbd: 'S' },
    { ko: '미', en: 'E4', freq: 329.63, color: '#eab308', code: 'KeyD', kbd: 'D' },
    { ko: '파', en: 'F4', freq: 349.23, color: '#22c55e', code: 'KeyF', kbd: 'F' },
    { ko: '솔', en: 'G4', freq: 392.00, color: '#06b6d4', code: 'KeyG', kbd: 'G' },
    { ko: '라', en: 'A4', freq: 440.00, color: '#3b82f6', code: 'KeyH', kbd: 'H' },
    { ko: '시', en: 'B4', freq: 493.88, color: '#8b5cf6', code: 'KeyJ', kbd: 'J' },
    { ko: '도', en: 'C5', freq: 523.25, color: '#ec4899', code: 'KeyK', kbd: 'K' }
  ];

  var BLACK = [
    { ko: '도♯', en: 'C#4', freq: 277.18, code: 'KeyW', kbd: 'W', after: 0 },
    { ko: '레♯', en: 'D#4', freq: 311.13, code: 'KeyE', kbd: 'E', after: 1 },
    { ko: '파♯', en: 'F#4', freq: 369.99, code: 'KeyT', kbd: 'T', after: 3 },
    { ko: '솔♯', en: 'G#4', freq: 415.30, code: 'KeyY', kbd: 'Y', after: 4 },
    { ko: '라♯', en: 'A#4', freq: 466.16, code: 'KeyU', kbd: 'U', after: 5 }
  ];

  var LEVELS = {
    easy:   { id: 'easy',   name: '초보', icon: '🐣', bpm: 72,  travel: 2400, win: [130, 220, 320], rec: '초보 추천' },
    normal: { id: 'normal', name: '중수', icon: '🎵', bpm: 100, travel: 1950, win: [120, 200, 300], rec: '중수 추천' },
    hard:   { id: 'hard',   name: '고수', icon: '🔥', bpm: 128, travel: 1500, win: [110, 180, 280], rec: '고수 추천' }
  };

  var STORE_KEY = 'pianoTalkTalk_v1';
  var MIC_LATENCY = 80;      // 마이크 인식 지연 보정(ms)
  var NOTE_H = 32;           // .note 높이
  var SPAWN_GRACE = 2600;    // 첫 음이 떨어지기 전 카운트다운(ms)

  /* ------------------------------------------------------------------ *
   * 1. DOM
   * ------------------------------------------------------------------ */
  function $(s) { return document.querySelector(s); }

  var elScreens   = Array.prototype.slice.call(document.querySelectorAll('.screen'));
  var elLevelGrid = $('#level-grid');
  var elSongList  = $('#song-list');
  var elSongCount = $('#song-count');
  var elTotalStars= $('#total-stars');
  var elStartBtn  = $('#btn-start');
  var elMicBadge  = $('#mic-badge');
  var elMicBadgeT = $('#mic-badge-text');

  var elPtTitle = $('#pt-title');
  var elPtSub   = $('#pt-sub');
  var elPtScore = $('#pt-score');
  var elPtCombo = $('#pt-combo');
  var elMicState= $('#mic-state');
  var elMicStateT = $('#mic-state-text');
  var elDetected= $('#detected');
  var elLaneArea= $('#lane-area');
  var elLanes   = $('#lanes');
  var elHitLine = $('#hit-line');
  var elJudge   = $('#judge');
  var elCount   = $('#countdown');
  var elLaneMsg = $('#lane-msg');
  var elPiano   = $('#piano');
  var elWhite   = $('#white-keys');
  var elBlack   = $('#black-keys');

  var elRecordBadge = $('#record-badge');
  var elResSub   = $('#result-sub');
  var elResStars = $('#result-stars');
  var elResScore = $('#res-score');
  var elResAcc   = $('#res-acc');
  var elResCombo = $('#res-combo');
  var elResPerfect = $('#res-perfect');
  var elResGreat   = $('#res-great');
  var elResGood    = $('#res-good');
  var elResMiss    = $('#res-miss');
  var elResTip     = $('#res-tip');

  var elPauseOverlay = $('#pause-overlay');

  /* ------------------------------------------------------------------ *
   * 2. 상태 / 저장소
   * ------------------------------------------------------------------ */
  var state = {
    level: 'easy',
    songId: 'star',
    screen: 'home'
  };

  var store = readStore();
  function readStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      var o = raw ? JSON.parse(raw) : null;
      if (!o || typeof o !== 'object' || !o.best) return { best: {} };
      return o;
    } catch (e) { return { best: {} }; }
  }
  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) {}
  }
  function bestKey(songId, level) { return songId + ':' + level; }
  function bestOf(songId, level) { return store.best[bestKey(songId, level)] || null; }
  function totalStars() {
    var n = 0, k;
    for (k in store.best) if (Object.prototype.hasOwnProperty.call(store.best, k)) n += store.best[k].stars || 0;
    return n;
  }
  function songById(id) {
    var list = window.PIANO_SONGS || [], i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0];
  }
  function songsForLevel(level) {
    return (window.PIANO_SONGS || []).filter(function (s) { return s.levels.indexOf(level) >= 0; });
  }

  /* ------------------------------------------------------------------ *
   * 3. 화면 전환
   * ------------------------------------------------------------------ */
  function showScreen(name) {
    state.screen = name;
    elScreens.forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-screen') === name);
    });
    window.scrollTo(0, 0);
  }

  /* ------------------------------------------------------------------ *
   * 4. 홈 화면
   * ------------------------------------------------------------------ */
  function starMarkup(n) {
    var i, out = '';
    for (i = 0; i < 3; i++) out += '<span class="' + (i < n ? 'on' : 'off') + '">' + (i < n ? '★' : '☆') + '</span>';
    return out;
  }

  function renderHome() {
    elTotalStars.textContent = totalStars();

    Array.prototype.forEach.call(elLevelGrid.children, function (b) {
      b.classList.toggle('active', b.getAttribute('data-level') === state.level);
    });

    var songs = songsForLevel(state.level);
    if (!songs.some(function (s) { return s.id === state.songId; })) {
      state.songId = songs[0] ? songs[0].id : 'star';
    }
    elSongCount.textContent = LEVELS[state.level].rec + ' ' + songs.length + '곡';

    elSongList.innerHTML = '';
    songs.forEach(function (s) {
      var best = bestOf(s.id, state.level);
      var selected = s.id === state.songId;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'song' + (selected ? ' selected' : '');
      b.innerHTML =
        '<span class="song-ico">' + s.emoji + '</span>' +
        '<span class="song-body">' +
          '<span class="song-name">' + s.title + '</span>' +
          '<span class="song-meta">' + starMarkup(best ? best.stars : 0) +
            '<em>·</em>' + (best ? '최고 ' + best.score.toLocaleString() + '점' : '아직 안 해봤어요') +
          '</span>' +
        '</span>' +
        '<span class="chip">' + (selected ? '선택됨' : '고르기') + '</span>';
      b.addEventListener('click', function () {
        if (state.songId === s.id) { startGame(); return; }
        state.songId = s.id;
        renderHome();
      });
      elSongList.appendChild(b);
    });

    var cur = songById(state.songId);
    elStartBtn.textContent = '▶ ' + cur.title + ' 시작하기';

    renderMicBadge();
  }

  function renderMicBadge() {
    var on = mic.active;
    elMicBadge.classList.toggle('on', on);
    elMicBadgeT.textContent = on ? '🎤 마이크 켜짐' : '🎤 마이크 꺼짐';
  }

  /* ------------------------------------------------------------------ *
   * 5. 소리
   * ------------------------------------------------------------------ */
  var actx = null;
  function audioCtx() {
    if (!actx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      actx = new AC();
    }
    return actx;
  }
  function unlockAudio() {
    var ctx = audioCtx();
    var done = function () {};
    if (ctx.state === 'suspended' && ctx.resume) {
      try { return ctx.resume().then(done, done); } catch (e) {}
    }
    return Promise.resolve();
  }

  var toneBus = null;
  function toneOutput() {
    var ctx = audioCtx();
    if (!toneBus) {
      toneBus = ctx.createGain();
      toneBus.gain.value = 0.9;
      toneBus.connect(ctx.destination);
    }
    return toneBus;
  }

  function playTone(freq, dur) {
    dur = dur || 1.5;
    var ctx;
    try { ctx = audioCtx(); } catch (e) { return; }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    var t0 = ctx.currentTime + 0.002;
    var out = toneOutput();

    var g = ctx.createGain();
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 4200;
    lp.Q.value = 0.7;

    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.30, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.11, t0 + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);

    var o1 = ctx.createOscillator();
    o1.type = 'triangle';
    o1.frequency.value = freq;
    var o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = freq * 2;
    var g2 = ctx.createGain();
    g2.gain.value = 0.20;

    o1.connect(g);
    o2.connect(g2);
    g2.connect(g);
    g.connect(lp);
    lp.connect(out);

    o1.start(t0); o2.start(t0);
    o1.stop(t0 + dur + 0.05); o2.stop(t0 + dur + 0.05);
  }

  /* ------------------------------------------------------------------ *
   * 6. 마이크 피치 인식
   * ------------------------------------------------------------------ */
  var mic = {
    active: false,
    stream: null,
    src: null,
    analyser: null,
    buf: null,
    timer: 0,
    streak: [],
    lastFireAt: 0,
    lastFirePitch: -1,
    suppressUntil: 0,
    lastShown: -1,
    lastShownAt: 0
  };

  function setMicState(kind) {
    elMicState.classList.toggle('on', kind === 'on');
    elMicState.classList.toggle('denied', kind === 'denied');
    if (kind === 'on') elMicStateT.textContent = '실제 피아노 소리 인식 중';
    else if (kind === 'denied') elMicStateT.textContent = '건반으로 연주 중 (마이크 꺼짐)';
    else if (kind === 'asking') elMicStateT.textContent = '마이크 준비 중…';
    else elMicStateT.textContent = '마이크 없이 건반으로 연주';
  }

  function startMic() {
    if (mic.active) return Promise.resolve(true);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicState('denied');
      return Promise.resolve(false);
    }
    setMicState('asking');
    return navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false
      }
    }).then(function (stream) {
      var ctx = audioCtx();
      var src = ctx.createMediaStreamSource(stream);
      var analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0;
      src.connect(analyser);

      mic.stream = stream;
      mic.src = src;
      mic.analyser = analyser;
      mic.buf = new Float32Array(analyser.fftSize);
      mic.active = true;
      mic.streak = [];
      setMicState('on');
      renderMicBadge();
      startMicLoop();
      return true;
    }).catch(function () {
      mic.active = false;
      setMicState('denied');
      renderMicBadge();
      return false;
    });
  }

  function stopMic() {
    if (mic.timer) { clearTimeout(mic.timer); mic.timer = 0; }
    if (mic.stream) {
      try { mic.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
    }
    if (mic.src) { try { mic.src.disconnect(); } catch (e) {} }
    mic.stream = null;
    mic.src = null;
    mic.analyser = null;
    mic.active = false;
    mic.streak = [];
    setMicState('off');
    renderMicBadge();
  }

  function startMicLoop() {
    if (mic.timer) clearTimeout(mic.timer);
    var step = function () {
      if (!mic.active) return;
      mic.timer = setTimeout(step, 33);
      sampleMic();
    };
    mic.timer = setTimeout(step, 33);
  }

  function sampleMic() {
    if (!mic.analyser) return;
    mic.analyser.getFloatTimeDomainData(mic.buf);
    var now = performance.now();
    var res = detectPitch(mic.buf, audioCtx().sampleRate);
    var lane = res.freq > 0 ? freqToLane(res.freq) : -1;

    if (lane >= 0) {
      mic.streak.push(lane);
      if (mic.streak.length > 3) mic.streak.shift();
      var stable = mic.streak.length >= 2 &&
        mic.streak[mic.streak.length - 1] === mic.streak[mic.streak.length - 2];

      if (now - mic.lastShownAt > 90 || lane !== mic.lastShown) {
        showDetected(lane);
        mic.lastShown = lane;
        mic.lastShownAt = now;
      }

      if (stable && now > mic.suppressUntil) {
        var repeated = mic.lastFirePitch === lane && (now - mic.lastFireAt) < 220;
        if (!repeated) {
          mic.lastFireAt = now;
          mic.lastFirePitch = lane;
          onHeard(lane, now - MIC_LATENCY, 'mic');
        }
      }
    } else {
      mic.streak.length = 0;
      if (now - mic.lastShownAt > 260 && mic.lastShown !== -1) {
        showDetected(-1);
        mic.lastShown = -1;
        mic.lastShownAt = now;
      }
    }
  }

  function showDetected(lane) {
    if (lane < 0) {
      elDetected.textContent = '듣는 중…';
      elDetected.classList.remove('hit');
      return;
    }
    var p = WHITE[lane];
    elDetected.textContent = '방금 들린 음: ' + p.ko + ' (' + p.en + ') ✓';
    elDetected.classList.add('hit');
    window.clearTimeout(showDetected._t);
    showDetected._t = window.setTimeout(function () {
      elDetected.classList.remove('hit');
    }, 220);
  }

  /**
   * 자기상관(NSDF) 기반 피치 검출 — 피아노 단음(261~523Hz)에 맞춘 설정
   */
  function detectPitch(buf, sampleRate) {
    var SIZE = Math.min(1024, buf.length);
    var i, rms = 0;
    for (i = 0; i < SIZE; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / SIZE);
    if (rms < 0.012) return { freq: 0, rms: rms };

    var minLag = Math.max(2, Math.floor(sampleRate / 1200));
    var maxLag = Math.min(Math.floor(SIZE / 2), Math.ceil(sampleRate / 120));
    var nsdf = new Float32Array(maxLag + 2);
    var lag, k, acf, norm, n, a, b;

    for (lag = minLag; lag <= maxLag; lag++) {
      acf = 0; norm = 0; n = SIZE - lag;
      for (k = 0; k < n; k++) {
        a = buf[k]; b = buf[k + lag];
        acf += a * b;
        norm += a * a + b * b;
      }
      nsdf[lag] = norm > 0 ? (2 * acf) / norm : 0;
    }

    var maxv = 0;
    for (lag = minLag; lag <= maxLag; lag++) if (nsdf[lag] > maxv) maxv = nsdf[lag];
    if (maxv < 0.55) return { freq: 0, rms: rms };

    var thresh = maxv * 0.9;
    lag = minLag;
    while (lag <= maxLag && nsdf[lag] > 0) lag++;   // 0 지연 봉우리 건너뛰기
    var best = -1;
    for (; lag <= maxLag; lag++) {
      if (nsdf[lag] >= thresh && nsdf[lag] >= nsdf[lag - 1] && nsdf[lag] >= nsdf[lag + 1]) {
        best = lag; break;
      }
    }
    if (best < 0) return { freq: 0, rms: rms };

    var y0 = nsdf[best - 1], y1 = nsdf[best], y2 = nsdf[best + 1];
    var denom = y0 - 2 * y1 + y2;
    var delta = denom !== 0 ? 0.5 * (y0 - y2) / denom : 0;
    if (delta > 0.5) delta = 0.5;
    if (delta < -0.5) delta = -0.5;

    var freq = sampleRate / (best + delta);
    if (!isFinite(freq) || freq < 200 || freq > 700) return { freq: 0, rms: rms };
    return { freq: freq, rms: rms };
  }

  var MIDI_LANE = [60, 62, 64, 65, 67, 69, 71, 72];  // C4 D4 E4 F4 G4 A4 B4 C5
  function freqToLane(freq) {
    if (freq < 240 || freq > 560) return -1;
    var midi = 69 + 12 * Math.log2(freq / 440);
    var r = Math.round(midi);
    if (Math.abs((midi - r) * 100) > 48) return -1;
    return MIDI_LANE.indexOf(r);
  }

  /* ------------------------------------------------------------------ *
   * 7. 건반 UI
   * ------------------------------------------------------------------ */
  var keyEls = [];      // 흰 건반
  var blackEls = [];    // 검은 건반

  function buildKeyboard() {
    WHITE.forEach(function (p, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'wkey';
      b.setAttribute('data-p', String(i));
      b.setAttribute('aria-label', p.ko + ' (' + p.en + ')');
      b.innerHTML =
        '<span class="kdot" style="background:' + p.color + '"></span>' +
        '<span class="klbl">' + p.ko + '</span>' +
        '<span class="kgap"></span>' +
        '<span class="kkbd">' + p.kbd + '</span>';
      b.addEventListener('pointerdown', function (ev) {
        ev.preventDefault();
        pressWhite(i);
      });
      elWhite.appendChild(b);
      keyEls.push(b);
    });

    BLACK.forEach(function (p) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'bkey';
      b.setAttribute('aria-label', p.ko + ' (' + p.en + ')');
      b.innerHTML = '<span>' + p.ko + '</span>';
      b.addEventListener('pointerdown', function (ev) {
        ev.preventDefault();
        pressBlack(p);
      });
      elBlack.appendChild(b);
      blackEls.push({ el: b, after: p.after });
    });

    positionBlackKeys();
  }

  function positionBlackKeys() {
    if (!elWhite.clientWidth) return;
    var keys = Array.prototype.slice.call(elWhite.children);
    blackEls.forEach(function (bk) {
      var leftEl = keys[bk.after];
      var rightEl = keys[bk.after + 1];
      if (!leftEl || !rightEl) return;
      var boundary = (leftEl.offsetLeft + leftEl.offsetWidth + rightEl.offsetLeft) / 2;
      bk.el.style.left = (boundary - bk.el.offsetWidth / 2) + 'px';
    });
  }

  function flashKey(i, ms) {
    var el = keyEls[i];
    if (!el) return;
    el.classList.add('pressed');
    window.setTimeout(function () { el.classList.remove('pressed'); }, ms || 140);
  }

  function pressWhite(i) {
    var p = WHITE[i];
    playTone(p.freq);
    flashKey(i, 160);
    mic.suppressUntil = performance.now() + 260;
    if (game.running && !game.paused) {
      onHeard(i, performance.now() - game.startAt, 'key');
      showDetected(i);
    }
  }

  function pressBlack(p) {
    playTone(p.freq);
    mic.suppressUntil = performance.now() + 260;
    blackEls.forEach(function (bk) {
      if (bk.after === p.after) {
        bk.el.classList.add('pressed');
        window.setTimeout(function () { bk.el.classList.remove('pressed'); }, 140);
      }
    });
  }

  /* ------------------------------------------------------------------ *
   * 8. 게임 엔진
   * ------------------------------------------------------------------ */
  var game = {
    running: false,
    paused: false,
    notes: [],
    travel: 2000,
    endAt: 0,
    startAt: 0,
    pauseAt: 0,
    now: 0,
    raf: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    perfect: 0, great: 0, good: 0, miss: 0,
    missBy: {},
    guideLane: -1,
    lastCount: 0,
    wakeLock: null
  };

  function buildChart(song, levelId) {
    var lv = LEVELS[levelId];
    var beat = 60000 / lv.bpm;
    var t = lv.travel + SPAWN_GRACE;
    var notes = [];
    song.notes.forEach(function (pair, i) {
      notes.push({
        i: i,
        pitch: pair[0],
        time: t,
        dur: pair[1] * beat,
        el: null,
        judged: 0
      });
      t += pair[1] * beat;
    });
    return { notes: notes, travel: lv.travel, endAt: t + 1500, beat: beat };
  }

  function resetGame(chart) {
    game.notes = chart.notes;
    game.travel = chart.travel;
    game.endAt = chart.endAt;
    game.score = 0;
    game.combo = 0;
    game.maxCombo = 0;
    game.perfect = 0; game.great = 0; game.good = 0; game.miss = 0;
    game.missBy = {};
    game.now = 0;
    game.guideLane = -1;
    game.lastCount = 0;
    game.judgedCount = 0;
    game.finishAt = 0;
    game.paused = false;
    game.startAt = performance.now();

    elLanes.innerHTML = '';
    for (var i = 0; i < 8; i++) {
      var lane = document.createElement('div');
      lane.className = 'lane';
      lane.setAttribute('data-lane', String(i));
      elLanes.appendChild(lane);
    }
    // 이전 시도의 건반 가이드 흔적 정리
    keyEls.forEach(function (k) { k.classList.remove('guide', 'pressed'); });

    elPtScore.textContent = '0';
    elPtCombo.textContent = '콤보 0';
    elJudge.className = 'judge';
    elJudge.textContent = '';
    elCount.textContent = '';
    elCount.classList.remove('show', 'tick');
    hideLaneMsg();
  }

  function startGame() {
    var song = songById(state.songId);
    var lv = LEVELS[state.level];

    if (game.raf) { cancelAnimationFrame(game.raf); game.raf = 0; }
    game.running = false;
    unlockAudio();

    elPtTitle.textContent = song.emoji + ' ' + song.title;
    elPtSub.textContent = lv.icon + ' ' + lv.name + ' · 4/4박자';

    showScreen('play');
    requestWakeLock();
    positionBlackKeys();
    requestAnimationFrame(positionBlackKeys);

    var chart = buildChart(song, state.level);
    resetGame(chart);
    setMicState(mic.active ? 'on' : 'off');

    var gate = mic.active ? Promise.resolve(true) : startMic();
    var guard = new Promise(function (resolve) { window.setTimeout(resolve, 1200); });

    Promise.race([gate, guard]).then(function (ok) {
      if (state.screen !== 'play') return;
      positionBlackKeys();
      if (!ok) {
        showLaneMsg('마이크를 켤 수 없어서 <b>화면 건반</b>으로 연주해요.<br>아래 건반을 눌러도 똑같이 판정돼요!', 3200);
      }
      game.running = true;
      game.startAt = performance.now();
      game.raf = requestAnimationFrame(loop);
    });
  }

  function requestWakeLock() {
    try {
      if (navigator.wakeLock && !game.wakeLock) {
        navigator.wakeLock.request('screen').then(function (lock) {
          game.wakeLock = lock;
          lock.addEventListener('release', function () { game.wakeLock = null; });
        }).catch(function () {});
      }
    } catch (e) {}
  }
  function releaseWakeLock() {
    if (game.wakeLock) {
      try { game.wakeLock.release(); } catch (e) {}
      game.wakeLock = null;
    }
  }

  function laneEl(i) {
    return elLanes.children[i] || null;
  }

  function makeNoteEl(n) {
    var lane = laneEl(n.pitch);
    if (!lane) return null;
    var d = document.createElement('div');
    d.className = 'note' + (n.pitch === 2 ? ' light' : '');
    d.style.background = WHITE[n.pitch].color;
    d.textContent = WHITE[n.pitch].ko;
    lane.appendChild(d);
    return d;
  }

  function loop() {
    if (!game.running) return;
    game.raf = requestAnimationFrame(loop);
    if (game.paused) return;

    var now = performance.now() - game.startAt;
    game.now = now;

    var laneH = elLaneArea.clientHeight;
    var hitY = elHitLine.offsetTop + 1;
    if (!laneH || !hitY) return;

    var i, n, p, y;

    /* 카운트다운 */
    if (now < SPAWN_GRACE) {
      var c = Math.max(1, Math.ceil((SPAWN_GRACE - now) / 866));
      if (c !== game.lastCount) {
        game.lastCount = c;
        elCount.textContent = String(c);
        elCount.classList.add('show');
        elCount.classList.remove('tick');
        void elCount.offsetWidth;
        elCount.classList.add('tick');
      }
    } else if (game.lastCount !== -1) {
      game.lastCount = -1;
      elCount.textContent = '시작!';
      elCount.classList.add('show', 'tick');
      window.setTimeout(function () {
        if (game.lastCount === -1) elCount.classList.remove('show');
      }, 560);
    }

    /* 노트 생성·이동 */
    for (i = 0; i < game.notes.length; i++) {
      n = game.notes[i];
      if (n.judged) continue;
      p = 1 - (n.time - now) / game.travel;
      if (p < 0) continue;
      if (!n.el) n.el = makeNoteEl(n);
      if (!n.el) continue;
      y = hitY * p - NOTE_H / 2;
      if (p > 1.4) y = hitY * 1.02 - NOTE_H / 2;
      n.el.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)';
    }

    /* 건반 가이드 */
    var guide = -1;
    for (i = 0; i < game.notes.length; i++) {
      n = game.notes[i];
      if (n.judged) continue;
      var diff = n.time - now;
      if (diff < -260) continue;
      if (diff < 1500) guide = n.pitch;
      break;
    }
    if (guide !== game.guideLane) {
      if (game.guideLane >= 0 && keyEls[game.guideLane]) keyEls[game.guideLane].classList.remove('guide');
      var li = laneEl(guide);
      Array.prototype.forEach.call(elLanes.children, function (l) { l.classList.remove('guide'); });
      if (guide >= 0 && keyEls[guide]) {
        keyEls[guide].classList.add('guide');
        if (li) li.classList.add('guide');
      }
      game.guideLane = guide;
    }

    /* 놓친 음 */
    var win = LEVELS[state.level].win;
    for (i = 0; i < game.notes.length; i++) {
      n = game.notes[i];
      if (n.judged) continue;
      if (now > n.time + win[2]) judgeNote(n, 'miss');
    }

    /* 곡 끝 */
    if (now > (game.finishAt || game.endAt)) finishGame();
  }

  function onHeard(pitch, at, source) {
    if (!game.running || game.paused) return false;
    var win = LEVELS[state.level].win;
    var best = null, bd = Infinity, i, n, d;
    for (i = 0; i < game.notes.length; i++) {
      n = game.notes[i];
      if (n.judged || n.pitch !== pitch) continue;
      d = Math.abs(n.time - at);
      if (d < bd) { bd = d; best = n; }
    }
    if (!best || bd > win[2]) return false;

    var grade = bd <= win[0] ? 'perfect' : bd <= win[1] ? 'great' : 'good';
    judgeNote(best, grade);
    return true;
  }

  function judgeNote(n, grade) {
    if (n.judged) return;
    n.judged = grade;

    if (n.el) {
      var tf = n.el.style.transform || 'translate3d(0,0,0)';
      n.el.style.setProperty('--tf', tf);
      n.el.classList.add(
        grade === 'perfect' ? 'pf' : grade === 'great' ? 'gr' : grade === 'good' ? 'gd' : 'ms',
        'pop'
      );
      var el = n.el;
      window.setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 280);
    }

    var pts = 0;
    if (grade === 'perfect') {
      game.perfect++; game.combo++;
      pts = 100;
    } else if (grade === 'great') {
      game.great++; game.combo++;
      pts = 70;
    } else if (grade === 'good') {
      game.good++; game.combo++;
      pts = 40;
    } else {
      game.miss++;
      game.combo = 0;
      game.missBy[n.pitch] = (game.missBy[n.pitch] || 0) + 1;
    }

    if (game.combo > game.maxCombo) game.maxCombo = game.combo;
    game.score += pts;

    game.judgedCount = (game.judgedCount || 0) + 1;
    if (game.judgedCount >= game.notes.length) game.finishAt = game.now + 900;

    elPtScore.textContent = game.score.toLocaleString();
    if (grade === 'miss') {
      elPtCombo.textContent = '콤보 0';
    } else {
      elPtCombo.textContent = '🔥 ' + game.combo + ' 콤보';
    }

    showJudge(grade, pts);
  }

  function showJudge(grade, pts) {
    var label = grade === 'perfect' ? '✦ PERFECT!' :
                grade === 'great' ? '👍 GREAT!' :
                grade === 'good' ? '👌 GOOD' : '💦 MISS';
    elJudge.textContent = label + (pts ? ' +' + pts : '');
    elJudge.className = 'judge';
    void elJudge.offsetWidth;
    elJudge.classList.add('show', grade === 'perfect' ? 'perfect' : grade);
  }

  function showLaneMsg(html, ms) {
    elLaneMsg.innerHTML = html;
    elLaneMsg.classList.add('show');
    window.clearTimeout(showLaneMsg._t);
    showLaneMsg._t = window.setTimeout(function () {
      elLaneMsg.classList.remove('show');
    }, ms || 2600);
  }
  function hideLaneMsg() {
    elLaneMsg.classList.remove('show');
  }

  /* ------------------------------------------------------------------ *
   * 9. 일시정지 / 종료
   * ------------------------------------------------------------------ */
  function pauseGame() {
    if (!game.running || game.paused) return;
    game.paused = true;
    game.pauseAt = performance.now();
    elPauseOverlay.hidden = false;
  }

  function resumeGame() {
    if (!game.running) return;
    elPauseOverlay.hidden = true;
    if (!game.paused) return;
    game.startAt += performance.now() - game.pauseAt;
    game.paused = false;
  }

  function stopGame() {
    game.running = false;
    game.paused = false;
    if (game.raf) { cancelAnimationFrame(game.raf); game.raf = 0; }
    elPauseOverlay.hidden = true;
    releaseWakeLock();
    stopMic();
    if (game.guideLane >= 0 && keyEls[game.guideLane]) keyEls[game.guideLane].classList.remove('guide');
    game.guideLane = -1;
  }

  function finishGame() {
    if (!game.running) return;
    game.running = false;
    if (game.raf) { cancelAnimationFrame(game.raf); game.raf = 0; }
    releaseWakeLock();
    stopMic();

    var total = game.notes.length || 1;
    var acc = (game.perfect + game.great * 0.7 + game.good * 0.4) / total * 100;
    acc = Math.max(0, Math.min(100, acc));
    var accRound = Math.round(acc);

    var stars = accRound >= 92 ? 3 : accRound >= 78 ? 2 : 1;

    var key = bestKey(state.songId, state.level);
    var prev = store.best[key] || null;
    var isRecord = !prev || game.score > prev.score;
    if (isRecord) {
      store.best[key] = {
        score: game.score,
        stars: Math.max(stars, prev ? prev.stars : 0),
        acc: accRound,
        combo: game.maxCombo,
        at: Date.now()
      };
      saveStore();
    } else if (stars > (prev.stars || 0)) {
      prev.stars = stars;
      prev.acc = Math.max(prev.acc || 0, accRound);
      prev.combo = Math.max(prev.combo || 0, game.maxCombo);
      saveStore();
    }

    var song = songById(state.songId);
    var lv = LEVELS[state.level];

    elRecordBadge.hidden = !isRecord;
    elResSub.textContent = song.emoji + ' ' + song.title + ' · ' + lv.icon + ' ' + lv.name;
    elResStars.innerHTML = starMarkup(stars);
    elResScore.textContent = game.score.toLocaleString() + '점';
    elResAcc.textContent = accRound + '%';
    elResCombo.textContent = String(game.maxCombo);
    elResPerfect.textContent = String(game.perfect);
    elResGreat.textContent = String(game.great);
    elResGood.textContent = String(game.good);
    elResMiss.textContent = String(game.miss);
    elResTip.innerHTML = '💡 <strong>다음 연습 팁:</strong> ' + makeTip(accRound);

    showScreen('result');
  }

  function makeTip(acc) {
    var bestPitch = -1, bestN = 0, k;
    for (k in game.missBy) {
      if (Object.prototype.hasOwnProperty.call(game.missBy, k) && game.missBy[k] > bestN) {
        bestN = game.missBy[k];
        bestPitch = parseInt(k, 10);
      }
    }
    if (acc >= 100) return '완벽해요! 이제 한 단계 더 어려운 난이도에 도전해 봐요.';
    if (bestPitch >= 0 && bestN > 0) {
      var p = WHITE[bestPitch];
      return '\'' + p.ko + '\' 소리를 ' + bestN + '번 놓쳤어요. \'' + p.ko + '\' 건반을 한 번 더 천천히 눌러 보고 다시 도전해 봐요!';
    }
    if (acc >= 92) return '거의 다 왔어요! 별 3개까지 한 번만 더!';
    return '끝까지 잘 쳤어요. 같은 곡을 한 번 더 치면 점수가 올라가요!';
  }

  function goHome() {
    stopGame();
    renderHome();
    showScreen('home');
    hideLaneMsg();
    elDetected.textContent = '듣는 중…';
    elDetected.classList.remove('hit');
  }

  /* ------------------------------------------------------------------ *
   * 10. 이벤트
   * ------------------------------------------------------------------ */
  elLevelGrid.addEventListener('click', function (ev) {
    var b = ev.target.closest('.level');
    if (!b) return;
    var lv = b.getAttribute('data-level');
    if (!lv || lv === state.level) return;
    state.level = lv;
    state.songId = songsForLevel(lv)[0].id;
    renderHome();
  });

  elStartBtn.addEventListener('click', function () { startGame(); });

  elMicBadge.addEventListener('click', function () {
    if (mic.active) { stopMic(); return; }
    unlockAudio().then(function () { return startMic(); }).then(function (ok) {
      renderMicBadge();
      if (!ok) {
        elMicBadgeT.textContent = '🎤 마이크 꺼짐';
      }
    });
  });

  $('#btn-pause').addEventListener('click', pauseGame);
  $('#btn-exit').addEventListener('click', pauseGame);
  $('#btn-resume').addEventListener('click', resumeGame);
  $('#btn-restart').addEventListener('click', function () {
    stopGame();
    startGame();
  });
  $('#btn-quit').addEventListener('click', goHome);

  $('#btn-retry').addEventListener('click', function () { startGame(); });
  $('#btn-home').addEventListener('click', goHome);

  document.addEventListener('keydown', function (ev) {
    if (ev.repeat || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (state.screen !== 'play') return;

    var i;
    for (i = 0; i < WHITE.length; i++) {
      if (ev.code === WHITE[i].code) {
        ev.preventDefault();
        pressWhite(i);
        return;
      }
    }
    for (i = 0; i < BLACK.length; i++) {
      if (ev.code === BLACK[i].code) {
        ev.preventDefault();
        pressBlack(BLACK[i]);
        return;
      }
    }
    if (ev.code === 'Escape') pauseGame();
    if (ev.code === 'Space') {
      ev.preventDefault();
      if (game.paused) resumeGame(); else pauseGame();
    }
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && state.screen === 'play' && game.running && !game.paused) {
      pauseGame();
    }
  });

  window.addEventListener('resize', function () {
    positionBlackKeys();
  });
  window.addEventListener('orientationchange', function () {
    window.setTimeout(positionBlackKeys, 120);
  });

  /* ------------------------------------------------------------------ *
   * 11. 시작
   * ------------------------------------------------------------------ */
  buildKeyboard();
  renderHome();
  showScreen('home');

  // 이전에 마이크를 허용했다면 홈 배지에 표시만 해 둔다(권한 재요청은 시작할 때)
  if (navigator.permissions && navigator.permissions.query) {
    navigator.permissions.query({ name: 'microphone' }).then(function (st) {
      if (st.state === 'granted') {
        elMicBadge.classList.add('on');
        elMicBadgeT.textContent = '🎤 마이크 준비됨';
      }
    }).catch(function () {});
  }

  window.addEventListener('pagehide', function () {
    if (mic.active) stopMic();
  });
})();
