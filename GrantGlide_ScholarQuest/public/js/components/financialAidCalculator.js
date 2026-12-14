/**
 * Financial Aid Calculator & Tuition Deficit Optimizer Component
 */

window.FinancialAidCalculatorComponent = {
  render(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = `
      <div class="card calculator-card">
        <div class="card-header">
          <div>
            <h2 class="card-title">🧮 Financial Aid & Tuition Deficit Optimizer</h2>
            <p class="card-subtitle">Calculate your annual college funding gap and discover the mathematically optimal combination of non-conflicting scholarships.</p>
          </div>
        </div>

        <div class="calc-presets-row">
          <span class="theme-studio-label">⚡ Cost Presets:</span>
          <button type="button" class="btn btn-secondary btn-xs btn-calc-preset" data-tuition="85000" data-living="45000" data-existing="10000">Govt Engg + Hostel</button>
          <button type="button" class="btn btn-secondary btn-xs btn-calc-preset" data-tuition="180000" data-living="60000" data-existing="15000">Private B.Tech</button>
          <button type="button" class="btn btn-secondary btn-xs btn-calc-preset" data-tuition="300000" data-living="80000" data-existing="25000">Medical / MBBS</button>
        </div>

        <div class="calculator-grid">
          <div class="calc-inputs">
            <div class="form-group">
              <label for="calc-tuition">Annual College Tuition Fee (₹):</label>
              <input type="number" id="calc-tuition" class="form-control" value="85000" min="0" step="5000">
            </div>

            <div class="form-group">
              <label for="calc-living">Annual Hostel, Mess & Books Expenses (₹):</label>
              <input type="number" id="calc-living" class="form-control" value="45000" min="0" step="5000">
            </div>

            <div class="form-group">
              <label for="calc-existing">Existing Fee Concessions or Institutional Aid (₹):</label>
              <input type="number" id="calc-existing" class="form-control" value="10000" min="0" step="5000">
            </div>

            <button id="btn-run-optimizer" class="btn btn-primary btn-block" style="margin-top: 15px;">
              ⚡ Calculate Deficit & Optimize Scholarship Portfolio
            </button>
          </div>

          <div class="calc-results" id="calc-results-view">
            <div class="results-placeholder">
              Click <strong>Calculate Deficit & Optimize</strong> to see the tailored aid recommendation.
            </div>
          </div>
        </div>
      </div>
    `;

    this.bindEvents(container);
  },

  bindEvents(container) {
    container.querySelectorAll('.btn-calc-preset').forEach(presetBtn => {
      presetBtn.addEventListener('click', () => {
        document.getElementById('calc-tuition').value = presetBtn.getAttribute('data-tuition');
        document.getElementById('calc-living').value = presetBtn.getAttribute('data-living');
        document.getElementById('calc-existing').value = presetBtn.getAttribute('data-existing');
        container.querySelector('#btn-run-optimizer').click();
      });
    });

    const btn = container.querySelector('#btn-run-optimizer');
    btn.addEventListener('click', async () => {
      const tuition = Number(document.getElementById('calc-tuition').value) || 0;
      const living = Number(document.getElementById('calc-living').value) || 0;
      const existing = Number(document.getElementById('calc-existing').value) || 0;

      const state = window.store.getState();
      const eligible = state.matchedResult.eligible && state.matchedResult.eligible.length > 0
        ? state.matchedResult.eligible
        : state.allScholarships;

      try {
        const result = await window.API.optimizeFinancialAid({
          tuitionFee: tuition,
          livingCost: living,
          existingAid: existing,
          eligibleScholarships: eligible
        });

        this.renderResults(result, existing);
      } catch (err) {
        console.error('Optimization error:', err);
      }
    });
  },

  renderResults(opt, existingAid = 0) {
    const resultsContainer = document.getElementById('calc-results-view');
    if (!resultsContainer) return;

    const esc = (s) => window.Sanitizer.escapeHTML(s);
    const totalCost = Math.max(1, Number(opt.totalCost) || 1);
    const existingPct = Math.min(100, Math.round((existingAid / totalCost) * 100));
    const awardPct = Math.min(100 - existingPct, Math.round((opt.totalAwardAmount / totalCost) * 100));
    const gapPct = Math.max(0, 100 - existingPct - awardPct);

    resultsContainer.innerHTML = `
      <div class="optimization-card">
        <h3 class="opt-title">📊 Financial Deficit Breakdown</h3>

        <div class="deficit-metric-row">
          <div class="metric-item">
            <span class="m-label">Total Annual Cost:</span>
            <span class="m-val">₹${opt.totalCost.toLocaleString('en-IN')}</span>
          </div>
          <div class="metric-item">
            <span class="m-label">Net Financial Deficit:</span>
            <span class="m-val text-danger">₹${opt.deficit.toLocaleString('en-IN')}</span>
          </div>
          <div class="metric-item">
            <span class="m-label">Recommended Aid:</span>
            <span class="m-val text-success">₹${opt.totalAwardAmount.toLocaleString('en-IN')}</span>
          </div>
        </div>

        <div class="coverage-bar-wrap">
          <div class="coverage-labels">
            <span>Deficit Coverage: <strong>${opt.coveragePercent}%</strong></span>
            <span>Uncovered Gap: ₹${opt.remainingDeficit.toLocaleString('en-IN')}</span>
          </div>
          <div class="progress-bar-track">
            <div class="progress-bar-fill fill-success" style="width: ${opt.coveragePercent}%;"></div>
          </div>

          <div class="funding-stacked-bar" title="Total Cost Coverage Split">
            <div style="width:${existingPct}%; background:var(--primary);" title="Existing Aid: ₹${existingAid.toLocaleString('en-IN')}"></div>
            <div style="width:${awardPct}%; background:var(--success);" title="Scholarships: ₹${opt.totalAwardAmount.toLocaleString('en-IN')}"></div>
            <div style="width:${gapPct}%; background:var(--danger);" title="Remaining Gap: ₹${opt.remainingDeficit.toLocaleString('en-IN')}"></div>
          </div>
          <div class="funding-legend">
            <span><span class="legend-dot" style="background:var(--primary);"></span>Existing Aid (${existingPct}%)</span>
            <span><span class="legend-dot" style="background:var(--success);"></span>Optimal Scholarships (${awardPct}%)</span>
            <span><span class="legend-dot" style="background:var(--danger);"></span>Remaining Gap (${gapPct}%)</span>
          </div>
        </div>

        <div class="optimal-portfolio-list">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <h4 style="margin:0;">🏆 Recommended Non-Conflicting Scheme Portfolio:</h4>
            ${opt.optimalCombination.length > 0 ? `
              <button type="button" id="btn-bookmark-portfolio" class="btn btn-outline btn-xs">
                ★ Bookmark All (${opt.optimalCombination.length})
              </button>
            ` : ''}
          </div>
          <p class="opt-sub">These scholarships are verified safe to apply together with zero dual-availing regulatory conflicts.</p>

          ${opt.optimalCombination.length === 0 ? `
            <p>No valid combination found.</p>
          ` : `
            <ul class="combo-list">
              ${opt.optimalCombination.map((s, idx) => `
                <li class="combo-item">
                  <div class="combo-left">
                    <span class="combo-rank">#${idx + 1}</span>
                    <div>
                      <strong>${esc(s.title)}</strong>
                      <span class="combo-provider">(${esc(s.provider)})</span>
                    </div>
                  </div>
                  <span class="combo-amt">+₹${Number(s.awardAmount).toLocaleString('en-IN')}</span>
                </li>
              `).join('')}
            </ul>
          `}
        </div>

        <div class="opt-footer-note">
          ℹ️ <em>${esc(opt.explanation)}</em>
        </div>
      </div>
    `;

    const bookmarkAllBtn = resultsContainer.querySelector('#btn-bookmark-portfolio');
    if (bookmarkAllBtn) {
      bookmarkAllBtn.addEventListener('click', async () => {
        const existingApps = window.store.getState().applications || [];
        let added = 0;
        for (const s of opt.optimalCombination) {
          if (!existingApps.some(a => a.scholarshipId === s.id)) {
            await window.API.saveApplication({
              scholarshipId: s.id,
              scholarshipTitle: s.title,
              provider: s.provider,
              awardAmount: s.awardAmount,
              stage: 'Bookmarked',
              notes: 'Added from Optimal Non-Conflicting Financial Aid Portfolio'
            });
            added++;
          }
        }
        const updated = await window.API.fetchApplications();
        window.store.dispatch('SET_APPLICATIONS', updated);
        window.store.dispatch('SHOW_TOAST', {
          type: added > 0 ? 'success' : 'info',
          message: added > 0
            ? `Bookmarked ${added} optimal portfolio scheme(s) into My Applications!`
            : 'All recommended schemes are already in your pipeline.'
        });
      });
    }
  }
};
