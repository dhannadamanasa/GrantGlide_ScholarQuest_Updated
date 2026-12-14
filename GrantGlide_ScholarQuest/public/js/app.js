/**
 * GrantGlide: ScholarQuest - Main Application Controller
 * Connects decoupled components, orchestrates Observer state updates,
 * manages tab transitions and search/category filter pills.
 */

document.addEventListener('DOMContentLoaded', async () => {
  const store = window.store;

  // =========================================================================
  // 0. Theme & Color Studio Engine
  // =========================================================================
  const THEMES = [
    { id: 'classic-indigo', label: 'Scholarly Indigo', dot: '#1e40af', defaultAccent: '#1e40af' },
    { id: 'midnight-slate', label: 'Midnight Dark', dot: '#38bdf8', defaultAccent: '#38bdf8' },
    { id: 'emerald-campus', label: 'Emerald Campus', dot: '#047857', defaultAccent: '#047857' },
    { id: 'sunset-saffron', label: 'Saffron Glow', dot: '#c2410c', defaultAccent: '#c2410c' },
    { id: 'royal-amethyst', label: 'Royal Amethyst', dot: '#6d28d9', defaultAccent: '#6d28d9' },
    { id: 'high-contrast', label: 'High Contrast', dot: '#facc15', defaultAccent: '#facc15' }
  ];

  const ACCENT_SWATCHES = [
    { color: '#1e40af', name: 'Indigo' },
    { color: '#047857', name: 'Emerald' },
    { color: '#c2410c', name: 'Saffron' },
    { color: '#6d28d9', name: 'Amethyst' },
    { color: '#0284c7', name: 'Sky Blue' },
    { color: '#be185d', name: 'Crimson Rose' },
    { color: '#0f766e', name: 'Deep Teal' },
    { color: '#facc15', name: 'Gold' }
  ];

  function getContrastText(hex) {
    if (!hex || !hex.startsWith('#') || hex.length !== 7) return '#ffffff';
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.62 ? '#0f172a' : '#ffffff';
  }

  function hexToRgba(hex, alpha) {
    if (!hex || !hex.startsWith('#') || hex.length !== 7) return `rgba(30, 64, 175, ${alpha})`;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function applyThemeAndColors() {
    const { theme, accentColor, fontScale } = store.getState();
    const root = document.documentElement;
    root.setAttribute('data-theme', theme || 'classic-indigo');
    root.setAttribute('data-font-scale', fontScale || 'normal');

    if (accentColor) {
      root.style.setProperty('--primary', accentColor);
      root.style.setProperty('--primary-hover', accentColor);
      root.style.setProperty('--primary-contrast', getContrastText(accentColor));
      root.style.setProperty('--primary-ring', hexToRgba(accentColor, 0.25));
      root.style.setProperty('--primary-soft', hexToRgba(accentColor, 0.12));
    }
  }

  function renderThemeStudio() {
    const matchTab = document.getElementById('tab-view-match');
    const anchorParent = matchTab ? matchTab.parentElement : document.body;
    if (!anchorParent) return;

    let studioBar = document.getElementById('theme-studio-bar');
    if (!studioBar) {
      studioBar = document.createElement('section');
      studioBar.id = 'theme-studio-bar';
      studioBar.className = 'theme-studio-bar';
      studioBar.setAttribute('aria-label', 'Theme and Color Customizer');
      anchorParent.insertBefore(studioBar, matchTab || anchorParent.firstChild);
    }

    const { theme, accentColor, fontScale } = store.getState();
    studioBar.innerHTML = `
      <div class="theme-studio-group">
        <span class="theme-studio-label">🎨 Theme:</span>
        ${THEMES.map(t => `
          <button type="button" class="theme-pill-btn ${theme === t.id ? 'active' : ''}" data-theme-id="${t.id}" title="Switch to ${t.label} theme">
            <span class="theme-swatch-dot" style="background:${t.dot};"></span>
            <span>${t.label}</span>
          </button>
        `).join('')}
      </div>

      <div class="theme-studio-group">
        <span class="theme-studio-label">🖌️ Accent:</span>
        <div class="accent-swatch-list">
          ${ACCENT_SWATCHES.map(sw => `
            <button type="button" class="accent-swatch-btn ${accentColor.toLowerCase() === sw.color.toLowerCase() ? 'active' : ''}"
              data-accent="${sw.color}" title="${sw.name}" style="background:${sw.color};"></button>
          `).join('')}
          <input type="color" id="custom-accent-picker" class="accent-color-picker" value="${accentColor}" title="Pick custom primary color">
        </div>

        <select id="select-font-scale" class="form-control" style="padding:4px 8px; font-size:0.78rem; width:auto;" title="Text Size">
          <option value="compact" ${fontScale === 'compact' ? 'selected' : ''}>Text: Compact</option>
          <option value="normal" ${fontScale === 'normal' ? 'selected' : ''}>Text: Standard</option>
          <option value="large" ${fontScale === 'large' ? 'selected' : ''}>Text: Large</option>
        </select>
      </div>
    `;

    studioBar.querySelectorAll('.theme-pill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const themeId = btn.getAttribute('data-theme-id');
        const themeMeta = THEMES.find(t => t.id === themeId);
        store.dispatch('SET_THEME', themeId);
        if (themeMeta) {
          store.dispatch('SET_ACCENT_COLOR', themeMeta.defaultAccent);
        }
        applyThemeAndColors();
        renderThemeStudio();
        store.dispatch('SHOW_TOAST', { type: 'info', message: `Theme switched to ${themeMeta ? themeMeta.label : themeId}` });
      });
    });

    studioBar.querySelectorAll('.accent-swatch-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const color = btn.getAttribute('data-accent');
        store.dispatch('SET_ACCENT_COLOR', color);
        applyThemeAndColors();
        renderThemeStudio();
      });
    });

    const picker = studioBar.querySelector('#custom-accent-picker');
    if (picker) {
      picker.addEventListener('input', (e) => {
        store.dispatch('SET_ACCENT_COLOR', e.target.value);
        applyThemeAndColors();
      });
      picker.addEventListener('change', () => renderThemeStudio());
    }

    const fontSel = studioBar.querySelector('#select-font-scale');
    if (fontSel) {
      fontSel.addEventListener('change', (e) => {
        store.dispatch('SET_FONT_SCALE', e.target.value);
        applyThemeAndColors();
      });
    }
  }

  applyThemeAndColors();
  renderThemeStudio();

  // 1. Initial Data Fetch
  try {
    const allScholarships = await window.API.fetchScholarships();
    store.dispatch('SET_ALL_SCHOLARSHIPS', allScholarships);

    const apps = await window.API.fetchApplications();
    store.dispatch('SET_APPLICATIONS', apps);
  } catch (err) {
    console.error('Initialization error:', err);
  }

  // 2. Component Initializations
  window.IntakeFormComponent.render('intake-container');
  window.PipelineTrackerComponent.render('pipeline-container');
  window.FinancialAidCalculatorComponent.render('calculator-container');
  window.WhatsAppSimulatorComponent.render('whatsapp-container');

  // 3. Render Feed KPI Summary Strip & Enhanced Toolbar
  function renderFeedKpiAndToolbar(feedContainer, displayedCandidates) {
    const parent = feedContainer.parentElement;
    if (!parent) return;

    const state = store.getState();
    const eligibleList = state.matchedResult.eligible || [];
    const apps = state.applications || [];
    const totalPotential = eligibleList.reduce((acc, s) => acc + (Number(s.awardAmount) || 0), 0);
    const urgentCount = eligibleList.filter(s => Number(s.daysRemaining) <= 15).length;

    let kpiStrip = document.getElementById('feed-kpi-strip');
    if (!kpiStrip) {
      kpiStrip = document.createElement('div');
      kpiStrip.id = 'feed-kpi-strip';
      kpiStrip.className = 'feed-kpi-strip';
      parent.insertBefore(kpiStrip, feedContainer);
    }

    kpiStrip.innerHTML = `
      <div class="kpi-tile">
        <div class="kpi-label">Qualifying Schemes</div>
        <div class="kpi-value">${eligibleList.length}</div>
      </div>
      <div class="kpi-tile kpi-success">
        <div class="kpi-label">Total Potential Aid</div>
        <div class="kpi-value">₹${totalPotential.toLocaleString('en-IN')}</div>
      </div>
      <div class="kpi-tile kpi-warning">
        <div class="kpi-label">Urgent (&le; 15 Days)</div>
        <div class="kpi-value">${urgentCount}</div>
      </div>
      <div class="kpi-tile kpi-accent">
        <div class="kpi-label">In Your Pipeline</div>
        <div class="kpi-value">${apps.length}</div>
      </div>
    `;

    let toolbar = document.getElementById('feed-enhanced-toolbar');
    if (!toolbar) {
      toolbar = document.createElement('div');
      toolbar.id = 'feed-enhanced-toolbar';
      toolbar.className = 'feed-enhanced-toolbar';
      parent.insertBefore(toolbar, feedContainer);
    }

    const { feedViewMode, feedSortBy } = state;
    toolbar.innerHTML = `
      <div class="toolbar-group">
        <span class="theme-studio-label">View:</span>
        <button type="button" class="view-mode-btn ${feedViewMode === 'eligible' ? 'active' : ''}" data-view="eligible">✓ Eligible Only</button>
        <button type="button" class="view-mode-btn ${feedViewMode === 'all' ? 'active' : ''}" data-view="all">🌐 All Schemes</button>
        <button type="button" class="view-mode-btn ${feedViewMode === 'bookmarked' ? 'active' : ''}" data-view="bookmarked">★ Saved (${apps.length})</button>
      </div>

      <div class="toolbar-group">
        <label for="feed-sort-select" class="theme-studio-label">Sort:</label>
        <select id="feed-sort-select" class="form-control" style="padding:5px 10px; font-size:0.82rem; width:auto;">
          <option value="matchScore" ${feedSortBy === 'matchScore' ? 'selected' : ''}>Match Score (High → Low)</option>
          <option value="awardDesc" ${feedSortBy === 'awardDesc' ? 'selected' : ''}>Award Value (High → Low)</option>
          <option value="deadlineAsc" ${feedSortBy === 'deadlineAsc' ? 'selected' : ''}>Deadline (Most Urgent)</option>
          <option value="titleAsc" ${feedSortBy === 'titleAsc' ? 'selected' : ''}>Title (A → Z)</option>
        </select>
        <button type="button" id="btn-export-feed-csv" class="btn btn-outline btn-sm" title="Download visible scholarships as CSV">
          📥 Export CSV
        </button>
      </div>
    `;

    toolbar.querySelectorAll('.view-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        store.dispatch('SET_FEED_VIEW_MODE', btn.getAttribute('data-view'));
        renderScholarshipFeed();
      });
    });

    const sortSel = toolbar.querySelector('#feed-sort-select');
    if (sortSel) {
      sortSel.addEventListener('change', (e) => {
        store.dispatch('SET_FEED_SORT', e.target.value);
        renderScholarshipFeed();
      });
    }

    const exportBtn = toolbar.querySelector('#btn-export-feed-csv');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => exportFeedToCsv(displayedCandidates));
    }
  }

  function exportFeedToCsv(items) {
    if (!items || items.length === 0) {
      store.dispatch('SHOW_TOAST', { type: 'warning', message: 'No scholarships in view to export.' });
      return;
    }
    const csvCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const headers = ['ID', 'Title', 'Provider', 'Category', 'Award Amount (INR)', 'Frequency', 'Days Remaining', 'Match Score', 'Official URL'];
    const rows = items.map(s => [
      csvCell(s.id),
      csvCell(s.title),
      csvCell(s.provider),
      csvCell(s.category),
      csvCell(s.awardAmount),
      csvCell(s.awardFrequency),
      csvCell(s.daysRemaining),
      csvCell(s.matchScore ?? ''),
      csvCell(s.officialUrl || '')
    ].join(','));
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scholarquest-matches-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    store.dispatch('SHOW_TOAST', { type: 'success', message: `Exported ${items.length} scholarships to CSV.` });
  }

  function renderCompareTray() {
    let tray = document.getElementById('compare-floating-tray');
    const state = store.getState();
    const compareIds = state.compareIds || [];

    if (compareIds.length === 0) {
      if (tray) tray.remove();
      return;
    }

    if (!tray) {
      tray = document.createElement('div');
      tray.id = 'compare-floating-tray';
      tray.className = 'compare-floating-tray';
      document.body.appendChild(tray);
    }

    const selected = compareIds
      .map(id => state.allScholarships.find(s => s.id === id))
      .filter(Boolean);

    tray.innerHTML = `
      <span>⚖️ <strong>${selected.length}/3</strong> selected to compare</span>
      <button type="button" id="btn-open-compare" class="btn btn-primary btn-sm" ${selected.length < 2 ? 'disabled' : ''}>
        Compare Now
      </button>
      <button type="button" id="btn-clear-compare" class="btn btn-secondary btn-sm">Clear</button>
    `;

    tray.querySelector('#btn-clear-compare').addEventListener('click', () => {
      store.dispatch('CLEAR_COMPARE');
      renderScholarshipFeed();
      renderCompareTray();
    });

    const openBtn = tray.querySelector('#btn-open-compare');
    if (openBtn && selected.length >= 2) {
      openBtn.addEventListener('click', () => openCompareModal(selected));
    }
  }

  function openCompareModal(schemes) {
    const existing = document.getElementById('compare-modal');
    if (existing) existing.remove();

    const esc = (s) => window.Sanitizer.escapeHTML(s);
    const maxAward = Math.max(...schemes.map(s => Number(s.awardAmount) || 0));
    const minDays = Math.min(...schemes.map(s => Number(s.daysRemaining) || 999));

    const modal = document.createElement('div');
    modal.id = 'compare-modal';
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-box compare-modal-box">
        <div class="modal-header">
          <div>
            <h3 class="modal-title">⚖️ Side-by-Side Scholarship Comparison</h3>
            <p class="modal-subtitle">Comparing ${schemes.length} schemes across award value, deadlines, eligibility rules, and policy conflicts.</p>
          </div>
          <button class="btn-close" id="btn-close-compare">&times;</button>
        </div>
        <div class="modal-body">
          <div style="overflow-x:auto;">
            <table class="compare-table">
              <thead>
                <tr>
                  <th>Attribute</th>
                  ${schemes.map(s => `<th>${esc(s.title)}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th>Provider</th>
                  ${schemes.map(s => `<td>${esc(s.provider)}</td>`).join('')}
                </tr>
                <tr>
                  <th>Category</th>
                  ${schemes.map(s => `<td><span class="category-pill">${esc(s.category)}</span></td>`).join('')}
                </tr>
                <tr>
                  <th>Award Amount</th>
                  ${schemes.map(s => `<td class="${Number(s.awardAmount) === maxAward ? 'compare-highlight-best' : ''}">₹${Number(s.awardAmount).toLocaleString('en-IN')} <small>(${esc(s.awardFrequency)})</small></td>`).join('')}
                </tr>
                <tr>
                  <th>Deadline</th>
                  ${schemes.map(s => `<td class="${Number(s.daysRemaining) === minDays ? 'compare-highlight-best' : ''}">${s.daysRemaining} days left</td>`).join('')}
                </tr>
                <tr>
                  <th>Min GPA / Income Cap</th>
                  ${schemes.map(s => `<td>GPA &ge; ${(s.rules && s.rules.minGpa) || 'Pass'} | Income &le; ₹${Number((s.rules && s.rules.maxIncome) || 0).toLocaleString('en-IN')}</td>`).join('')}
                </tr>
                <tr>
                  <th>Eligible States</th>
                  ${schemes.map(s => `<td>${esc(((s.rules && s.rules.allowedStates) || []).join(', '))}</td>`).join('')}
                </tr>
                <tr>
                  <th>Documents Needed</th>
                  ${schemes.map(s => `<td>${(s.documents || []).length} documents</td>`).join('')}
                </tr>
                <tr>
                  <th>Policy Conflicts</th>
                  ${schemes.map(s => `<td>${(s.conflictsWith && s.conflictsWith.length) ? esc(s.conflictsWith.join(', ')) : '✅ None'}</td>`).join('')}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" id="btn-close-compare-footer">Close</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    const close = () => modal.remove();
    modal.querySelector('#btn-close-compare').addEventListener('click', close);
    modal.querySelector('#btn-close-compare-footer').addEventListener('click', close);
  }

  // 3b. Render Scholarship Feed based on Store State
  function renderScholarshipFeed() {
    const feedContainer = document.getElementById('feed-container');
    if (!feedContainer) return;

    const state = store.getState();
    const activeCategory = state.activeFilterCategory;
    const searchKw = state.searchKeyword.toLowerCase();

    // Determine candidate list based on View Mode
    let candidates = [];
    if (state.feedViewMode === 'all') {
      const eligibleIds = new Set((state.matchedResult.eligible || []).map(e => e.id));
      const inelMap = new Map((state.matchedResult.ineligible || []).map(i => [i.id, i]));
      const eligMap = new Map((state.matchedResult.eligible || []).map(e => [e.id, e]));
      candidates = state.allScholarships.map(s => eligMap.get(s.id) || inelMap.get(s.id) || s);
      // Sort eligible first when scores are equal
      candidates.sort((a, b) => (eligibleIds.has(b.id) ? 1 : 0) - (eligibleIds.has(a.id) ? 1 : 0));
    } else if (state.feedViewMode === 'bookmarked') {
      const trackedIds = new Set((state.applications || []).map(a => a.scholarshipId));
      const eligMap = new Map((state.matchedResult.eligible || []).map(e => [e.id, e]));
      candidates = state.allScholarships
        .filter(s => trackedIds.has(s.id))
        .map(s => eligMap.get(s.id) || s);
    } else {
      candidates = state.matchedResult.eligible.length > 0
        ? [...state.matchedResult.eligible]
        : [...state.allScholarships];
    }

    // Apply Category Filter Pill
    if (activeCategory !== 'All') {
      candidates = candidates.filter(s => s.category.toLowerCase() === activeCategory.toLowerCase());
    }

    // Apply Search Keyword Filter
    if (searchKw) {
      candidates = candidates.filter(s =>
        s.title.toLowerCase().includes(searchKw) ||
        s.provider.toLowerCase().includes(searchKw) ||
        s.category.toLowerCase().includes(searchKw)
      );
    }

    // Apply Sort Order
    candidates.sort((a, b) => {
      switch (state.feedSortBy) {
        case 'awardDesc':
          return (Number(b.awardAmount) || 0) - (Number(a.awardAmount) || 0);
        case 'deadlineAsc':
          return (Number(a.daysRemaining) || 999) - (Number(b.daysRemaining) || 999);
        case 'titleAsc':
          return (a.title || '').localeCompare(b.title || '');
        case 'matchScore':
        default:
          return (Number(b.matchScore) || 0) - (Number(a.matchScore) || 0);
      }
    });

    renderFeedKpiAndToolbar(feedContainer, candidates);

    const countHeader = document.getElementById('feed-count-header');
    if (countHeader) {
      countHeader.innerText = `${candidates.length} Scholarships Found`;
    }

    // Check for Policy Conflicts Alert
    const conflicts = state.matchedResult.conflicts;
    const conflictBanner = document.getElementById('conflict-alert-banner');
    if (conflictBanner) {
      if (conflicts && conflicts.hasConflicts) {
        conflictBanner.style.display = 'block';
        conflictBanner.innerHTML = `
          <div class="alert-box alert-conflict">
            <h4>⚠️ Regulatory Policy Conflict Warning (Dual Availing Prevention)</h4>
            <p>Our intelligent deduplication engine detected mutually exclusive government scholarship schemes in your qualifying feed:</p>
            <ul>
              ${conflicts.conflictPairs.map(cp => `
                <li><strong>${cp.schemeA.title}</strong> cannot be availed alongside <strong>${cp.schemeB.title}</strong> (${cp.reason})</li>
              `).join('')}
            </ul>
          </div>
        `;
      } else {
        conflictBanner.style.display = 'none';
      }
    }

    if (candidates.length === 0) {
      feedContainer.innerHTML = `
        <div class="empty-feed-card">
          <p>No scholarships match the selected filters. Try choosing 'All' categories or adjusting search keywords.</p>
        </div>
      `;
      renderCompareTray();
      return;
    }

    feedContainer.innerHTML = candidates.map(sch => {
      const isEligible = state.matchedResult.eligible.length === 0 ||
        state.matchedResult.eligible.some(e => e.id === sch.id);
      return window.ScholarshipCardComponent.render(sch, isEligible);
    }).join('');

    // Attach card event listeners
    bindCardEvents(feedContainer);
    renderCompareTray();
  }

  function bindCardEvents(container) {
    // Scheme Inspector
    container.querySelectorAll('.btn-inspect').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        const sch = store.getState().allScholarships.find(s => s.id === id);
        if (sch) window.SchemeInspectorComponent.render(sch);
      });
    });

    // Document Checklist & Apply
    container.querySelectorAll('.btn-checklist').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        const sch = store.getState().allScholarships.find(s => s.id === id);
        if (sch) window.DocumentChecklistComponent.render(sch);
      });
    });

    // Compare Toggle
    container.querySelectorAll('.btn-compare').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        store.dispatch('TOGGLE_COMPARE', id);
        renderScholarshipFeed();
      });
    });

    // Bookmark / Unbookmark
    container.querySelectorAll('.btn-bookmark').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        const sch = store.getState().allScholarships.find(s => s.id === id);
        if (!sch) return;

        const currentApp = store.getState().applications.find(a => a.scholarshipId === id);
        if (currentApp) {
          store.dispatch('SHOW_TOAST', { type: 'info', message: `'${sch.title}' is already in your application pipeline.` });
        } else {
          await window.API.saveApplication({
            scholarshipId: sch.id,
            scholarshipTitle: sch.title,
            provider: sch.provider,
            awardAmount: sch.awardAmount,
            stage: 'Bookmarked',
            notes: 'Bookmarked for later review'
          });
          const updated = await window.API.fetchApplications();
          store.dispatch('SET_APPLICATIONS', updated);
          store.dispatch('SHOW_TOAST', { type: 'success', message: `Bookmarked '${sch.title}'!` });
          renderScholarshipFeed();
          window.PipelineTrackerComponent.render('pipeline-container');
        }
      });
    });
  }

  // 4. Tab Navigation Management
  const navTabs = document.querySelectorAll('.nav-tab');
  navTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const targetTab = tab.getAttribute('data-tab');
      navTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      document.querySelectorAll('.tab-view').forEach(view => {
        view.style.display = 'none';
      });

      const activeView = document.getElementById(`tab-view-${targetTab}`);
      if (activeView) activeView.style.display = 'block';

      store.dispatch('SET_CURRENT_TAB', targetTab);
    });
  });

  // 5. Category Filter Pills
  const filterPills = document.querySelectorAll('.filter-pill');
  filterPills.forEach(pill => {
    pill.addEventListener('click', () => {
      filterPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      const category = pill.getAttribute('data-category');
      store.dispatch('SET_FILTER_CATEGORY', category);
      renderScholarshipFeed();
    });
  });

  // 6. Search Bar Input
  const searchInput = document.getElementById('search-scholarships');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      store.dispatch('SET_SEARCH_KEYWORD', e.target.value);
      renderScholarshipFeed();
    });
  }

  // 7. Language Selector
  const langSelect = document.getElementById('select-language');
  if (langSelect) {
    langSelect.addEventListener('change', (e) => {
      window.I18N.setLanguage(e.target.value);
    });
  }

  document.addEventListener('languageChanged', () => {
    window.IntakeFormComponent.render('intake-container');
    renderScholarshipFeed();
  });

  // 8. Global Toast Handler
  const toastContainer = document.getElementById('toast-container');
  function showToast(toast) {
    if (!toast || !toastContainer) return;
    const toastEl = document.createElement('div');
    toastEl.className = `toast toast-${toast.type || 'info'} animated-slide`;
    toastEl.innerText = toast.message;
    toastContainer.appendChild(toastEl);

    setTimeout(() => {
      toastEl.classList.add('toast-fade');
      setTimeout(() => toastEl.remove(), 400);
    }, 3500);
  }

  // 9. Observer Pattern Store Subscription
  store.subscribe((state, action) => {
    if (action === 'SET_MATCHED_RESULTS' || action === 'SET_ALL_SCHOLARSHIPS' || action === 'SET_FEED_SORT' || action === 'SET_FEED_VIEW_MODE') {
      renderScholarshipFeed();
    }
    if (action === 'SET_ALL_SCHOLARSHIPS') {
      window.WhatsAppSimulatorComponent.render('whatsapp-container');
    }
    if (action === 'SET_APPLICATIONS' || action === 'UPDATE_APPLICATION_STAGE' || action === 'UPDATE_APPLICATION_NOTES') {
      window.PipelineTrackerComponent.render('pipeline-container');
      renderScholarshipFeed();
    }
    if (action === 'TOGGLE_COMPARE' || action === 'CLEAR_COMPARE') {
      renderCompareTray();
    }
    if (action === 'SHOW_TOAST' && state.toast) {
      showToast(state.toast);
    }
  });

  // Start live ticking deadline countdown clocks
  if (window.CountdownTimer && typeof window.CountdownTimer.startLiveClock === 'function') {
    window.CountdownTimer.startLiveClock();
  }

  // 10. Auto-trigger Initial Matching for the Benchmark Profile
  const initialProfile = store.getState().studentProfile;
  try {
    const initialMatch = await window.API.matchProfile(initialProfile);
    store.dispatch('SET_MATCHED_RESULTS', {
      eligible: initialMatch.eligibleScholarships || [],
      ineligible: initialMatch.ineligibleScholarships || [],
      conflicts: initialMatch.conflicts || {}
    });
  } catch (err) {
    renderScholarshipFeed();
  }
});
