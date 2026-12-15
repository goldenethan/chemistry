/* ==========================================================================
   생활 속 화학 실험실 — 원소 게임방 스크립트 (games.html)
   1. 원소 빙고  2. 원소 메모리 게임  3. 원소 카드놀이  4. 물건 조합 실험실
   ========================================================================== */

(() => {
  const { CATEGORY_META, ELEMENTS, ELEMENT_MAP, SCHOOL_SUPPLIES } = window.CHEM_DATA;
  const music = window.CHEM_MUSIC || {
    setScene: () => {},
    playSfx: () => {},
  };

  // 초등 핵심 원소 + 거실·학용품에 자주 나오는 친숙한 원소 풀 (약 34개)
  const GAME_ELEMENT_SYMBOLS = [
    'H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne',
    'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca',
    'Ti', 'Cr', 'Mn', 'Fe', 'Co', 'Ni', 'Cu', 'Zn', 'Ga', 'Ag',
    'In', 'Sn', 'I', 'Nd', 'Eu', 'W', 'Au',
  ];

  const GAME_ELEMENTS = GAME_ELEMENT_SYMBOLS.map((sym) => ELEMENT_MAP[sym]).filter(Boolean);

  // 각 원소가 도감 물건 몇 개에 들어 있는지 계산 (카드 배틀 "생활 활용도" 능력치)
  const USAGE_COUNT = {};
  const USAGE_ITEMS = {};
  SCHOOL_SUPPLIES.forEach((item) => {
    item.elements.forEach((e) => {
      USAGE_COUNT[e.symbol] = (USAGE_COUNT[e.symbol] || 0) + 1;
      if (!USAGE_ITEMS[e.symbol]) USAGE_ITEMS[e.symbol] = [];
      USAGE_ITEMS[e.symbol].push(item.name);
    });
  });

  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // --------------------------------------------------------------------------
  // Tab Switcher + Real-time Music Context Sync
  // --------------------------------------------------------------------------
  const gameTabs = document.querySelectorAll('.game-tab');
  const panels = {
    bingo: document.getElementById('panel-bingo'),
    memory: document.getElementById('panel-memory'),
    cards: document.getElementById('panel-cards'),
    craft: document.getElementById('panel-craft'),
  };

  let activeGame = 'bingo';

  function switchGame(gameKey) {
    if (!panels[gameKey]) return;
    activeGame = gameKey;
    gameTabs.forEach((tab) => {
      tab.setAttribute('aria-selected', String(tab.dataset.game === gameKey));
    });
    Object.entries(panels).forEach(([k, el]) => {
      el.hidden = k !== gameKey;
    });

    if (gameKey === 'bingo') music.setScene('quiz', '원소 빙고 추리 중');
    else if (gameKey === 'memory') music.setScene('quiz', '원소 메모리 게임 중');
    else if (gameKey === 'cards') music.setScene('battle', '원소 카드 대결 중');
    else if (gameKey === 'craft') music.setScene('battle', '물건 조합 실험 중');
  }

  gameTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      music.playSfx('click');
      switchGame(tab.dataset.game);
    });
  });

  // ==========================================================================
  // GAME 1: 원소 빙고 (Element Bingo)
  // ==========================================================================
  const bingoState = {
    size: 3, // 3 (3x3, target 2 lines) or 4 (4x4, target 3 lines)
    targetLines: 2,
    cells: [], // array of element objects
    marked: [], // array of booleans
    winningCellIndices: new Set(),
    queue: [],
    currentTarget: null,
    completedLines: 0,
    won: false,
    hideNames: false,
    extraHintShown: false,
  };

  const bingoBoardEl = document.getElementById('bingo-board');
  const bingoLinesPill = document.getElementById('bingo-lines-pill');
  const bingoHitsPill = document.getElementById('bingo-hits-pill');
  const bingoClueBadge = document.getElementById('bingo-clue-badge');
  const bingoClueText = document.getElementById('bingo-clue-text');
  const bingoClueExtra = document.getElementById('bingo-clue-extra');
  const bingoFeedback = document.getElementById('bingo-feedback');
  const bingoSize3Btn = document.getElementById('bingo-size-3');
  const bingoSize4Btn = document.getElementById('bingo-size-4');
  const bingoHideNamesCb = document.getElementById('bingo-hide-names');
  const bingoNewBtn = document.getElementById('bingo-new-btn');
  const bingoHintBtn = document.getElementById('bingo-hint-btn');
  const bingoSkipBtn = document.getElementById('bingo-skip-btn');

  function getBingoLines(size) {
    const lines = [];
    for (let r = 0; r < size; r++) {
      lines.push(Array.from({ length: size }, (_, c) => r * size + c));
    }
    for (let c = 0; c < size; c++) {
      lines.push(Array.from({ length: size }, (_, r) => r * size + c));
    }
    lines.push(Array.from({ length: size }, (_, i) => i * size + i));
    lines.push(Array.from({ length: size }, (_, i) => i * size + (size - 1 - i)));
    return lines;
  }

  function buildBingoClue(el) {
    const items = USAGE_ITEMS[el.symbol] || [];
    const rep = el.representative ? el.representative.name : '';
    const catLabel = CATEGORY_META[el.category] ? CATEGORY_META[el.category].label : '';
    const sampleItems = items.slice(0, 2).join(', ');
    let clue = el.summary;
    // 정답 이름이 문장에 직접 나오면 가려 줘요
    clue = clue.replaceAll(el.nameKo, 'OO');
    const itemLine = sampleItems
      ? `대표 물건: ${rep} / 우리 주변: ${sampleItems}`
      : `대표 물건: ${rep}`;
    return {
      main: clue,
      extra: `추가 힌트 — 원자번호 ${el.number}번 · ${catLabel} · ${itemLine}`,
    };
  }

  function initBingo(size = bingoState.size) {
    bingoState.size = size;
    bingoState.targetLines = size === 3 ? 2 : 3;
    const total = size * size;
    bingoState.cells = shuffle(GAME_ELEMENTS).slice(0, total);
    bingoState.marked = Array(total).fill(false);
    bingoState.winningCellIndices.clear();
    bingoState.queue = shuffle(bingoState.cells.map((el) => el.symbol));
    bingoState.completedLines = 0;
    bingoState.won = false;
    bingoState.extraHintShown = false;

    bingoSize3Btn.setAttribute('aria-pressed', String(size === 3));
    bingoSize4Btn.setAttribute('aria-pressed', String(size === 4));
    bingoBoardEl.className = `bingo-board size-${size}`;
    bingoFeedback.hidden = true;

    pickNextBingoClue();
    renderBingo();
  }

  function pickNextBingoClue() {
    const remaining = bingoState.cells.filter((_, idx) => !bingoState.marked[idx]);
    if (remaining.length === 0) {
      bingoState.currentTarget = null;
      return;
    }
    const unmarkedSet = new Set(remaining.map((el) => el.symbol));
    let nextSym = null;
    while (bingoState.queue.length > 0) {
      const cand = bingoState.queue.shift();
      if (unmarkedSet.has(cand)) {
        nextSym = cand;
        break;
      }
    }
    if (!nextSym) {
      bingoState.queue = shuffle(remaining.map((el) => el.symbol));
      nextSym = bingoState.queue.shift();
    }
    bingoState.currentTarget = ELEMENT_MAP[nextSym];
    bingoState.extraHintShown = false;
    renderBingoClue();
  }

  function renderBingoClue() {
    if (bingoState.won) {
      bingoClueBadge.textContent = 'BINGO 완성!';
      bingoClueText.textContent = `축하해요! ${bingoState.completedLines}줄 원소 빙고를 완성했어요! "새 빙고판 만들기"를 눌러 또 도전해 보세요.`;
      bingoClueExtra.textContent = '';
      return;
    }
    if (!bingoState.currentTarget) return;
    const clueObj = buildBingoClue(bingoState.currentTarget);
    bingoClueBadge.textContent = `원소 찾기 힌트 (원자번호 ${bingoState.currentTarget.number}번)`;
    bingoClueText.textContent = clueObj.main;
    bingoClueExtra.textContent = bingoState.extraHintShown ? clueObj.extra : '힌트가 어렵다면 아래 "추가 힌트 보기"를 눌러 보세요!';
  }

  function checkBingoLines() {
    const lines = getBingoLines(bingoState.size);
    let count = 0;
    const winSet = new Set();
    lines.forEach((line) => {
      if (line.every((idx) => bingoState.marked[idx])) {
        count += 1;
        line.forEach((idx) => winSet.add(idx));
      }
    });
    bingoState.completedLines = count;
    bingoState.winningCellIndices = winSet;
  }

  function renderBingo() {
    const hits = bingoState.marked.filter(Boolean).length;
    bingoLinesPill.textContent = `완성 ${bingoState.completedLines} / ${bingoState.targetLines}줄`;
    bingoLinesPill.classList.toggle('is-complete', bingoState.won);
    bingoHitsPill.textContent = `찾은 원소 ${hits}개`;

    bingoBoardEl.innerHTML = '';
    bingoState.cells.forEach((el, idx) => {
      const isMarked = bingoState.marked[idx];
      const isWinLine = bingoState.winningCellIndices.has(idx);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `bingo-cell cat-${el.category}${isMarked ? ' is-marked' : ''}${isWinLine ? ' is-win-line' : ''}`;
      btn.disabled = isMarked || bingoState.won;
      btn.innerHTML = `
        <span class="bingo-cell-num">${el.number}</span>
        <strong class="bingo-cell-sym">${el.symbol}</strong>
        <span class="bingo-cell-name">${bingoState.hideNames && !isMarked ? '???' : el.nameKo}</span>
        ${isMarked ? '<span class="bingo-stamp" aria-hidden="true">★</span>' : ''}
      `;
      btn.addEventListener('click', () => handleBingoClick(idx, btn));
      bingoBoardEl.appendChild(btn);
    });
  }

  function handleBingoClick(idx, btnEl) {
    if (bingoState.won || !bingoState.currentTarget || bingoState.marked[idx]) return;
    const picked = bingoState.cells[idx];

    if (picked.symbol === bingoState.currentTarget.symbol) {
      bingoState.marked[idx] = true;
      const prevLines = bingoState.completedLines;
      checkBingoLines();

      if (bingoState.completedLines >= bingoState.targetLines) {
        bingoState.won = true;
        music.playSfx('bingo');
        music.setScene('battle', '원소 빙고 대성공!');
        bingoFeedback.hidden = false;
        bingoFeedback.className = 'game-feedback-banner is-win';
        bingoFeedback.textContent = `빙고! ${picked.nameKo}(${picked.symbol})까지 찾아 ${bingoState.completedLines}줄 완성했어요!`;
      } else {
        if (bingoState.completedLines > prevLines) {
          music.playSfx('bingo');
          bingoFeedback.hidden = false;
          bingoFeedback.className = 'game-feedback-banner is-good';
          bingoFeedback.textContent = `야호! ${bingoState.completedLines}줄 빙고 달성! 목표(${bingoState.targetLines}줄)까지 조금만 더!`;
        } else {
          music.playSfx('correct');
          bingoFeedback.hidden = false;
          bingoFeedback.className = 'game-feedback-banner is-good';
          bingoFeedback.textContent = `정답! ${picked.nameKo}(${picked.symbol}) 도장을 쾅 찍었어요!`;
        }
        pickNextBingoClue();
      }
      renderBingoClue();
      renderBingo();
    } else {
      music.playSfx('wrong');
      btnEl.classList.remove('is-shake');
      void btnEl.offsetWidth;
      btnEl.classList.add('is-shake');
      bingoFeedback.hidden = false;
      bingoFeedback.className = 'game-feedback-banner is-wrong';
      bingoFeedback.textContent = `앗! 누른 칸은 ${picked.nameKo}(${picked.symbol}, ${picked.number}번)이에요. 힌트를 다시 살펴볼까요?`;
    }
  }

  bingoSize3Btn.addEventListener('click', () => { music.playSfx('click'); initBingo(3); });
  bingoSize4Btn.addEventListener('click', () => { music.playSfx('click'); initBingo(4); });
  bingoNewBtn.addEventListener('click', () => { music.playSfx('click'); initBingo(bingoState.size); });
  bingoHideNamesCb.addEventListener('change', (e) => {
    bingoState.hideNames = e.target.checked;
    renderBingo();
  });
  bingoHintBtn.addEventListener('click', () => {
    music.playSfx('click');
    bingoState.extraHintShown = true;
    renderBingoClue();
  });
  bingoSkipBtn.addEventListener('click', () => {
    if (bingoState.won) return;
    music.playSfx('click');
    if (bingoState.currentTarget) {
      bingoState.queue.push(bingoState.currentTarget.symbol);
    }
    pickNextBingoClue();
  });

  // ==========================================================================
  // GAME 2: 원소 메모리 게임 (Element Memory Match)
  // ==========================================================================
  const memState = {
    pairs: 6,
    mode: 'match', // 'match' (Symbol <-> Name+Object) | 'same' (Same card)
    cards: [],
    flipped: [],
    matchedPairs: 0,
    moves: 0,
    locked: false,
    seconds: 0,
    timerId: null,
  };

  const memGridEl = document.getElementById('memory-grid');
  const memPairsPill = document.getElementById('mem-pairs-pill');
  const memMovesPill = document.getElementById('mem-moves-pill');
  const memTimePill = document.getElementById('mem-time-pill');
  const memFactBar = document.getElementById('mem-fact-bar');
  const memRestartBtn = document.getElementById('mem-restart-btn');
  const memSizeBtns = document.querySelectorAll('.mem-size-btn');
  const memModeBtns = document.querySelectorAll('.mem-mode-btn');

  function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function stopMemTimer() {
    if (memState.timerId) {
      clearInterval(memState.timerId);
      memState.timerId = null;
    }
  }

  function startMemTimer() {
    stopMemTimer();
    memState.timerId = setInterval(() => {
      memState.seconds += 1;
      memTimePill.textContent = formatTime(memState.seconds);
    }, 1000);
  }

  function initMemory() {
    stopMemTimer();
    const chosen = shuffle(GAME_ELEMENTS).slice(0, memState.pairs);
    const deck = [];

    chosen.forEach((el) => {
      if (memState.mode === 'match') {
        deck.push({ id: `${el.symbol}-sym`, symbol: el.symbol, kind: 'symbol', el, matched: false, flipped: false });
        deck.push({ id: `${el.symbol}-info`, symbol: el.symbol, kind: 'info', el, matched: false, flipped: false });
      } else {
        deck.push({ id: `${el.symbol}-a`, symbol: el.symbol, kind: 'full', el, matched: false, flipped: false });
        deck.push({ id: `${el.symbol}-b`, symbol: el.symbol, kind: 'full', el, matched: false, flipped: false });
      }
    });

    memState.cards = shuffle(deck);
    memState.flipped = [];
    memState.matchedPairs = 0;
    memState.moves = 0;
    memState.locked = false;
    memState.seconds = 0;

    memPairsPill.textContent = `맞힌 짝 0 / ${memState.pairs}`;
    memPairsPill.classList.remove('is-complete');
    memMovesPill.textContent = '뒤집기 0회';
    memTimePill.textContent = '00:00';
    memFactBar.className = 'memory-fact-bar';
    memFactBar.textContent = memState.mode === 'match'
      ? '원소 기호 카드와 이름·대표 물건 카드를 짝지어 보세요!'
      : '똑같은 원소 카드 두 장을 찾아 짝을 맞춰 보세요!';

    memGridEl.className = `memory-grid pairs-${memState.pairs}`;
    renderMemoryBoard();
  }

  function renderMemoryBoard() {
    memGridEl.innerHTML = '';
    memState.cards.forEach((card, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mem-card${card.flipped ? ' is-flipped' : ''}${card.matched ? ' is-matched' : ''}`;
      btn.dataset.idx = String(idx);
      btn.setAttribute('aria-label', card.flipped || card.matched ? `${card.el.nameKo} 카드` : `뒷면 카드 ${idx + 1}`);

      let frontContent = '';
      if (card.kind === 'symbol') {
        frontContent = `
          <span class="mem-num">${card.el.number}</span>
          <strong class="mem-sym">${card.el.symbol}</strong>
          <span class="mem-tag">원소 기호</span>
        `;
      } else if (card.kind === 'info') {
        const rep = card.el.representative ? card.el.representative.name : '';
        frontContent = `
          <strong class="mem-ko">${card.el.nameKo}</strong>
          <span class="mem-rep">${rep}</span>
        `;
      } else {
        frontContent = `
          <span class="mem-num">${card.el.number}</span>
          <strong class="mem-sym">${card.el.symbol}</strong>
          <span class="mem-ko-sm">${card.el.nameKo}</span>
        `;
      }

      btn.innerHTML = `
        <span class="mem-card-inner">
          <span class="mem-face mem-back" aria-hidden="true">
            <span class="mem-back-mark">⚗️</span>
            <span class="mem-back-label">화학 카드</span>
          </span>
          <span class="mem-face mem-front cat-${card.el.category}">
            ${frontContent}
          </span>
        </span>
      `;

      btn.addEventListener('click', () => handleMemoryFlip(idx));
      memGridEl.appendChild(btn);
    });
  }

  function handleMemoryFlip(idx) {
    if (memState.locked) return;
    const card = memState.cards[idx];
    if (card.flipped || card.matched) return;

    if (!memState.timerId) startMemTimer();

    card.flipped = true;
    memState.flipped.push(idx);
    music.playSfx('flip');
    updateMemoryCardVisual(idx);

    if (memState.flipped.length === 2) {
      memState.moves += 1;
      memMovesPill.textContent = `뒤집기 ${memState.moves}회`;
      memState.locked = true;

      const [i1, i2] = memState.flipped;
      const c1 = memState.cards[i1];
      const c2 = memState.cards[i2];

      if (c1.symbol === c2.symbol) {
        c1.matched = true;
        c2.matched = true;
        memState.matchedPairs += 1;
        memState.flipped = [];
        memState.locked = false;

        memPairsPill.textContent = `맞힌 짝 ${memState.matchedPairs} / ${memState.pairs}`;
        updateMemoryCardVisual(i1);
        updateMemoryCardVisual(i2);

        if (memState.matchedPairs === memState.pairs) {
          stopMemTimer();
          memPairsPill.classList.add('is-complete');
          music.playSfx('win');
          memFactBar.className = 'memory-fact-bar is-win';
          memFactBar.innerHTML = `모두 맞혔어요! <strong>${memState.moves}회</strong> 만에 <strong>${formatTime(memState.seconds)}</strong> 기록으로 클리어!`;
        } else {
          music.playSfx('match');
          memFactBar.className = 'memory-fact-bar is-good';
          memFactBar.innerHTML = `짝꿍 성공! <strong>${c1.el.nameKo}(${c1.el.symbol})</strong> — ${c1.el.summary}`;
        }
      } else {
        setTimeout(() => {
          c1.flipped = false;
          c2.flipped = false;
          memState.flipped = [];
          memState.locked = false;
          updateMemoryCardVisual(i1);
          updateMemoryCardVisual(i2);
        }, 780);
      }
    }
  }

  function updateMemoryCardVisual(idx) {
    const btn = memGridEl.querySelector(`.mem-card[data-idx="${idx}"]`);
    if (!btn) return;
    const card = memState.cards[idx];
    btn.classList.toggle('is-flipped', card.flipped);
    btn.classList.toggle('is-matched', card.matched);
  }

  memSizeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      music.playSfx('click');
      memState.pairs = Number(btn.dataset.pairs);
      memSizeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      initMemory();
    });
  });

  memModeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      music.playSfx('click');
      memState.mode = btn.dataset.mode;
      memModeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      initMemory();
    });
  });

  memRestartBtn.addEventListener('click', () => {
    music.playSfx('click');
    initMemory();
  });

  // ==========================================================================
  // GAME 3: 원소 카드놀이 — 원소 능력 대결 (Element Card Battle)
  // ==========================================================================
  const cardState = {
    totalRounds: 7,
    round: 1,
    playerScore: 0,
    botScore: 0,
    playerDeck: [],
    botDeck: [],
    revealed: false,
    chosenStat: null,
    finished: false,
    history: [],
  };

  const cardRoundPill = document.getElementById('card-round-pill');
  const cardScorePill = document.getElementById('card-score-pill');
  const playerSlotEl = document.getElementById('player-card-slot');
  const botSlotEl = document.getElementById('bot-card-slot');
  const battleResultEl = document.getElementById('battle-result-box');
  const cardNextBtn = document.getElementById('card-next-btn');
  const cardNewBtn = document.getElementById('card-new-btn');
  const battleLogEl = document.getElementById('battle-log');

  function getElementCardStats(el) {
    return {
      number: { label: '원자번호 (양성자 수)', value: el.number, unit: '번' },
      shells: { label: '전자 껍질 층수', value: el.shells.length, unit: '층' },
      usage:  { label: '도감 속 생활 물건 수', value: USAGE_COUNT[el.symbol] || 1, unit: '개' },
      light:  { label: '가벼움 지수', value: 120 - el.number, unit: '점' },
    };
  }

  function initCardBattle() {
    const shuffled = shuffle(GAME_ELEMENTS);
    cardState.playerDeck = shuffled.slice(0, cardState.totalRounds);
    cardState.botDeck = shuffled.slice(cardState.totalRounds, cardState.totalRounds * 2);
    cardState.round = 1;
    cardState.playerScore = 0;
    cardState.botScore = 0;
    cardState.revealed = false;
    cardState.chosenStat = null;
    cardState.finished = false;
    cardState.history = [];

    battleLogEl.innerHTML = '';
    battleResultEl.className = 'battle-result-box';
    battleResultEl.textContent = '왼쪽 내 카드에서 케미봇을 이길 과학 능력 버튼을 눌러 주세요!';
    cardNextBtn.hidden = true;

    renderCardBattle();
  }

  function renderBattleCardHtml(el, isPlayer, isHidden, highlightStat) {
    if (isHidden) {
      return `
        <div class="chem-trump-card is-hidden-card">
          <div class="trump-back-icon">🤖</div>
          <strong>케미봇의 비밀 원소 카드</strong>
          <p>왼쪽에서 대결할 능력을 고르면<br>케미봇의 카드가 공개돼요!</p>
        </div>
      `;
    }
    const stats = getElementCardStats(el);
    const rep = el.representative ? el.representative.name : '';
    const catLabel = CATEGORY_META[el.category] ? CATEGORY_META[el.category].short : '';

    const statsHtml = Object.entries(stats)
      .map(([key, st]) => {
        const isChosen = highlightStat === key;
        if (isPlayer && !cardState.revealed) {
          return `
            <button type="button" class="trump-stat-btn" data-stat="${key}">
              <span>${st.label}</span>
              <strong>${st.value}${st.unit}</strong>
            </button>
          `;
        }
        return `
          <div class="trump-stat-row${isChosen ? ' is-chosen' : ''}">
            <span>${st.label}</span>
            <strong>${st.value}${st.unit}</strong>
          </div>
        `;
      })
      .join('');

    return `
      <div class="chem-trump-card cat-${el.category}">
        <div class="trump-top">
          <span class="trump-num">No.${el.number}</span>
          <span class="trump-cat">${catLabel}</span>
        </div>
        <div class="trump-emblem">
          <strong class="trump-sym">${el.symbol}</strong>
          <span class="trump-name">${el.nameKo} (${el.nameEn})</span>
        </div>
        <div class="trump-rep">대표 물건: ${rep}</div>
        <div class="trump-stats">${statsHtml}</div>
      </div>
    `;
  }

  function renderCardBattle() {
    const idx = cardState.round - 1;
    const pEl = cardState.playerDeck[idx];
    const bEl = cardState.botDeck[idx];

    cardRoundPill.textContent = `라운드 ${cardState.round} / ${cardState.totalRounds}`;
    cardScorePill.textContent = `나 ${cardState.playerScore} : ${cardState.botScore} 케미봇`;

    playerSlotEl.innerHTML = renderBattleCardHtml(pEl, true, false, cardState.chosenStat);
    botSlotEl.innerHTML = renderBattleCardHtml(bEl, false, !cardState.revealed, cardState.chosenStat);

    if (!cardState.revealed) {
      playerSlotEl.querySelectorAll('.trump-stat-btn').forEach((btn) => {
        btn.addEventListener('click', () => resolveCardRound(btn.dataset.stat));
      });
    }
  }

  function resolveCardRound(statKey) {
    if (cardState.revealed) return;
    const idx = cardState.round - 1;
    const pEl = cardState.playerDeck[idx];
    const bEl = cardState.botDeck[idx];
    const pStat = getElementCardStats(pEl)[statKey];
    const bStat = getElementCardStats(bEl)[statKey];

    cardState.revealed = true;
    cardState.chosenStat = statKey;

    let outcome = 'draw';
    if (pStat.value > bStat.value) {
      outcome = 'win';
      cardState.playerScore += 1;
      music.playSfx('correct');
      battleResultEl.className = 'battle-result-box is-win';
      battleResultEl.innerHTML = `<strong>승리!</strong> 나의 ${pEl.nameKo}(${pStat.value}${pStat.unit})이(가) 케미봇의 ${bEl.nameKo}(${bStat.value}${bStat.unit})을(를) 이겼어요!`;
    } else if (pStat.value < bStat.value) {
      outcome = 'lose';
      cardState.botScore += 1;
      music.playSfx('wrong');
      battleResultEl.className = 'battle-result-box is-lose';
      battleResultEl.innerHTML = `<strong>아쉬워요!</strong> 케미봇의 ${bEl.nameKo}(${bStat.value}${bStat.unit})이(가) ${pStat.label}에서 앞섰어요.`;
    } else {
      music.playSfx('click');
      battleResultEl.className = 'battle-result-box is-draw';
      battleResultEl.innerHTML = `<strong>무승부!</strong> 두 원소 모두 ${pStat.label}이(가) ${pStat.value}${pStat.unit}으로 똑같아요!`;
    }

    cardState.history.push({ round: cardState.round, pEl, bEl, label: pStat.label, outcome });
    renderBattleLog();
    renderCardBattle();

    if (cardState.round >= cardState.totalRounds) {
      cardState.finished = true;
      cardNextBtn.hidden = false;
      cardNextBtn.textContent = '다시 7라운드 도전하기';
      setTimeout(() => {
        if (cardState.playerScore > cardState.botScore) {
          music.playSfx('win');
          battleResultEl.className = 'battle-result-box is-win';
          battleResultEl.innerHTML = `🏆 <strong>최종 우승!</strong> 나 ${cardState.playerScore} : ${cardState.botScore} 케미봇 — 훌륭한 원소 카드 챔피언이에요!`;
        } else if (cardState.playerScore < cardState.botScore) {
          music.playSfx('lose');
          battleResultEl.className = 'battle-result-box is-lose';
          battleResultEl.innerHTML = `🤖 <strong>케미봇 승리!</strong> 나 ${cardState.playerScore} : ${cardState.botScore} 케미봇 — 다시 도전해서 설욕해 봐요!`;
        } else {
          music.playSfx('match');
          battleResultEl.className = 'battle-result-box is-draw';
          battleResultEl.innerHTML = `🤝 <strong>팽팽한 무승부!</strong> 나 ${cardState.playerScore} : ${cardState.botScore} 케미봇 — 한 판 더 해 볼까요?`;
        }
      }, 450);
    } else {
      cardNextBtn.hidden = false;
      cardNextBtn.textContent = `라운드 ${cardState.round + 1} 카드 뽑기`;
    }
  }

  function renderBattleLog() {
    battleLogEl.innerHTML = cardState.history
      .map((h) => {
        const badge = h.outcome === 'win' ? '승' : h.outcome === 'lose' ? '패' : '무';
        return `<span class="log-chip is-${h.outcome}">R${h.round} ${h.pEl.symbol} vs ${h.bEl.symbol} (${badge})</span>`;
      })
      .join('');
  }

  cardNextBtn.addEventListener('click', () => {
    music.playSfx('flip');
    if (cardState.finished) {
      initCardBattle();
      return;
    }
    cardState.round += 1;
    cardState.revealed = false;
    cardState.chosenStat = null;
    cardNextBtn.hidden = true;
    battleResultEl.className = 'battle-result-box';
    battleResultEl.textContent = '왼쪽 내 카드에서 대결할 과학 능력 버튼을 눌러 주세요!';
    renderCardBattle();
  });

  cardNewBtn.addEventListener('click', () => {
    music.playSfx('click');
    initCardBattle();
  });

  // ==========================================================================
  // GAME 4: 물건 조합 실험실 (Object Synthesis Lab)
  // ==========================================================================
  // 2~4개 핵심 원소가 잘 드러나는 거실 물건 + 대표 학용품 풀
  const CRAFT_POOL = SCHOOL_SUPPLIES.filter((item) => item.elements.length >= 2 && item.elements.length <= 4);

  const craftState = {
    queue: [],
    currentItem: null,
    targetSyms: [],
    foundSyms: new Set(),
    options: [],
    streak: 0,
    totalCompleted: 0,
    completed: false,
    hintIndex: 0,
  };

  const craftTargetCard = document.getElementById('craft-target-card');
  const craftSlotsEl = document.getElementById('craft-slots');
  const craftReagentsEl = document.getElementById('craft-reagents');
  const craftProgressLabel = document.getElementById('craft-progress-label');
  const craftFeedback = document.getElementById('craft-feedback');
  const craftStreakPill = document.getElementById('craft-streak-pill');
  const craftTotalPill = document.getElementById('craft-total-pill');
  const craftHintBtn = document.getElementById('craft-hint-btn');
  const craftNextBtn = document.getElementById('craft-next-btn');

  function nextCraftRound() {
    if (craftState.queue.length === 0) {
      // 거실 물건이 먼저 자주 나오도록 가중치 배치
      const living = shuffle(CRAFT_POOL.filter((i) => i.category === '거실 물건'));
      const others = shuffle(CRAFT_POOL.filter((i) => i.category !== '거실 물건'));
      const mixed = [];
      for (let i = 0; i < Math.max(living.length, others.length); i++) {
        if (living[i]) mixed.push(living[i]);
        if (others[i]) mixed.push(others[i]);
      }
      craftState.queue = mixed;
    }

    const item = craftState.queue.shift();
    craftState.currentItem = item;
    craftState.targetSyms = item.elements.map((e) => e.symbol);
    craftState.foundSyms = new Set();
    craftState.completed = false;
    craftState.hintIndex = 0;

    // 8개 시약 버튼 구성 (정답 원소 + 오답 원소)
    const targetSet = new Set(craftState.targetSyms);
    const distractors = shuffle(GAME_ELEMENTS.filter((el) => !targetSet.has(el.symbol)))
      .slice(0, Math.max(4, 8 - craftState.targetSyms.length))
      .map((el) => el.symbol);

    craftState.options = shuffle([...craftState.targetSyms, ...distractors]);
    craftFeedback.className = 'craft-feedback';
    craftFeedback.textContent = `${item.name}에 들어 있는 원소 ${craftState.targetSyms.length}개를 시약 선반에서 골라 비커에 담아 주세요!`;

    renderCraft();
  }

  function renderCraft() {
    const item = craftState.currentItem;
    if (!item) return;

    craftStreakPill.textContent = `연속 완성 ${craftState.streak}개`;
    craftTotalPill.textContent = `완성한 물건 ${craftState.totalCompleted}개`;
    craftProgressLabel.textContent = `${craftState.foundSyms.size} / ${craftState.targetSyms.length}`;

    craftTargetCard.innerHTML = `
      <div class="craft-photo-wrap">
        <img src="${item.image}" alt="${item.imageAlt}">
        <span class="supply-cat-tag${item.category === '거실 물건' ? ' is-living' : ''}">${item.category}</span>
      </div>
      <div class="craft-target-body">
        <h3>${item.name} <span>(${item.englishName})</span></h3>
        <p>${item.tagline}</p>
      </div>
    `;

    craftSlotsEl.innerHTML = item.elements
      .map((entry) => {
        const el = ELEMENT_MAP[entry.symbol];
        const found = craftState.foundSyms.has(entry.symbol);
        if (found) {
          return `
            <div class="craft-slot is-filled cat-${el.category}">
              <strong>${el.symbol}</strong>
              <span>${el.nameKo}</span>
              <small>${entry.part}</small>
            </div>
          `;
        }
        return `
          <div class="craft-slot is-empty">
            <strong>?</strong>
            <span>원소 찾기</span>
            <small>${entry.part}</small>
          </div>
        `;
      })
      .join('');

    craftReagentsEl.innerHTML = '';
    craftState.options.forEach((sym) => {
      const el = ELEMENT_MAP[sym];
      const used = craftState.foundSyms.has(sym);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `reagent-btn cat-${el.category}${used ? ' is-used' : ''}`;
      btn.disabled = used || craftState.completed;
      btn.innerHTML = `
        <span class="reagent-num">${el.number}</span>
        <strong>${el.symbol}</strong>
        <span>${el.nameKo}</span>
      `;
      btn.addEventListener('click', () => handleCraftPick(sym, btn));
      craftReagentsEl.appendChild(btn);
    });
  }

  function handleCraftPick(sym, btnEl) {
    if (craftState.completed) return;
    const item = craftState.currentItem;
    const entry = item.elements.find((e) => e.symbol === sym);
    const el = ELEMENT_MAP[sym];

    if (entry) {
      craftState.foundSyms.add(sym);
      if (craftState.foundSyms.size === craftState.targetSyms.length) {
        craftState.completed = true;
        craftState.streak += 1;
        craftState.totalCompleted += 1;
        music.playSfx('bingo');
        craftFeedback.className = 'craft-feedback is-win';
        craftFeedback.innerHTML = `🎉 <strong>${item.name} 조합 성공!</strong> ${item.funFact}`;
      } else {
        music.playSfx('correct');
        craftFeedback.className = 'craft-feedback is-good';
        craftFeedback.innerHTML = `맞아요! <strong>${el.nameKo}(${el.symbol})</strong>은(는) <strong>${entry.part}</strong>에 쓰여요!`;
      }
      renderCraft();
    } else {
      craftState.streak = 0;
      music.playSfx('wrong');
      btnEl.classList.remove('is-shake');
      void btnEl.offsetWidth;
      btnEl.classList.add('is-shake');
      craftFeedback.className = 'craft-feedback is-wrong';
      craftFeedback.textContent = `${el.nameKo}(${el.symbol})은(는) ${item.name}의 주요 재료가 아니에요. 비커의 부품 이름을 힌트로 삼아 보세요!`;
      craftStreakPill.textContent = `연속 완성 ${craftState.streak}개`;
    }
  }

  craftHintBtn.addEventListener('click', () => {
    if (!craftState.currentItem || craftState.completed) return;
    const missing = craftState.currentItem.elements.filter((e) => !craftState.foundSyms.has(e.symbol));
    if (missing.length === 0) return;
    const entry = missing[craftState.hintIndex % missing.length];
    const el = ELEMENT_MAP[entry.symbol];
    craftState.hintIndex += 1;
    music.playSfx('click');
    craftFeedback.className = 'craft-feedback';
    craftFeedback.innerHTML = `💡 힌트: <strong>${entry.part}</strong>에는 <strong>원자번호 ${el.number}번</strong> 원소가 들어가요! (${entry.role})`;
  });

  craftNextBtn.addEventListener('click', () => {
    music.playSfx('click');
    nextCraftRound();
  });

  // --------------------------------------------------------------------------
  // Init all 4 games & read optional hash (#bingo | #memory | #cards | #craft)
  // --------------------------------------------------------------------------
  initBingo(3);
  initMemory();
  initCardBattle();
  nextCraftRound();

  const initialHash = window.location.hash.replace('#', '');
  if (panels[initialHash]) {
    switchGame(initialHash);
  } else {
    switchGame('bingo');
  }
})();
