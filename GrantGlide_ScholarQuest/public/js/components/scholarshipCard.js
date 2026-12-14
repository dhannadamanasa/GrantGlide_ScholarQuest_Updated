/**
 * Scholarship Card Renderer Component
 */

window.ScholarshipCardComponent = {
  render(scholarship, isEligible = true) {
    const esc = (s) => window.Sanitizer.escapeHTML(s);
    const urgency = window.CountdownTimer.getUrgencyBadge(scholarship.daysRemaining);
    const liveClock = window.CountdownTimer.formatTimeBreakdown(scholarship.daysRemaining, scholarship.id);
    const matchScore = scholarship.matchScore || (isEligible ? 85 : 40);
    const formattedAmount = Number(scholarship.awardAmount).toLocaleString('en-IN');

    // Multilingual summary snippet if available
    const curLang = window.I18N.currentLang;
    const summary = (scholarship.summaryMultiLingual && scholarship.summaryMultiLingual[curLang])
      || (scholarship.summaryMultiLingual && scholarship.summaryMultiLingual.en)
      || scholarship.title;

    // Check if already in applications or compare list
    const state = window.store.getState();
    const apps = state.applications;
    const appRecord = apps.find(a => a.scholarshipId === scholarship.id);
    const currentStage = appRecord ? appRecord.stage : null;
    const isComparing = (state.compareIds || []).includes(scholarship.id);
    const hasConflicts = Array.isArray(scholarship.conflictsWith) && scholarship.conflictsWith.length > 0;

    return `
      <div class="scholarship-card ${isEligible ? 'card-eligible' : 'card-ineligible'}" data-id="${scholarship.id}">
        <div class="card-top-row">
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <span class="badge ${urgency.cls}">${urgency.label}</span>
            <span class="live-countdown-clock" data-id="${scholarship.id}" data-days="${scholarship.daysRemaining}">⏱ ${liveClock}</span>
          </div>
          <span class="category-pill">${esc(scholarship.category)}</span>
          <div class="match-score-badge" title="Algorithmic Eligibility Match Score">
            <span class="score-num">${matchScore}%</span> Match
          </div>
        </div>

        <div class="card-body">
          <h3 class="scheme-title">${esc(scholarship.title)}</h3>
          <p class="scheme-provider">🏛️ <strong>Administered by:</strong> ${esc(scholarship.provider)}</p>

          <div class="award-highlight">
            <span class="award-label">Financial Award:</span>
            <span class="award-value">₹${formattedAmount}</span>
            <span class="award-frequency">/ ${esc(scholarship.awardFrequency)}</span>
          </div>

          <p class="scheme-desc">${esc(summary)}</p>

          <!-- Match / Fail reasons preview -->
          ${scholarship.matchReasons && scholarship.matchReasons.length > 0 ? `
            <div class="reasons-box success-reasons">
              <strong>✓ Why you qualify:</strong>
              <ul>
                ${scholarship.matchReasons.slice(0, 2).map(r => `<li>${esc(r)}</li>`).join('')}
              </ul>
            </div>
          ` : ''}

          ${scholarship.failReasons && scholarship.failReasons.length > 0 ? `
            <div class="reasons-box fail-reasons">
              <strong>❌ Ineligibility reasons:</strong>
              <ul>
                ${scholarship.failReasons.slice(0, 2).map(r => `<li>${esc(r)}</li>`).join('')}
              </ul>
            </div>
          ` : ''}

          ${currentStage ? `
            <div class="application-status-banner">
              📌 Status: <strong>${esc(currentStage)}</strong>
            </div>
          ` : ''}

          ${hasConflicts ? `
            <div class="form-hint" style="margin-bottom:8px;">
              ⚠️ Dual-availing restriction with: <strong>${esc(scholarship.conflictsWith.join(', '))}</strong>
            </div>
          ` : ''}
        </div>

        <div class="card-footer">
          <button class="btn btn-outline btn-sm btn-inspect" data-id="${scholarship.id}">
            🔍 Scheme Inspector
          </button>

          <button class="btn btn-primary btn-sm btn-checklist" data-id="${scholarship.id}">
            📄 Document Checklist & Apply
          </button>

          <button class="btn btn-secondary btn-sm btn-bookmark" data-id="${scholarship.id}">
            ${currentStage === 'Bookmarked' ? '★ Bookmarked' : '☆ Bookmark'}
          </button>

          <button class="btn btn-secondary btn-sm btn-compare ${isComparing ? 'active' : ''}" data-id="${scholarship.id}" title="Select up to 3 schemes to compare side-by-side">
            ${isComparing ? '✓ Comparing' : '⚖️ Compare'}
          </button>
        </div>
      </div>
    `;
  }
};
