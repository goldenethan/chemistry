/* ==========================================================================
   생활 속 화학 실험실 — 학용품 홈페이지 스크립트 (index.html)
   ========================================================================== */

(() => {
  const { ELEMENTS, ELEMENT_MAP, SCHOOL_SUPPLIES, PENCIL_HOTSPOTS, QUIZ_DATA } = window.CHEM_DATA;

  const state = {
    category: '전체',
    elementFilter: null,
    search: '',
    activeHotspot: PENCIL_HOTSPOTS[0].id,
  };

  // DOM References
  const benchStage = document.getElementById('pencil-bench-stage');
  const benchReadout = document.getElementById('bench-readout');
  const ribbonEl = document.getElementById('element-ribbon');
  const activeBanner = document.getElementById('active-element-banner');
  const activeBannerText = document.getElementById('active-element-text');
  const activeBannerLink = document.getElementById('active-element-pt-link');
  const clearElementBtn = document.getElementById('clear-element-filter');
  const supplyGrid = document.getElementById('supply-grid');
  const catalogCountEl = document.getElementById('catalog-count');
  const searchInput = document.getElementById('supply-search');
  const filterTabs = document.querySelectorAll('.filter-tab');
  const modal = document.getElementById('supply-modal');
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body');
  const modalCloseBtn = document.getElementById('modal-close');
  const homeQuizGrid = document.getElementById('home-quiz-grid');
  const homeQuizScore = document.getElementById('home-quiz-score');
  const homeQuizCelebrate = document.getElementById('home-quiz-celebrate');
  const homeQuizShuffleBtn = document.getElementById('home-quiz-shuffle');
  const homeQuizResetBtn = document.getElementById('home-quiz-reset');

  // --------------------------------------------------------------------------
  // 1. Hero Interactive Pencil Lab Bench
  // --------------------------------------------------------------------------
  function renderPencilHotspots() {
    PENCIL_HOTSPOTS.forEach((spot) => {
      const elData = ELEMENT_MAP[spot.symbol];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `hotspot-btn cat-${elData.category}`;
      btn.style.left = `${spot.x}%`;
      btn.style.top = `${spot.y}%`;
      btn.dataset.spotId = spot.id;
      btn.setAttribute('aria-pressed', String(spot.id === state.activeHotspot));
      btn.setAttribute('aria-label', `${spot.label}: ${elData.nameKo} (${elData.symbol})`);
      btn.innerHTML = `<span class="hs-num">${elData.number}</span><span>${elData.symbol}</span>`;
      btn.addEventListener('click', () => {
        state.activeHotspot = spot.id;
        updateHotspotSelection();
      });
      benchStage.appendChild(btn);
    });
    updateHotspotSelection();
  }

  function updateHotspotSelection() {
    const spot = PENCIL_HOTSPOTS.find((s) => s.id === state.activeHotspot) || PENCIL_HOTSPOTS[0];
    const elData = ELEMENT_MAP[spot.symbol];

    benchStage.querySelectorAll('.hotspot-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.spotId === spot.id));
    });

    benchReadout.innerHTML = `
      <div class="bench-readout-left">
        <div class="bench-tile cat-${elData.category}">
          <span class="bench-tile-num">${elData.number}</span>
          <span class="bench-tile-sym">${elData.symbol}</span>
        </div>
        <div class="bench-readout-info">
          <h2>${spot.label} — ${elData.nameKo} (${elData.symbol})</h2>
          <p>${spot.short}</p>
        </div>
      </div>
      <a class="bench-link" href="periodic-table.html#${elData.symbol}">원소 자세히 보기</a>
    `;
  }

  // --------------------------------------------------------------------------
  // 2. Quick Element Filter Ribbon
  // --------------------------------------------------------------------------
  function getUniqueSupplyElements() {
    const symbolSet = new Set();
    SCHOOL_SUPPLIES.forEach((item) => {
      item.elements.forEach((e) => symbolSet.add(e.symbol));
    });
    return Array.from(symbolSet)
      .map((sym) => ELEMENT_MAP[sym])
      .filter(Boolean)
      .sort((a, b) => a.number - b.number);
  }

  function renderElementRibbon() {
    const list = getUniqueSupplyElements();
    ribbonEl.innerHTML = '';

    list.forEach((elData) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mini-el-btn cat-${elData.category}`;
      btn.dataset.symbol = elData.symbol;
      btn.setAttribute('aria-pressed', String(state.elementFilter === elData.symbol));
      btn.innerHTML = `<span class="mini-el-sym">${elData.symbol}</span><span>${elData.nameKo}</span>`;
      btn.addEventListener('click', () => {
        state.elementFilter = state.elementFilter === elData.symbol ? null : elData.symbol;
        renderElementRibbon();
        renderSupplies();
      });
      ribbonEl.appendChild(btn);
    });

    if (state.elementFilter) {
      const elData = ELEMENT_MAP[state.elementFilter];
      const count = SCHOOL_SUPPLIES.filter((item) =>
        item.elements.some((e) => e.symbol === state.elementFilter)
      ).length;
      activeBanner.hidden = false;
      activeBannerText.innerHTML = `<strong>${elData.nameKo} (${elData.symbol}, 원자번호 ${elData.number}번)</strong> 원소가 들어 있는 학용품 ${count}개를 보여 주고 있어요.`;
      activeBannerLink.href = `periodic-table.html#${elData.symbol}`;
      activeBannerLink.textContent = `주기율표에서 ${elData.nameKo}(${elData.symbol}) 보기`;
    } else {
      activeBanner.hidden = true;
    }
  }

  // --------------------------------------------------------------------------
  // 3. School Supply Cards Grid
  // --------------------------------------------------------------------------
  function getFilteredSupplies() {
    const q = state.search.trim().toLowerCase();
    return SCHOOL_SUPPLIES.filter((item) => {
      if (state.category !== '전체' && item.category !== state.category) return false;
      if (state.elementFilter && !item.elements.some((e) => e.symbol === state.elementFilter)) return false;
      if (!q) return true;

      const elementMatches = item.elements.some((e) => {
        const el = ELEMENT_MAP[e.symbol];
        return (
          e.symbol.toLowerCase().includes(q) ||
          el.nameKo.toLowerCase().includes(q) ||
          el.nameEn.toLowerCase().includes(q) ||
          e.part.toLowerCase().includes(q)
        );
      });

      return (
        item.name.toLowerCase().includes(q) ||
        item.englishName.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        elementMatches
      );
    });
  }

  function updateTabCounts() {
    filterTabs.forEach((tab) => {
      const cat = tab.dataset.category;
      const count = cat === '전체'
        ? SCHOOL_SUPPLIES.length
        : SCHOOL_SUPPLIES.filter((item) => item.category === cat).length;
      tab.textContent = `${cat} (${count})`;
    });
  }

  function renderSupplies() {
    const items = getFilteredSupplies();
    if (catalogCountEl) {
      catalogCountEl.textContent = items.length === SCHOOL_SUPPLIES.length
        ? `총 ${SCHOOL_SUPPLIES.length}종`
        : `${items.length} / ${SCHOOL_SUPPLIES.length}종`;
    }
    supplyGrid.innerHTML = '';

    if (items.length === 0) {
      supplyGrid.innerHTML = `
        <div class="empty-state">
          <p>조건에 맞는 학용품이 없어요. 검색어를 지우거나 전체 분류로 돌려 보세요.</p>
          <button type="button" class="btn btn-secondary" id="reset-all-filters">모든 학용품 다시 보기</button>
        </div>
      `;
      document.getElementById('reset-all-filters').addEventListener('click', resetAllFilters);
      return;
    }

    items.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'supply-card';

      const chipsHtml = item.elements
        .map((e) => {
          const elData = ELEMENT_MAP[e.symbol];
          return `
            <a class="el-chip cat-${elData.category}" href="periodic-table.html#${elData.symbol}" title="${elData.nameKo} (${elData.symbol}) 주기율표에서 보기">
              <span class="el-chip-num">${elData.number}</span>
              <span class="el-chip-sym">${elData.symbol}</span>
              <span>${elData.nameKo}</span>
            </a>
          `;
        })
        .join('');

      card.innerHTML = `
        <div class="supply-photo-wrap">
          <img src="${item.image}" alt="${item.imageAlt}" loading="lazy">
          <span class="supply-cat-tag">${item.category}</span>
        </div>
        <div class="supply-body">
          <div class="supply-title-row">
            <h3>${item.name}</h3>
            <span class="supply-en">${item.englishName}</span>
          </div>
          <p class="supply-tagline">${item.tagline}</p>
          <p class="supply-summary">${item.summary}</p>
          <div class="supply-elements-label">들어 있는 주요 원소 (누르면 주기율표로 이동)</div>
          <div class="element-tile-row">${chipsHtml}</div>
          <div class="supply-card-footer">
            <button type="button" class="btn btn-secondary inspect-btn" data-id="${item.id}">
              부품별 원소 자세히 관찰하기
            </button>
          </div>
        </div>
      `;

      card.querySelector('.inspect-btn').addEventListener('click', () => openSupplyModal(item.id));
      supplyGrid.appendChild(card);
    });
  }

  function resetAllFilters() {
    state.category = '전체';
    state.elementFilter = null;
    state.search = '';
    searchInput.value = '';
    filterTabs.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.category === '전체')));
    renderElementRibbon();
    renderSupplies();
  }

  // --------------------------------------------------------------------------
  // 4. Supply Inspection Modal
  // --------------------------------------------------------------------------
  let lastFocusedEl = null;

  function openSupplyModal(itemId) {
    const item = SCHOOL_SUPPLIES.find((s) => s.id === itemId);
    if (!item) return;

    lastFocusedEl = document.activeElement;
    modalTitle.textContent = `${item.name} (${item.englishName}) 관찰 노트`;

    const partsHtml = item.elements
      .map((entry) => {
        const elData = ELEMENT_MAP[entry.symbol];
        return `
          <div class="part-item">
            <a class="part-el-box cat-${elData.category}" href="periodic-table.html#${elData.symbol}" aria-label="${elData.nameKo} 주기율표로 이동">
              <small>${elData.number}</small>
              <strong>${elData.symbol}</strong>
              <span>${elData.nameKo}</span>
            </a>
            <div class="part-info">
              <h4>${entry.part}</h4>
              <p>${entry.role}</p>
            </div>
            <a class="part-goto" href="periodic-table.html#${elData.symbol}">주기율표 보기</a>
          </div>
        `;
      })
      .join('');

    modalBody.innerHTML = `
      <div class="modal-top">
        <div class="modal-photo">
          <img src="${item.image}" alt="${item.imageAlt}">
        </div>
        <div>
          <p class="modal-tagline">${item.tagline}</p>
          <p class="modal-desc">${item.summary}</p>
        </div>
      </div>

      <h3 class="part-list-title">어느 부분에 어떤 원소가 들어 있을까?</h3>
      <div class="part-list">${partsHtml}</div>

      <div class="modal-notes">
        <div class="note-box note-box-fact">
          <h4>신기한 화학 비밀</h4>
          <p>${item.funFact}</p>
        </div>
        <div class="note-box note-box-try">
          <h4>직접 관찰해 봐요</h4>
          <p>${item.tryIt}</p>
        </div>
      </div>
    `;

    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    modalCloseBtn.focus();
  }

  function closeSupplyModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
    }
  }

  modalCloseBtn.addEventListener('click', closeSupplyModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeSupplyModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeSupplyModal();
  });

  // --------------------------------------------------------------------------
  // 5. Homepage Quick 3-Question Mini Quiz
  // --------------------------------------------------------------------------
  const homeQuizState = {
    questions: [],
    solvedIds: new Set(),
  };

  function pickRandomQuizSet(count = 3) {
    const pool = [...QUIZ_DATA];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    homeQuizState.questions = pool.slice(0, count);
    homeQuizState.solvedIds.clear();
    renderHomeQuiz();
  }

  function updateHomeQuizScore() {
    const total = homeQuizState.questions.length;
    const solved = homeQuizState.solvedIds.size;
    if (homeQuizScore) {
      homeQuizScore.textContent = `맞힌 문제 ${solved} / ${total}`;
      homeQuizScore.classList.toggle('is-complete', solved === total && total > 0);
    }
    if (homeQuizCelebrate) {
      if (solved === total && total > 0) {
        homeQuizCelebrate.hidden = false;
        homeQuizCelebrate.textContent = '3문제 모두 정답이에요! "새 3문제 뽑기"를 누르거나 주기율표 페이지에서 15문제 전체에 도전해 보세요!';
      } else {
        homeQuizCelebrate.hidden = true;
      }
    }
  }

  function renderHomeQuiz() {
    if (!homeQuizGrid) return;
    homeQuizGrid.innerHTML = '';
    updateHomeQuizScore();

    homeQuizState.questions.forEach((q, idx) => {
      const box = document.createElement('div');
      box.className = 'quiz-item';

      const optsHtml = q.options
        .map((opt) => `<button type="button" class="quiz-opt" data-sym="${opt.symbol}">${opt.label}</button>`)
        .join('');

      box.innerHTML = `
        <div class="quiz-item-top">
          <span class="quiz-num">문제 ${idx + 1}</span>
          <button type="button" class="quiz-hint-tag" data-supply-id="${q.supplyId}">힌트: ${q.supplyName}</button>
        </div>
        <p class="quiz-q">${q.question}</p>
        <div class="quiz-options">${optsHtml}</div>
        <p class="quiz-feedback" aria-live="polite"></p>
      `;

      box.querySelector('.quiz-hint-tag').addEventListener('click', () => {
        openSupplyModal(q.supplyId);
      });

      const feedback = box.querySelector('.quiz-feedback');
      const buttons = box.querySelectorAll('.quiz-opt');

      buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
          buttons.forEach((b) => b.classList.remove('is-correct', 'is-wrong'));
          const picked = btn.dataset.sym;
          if (picked === q.answer) {
            btn.classList.add('is-correct');
            box.classList.add('is-solved');
            feedback.textContent = q.explain;
            feedback.style.color = '#14532D';
            homeQuizState.solvedIds.add(q.id);
            updateHomeQuizScore();
          } else {
            btn.classList.add('is-wrong');
            feedback.textContent = '아쉬워요! 위 "힌트" 버튼을 눌러 학용품 관찰 노트를 확인해 보세요.';
            feedback.style.color = '#881337';
          }
        });
      });

      homeQuizGrid.appendChild(box);
    });
  }

  if (homeQuizShuffleBtn) {
    homeQuizShuffleBtn.addEventListener('click', () => pickRandomQuizSet(3));
  }
  if (homeQuizResetBtn) {
    homeQuizResetBtn.addEventListener('click', () => {
      homeQuizState.solvedIds.clear();
      renderHomeQuiz();
    });
  }

  // --------------------------------------------------------------------------
  // 6. Event Listeners & Init
  // --------------------------------------------------------------------------
  filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.category = tab.dataset.category;
      filterTabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
      renderSupplies();
    });
  });

  searchInput.addEventListener('input', (e) => {
    state.search = e.target.value;
    renderSupplies();
  });

  clearElementBtn.addEventListener('click', () => {
    state.elementFilter = null;
    renderElementRibbon();
    renderSupplies();
  });

  renderPencilHotspots();
  updateTabCounts();
  renderElementRibbon();
  renderSupplies();
  pickRandomQuizSet(3);

  // Check URL query ?item=<id> for bidirectional jump from Periodic Table page
  const params = new URLSearchParams(window.location.search);
  const targetItem = params.get('item');
  if (targetItem && SCHOOL_SUPPLIES.some((s) => s.id === targetItem)) {
    openSupplyModal(targetItem);
  }
})();
