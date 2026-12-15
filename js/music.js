/* ==========================================================================
   생활 속 화학 실험실 — 실시간 상황 맞춤 뮤직 박스 (Web Audio API)
   현재 보고 있는 화면·카테고리·게임·시간대에 맞춰 실시간으로 음악이 바뀌어요.
   ========================================================================== */

window.CHEM_MUSIC = (() => {
  const STORAGE_KEY = 'chem_lab_music_v1';

  // 음표 주파수 테이블 (Hz)
  const NOTE = {
    C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, G3: 196.00, Ab3: 207.65, A3: 220.00, Bb3: 233.08, B3: 246.94,
    C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, Ab4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
    C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.00, Bb5: 932.33, B5: 987.77,
    C6: 1046.50, D6: 1174.66, E6: 1318.51,
  };

  function getTimeOfDayMood() {
    const h = new Date().getHours();
    if (h >= 6 && h < 12) return { label: '상쾌한 아침', tempoScale: 1.03, filterHz: 2400 };
    if (h >= 12 && h < 18) return { label: '활기찬 오후', tempoScale: 1.0, filterHz: 2200 };
    return { label: '포근한 저녁', tempoScale: 0.92, filterHz: 1650 };
  }

  // 상황별 실시간 악보 (멜로디 + 베이스 반주)
  const SCENES = {
    explore: {
      id: 'explore',
      tag: '도감 탐험 중',
      title: '반짝이는 화학 실험실',
      short: '도감 탐험',
      bpm: 112,
      leadWave: 'triangle',
      bassWave: 'sine',
      melody: [
        'C5', 'E5', 'G5', 'E5', 'A5', 'G5', 'E5', null,
        'F5', 'A5', 'G5', 'E5', 'D5', 'E5', 'C5', null,
        'E5', 'G5', 'C6', 'G5', 'A5', 'G5', 'F5', 'E5',
        'D5', 'F5', 'E5', 'D5', 'C5', null, 'G4', null,
      ],
      bass: [
        'C3', null, 'G3', null, 'A3', null, 'E3', null,
        'F3', null, 'C3', null, 'G3', null, 'C3', null,
        'C3', null, 'E3', null, 'F3', null, 'G3', null,
        'D3', null, 'G3', null, 'C3', null, 'G3', null,
      ],
    },
    living: {
      id: 'living',
      tag: '거실 탐험 중',
      title: '포근한 우리 집 거실 멜로디',
      short: '거실 탐험',
      bpm: 92,
      leadWave: 'sine',
      bassWave: 'triangle',
      melody: [
        'A4', 'C5', 'F5', null, 'E5', 'D5', 'C5', null,
        'Bb4', 'D5', 'G5', null, 'F5', 'E5', 'D5', null,
        'C5', 'E5', 'A5', 'G5', 'F5', null, 'D5', null,
        'C5', 'D5', 'E5', 'G5', 'F5', null, null, null,
      ],
      bass: [
        'F3', null, 'C4', null, 'A3', null, 'C4', null,
        'Bb3', null, 'F3', null, 'G3', null, 'C3', null,
        'A3', null, 'E3', null, 'D3', null, 'A3', null,
        'G3', null, 'C3', null, 'F3', null, 'C3', null,
      ],
    },
    inspect: {
      id: 'inspect',
      tag: '원소 관찰 중',
      title: '원자 속 작은 우주',
      short: '원소 관찰',
      bpm: 86,
      leadWave: 'sine',
      bassWave: 'sine',
      melody: [
        'G4', 'B4', 'D5', 'Fs5', 'G5', null, 'D5', null,
        'E5', 'D5', 'B4', 'A4', 'B4', null, 'G4', null,
        'C5', 'E5', 'G5', 'Fs5', 'E5', 'D5', 'B4', null,
        'A4', 'B4', 'D5', 'Fs5', 'G5', null, null, null,
      ],
      bass: [
        'G3', null, null, 'D3', 'G3', null, null, 'B3',
        'E3', null, null, 'B3', 'E3', null, null, 'D3',
        'C3', null, null, 'G3', 'C3', null, 'G3', null,
        'D3', null, 'A3', null, 'G3', null, null, null,
      ],
    },
    quiz: {
      id: 'quiz',
      tag: '퀴즈·빙고 추리 중',
      title: '두근두근 원소 탐정',
      short: '퀴즈 추리',
      bpm: 122,
      leadWave: 'triangle',
      bassWave: 'triangle',
      melody: [
        'D5', null, 'Fs5', 'A5', 'G5', null, 'Fs5', 'E5',
        'D5', 'E5', 'Fs5', 'D5', 'A4', null, null, null,
        'B4', 'D5', 'G5', 'Fs5', 'E5', 'G5', 'Fs5', 'E5',
        'D5', 'Fs5', 'A5', 'E5', 'D5', null, null, null,
      ],
      bass: [
        'D3', 'A3', 'D3', 'A3', 'G3', 'D3', 'A3', 'E3',
        'D3', 'A3', 'Fs4', 'D3', 'A3', 'E3', 'A3', null,
        'G3', 'D3', 'G3', 'B3', 'A3', 'E3', 'A3', 'E3',
        'D3', 'A3', 'A3', 'E3', 'D3', null, 'A3', null,
      ],
    },
    battle: {
      id: 'battle',
      tag: '카드·게임 대결 중',
      title: '원소 챔피언 배틀',
      short: '게임 대결',
      bpm: 138,
      leadWave: 'square',
      bassWave: 'triangle',
      melody: [
        'A4', 'C5', 'E5', 'A5', 'G5', 'E5', 'C5', 'E5',
        'F5', 'E5', 'D5', 'C5', 'B4', 'E5', 'G5', null,
        'A4', 'C5', 'E5', 'A5', 'B5', 'A5', 'G5', 'E5',
        'F5', 'G5', 'A5', 'E5', 'A5', null, null, null,
      ],
      bass: [
        'A3', 'E3', 'A3', 'E3', 'G3', 'D3', 'G3', 'D3',
        'F3', 'C3', 'F3', 'C3', 'E3', 'B3', 'E3', 'G3',
        'A3', 'E3', 'A3', 'E3', 'C3', 'G3', 'C3', 'G3',
        'F3', 'G3', 'E3', 'E3', 'A3', null, 'E3', null,
      ],
    },
    search: {
      id: 'search',
      tag: '원소 백과 탐색 중',
      title: '척척박사 호기심 송',
      short: '백과 검색',
      bpm: 106,
      leadWave: 'triangle',
      bassWave: 'sine',
      melody: [
        'Eb5', 'G5', 'Bb5', 'G5', 'Ab5', 'G5', 'F5', null,
        'Eb5', 'F5', 'G5', 'Bb5', 'C6', null, 'Bb5', null,
        'Ab5', 'G5', 'F5', 'Eb5', 'F5', 'G5', 'Ab5', 'Bb5',
        'G5', 'F5', 'Eb5', 'D5', 'Eb5', null, null, null,
      ],
      bass: [
        'Eb3', null, 'Bb3', null, 'Ab3', null, 'Eb3', null,
        'Eb3', null, 'G3', null, 'Ab3', null, 'Bb3', null,
        'F3', null, 'C4', null, 'Bb3', null, 'F3', null,
        'Eb3', null, 'Bb3', null, 'Eb3', null, null, null,
      ],
    },
  };

  // 저장된 설정 불러오기
  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      return JSON.parse(raw) || {};
    } catch {
      return {};
    }
  }

  const saved = loadPrefs();
  const state = {
    enabled: Boolean(saved.enabled),
    autoMode: saved.autoMode !== undefined ? Boolean(saved.autoMode) : true,
    sfxEnabled: saved.sfxEnabled !== undefined ? Boolean(saved.sfxEnabled) : true,
    volume: typeof saved.volume === 'number' ? saved.volume : 0.36,
    scene: 'explore',
    manualScene: saved.manualScene || 'explore',
    customTag: '',
    step: 0,
    timerId: null,
    isUnlocked: false,
    panelOpen: false,
  };

  let audioCtx = null;
  let masterGain = null;
  let filterNode = null;

  function savePrefs() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          enabled: state.enabled,
          autoMode: state.autoMode,
          sfxEnabled: state.sfxEnabled,
          volume: state.volume,
          manualScene: state.manualScene,
        })
      );
    } catch {
      // ignore storage errors
    }
  }

  function ensureAudio() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      audioCtx = new AudioContextClass();
      filterNode = audioCtx.createBiquadFilter();
      filterNode.type = 'lowpass';
      filterNode.frequency.value = getTimeOfDayMood().filterHz;

      masterGain = audioCtx.createGain();
      masterGain.gain.value = state.volume * 0.35;

      filterNode.connect(masterGain);
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().then(() => {
        state.isUnlocked = true;
        updateUI();
      }).catch(() => {});
    } else {
      state.isUnlocked = true;
    }
    return audioCtx;
  }

  function playTone(freq, duration, wave = 'triangle', vol = 0.25, startOffset = 0, bypassFilter = false) {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime + startOffset;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);

    // 부드러운 ADSR 엔벨로프 (귀에 편안한 마림바/오르골 질감)
    const peak = wave === 'square' ? vol * 0.32 : vol;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(peak * 0.45, now + duration * 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    if (bypassFilter && masterGain) {
      gain.connect(masterGain);
    } else if (filterNode) {
      gain.connect(filterNode);
    }

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  function getActiveSceneObj() {
    const key = state.autoMode ? state.scene : state.manualScene;
    return SCENES[key] || SCENES.explore;
  }

  function stopLoop() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function startLoop() {
    stopLoop();
    if (!state.enabled) return;
    const ctx = ensureAudio();
    if (!ctx) return;

    const sceneObj = getActiveSceneObj();
    const mood = getTimeOfDayMood();
    if (filterNode) {
      filterNode.frequency.setTargetAtTime(mood.filterHz, ctx.currentTime, 0.2);
    }

    const effectiveBpm = sceneObj.bpm * mood.tempoScale;
    const stepMs = Math.round((60 / effectiveBpm / 2) * 1000); // 8분음표 스텝

    const tick = () => {
      if (!state.enabled || !audioCtx || audioCtx.state !== 'running') return;
      const cur = getActiveSceneObj();
      const idx = state.step % cur.melody.length;
      const melNote = cur.melody[idx];
      const bassNote = cur.bass[idx];
      const dur = (stepMs / 1000) * 1.45;

      if (melNote && NOTE[melNote]) {
        playTone(NOTE[melNote], dur, cur.leadWave, 0.28);
      }
      if (bassNote && NOTE[bassNote]) {
        playTone(NOTE[bassNote], dur * 1.35, cur.bassWave, 0.20);
      }
      state.step += 1;
    };

    tick();
    state.timerId = setInterval(tick, stepMs);
  }

  function setScene(sceneId, customTag = '') {
    if (!SCENES[sceneId]) return;
    const changed = state.scene !== sceneId;
    state.scene = sceneId;
    state.customTag = customTag;
    if (changed && state.enabled && state.autoMode) {
      state.step = 0;
      startLoop();
    }
    updateUI();
  }

  function togglePlay() {
    state.enabled = !state.enabled;
    savePrefs();
    if (state.enabled) {
      ensureAudio();
      startLoop();
    } else {
      stopLoop();
    }
    updateUI();
  }

  function playSfx(type) {
    if (!state.sfxEnabled) return;
    const ctx = ensureAudio();
    if (!ctx) return;

    // AudioContext가 막 켜졌다면 살짝 뒤에 재생
    const fire = () => {
      if (type === 'click') {
        playTone(620, 0.08, 'sine', 0.22, 0, true);
      } else if (type === 'flip') {
        playTone(440, 0.07, 'triangle', 0.2, 0, true);
        playTone(660, 0.09, 'triangle', 0.18, 0.05, true);
      } else if (type === 'correct' || type === 'match') {
        playTone(NOTE.C5, 0.14, 'triangle', 0.3, 0, true);
        playTone(NOTE.E5, 0.14, 'triangle', 0.3, 0.09, true);
        playTone(NOTE.G5, 0.18, 'triangle', 0.32, 0.18, true);
        playTone(NOTE.C6, 0.32, 'sine', 0.32, 0.27, true);
      } else if (type === 'wrong') {
        playTone(NOTE.G3, 0.14, 'triangle', 0.28, 0, true);
        playTone(NOTE.Eb3, 0.24, 'triangle', 0.26, 0.12, true);
      } else if (type === 'bingo' || type === 'win') {
        const fanfare = [
          [NOTE.C5, 0.00, 0.14],
          [NOTE.E5, 0.11, 0.14],
          [NOTE.G5, 0.22, 0.14],
          [NOTE.C6, 0.34, 0.24],
          [NOTE.G5, 0.54, 0.12],
          [NOTE.C6, 0.68, 0.48],
        ];
        fanfare.forEach(([f, off, d]) => playTone(f, d, 'triangle', 0.36, off, true));
      } else if (type === 'lose') {
        playTone(NOTE.E4, 0.16, 'triangle', 0.25, 0, true);
        playTone(NOTE.D4, 0.16, 'triangle', 0.25, 0.15, true);
        playTone(NOTE.C4, 0.34, 'triangle', 0.25, 0.30, true);
      }
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(fire).catch(() => {});
    } else {
      fire();
    }
  }

  // --------------------------------------------------------------------------
  // Floating Real-time Music Box Widget UI
  // --------------------------------------------------------------------------
  let widgetEl = null;

  function buildWidget() {
    if (document.getElementById('chem-music-dock')) return;
    const dock = document.createElement('div');
    dock.id = 'chem-music-dock';
    dock.className = 'music-dock';
    dock.setAttribute('aria-label', '실시간 상황 맞춤 음악 플레이어');

    const sceneButtonsHtml = Object.values(SCENES)
      .map(
        (sc) => `
          <button type="button" class="music-scene-chip" data-scene="${sc.id}">
            ${sc.short}
          </button>
        `
      )
      .join('');

    dock.innerHTML = `
      <div class="music-popover" id="music-popover" hidden>
        <div class="music-popover-head">
          <strong>실시간 실험실 뮤직 박스</strong>
          <span class="music-time-badge" id="music-time-badge">${getTimeOfDayMood().label}</span>
        </div>
        <p class="music-popover-desc" id="music-popover-desc">
          현재 화면과 활동에 맞춰 배경음악이 실시간으로 바뀌어요.
        </p>

        <label class="music-toggle-row">
          <span>실시간 상황 자동 전환</span>
          <input type="checkbox" id="music-auto-toggle" ${state.autoMode ? 'checked' : ''}>
        </label>

        <div class="music-scene-grid" id="music-scene-grid">
          ${sceneButtonsHtml}
        </div>

        <div class="music-vol-row">
          <label for="music-volume">음량</label>
          <input type="range" id="music-volume" min="0" max="100" value="${Math.round(state.volume * 100)}">
        </div>

        <label class="music-toggle-row">
          <span>퀴즈·게임 효과음 켜기</span>
          <input type="checkbox" id="music-sfx-toggle" ${state.sfxEnabled ? 'checked' : ''}>
        </label>
      </div>

      <div class="music-pill">
        <button type="button" class="music-play-btn" id="music-play-btn" aria-label="배경음악 켜기 또는 끄기">
          <span class="music-eq" id="music-eq" aria-hidden="true">
            <span></span><span></span><span></span><span></span>
          </span>
          <span class="music-play-label" id="music-play-label">상황별 노래 켜기</span>
        </button>
        <div class="music-meta" id="music-meta">
          <span class="music-situation" id="music-situation">도감 탐험 중</span>
          <span class="music-song-name" id="music-song-name">반짝이는 화학 실험실</span>
        </div>
        <button type="button" class="music-settings-btn" id="music-settings-btn" aria-expanded="false" aria-label="음악 설정 열기">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M9 18V5l12-2v13"/>
            <circle cx="6" cy="18" r="3"/>
            <circle cx="18" cy="16" r="3"/>
          </svg>
        </button>
      </div>
    `;

    document.body.appendChild(dock);
    widgetEl = dock;

    dock.querySelector('#music-play-btn').addEventListener('click', togglePlay);
    dock.querySelector('#music-settings-btn').addEventListener('click', () => {
      state.panelOpen = !state.panelOpen;
      dock.querySelector('#music-popover').hidden = !state.panelOpen;
      dock.querySelector('#music-settings-btn').setAttribute('aria-expanded', String(state.panelOpen));
    });

    dock.querySelector('#music-auto-toggle').addEventListener('change', (e) => {
      state.autoMode = e.target.checked;
      savePrefs();
      if (state.enabled) startLoop();
      updateUI();
    });

    dock.querySelector('#music-sfx-toggle').addEventListener('change', (e) => {
      state.sfxEnabled = e.target.checked;
      savePrefs();
      if (state.sfxEnabled) playSfx('click');
    });

    dock.querySelector('#music-volume').addEventListener('input', (e) => {
      state.volume = Number(e.target.value) / 100;
      if (masterGain && audioCtx) {
        masterGain.gain.setTargetAtTime(state.volume * 0.35, audioCtx.currentTime, 0.05);
      }
      savePrefs();
    });

    dock.querySelectorAll('.music-scene-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.autoMode = false;
        state.manualScene = btn.dataset.scene;
        dock.querySelector('#music-auto-toggle').checked = false;
        savePrefs();
        if (!state.enabled) {
          state.enabled = true;
          savePrefs();
          ensureAudio();
        }
        state.step = 0;
        startLoop();
        updateUI();
      });
    });

    // 이전 페이지에서 켜 두었다면 첫 사용자 클릭 시 부드럽게 이어서 재생
    if (state.enabled) {
      const unlockOnce = () => {
        if (state.enabled && (!audioCtx || audioCtx.state === 'suspended')) {
          ensureAudio();
          startLoop();
          updateUI();
        }
        document.removeEventListener('pointerdown', unlockOnce);
        document.removeEventListener('keydown', unlockOnce);
      };
      document.addEventListener('pointerdown', unlockOnce, { once: true });
      document.addEventListener('keydown', unlockOnce, { once: true });
    }

    updateUI();
  }

  function updateUI() {
    if (!widgetEl) return;
    const active = getActiveSceneObj();
    const playBtn = widgetEl.querySelector('#music-play-btn');
    const playLabel = widgetEl.querySelector('#music-play-label');
    const eq = widgetEl.querySelector('#music-eq');
    const sitEl = widgetEl.querySelector('#music-situation');
    const songEl = widgetEl.querySelector('#music-song-name');
    const timeEl = widgetEl.querySelector('#music-time-badge');

    const isActuallyPlaying = state.enabled && audioCtx && audioCtx.state === 'running';
    playBtn.classList.toggle('is-playing', state.enabled);
    eq.classList.toggle('is-active', isActuallyPlaying);

    if (state.enabled && !isActuallyPlaying) {
      playLabel.textContent = '눌러서 이어 듣기';
    } else {
      playLabel.textContent = state.enabled ? '노래 끄기' : '상황별 노래 켜기';
    }

    const displayTag = state.autoMode
      ? (state.customTag || active.tag)
      : `직접 선택 · ${active.short}`;

    sitEl.textContent = displayTag;
    songEl.textContent = active.title;
    if (timeEl) timeEl.textContent = getTimeOfDayMood().label;

    widgetEl.querySelectorAll('.music-scene-chip').forEach((btn) => {
      const isActive = btn.dataset.scene === active.id;
      btn.setAttribute('aria-pressed', String(isActive));
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildWidget);
  } else {
    buildWidget();
  }

  return {
    setScene,
    playSfx,
    togglePlay,
    SCENES,
  };
})();
