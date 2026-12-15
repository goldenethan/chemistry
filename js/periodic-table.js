/* ==========================================================================
   생활 속 화학 실험실 — 초등 원소주기율표 스크립트 (periodic-table.html)
   ========================================================================== */

(() => {
  const { CATEGORY_META, ELEMENTS, ELEMENT_MAP, SCHOOL_SUPPLIES, QUIZ_DATA } = window.CHEM_DATA;
  const music = window.CHEM_MUSIC || {
    setScene: () => {},
    playSfx: () => {},
  };

  const state = {
    mode: 'kid', // 'kid' (29 core) | 'full' (118 table)
    selectedSymbol: 'C',
    categoryFilter: 'all',
    search: '',
  };

  // Precompute which school supplies / representative objects contain each element
  const SUPPLY_MAP = Object.fromEntries(SCHOOL_SUPPLIES.map((s) => [s.id, s]));
  const SUPPLY_BY_ELEMENT = {};
  SCHOOL_SUPPLIES.forEach((item) => {
    item.elements.forEach((e) => {
      if (!SUPPLY_BY_ELEMENT[e.symbol]) SUPPLY_BY_ELEMENT[e.symbol] = [];
      SUPPLY_BY_ELEMENT[e.symbol].push({ item, part: e.part });
    });
  });

  // Crisp laboratory SVG icons for each element's representative object
  const REP_ICONS = {
    drop: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
    balloon: '<ellipse cx="12" cy="9" rx="6" ry="7"/><path d="M12 16v6"/><path d="M10 16h4"/>',
    battery: '<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21 10v4"/><path d="M8 12h4"/><path d="M10 10v4"/>',
    gem: '<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/>',
    beaker: '<path d="M5 3h14"/><path d="M6 3v14a4 4 0 0 0 4 4h4a4 4 0 0 0 4-4V3"/><path d="M6 14h12"/>',
    diamond: '<path d="M12 2l9 7-9 13L3 9z"/><path d="M3 9h18"/>',
    bag: '<path d="M6 6h12l1 14H5z"/><path d="M9 6V4a3 3 0 0 1 6 0v2"/>',
    air: '<path d="M4 8h11a3 3 0 1 0-3-3"/><path d="M2 12h16a3 3 0 1 1-3 3"/><path d="M4 16h8"/>',
    tooth: '<path d="M7 3c-2.5 0-4 2.2-4 5 0 3 1.4 5.5 2 9 .3 1.8 1.5 3 2.5 3s1.5-1.2 2-3c.4-1.2 1-2 2.5-2s2.1.8 2.5 2c.5 1.8 1 3 2 3s2.2-1.2 2.5-3c.6-3.5 2-6 2-9 0-2.8-1.5-5-4-5-1.8 0-3 .8-5 .8S8.8 3 7 3z"/>',
    neon: '<rect x="2" y="6" width="20" height="12" rx="3"/><path d="M7 12h4"/><path d="M14 10v4"/><path d="M17 10v4"/>',
    salt: '<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01"/>',
    spark: '<path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>',
    can: '<rect x="6" y="4" width="12" height="16" rx="2"/><path d="M6 8h12"/><path d="M10 4v4"/>',
    chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
    flame: '<path d="M12 2c2.5 3 5 6 5 10a5 5 0 0 1-10 0c0-2 1-4 2-5.5 0 2 1 3 2 3.5-1-2.5 0-5.5 1-8z"/>',
    wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6M12 15v6M3 12h6M15 12h6"/>',
    bulb: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.7.6 1 1.4 1 2.3h6c0-.9.3-1.7 1-2.3A7 7 0 0 0 12 2z"/>',
    fruit: '<path d="M5 17c5 3 12 0 14-8 .4-1.6.2-3.5-.5-5-1.5 4.5-6 9.5-13.5 10.5z"/>',
    milk: '<path d="M7 4h10l-1 16H8z"/><path d="M7.5 11h9"/>',
    tool: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-3-3z"/>',
    magnet: '<path d="M6 4v7a6 6 0 0 0 12 0V4"/><path d="M6 8h3M15 8h3"/>',
    coin: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/>',
    wire: '<path d="M4 17c2-6 5-10 8-10s6 4 8 10"/><path d="M2 17h4M18 17h4"/>',
    lens: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    medal: '<circle cx="12" cy="14" r="6"/><path d="M8.5 8.5L6 3h12l-2.5 5.5"/>',
    medical: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 8v8M8 12h8"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    atom: '<circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(30 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-30 12 12)"/>',
    plane: '<path d="M2 16l20-9-9 20-2-8z"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  };

  function getRepIconSvg(key, size = 22) {
    const body = REP_ICONS[key] || REP_ICONS.atom;
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  // DOM References
  const modeKidBtn = document.getElementById('mode-kid');
  const modeFullBtn = document.getElementById('mode-full');
  const searchInput = document.getElementById('pt-search');
  const legendRow = document.getElementById('legend-row');
  const boardArea = document.getElementById('pt-board-area');
  const inspectorCard = document.getElementById('inspector-card');
  const quizGrid = document.getElementById('quiz-grid');
  const quizScoreEl = document.getElementById('quiz-score');
  const quizCelebrateEl = document.getElementById('quiz-celebrate');
  const quizModeAllBtn = document.getElementById('quiz-mode-all');
  const quizModeRandomBtn = document.getElementById('quiz-mode-random');
  const quizShuffleBtn = document.getElementById('quiz-shuffle-btn');
  const quizResetBtn = document.getElementById('quiz-reset-btn');

  // --------------------------------------------------------------------------
  // 1. Category Legend Filter
  // --------------------------------------------------------------------------
  function renderLegend() {
    legendRow.innerHTML = '';

    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = 'legend-pill';
    allBtn.setAttribute('aria-pressed', String(state.categoryFilter === 'all'));
    allBtn.textContent = '모든 가족';
    allBtn.addEventListener('click', () => {
      state.categoryFilter = 'all';
      renderLegend();
      renderBoard();
    });
    legendRow.appendChild(allBtn);

    Object.entries(CATEGORY_META).forEach(([key, meta]) => {
      if (state.mode === 'kid' && (key === 'lanthanide' || key === 'actinide')) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `legend-pill cat-${key}`;
      btn.setAttribute('aria-pressed', String(state.categoryFilter === key));
      btn.innerHTML = `<span class="legend-dot" aria-hidden="true"></span><span>${meta.short}</span>`;
      btn.addEventListener('click', () => {
        state.categoryFilter = state.categoryFilter === key ? 'all' : key;
        renderLegend();
        renderBoard();
      });
      legendRow.appendChild(btn);
    });
  }

  // --------------------------------------------------------------------------
  // 2. Filtering Helper
  // --------------------------------------------------------------------------
  function matchesFilter(el) {
    if (state.categoryFilter !== 'all' && el.category !== state.categoryFilter) {
      return false;
    }
    const q = state.search.trim().toLowerCase();
    if (!q) return true;

    const supplyHit = (SUPPLY_BY_ELEMENT[el.symbol] || []).some(({ item, part }) =>
      item.name.toLowerCase().includes(q) || part.toLowerCase().includes(q)
    );

    return (
      el.symbol.toLowerCase().includes(q) ||
      el.nameKo.toLowerCase().includes(q) ||
      el.nameEn.toLowerCase().includes(q) ||
      String(el.number) === q ||
      el.representative.name.toLowerCase().includes(q) ||
      el.representative.desc.toLowerCase().includes(q) ||
      el.summary.toLowerCase().includes(q) ||
      el.uses.some((u) => u.toLowerCase().includes(q)) ||
      supplyHit
    );
  }

  // --------------------------------------------------------------------------
  // 3. Render Board (Kid Mode vs Full 118-Element Mode)
  // --------------------------------------------------------------------------
  function selectElement(symbol, updateHash = true) {
    if (!ELEMENT_MAP[symbol]) return;
    state.selectedSymbol = symbol;
    if (updateHash) {
      history.replaceState(null, '', `#${symbol}`);
      music.playSfx('click');
      music.setScene('inspect', `${ELEMENT_MAP[symbol].nameKo}(${symbol}) 관찰 중`);
    }
    renderBoard();
    renderInspector();
  }

  function renderKidMode() {
    const coreList = ELEMENTS.filter((el) => el.isKidCore && matchesFilter(el));

    if (coreList.length === 0) {
      boardArea.innerHTML = `
        <div class="empty-state">
          <p>초등 필수 원소 중 검색 결과가 없어요. 전체 118개 주기율표에서 찾아볼까요?</p>
          <button type="button" class="btn btn-primary" id="switch-to-full-btn">전체 118개 원소에서 보기</button>
        </div>
      `;
      document.getElementById('switch-to-full-btn').addEventListener('click', () => {
        setMode('full');
      });
      return;
    }

    const grid = document.createElement('div');
    grid.className = 'kid-core-grid';

    coreList.forEach((el) => {
      const hasSupply = Boolean(SUPPLY_BY_ELEMENT[el.symbol]);
      const repName = el.representative.name;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `kid-el-card cat-${el.category}`;
      btn.setAttribute('aria-pressed', String(el.symbol === state.selectedSymbol));
      btn.innerHTML = `
        <div class="kid-el-top">
          <span>${el.number}</span>
          ${hasSupply ? '<span class="kid-el-supply-dot">도감</span>' : `<span>${el.state}</span>`}
        </div>
        <div class="kid-el-sym">${el.symbol}</div>
        <div class="kid-el-name">${el.nameKo}</div>
        <div class="kid-el-rep" title="대표 물건: ${repName}">
          ${getRepIconSvg(el.representative.icon, 13)}
          <span>${repName}</span>
        </div>
      `;
      btn.addEventListener('click', () => selectElement(el.symbol));
      grid.appendChild(btn);
    });

    boardArea.innerHTML = '';
    boardArea.appendChild(grid);
  }

  function renderFullMode() {
    const scrollWrap = document.createElement('div');
    scrollWrap.className = 'full-pt-scroll';

    const grid = document.createElement('div');
    grid.className = 'full-pt-grid';

    // Main 7 periods + spacer + rows 9 & 10
    ELEMENTS.forEach((el) => {
      const matched = matchesFilter(el);
      const hasSupply = Boolean(SUPPLY_BY_ELEMENT[el.symbol]);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pt-cell cat-${el.category}${matched ? '' : ' is-dimmed'}`;
      btn.style.gridRow = String(el.row);
      btn.style.gridColumn = String(el.col);
      btn.setAttribute('aria-pressed', String(el.symbol === state.selectedSymbol));
      btn.setAttribute('title', `${el.number}. ${el.nameKo} (${el.symbol}) — 대표 물건: ${el.representative.name}`);
      btn.innerHTML = `
        <span class="pt-cell-num">${el.number}</span>
        ${hasSupply ? '<span class="pt-cell-badge" title="도감에 사진이 있는 원소"></span>' : ''}
        <span class="pt-cell-sym">${el.symbol}</span>
        <span class="pt-cell-name">${el.nameKo}</span>
      `;
      btn.addEventListener('click', () => selectElement(el.symbol));
      grid.appendChild(btn);
    });

    // Placeholders for Lanthanide (57-71) and Actinide (89-103) in main grid
    const laSlot = document.createElement('div');
    laSlot.className = 'pt-cell cat-lanthanide';
    laSlot.style.gridRow = '6';
    laSlot.style.gridColumn = '3';
    laSlot.style.cursor = 'default';
    laSlot.innerHTML = '<span class="pt-cell-sym" style="font-size:0.74rem;">57~71</span><span class="pt-cell-name">란타넘족</span>';
    grid.appendChild(laSlot);

    const acSlot = document.createElement('div');
    acSlot.className = 'pt-cell cat-actinide';
    acSlot.style.gridRow = '7';
    acSlot.style.gridColumn = '3';
    acSlot.style.cursor = 'default';
    acSlot.innerHTML = '<span class="pt-cell-sym" style="font-size:0.74rem;">89~103</span><span class="pt-cell-name">악티늄족</span>';
    grid.appendChild(acSlot);

    const spacer = document.createElement('div');
    spacer.className = 'pt-spacer-row';
    spacer.style.gridRow = '8';
    grid.appendChild(spacer);

    const laLabel = document.createElement('div');
    laLabel.className = 'pt-series-label';
    laLabel.style.gridRow = '9';
    laLabel.textContent = '란타넘족 (57~71)';
    grid.appendChild(laLabel);

    const acLabel = document.createElement('div');
    acLabel.className = 'pt-series-label';
    acLabel.style.gridRow = '10';
    acLabel.textContent = '악티늄족 (89~103)';
    grid.appendChild(acLabel);

    scrollWrap.appendChild(grid);
    boardArea.innerHTML = '';
    boardArea.appendChild(scrollWrap);
  }

  function renderBoard() {
    if (state.mode === 'kid') {
      renderKidMode();
    } else {
      renderFullMode();
    }
  }

  // --------------------------------------------------------------------------
  // 4. Bohr Atom SVG Builder + Inspector Panel
  // --------------------------------------------------------------------------
  function buildBohrSvg(el) {
    const cx = 60;
    const cy = 60;
    const shells = el.shells || [1];
    const shellCount = shells.length;
    const minR = 17;
    const maxR = 52;
    const step = shellCount > 1 ? (maxR - minR) / (shellCount - 1) : 0;

    let ringsSvg = '';
    let electronsSvg = '';

    shells.forEach((count, idx) => {
      const r = shellCount === 1 ? 34 : minR + idx * step;
      ringsSvg += `<circle cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" fill="none" stroke="#94A3B8" stroke-width="1.2" stroke-dasharray="2 2"/>`;

      // Cap visual dots slightly for ultra-heavy inner shells so it stays super crisp
      const dots = Math.min(count, 18);
      for (let i = 0; i < dots; i++) {
        const angle = (Math.PI * 2 * i) / dots - Math.PI / 2;
        const ex = cx + r * Math.cos(angle);
        const ey = cy + r * Math.sin(angle);
        electronsSvg += `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="2.7" fill="#0B5CAD" stroke="#FFFFFF" stroke-width="0.9"/>`;
      }
    });

    return `
      <svg class="bohr-svg" viewBox="0 0 120 120" role="img" aria-label="${el.nameKo} 원자 전자 껍질 모형">
        ${ringsSvg}
        <circle cx="${cx}" cy="${cy}" r="11" fill="#13293D"/>
        <text x="${cx}" y="${cy + 3.5}" text-anchor="middle" fill="#FFFFFF" font-family="Space Grotesk, sans-serif" font-size="9.5" font-weight="700">${el.symbol}</text>
        ${electronsSvg}
      </svg>
    `;
  }

  function renderInspector() {
    const el = ELEMENT_MAP[state.selectedSymbol] || ELEMENT_MAP.C;
    const related = SUPPLY_BY_ELEMENT[el.symbol] || [];
    const rep = el.representative;
    const repCatalogItem = rep.itemId ? SUPPLY_MAP[rep.itemId] : null;

    const repMediaHtml = repCatalogItem
      ? `<img class="rep-thumb" src="${repCatalogItem.image}" alt="${rep.name}">`
      : `<div class="rep-icon-box cat-${el.category}">${getRepIconSvg(rep.icon, 26)}</div>`;

    const repActionHtml = repCatalogItem
      ? `<a class="rep-jump-link" href="index.html?item=${repCatalogItem.id}">사진과 원소 설명 자세히 보기 →</a>`
      : '';

    const usesHtml = el.uses.map((u) => `<span class="use-pill">${u}</span>`).join('');
    const relatedHtml = related.length
      ? `
        <div class="inspector-section">
          <h3>이 원소가 들어 있는 생활 물건 (${related.length}개)</h3>
          <div class="related-supplies">
            ${related
              .map(
                ({ item, part }) => `
              <a class="related-supply-link" href="index.html?item=${item.id}">
                <img src="${item.image}" alt="${item.name}">
                <div>
                  <strong>${item.name}</strong>
                  <span>${part}</span>
                </div>
              </a>
            `
              )
              .join('')}
          </div>
        </div>
      `
      : '';

    inspectorCard.innerHTML = `
      <div class="inspector-head cat-${el.category}">
        <div class="inspector-big-tile">
          <span class="t-num">${el.number}</span>
          <span class="t-sym">${el.symbol}</span>
          <span class="t-mass">${el.mass}</span>
        </div>
        <div class="inspector-titles">
          <h2>${el.nameKo}</h2>
          <div class="inspector-en">${el.nameEn}</div>
          <div class="inspector-tags">
            <span class="inspector-tag">${el.categoryLabel}</span>
            <span class="inspector-tag">상온: ${el.state}</span>
            <span class="inspector-tag">${el.period}주기</span>
          </div>
        </div>
      </div>

      <div class="inspector-body">
        <div class="rep-box cat-${el.category}">
          ${repMediaHtml}
          <div class="rep-info">
            <span class="rep-badge">이 원소를 대표하는 물건</span>
            <h3>${rep.name}</h3>
            <p>${rep.desc}</p>
            ${repActionHtml}
          </div>
        </div>

        <div class="bohr-box">
          ${buildBohrSvg(el)}
          <div class="bohr-caption">
            <h3>원자번호 ${el.number}번 모형</h3>
            <p>가운데 핵에 양성자 ${el.number}개, 바깥 껍질 ${el.shells.length}개에 전자(${el.shells.join(' · ')})가 돌고 있어요.</p>
          </div>
        </div>

        <div class="inspector-section">
          <h3>어떤 원소인가요?</h3>
          <p>${el.summary}</p>
        </div>

        <div class="inspector-section">
          <h3>우리 생활 속 여기 있어요</h3>
          <div class="uses-list">${usesHtml}</div>
        </div>

        <div class="inspector-fact">
          <strong>재미있는 이야기:</strong> ${el.funFact}
        </div>

        ${relatedHtml}
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // 5. Expanded 15-Question Elementary Chemistry Mini Quiz
  // --------------------------------------------------------------------------
  const quizState = {
    mode: 'all', // 'all' (15) | 'random' (6)
    questions: [...QUIZ_DATA],
    solvedIds: new Set(),
  };

  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function updateQuizScore() {
    const total = quizState.questions.length;
    const solved = quizState.solvedIds.size;
    if (quizScoreEl) {
      quizScoreEl.textContent = `맞힌 문제 ${solved} / ${total}`;
      quizScoreEl.classList.toggle('is-complete', solved === total && total > 0);
    }
    if (quizCelebrateEl) {
      if (solved === total && total > 0) {
        quizCelebrateEl.hidden = false;
        quizCelebrateEl.textContent = `대단해요! ${total}문제를 모두 맞혔어요! 생활 속 화학 원소 박사가 되었네요!`;
      } else {
        quizCelebrateEl.hidden = true;
      }
    }
  }

  function buildQuizSet(mode, shouldShuffle = false) {
    quizState.mode = mode;
    quizState.solvedIds.clear();
    if (mode === 'random') {
      quizState.questions = shuffleArray(QUIZ_DATA).slice(0, 6);
    } else {
      quizState.questions = shouldShuffle ? shuffleArray(QUIZ_DATA) : [...QUIZ_DATA];
    }

    if (quizModeAllBtn && quizModeRandomBtn) {
      quizModeAllBtn.setAttribute('aria-pressed', String(mode === 'all'));
      quizModeRandomBtn.setAttribute('aria-pressed', String(mode === 'random'));
    }
    if (quizShuffleBtn) {
      quizShuffleBtn.textContent = mode === 'random' ? '새 6문제 뽑기' : '문제 순서 섞기';
    }
    renderQuiz();
  }

  function renderQuiz() {
    quizGrid.innerHTML = '';
    updateQuizScore();

    quizState.questions.forEach((q, idx) => {
      const box = document.createElement('div');
      box.className = 'quiz-item';

      const optsHtml = q.options
        .map((opt) => `<button type="button" class="quiz-opt" data-sym="${opt.symbol}">${opt.label}</button>`)
        .join('');

      box.innerHTML = `
        <div class="quiz-item-top">
          <span class="quiz-num">문제 ${idx + 1}</span>
          <a class="quiz-hint-tag" href="index.html?item=${q.supplyId}" title="${q.supplyName} 도감에서 힌트 보기">힌트: ${q.supplyName}</a>
        </div>
        <p class="quiz-q">${q.question}</p>
        <div class="quiz-options">${optsHtml}</div>
        <p class="quiz-feedback" aria-live="polite"></p>
      `;

      const feedback = box.querySelector('.quiz-feedback');
      const buttons = box.querySelectorAll('.quiz-opt');

      buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
          music.setScene('quiz', '주기율표 원소 퀴즈 도전 중');
          buttons.forEach((b) => b.classList.remove('is-correct', 'is-wrong'));
          const picked = btn.dataset.sym;
          if (picked === q.answer) {
            btn.classList.add('is-correct');
            box.classList.add('is-solved');
            feedback.textContent = q.explain;
            feedback.style.color = '#14532D';
            const wasNew = !quizState.solvedIds.has(q.id);
            quizState.solvedIds.add(q.id);
            if (wasNew) {
              music.playSfx(quizState.solvedIds.size === quizState.questions.length ? 'win' : 'correct');
            }
            updateQuizScore();
            selectElement(q.answer, false);
          } else {
            btn.classList.add('is-wrong');
            feedback.textContent = '아쉬워요! 위 주기율표나 힌트 물건을 보고 다시 골라 보세요.';
            feedback.style.color = '#881337';
            music.playSfx('wrong');
          }
        });
      });

      quizGrid.appendChild(box);
    });
  }

  if (quizModeAllBtn) {
    quizModeAllBtn.addEventListener('click', () => buildQuizSet('all', false));
  }
  if (quizModeRandomBtn) {
    quizModeRandomBtn.addEventListener('click', () => buildQuizSet('random', true));
  }
  if (quizShuffleBtn) {
    quizShuffleBtn.addEventListener('click', () => buildQuizSet(quizState.mode, true));
  }
  if (quizResetBtn) {
    quizResetBtn.addEventListener('click', () => {
      quizState.solvedIds.clear();
      renderQuiz();
    });
  }

  // --------------------------------------------------------------------------
  // 6. Mode Switching & Deep-Link Hash Handling
  // --------------------------------------------------------------------------
  function setMode(nextMode) {
    state.mode = nextMode;
    modeKidBtn.setAttribute('aria-pressed', String(nextMode === 'kid'));
    modeFullBtn.setAttribute('aria-pressed', String(nextMode === 'full'));
    if (nextMode === 'kid' && (state.categoryFilter === 'lanthanide' || state.categoryFilter === 'actinide')) {
      state.categoryFilter = 'all';
    }
    renderLegend();
    renderBoard();
  }

  modeKidBtn.addEventListener('click', () => setMode('kid'));
  modeFullBtn.addEventListener('click', () => setMode('full'));

  searchInput.addEventListener('input', (e) => {
    state.search = e.target.value;
    renderBoard();
  });

  function applyHash() {
    const raw = window.location.hash.replace('#', '').trim();
    if (!raw) return;
    const match = ELEMENTS.find((el) => el.symbol.toLowerCase() === raw.toLowerCase());
    if (match) {
      if (!match.isKidCore) {
        setMode('full');
      }
      selectElement(match.symbol, false);
    }
  }

  window.addEventListener('hashchange', applyHash);

  // Init
  music.setScene('inspect', '원소주기율표 탐험 중');
  renderLegend();
  applyHash();
  renderBoard();
  renderInspector();
  renderQuiz();
})();
