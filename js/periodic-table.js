/* ==========================================================================
   생활 속 화학 실험실 — 초등 원소주기율표 스크립트 (periodic-table.html)
   ========================================================================== */

(() => {
  const { CATEGORY_META, ELEMENTS, ELEMENT_MAP, SCHOOL_SUPPLIES } = window.CHEM_DATA;

  const state = {
    mode: 'kid', // 'kid' (29 core) | 'full' (118 table)
    selectedSymbol: 'C',
    categoryFilter: 'all',
    search: '',
  };

  // Precompute which school supplies contain each element
  const SUPPLY_BY_ELEMENT = {};
  SCHOOL_SUPPLIES.forEach((item) => {
    item.elements.forEach((e) => {
      if (!SUPPLY_BY_ELEMENT[e.symbol]) SUPPLY_BY_ELEMENT[e.symbol] = [];
      SUPPLY_BY_ELEMENT[e.symbol].push({ item, part: e.part });
    });
  });

  // DOM References
  const modeKidBtn = document.getElementById('mode-kid');
  const modeFullBtn = document.getElementById('mode-full');
  const searchInput = document.getElementById('pt-search');
  const legendRow = document.getElementById('legend-row');
  const boardArea = document.getElementById('pt-board-area');
  const inspectorCard = document.getElementById('inspector-card');
  const quizGrid = document.getElementById('quiz-grid');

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
      const clue = el.uses[0] || el.categoryLabel;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `kid-el-card cat-${el.category}`;
      btn.setAttribute('aria-pressed', String(el.symbol === state.selectedSymbol));
      btn.innerHTML = `
        <div class="kid-el-top">
          <span>${el.number}</span>
          ${hasSupply ? '<span class="kid-el-supply-dot">학용품</span>' : `<span>${el.state}</span>`}
        </div>
        <div class="kid-el-sym">${el.symbol}</div>
        <div class="kid-el-name">${el.nameKo}</div>
        <div class="kid-el-clue">${clue}</div>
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
      btn.setAttribute('title', `${el.number}. ${el.nameKo} (${el.symbol}) — ${el.categoryLabel}`);
      btn.innerHTML = `
        <span class="pt-cell-num">${el.number}</span>
        ${hasSupply ? '<span class="pt-cell-badge" title="학용품에 들어있는 원소"></span>' : ''}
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

    const usesHtml = el.uses.map((u) => `<span class="use-pill">${u}</span>`).join('');
    const relatedHtml = related.length
      ? `
        <div class="inspector-section">
          <h3>이 원소가 들어 있는 학용품 (${related.length}개)</h3>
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
  // 5. Mini 3-Question Quiz
  // --------------------------------------------------------------------------
  const QUIZ_DATA = [
    {
      question: '1. 연필심(흑연)과 다이아몬드를 똑같이 이루고 있는 원소는 무엇일까요?',
      options: [
        { symbol: 'C', label: 'C — 탄소' },
        { symbol: 'Fe', label: 'Fe — 철' },
        { symbol: 'Al', label: 'Al — 알루미늄' },
      ],
      answer: 'C',
      explain: '정답! 연필심과 다이아몬드는 모두 탄소(C) 원자가 배열되는 방식만 달라요.',
    },
    {
      question: '2. 안전 가위 날과 스테인리스 물통이 녹슬지 않게 지켜 주는 원소는?',
      options: [
        { symbol: 'He', label: 'He — 헬륨' },
        { symbol: 'Cr', label: 'Cr — 크로뮴' },
        { symbol: 'S', label: 'S — 황' },
      ],
      answer: 'Cr',
      explain: '정답! 철에 크로뮴(Cr)을 섞으면 눈에 보이지 않는 얇은 보호막이 생겨 녹을 막아요.',
    },
    {
      question: '3. 볼펜 끝의 아주 작은 둥근 구슬(볼)에 쓰이는 엄청 단단한 금속은?',
      options: [
        { symbol: 'Na', label: 'Na — 나트륨' },
        { symbol: 'W', label: 'W — 텅스텐' },
        { symbol: 'Ca', label: 'Ca — 칼슘' },
      ],
      answer: 'W',
      explain: '정답! 텅스텐(W)은 매우 단단해 종이 위를 수천 번 굴러도 닳지 않아요.',
    },
  ];

  function renderQuiz() {
    quizGrid.innerHTML = '';
    QUIZ_DATA.forEach((q) => {
      const box = document.createElement('div');
      box.className = 'quiz-item';

      const optsHtml = q.options
        .map((opt) => `<button type="button" class="quiz-opt" data-sym="${opt.symbol}">${opt.label}</button>`)
        .join('');

      box.innerHTML = `
        <p class="quiz-q">${q.question}</p>
        <div class="quiz-options">${optsHtml}</div>
        <p class="quiz-feedback" aria-live="polite"></p>
      `;

      const feedback = box.querySelector('.quiz-feedback');
      const buttons = box.querySelectorAll('.quiz-opt');

      buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
          buttons.forEach((b) => b.classList.remove('is-correct', 'is-wrong'));
          const picked = btn.dataset.sym;
          if (picked === q.answer) {
            btn.classList.add('is-correct');
            feedback.textContent = q.explain;
            feedback.style.color = '#14532D';
            selectElement(q.answer);
          } else {
            btn.classList.add('is-wrong');
            feedback.textContent = '아쉬워요! 위 주기율표에서 힌트를 찾아 다시 골라 보세요.';
            feedback.style.color = '#881337';
          }
        });
      });

      quizGrid.appendChild(box);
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
  renderLegend();
  applyHash();
  renderBoard();
  renderInspector();
  renderQuiz();
})();
