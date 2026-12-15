/* ==========================================================================
   생활 속 화학 실험실 — 학용품·거실 물건 홈페이지 스크립트 (index.html)
   ========================================================================== */

(() => {
  const {
    ELEMENT_MAP,
    SCHOOL_SUPPLIES,
    PENCIL_HOTSPOTS,
    QUIZ_DATA,
    EXTRA_OBJECTS,
    MATERIAL_HINTS,
  } = window.CHEM_DATA;

  const music = window.CHEM_MUSIC || {
    setScene: () => {},
    playSfx: () => {},
  };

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

  // Second Search Box (Anything Chemistry Encyclopedia)
  const omniForm = document.getElementById('omni-search-form');
  const omniInput = document.getElementById('omni-search-input');
  const omniResult = document.getElementById('omni-search-result');
  const omniSugChips = document.querySelectorAll('.omni-sug-chip');

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderElementChipHtml(sym) {
    const elData = ELEMENT_MAP[sym];
    if (!elData) return '';
    return `
      <a class="el-chip cat-${elData.category}" href="periodic-table.html#${elData.symbol}" title="${elData.nameKo} (${elData.symbol}) 주기율표에서 보기">
        <span class="el-chip-num">${elData.number}</span>
        <span class="el-chip-sym">${elData.symbol}</span>
        <span>${elData.nameKo}</span>
      </a>
    `;
  }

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
        music.playSfx('click');
        music.setScene('explore', `연필 분해 관찰 (${elData.nameKo})`);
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
        music.playSfx('click');
        if (state.elementFilter) {
          music.setScene('inspect', `${elData.nameKo}(${elData.symbol}) 물건 찾는 중`);
        } else {
          syncCategoryMusic();
        }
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
      activeBannerText.innerHTML = `<strong>${elData.nameKo} (${elData.symbol}, 원자번호 ${elData.number}번)</strong> 원소가 들어 있는 생활 물건 ${count}개를 보여 주고 있어요.`;
      activeBannerLink.href = `periodic-table.html#${elData.symbol}`;
      activeBannerLink.textContent = `주기율표에서 ${elData.nameKo}(${elData.symbol}) 보기`;
    } else {
      activeBanner.hidden = true;
    }
  }

  function syncCategoryMusic() {
    if (state.category === '거실 물건') {
      music.setScene('living', '거실 물건 탐험 중');
    } else {
      music.setScene('explore', '생활 물건 도감 탐험 중');
    }
  }

  // --------------------------------------------------------------------------
  // 3. School Supply & Living Room Cards Grid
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
      const rawQ = state.search.trim();
      const safeQ = escapeHtml(rawQ);
      supplyGrid.innerHTML = `
        <div class="empty-state">
          <p>${rawQ ? `"<strong>${safeQ}</strong>" 물건은 기본 64종 사진 도감에 아직 없어요!` : '조건에 맞는 물건이 없어요. 검색어를 지우거나 전체 분류로 돌려 보세요.'}</p>
          <div class="empty-state-actions">
            ${rawQ ? `<button type="button" class="btn btn-primary" id="jump-to-omni-search">"${safeQ}" 무엇이든 원소 백과에서 바로 찾기</button>` : ''}
            <button type="button" class="btn btn-secondary" id="reset-all-filters">모든 물건 다시 보기</button>
          </div>
        </div>
      `;
      document.getElementById('reset-all-filters').addEventListener('click', resetAllFilters);
      const jumpBtn = document.getElementById('jump-to-omni-search');
      if (jumpBtn) {
        jumpBtn.addEventListener('click', () => {
          omniInput.value = rawQ;
          runOmniSearch(rawQ);
          document.getElementById('curiosity-search').scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
      return;
    }

    items.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'supply-card';

      const chipsHtml = item.elements.map((e) => renderElementChipHtml(e.symbol)).join('');
      const isLiving = item.category === '거실 물건';

      card.innerHTML = `
        <div class="supply-photo-wrap">
          <img src="${item.image}" alt="${item.imageAlt}" loading="lazy">
          <span class="supply-cat-tag${isLiving ? ' is-living' : ''}">${item.category}</span>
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
    syncCategoryMusic();
    renderElementRibbon();
    renderSupplies();
  }

  // --------------------------------------------------------------------------
  // 4. Second Search Box: Anything Chemistry Encyclopedia (#curiosity-search)
  // --------------------------------------------------------------------------
  function buildExternalLinksHtml(query) {
    const enc = encodeURIComponent(query);
    const encChem = encodeURIComponent(`${query} 화학 원소 성분`);
    return `
      <div class="omni-external">
        <span class="omni-ext-label">더 깊게 찾아보고 싶다면?</span>
        <div class="omni-ext-links">
          <a class="btn btn-secondary btn-sm" href="https://terms.naver.com/search.naver?query=${enc}" target="_blank" rel="noopener noreferrer">
            네이버 지식백과에서 "${escapeHtml(query)}" 찾기
          </a>
          <a class="btn btn-secondary btn-sm" href="https://ko.wikipedia.org/w/index.php?search=${enc}" target="_blank" rel="noopener noreferrer">
            위키백과 검색
          </a>
          <a class="btn btn-teal btn-sm" href="https://www.google.com/search?q=${encChem}" target="_blank" rel="noopener noreferrer">
            구글에서 원소 성분 검색
          </a>
        </div>
      </div>
    `;
  }

  function runOmniSearch(rawQuery) {
    const query = rawQuery.trim();
    if (!query) {
      omniResult.hidden = true;
      return;
    }

    const q = query.toLowerCase();
    music.playSfx('click');
    music.setScene('search', `"${query}" 원소 분석 중`);

    // 1) Check if it's already in the 64-item main photo catalog
    const catalogMatches = SCHOOL_SUPPLIES.filter((item) => {
      return (
        item.name.toLowerCase().includes(q) ||
        q.includes(item.name.toLowerCase()) ||
        item.englishName.toLowerCase().includes(q)
      );
    });

    // 2) Check our 60+ extended object encyclopedia (200+ aliases)
    const extraMatches = EXTRA_OBJECTS.filter((obj) => {
      const nameLow = obj.name.toLowerCase();
      if (nameLow.includes(q) || q.includes(nameLow)) return true;
      return obj.aliases.some((al) => {
        const alLow = al.toLowerCase();
        return alLow.includes(q) || q.includes(alLow);
      });
    });

    // 3) Check if user typed an element name/symbol directly
    const directElement = Object.values(ELEMENT_MAP).find(
      (el) => el.nameKo.toLowerCase() === q || el.symbol.toLowerCase() === q || el.nameEn.toLowerCase() === q
    );

    const blocks = [];

    if (catalogMatches.length > 0) {
      const top = catalogMatches[0];
      const chipsHtml = top.elements.map((e) => renderElementChipHtml(e.symbol)).join('');
      blocks.push(`
        <div class="omni-hit omni-hit-catalog">
          <div class="omni-hit-head">
            <span class="omni-hit-tag">도감에 사진이 있어요!</span>
            <h3>${escapeHtml(top.name)} <small>(${escapeHtml(top.category)})</small></h3>
          </div>
          <p class="omni-hit-desc">${escapeHtml(top.summary)}</p>
          <div class="element-tile-row">${chipsHtml}</div>
          <div class="omni-hit-actions">
            <button type="button" class="btn btn-primary btn-sm omni-open-modal" data-id="${top.id}">
              ${escapeHtml(top.name)} 사진 관찰 노트 바로 열기
            </button>
          </div>
        </div>
      `);
    }

    if (extraMatches.length > 0) {
      extraMatches.slice(0, 2).forEach((obj) => {
        const chipsHtml = obj.elements.map((sym) => renderElementChipHtml(sym)).join('');
        blocks.push(`
          <div class="omni-hit omni-hit-extra">
            <div class="omni-hit-head">
              <span class="omni-hit-tag is-teal">확장 원소 백과 분석</span>
              <h3>${escapeHtml(obj.name)} <small>(${escapeHtml(obj.category)})</small></h3>
            </div>
            <p class="omni-hit-desc">${escapeHtml(obj.desc)}</p>
            <div class="supply-elements-label">들어 있는 주요 원소 (누르면 주기율표로 이동)</div>
            <div class="element-tile-row">${chipsHtml}</div>
            <div class="omni-fact-box">
              <strong>신기한 화학 상식:</strong> ${escapeHtml(obj.fact)}
            </div>
          </div>
        `);
      });
    }

    if (directElement) {
      blocks.push(`
        <div class="omni-hit omni-hit-extra">
          <div class="omni-hit-head">
            <span class="omni-hit-tag is-teal">원소 바로 찾기</span>
            <h3>${escapeHtml(directElement.nameKo)} (${escapeHtml(directElement.symbol)}, 원자번호 ${directElement.number}번)</h3>
          </div>
          <p class="omni-hit-desc">${escapeHtml(directElement.summary)}</p>
          <div class="omni-hit-actions">
            <a class="btn btn-teal btn-sm" href="periodic-table.html#${directElement.symbol}">주기율표에서 ${escapeHtml(directElement.nameKo)} 원자 모형 보기</a>
          </div>
        </div>
      `);
    }

    // 4) Smart material keyword fallback if no exact dictionary match
    if (blocks.length === 0) {
      const matchedHints = MATERIAL_HINTS.filter((rule) =>
        rule.keywords.some((kw) => q.includes(kw.toLowerCase()))
      );

      if (matchedHints.length > 0) {
        const combinedSyms = Array.from(new Set(matchedHints.flatMap((r) => r.elements)));
        const chipsHtml = combinedSyms.map((sym) => renderElementChipHtml(sym)).join('');
        const notesHtml = matchedHints
          .map((r) => `<li><strong>${escapeHtml(r.label)}:</strong> ${escapeHtml(r.note)}</li>`)
          .join('');
        blocks.push(`
          <div class="omni-hit omni-hit-estimate">
            <div class="omni-hit-head">
              <span class="omni-hit-tag is-amber">재질 기반 원소 추정</span>
              <h3>"${escapeHtml(query)}" 속에 들어 있을 가능성이 높은 원소</h3>
            </div>
            <ul class="omni-hint-list">${notesHtml}</ul>
            <div class="supply-elements-label">관련된 주요 원소 (눌러서 주기율표 확인)</div>
            <div class="element-tile-row">${chipsHtml}</div>
          </div>
        `);
      } else {
        const commonChips = ['C', 'H', 'O', 'Fe', 'Al', 'Si'].map((sym) => renderElementChipHtml(sym)).join('');
        blocks.push(`
          <div class="omni-hit omni-hit-estimate">
            <div class="omni-hit-head">
              <span class="omni-hit-tag is-amber">새로운 탐험 물건 발견!</span>
              <h3>"${escapeHtml(query)}" — 아직 실험실 사전에 등록되지 않은 특별한 물건이에요</h3>
            </div>
            <p class="omni-hit-desc">
              그래도 걱정 마세요! 우리 주변 대부분의 물건은 플라스틱·나무·음식(<strong>C, H, O</strong>),
              금속 부품(<strong>Fe, Al, Cu</strong>), 유리·전자 칩(<strong>Si</strong>) 원소들이 모여 만들어져요.
              아래 백과사전 버튼으로 "${escapeHtml(query)}"의 정확한 재료를 바로 확인해 보세요!
            </p>
            <div class="element-tile-row">${commonChips}</div>
          </div>
        `);
      }
    }

    omniResult.innerHTML = `${blocks.join('')}${buildExternalLinksHtml(query)}`;
    omniResult.hidden = false;

    omniResult.querySelectorAll('.omni-open-modal').forEach((btn) => {
      btn.addEventListener('click', () => openSupplyModal(btn.dataset.id));
    });
  }

  if (omniForm) {
    omniForm.addEventListener('submit', (e) => {
      e.preventDefault();
      runOmniSearch(omniInput.value);
    });
  }

  omniSugChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const q = chip.dataset.query;
      omniInput.value = q;
      runOmniSearch(q);
    });
  });

  // --------------------------------------------------------------------------
  // 5. Item Inspection Modal
  // --------------------------------------------------------------------------
  let lastFocusedEl = null;

  function openSupplyModal(itemId) {
    const item = SCHOOL_SUPPLIES.find((s) => s.id === itemId);
    if (!item) return;

    lastFocusedEl = document.activeElement;
    modalTitle.textContent = `${item.name} (${item.englishName}) 관찰 노트`;

    music.playSfx('click');
    if (item.category === '거실 물건') {
      music.setScene('living', `거실 관찰: ${item.name}`);
    } else {
      music.setScene('inspect', `물건 관찰: ${item.name}`);
    }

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
    syncCategoryMusic();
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
  // 6. Homepage Quick 3-Question Mini Quiz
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
        homeQuizCelebrate.textContent = `3문제 모두 정답이에요! "새 3문제 뽑기"를 누르거나 주기율표 페이지에서 ${QUIZ_DATA.length}문제 전체에 도전해 보세요!`;
        music.playSfx('win');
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
          music.setScene('quiz', '미니 퀴즈 도전 중');
          buttons.forEach((b) => b.classList.remove('is-correct', 'is-wrong'));
          const picked = btn.dataset.sym;
          if (picked === q.answer) {
            btn.classList.add('is-correct');
            box.classList.add('is-solved');
            feedback.textContent = q.explain;
            feedback.style.color = '#14532D';
            const wasNew = !homeQuizState.solvedIds.has(q.id);
            homeQuizState.solvedIds.add(q.id);
            if (wasNew && homeQuizState.solvedIds.size < homeQuizState.questions.length) {
              music.playSfx('correct');
            }
            updateHomeQuizScore();
          } else {
            btn.classList.add('is-wrong');
            feedback.textContent = '아쉬워요! 위 "힌트" 버튼을 눌러 물건 관찰 노트를 확인해 보세요.';
            feedback.style.color = '#881337';
            music.playSfx('wrong');
          }
        });
      });

      homeQuizGrid.appendChild(box);
    });
  }

  if (homeQuizShuffleBtn) {
    homeQuizShuffleBtn.addEventListener('click', () => {
      music.playSfx('click');
      music.setScene('quiz', '새 미니 퀴즈 도전 중');
      pickRandomQuizSet(3);
    });
  }
  if (homeQuizResetBtn) {
    homeQuizResetBtn.addEventListener('click', () => {
      music.playSfx('click');
      homeQuizState.solvedIds.clear();
      renderHomeQuiz();
    });
  }

  // --------------------------------------------------------------------------
  // 7. Event Listeners & Init
  // --------------------------------------------------------------------------
  filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.category = tab.dataset.category;
      filterTabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
      music.playSfx('click');
      syncCategoryMusic();
      renderSupplies();
    });
  });

  searchInput.addEventListener('input', (e) => {
    state.search = e.target.value;
    renderSupplies();
  });

  clearElementBtn.addEventListener('click', () => {
    state.elementFilter = null;
    music.playSfx('click');
    syncCategoryMusic();
    renderElementRibbon();
    renderSupplies();
  });

  music.setScene('explore', '생활 물건 도감 탐험 중');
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
