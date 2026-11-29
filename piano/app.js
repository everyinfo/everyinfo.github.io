/*!
 * 피아노 톡톡 — 실제 피아노 소리로 하는 리듬 연습
 * 마이크 피치 인식(자기상관) + 화면 건반 + Web Audio
 */
(function () {
  'use strict';

  var Pitch = window.PianoPitch;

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
  var MIC_LATENCY = 120;     // 마이크 인식 지연 보정(ms) — 분석 창 43ms + 안정화 2프레임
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

  /* 🎤 피아노 소리 테스트 창 */
  var elMtOverlay = $('#mic-test-overlay');
  var elMtNote    = $('#mt-note');
  var elMtMeta    = $('#mt-meta');
  var elMtLevel   = $('#mt-level');
  var elMtGate    = $('#mt-gate');
  var elMtKeys    = $('#mt-keys');
  var elMtHist    = $('#mt-history');
  var elMtSens    = $('#mt-sens');
  var elMtSensD   = $('#mt-sens-desc');
  var elMtOct     = $('#mt-octfree');
  var elMtMic     = $('#mt-mic');
  var elMtHelp    = $('#mt-help');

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
    var base = { best: {}, settings: { sens: 1, octaveFree: true } };
    try {
      var raw = localStorage.getItem(STORE_KEY);
      var o = raw ? JSON.parse(raw) : null;
      if (!o || typeof o !== 'object') return base;
      if (!o.best || typeof o.best !== 'object') o.best = {};
      if (!o.settings || typeof o.settings !== 'object') o.settings = {};
      var s = o.settings;
      if (typeof s.sens !== 'number' || s.sens < 0 || s.sens > 2) s.sens = 1;
      if (typeof s.octaveFree !== 'boolean') s.octaveFree = true;
      return o;
    } catch (e) { return base; }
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
    env: 0,               // 음량 포락선 — 새로 친 소리(어택)를 잡는 데 쓴다
    lastOnsetAt: 0,
    pcStreak: -1,         // 같은 음이 연속으로 들린 프레임 수
    pcCount: 0,
    lastFirePc: -1,
    fireAt: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    suppressUntil: 0,
    lastShownMidi: -1,
    lastShownAt: 0,
    note: null,           // 테스트 창에 보여줄 마지막 음
    noteAt: 0,
    hits: 0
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
      if (mt.open) setMicTestState('denied');
      return Promise.resolve(false);
    }
    setMicState('asking');
    var req;
    try {
      req = navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      });
    } catch (e) {
      /* 일부 웹뷰/브라우저는 동기 예외를 던진다 — 연주는 계속되게 */
      setMicState('denied');
      renderMicBadge();
      if (mt.open) setMicTestState('denied');
      return Promise.resolve(false);
    }
    return Promise.resolve(req).then(function (stream) {
      var ctx = audioCtx();
      var src = ctx.createMediaStreamSource(stream);
      var analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;            // 저음(C3)까지 주기가 여러 번 들어오게
      analyser.smoothingTimeConstant = 0;
      src.connect(analyser);

      mic.stream = stream;
      mic.src = src;
      mic.analyser = analyser;
      mic.buf = new Float32Array(analyser.fftSize);
      mic.active = true;
      resetMicTracking();
      setMicState('on');
      renderMicBadge();
      if (mt.open) setMicTestState('on');
      startMicLoop();
      return true;
    }).catch(function () {
      mic.active = false;
      setMicState('denied');
      renderMicBadge();
      if (mt.open) setMicTestState('denied');
      return false;
    });
  }

  function resetMicTracking() {
    mic.env = 0;
    mic.lastOnsetAt = 0;
    mic.pcStreak = -1;
    mic.pcCount = 0;
    mic.lastFirePc = -1;
    mic.suppressUntil = 0;
    mic.lastShownMidi = -1;
    mic.lastShownAt = 0;
    mic.noteAt = 0;
    mic.fireAt = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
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
    resetMicTracking();
    setMicState('off');
    renderMicBadge();
    if (mt.open) setMicTestState('off');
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
    var note = Pitch.detect(mic.buf, audioCtx().sampleRate, store.settings.sens);
    var gate = note.gate;

    /* 새로 친 소리(어택) — 같은 음을 연속으로 쳐도 다시 인식되게 */
    if (note.rms > mic.env * 1.45 && note.rms > gate * 1.1) mic.lastOnsetAt = now;
    mic.env = Math.max(note.rms, mic.env * 0.80);

    if (mt.open) renderMicTest(note, now, gate);

    var live = note.pc >= 0 && note.inTune;
    var playable = live && note.white >= 0;

    if (live) {
      if (mic.pcStreak === note.pc) mic.pcCount++;
      else { mic.pcStreak = note.pc; mic.pcCount = 1; }

      if (mic.lastShownMidi !== note.midi || now - mic.lastShownAt > 320) {
        showDetected(note);
        mic.lastShownMidi = note.midi;
        mic.lastShownAt = now;
      }
      mic.note = note;
      mic.noteAt = now;

      if (playable && mic.pcCount >= 2) {
        var lane = Pitch.laneFor(note, store.settings.octaveFree);
        if (lane >= 0) fireNote(lane, note, now);
      }    } else {
      mic.pcStreak = -1;
      mic.pcCount = 0;
      if (mic.lastShownMidi !== -1 && now - mic.lastShownAt > 900) {
        showDetectedNothing();
        mic.lastShownMidi = -1;
      }
    }
  }

  /* 안정된 음 하나를 '방금 쳤다'로 처리 */
  function fireNote(lane, note, now) {
    if (now < mic.suppressUntil) return;          // 화면 건반이 낸 소리는 무시
    var pc = note.pc;
    if (now - mic.fireAt[pc] < 110) return;       // 같은 음 연타 최소 간격
    if (now - mic.lastOnsetAt > 800) return;      // 오래 울린 소리(잔향)는 새 타건이 아니다
    if (mic.lastFirePc === pc && now - mic.lastOnsetAt > 280) return;

    mic.fireAt[pc] = now;
    mic.lastFirePc = pc;
    mic.hits++;
    flashPreview(previewKeyOf(note));

    if (game.running && !game.paused) {
      onHeard({ lane: lane, pc: pc }, now - MIC_LATENCY - game.startAt, 'mic');
    }
  }

  function showDetected(note) {
    elDetected.textContent = '방금 들린 음: ' + note.name + ' ✓';
    elDetected.classList.add('hit');
    window.clearTimeout(showDetected._t);
    showDetected._t = window.setTimeout(function () {
      elDetected.classList.remove('hit');
    }, 220);
  }

  function showDetectedNothing() {
    elDetected.textContent = '듣는 중…';
    elDetected.classList.remove('hit');
  }

  /* ------------------------------------------------------------------ *
   * 6-1. 🎤 피아노 소리 테스트 창
   * ------------------------------------------------------------------ */
  var mt = {
    open: false,
    state: 'off',
    keyEls: [],
    keyTimers: [],
    lastMidi: -1,
    history: []
  };

  function buildMicTestKeys() {
    WHITE.forEach(function (p, i) {
      var d = document.createElement('div');
      d.className = 'mt-key';
      d.innerHTML =
        '<i style="background:' + p.color + '"></i>' +
        '<span>' + p.ko + '</span>';
      elMtKeys.appendChild(d);
      mt.keyEls.push(d);
      mt.keyTimers.push(0);
    });
  }

  function flashPreview(i) {
    if (i < 0 || !mt.keyEls[i]) return;
    var el = mt.keyEls[i];
    el.classList.add('on');
    window.clearTimeout(mt.keyTimers[i]);
    mt.keyTimers[i] = window.setTimeout(function () { el.classList.remove('on'); }, 300);
  }

  /* 테스트 창 미리보기 위치 — 높은 도(C5 이상)는 8번째 건반으로 보여 준다 */
  function previewKeyOf(note) {
    if (note.pc === 0 && note.octave >= 5) return 7;
    return note.white;
  }

  function pushHistory(note) {
    mt.history.push(note.ko + ' ' + note.en);
    if (mt.history.length > 5) mt.history.shift();
    if (elMtHist) elMtHist.textContent = mt.history.join('  →  ');
  }

  function updateGateMark() {
    var sens = Pitch.sensOf(store.settings.sens);
    var pct = Math.min(100, Math.sqrt(sens.gate / 0.05) * 100);
    elMtGate.style.left = pct.toFixed(1) + '%';
  }

  function renderMicTest(note, now, gate) {
    elMtLevel.style.width = (Math.min(1, note.level) * 100).toFixed(1) + '%';
    var gp = Math.min(100, Math.sqrt(gate / 0.05) * 100);
    elMtGate.style.left = gp.toFixed(1) + '%';

    if (note.pc >= 0 && note.inTune) {
      mic.note = note;
      mic.noteAt = now;
      if (note.midi !== mt.lastMidi) {
        mt.lastMidi = note.midi;
        flashPreview(previewKeyOf(note));
        pushHistory(note);
      }
    }

    var fresh = mic.note && (now - mic.noteAt < 900);
    if (fresh) {
      var nn = mic.note;
      elMtNote.innerHTML = '<b>' + nn.ko + '</b><span>' + nn.en + ' · ' + Math.round(nn.freq) + ' Hz</span>';
      elMtNote.classList.add('on');
      elMtMeta.textContent = (nn.cents > 0 ? '+' : '') + nn.cents + '센트 · 확실도 ' + Math.round(nn.clarity * 100) + '%';
      var lit = previewKeyOf(nn);
      for (var q = 0; q < mt.keyEls.length; q++) mt.keyEls[q].classList.toggle('on', q === lit);
    } else {
      elMtNote.innerHTML = '<b>—</b><span>듣는 중…</span>';
      elMtNote.classList.remove('on');
      elMtMeta.textContent = mt.state === 'denied' ? '마이크를 켜 주세요' : '피아노 소리를 기다리는 중…';
      mt.lastMidi = -1;
      for (var q2 = 0; q2 < mt.keyEls.length; q2++) mt.keyEls[q2].classList.remove('on');
    }
  }

  function syncMicTestSettings() {
    Array.prototype.forEach.call(elMtSens.children, function (b) {
      b.classList.toggle('active', Number(b.getAttribute('data-sens')) === store.settings.sens);
    });
    elMtSensD.textContent = Pitch.sensOf(store.settings.sens).desc;
    elMtOct.classList.toggle('on', !!store.settings.octaveFree);
    elMtOct.setAttribute('aria-checked', store.settings.octaveFree ? 'true' : 'false');
    updateGateMark();
  }

  function setMicTestState(state) {
    mt.state = state;
    if (state === 'on') {
      elMtMic.textContent = '🎤 마이크 끄기';
      elMtMic.classList.add('on');
      elMtHelp.innerHTML = '음이 뜨면 정상이에요. 안 뜨면 <b>민감도 높음</b>으로 바꾸고 피아노 가까이에서 다시 쳐 보세요.';
    } else if (state === 'denied') {
      elMtMic.textContent = '🎤 마이크 다시 켜기';
      elMtMic.classList.remove('on');
      elMtHelp.innerHTML = '브라우저가 마이크를 막았어요. 주소창 옆 <b>자물쇠</b>(또는 사파리 설정 → 마이크)에서 허용한 뒤 다시 눌러 주세요.';
      elMtMeta.textContent = '마이크 권한이 필요해요';
    } else if (state === 'asking') {
      elMtMic.textContent = '🎤 마이크 켜는 중…';
      elMtMeta.textContent = '마이크 권한을 물어보면 허용을 눌러 주세요';
    } else {
      elMtMic.textContent = '🎤 마이크 켜기';
      elMtMic.classList.remove('on');
      elMtMeta.textContent = '마이크가 꺼져 있어요';
    }
  }

  function openMicTest() {
    if (!mt.open) {
      mt.open = true;
      elMtOverlay.hidden = false;
      syncMicTestSettings();
      mt.lastMidi = -1;
      mt.history = [];
      if (elMtHist) elMtHist.textContent = '';
      elMtNote.innerHTML = '<b>—</b><span>듣는 중…</span>';
      elMtMeta.textContent = '소리를 기다리는 중…';
      setMicTestState('asking');
    }
    /* 마이크는 클릭 제스처 안에서 바로 요청해야 iOS 사파리에서도 허용된다 */
    unlockAudio();
    if (mic.active) { setMicTestState('on'); startMicLoop(); return; }
    startMic().then(function (ok) { setMicTestState(ok ? 'on' : 'denied'); });
  }

  function closeMicTest() {
    if (!mt.open) return;
    mt.open = false;
    elMtOverlay.hidden = true;
    mt.keyEls.forEach(function (el) { el.classList.remove('on'); });
    if (!game.running) stopMic();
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
      onHeard({ lane: i, pc: Pitch.pcOfLane(i) }, performance.now() - game.startAt, 'key');
      showDetected({ name: p.ko + ' (' + p.en + ')' });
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

  function onHeard(hit, at, source) {
    if (!game.running || game.paused) return false;
    var win = LEVELS[state.level].win;
    var best = null, bd = Infinity, i, n, d;
    for (i = 0; i < game.notes.length; i++) {
      n = game.notes[i];
      if (n.judged || !noteMatches(n.pitch, hit)) continue;
      d = Math.abs(n.time - at);
      if (d < bd) { bd = d; best = n; }
    }
    if (!best || bd > win[2]) return false;

    var grade = bd <= win[0] ? 'perfect' : bd <= win[1] ? 'great' : 'good';
    judgeNote(best, grade);
    return true;
  }

  /** 같은 음 판정 — 옥타브 자유 모드에서는 어느 옥타브든 음이름만 같으면 통과 */
  function noteMatches(notePitch, hit) {
    if (!hit || hit.lane < 0) return false;
    if (store.settings.octaveFree) return Pitch.pcOfLane(notePitch) === hit.pc;
    return notePitch === hit.lane;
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

    var stars = accRound >= 90 ? 3 : accRound >= 72 ? 2 : 1;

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
    if (acc >= 90) return '별 3개를 받을 만큼 정확했어요! 다음은 한 단계 어려운 난이도에 도전해 봐요.';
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
    openMicTest();
  });

  /* 🎤 피아노 소리 테스트 창 */
  $('#btn-mic-test').addEventListener('click', openMicTest);
  $('#mt-close').addEventListener('click', closeMicTest);
  $('#mt-done').addEventListener('click', closeMicTest);
  elMtOverlay.addEventListener('click', function (ev) {
    if (ev.target === elMtOverlay) closeMicTest();
  });
  elMtSens.addEventListener('click', function (ev) {
    var b = ev.target.closest('button[data-sens]');
    if (!b) return;
    store.settings.sens = Number(b.getAttribute('data-sens'));
    saveStore();
    syncMicTestSettings();
  });
  elMtOct.addEventListener('click', function () {
    store.settings.octaveFree = !store.settings.octaveFree;
    saveStore();
    syncMicTestSettings();
  });
  elMtMic.addEventListener('click', function () {
    if (mic.active) { stopMic(); return; }
    setMicTestState('asking');
    unlockAudio();
    startMic().then(function (ok) { setMicTestState(ok ? 'on' : 'denied'); });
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
    if (ev.code === 'Escape' && mt.open) { closeMicTest(); return; }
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
  buildMicTestKeys();
  syncMicTestSettings();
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
