/**
 * Saved & Applied Scholarship Application Pipeline Tracker Component
 * Kanban-style board organizing applications across 4 stages: Bookmarked, Applied, Under Review, Awarded.
 */

window.PipelineTrackerComponent = {
  render(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const esc = (s) => window.Sanitizer.escapeHTML(s);
    const store = window.store;
    const apps = store.getState().applications || [];

    const stages = [
      { id: 'Bookmarked', label: '⭐ Bookmarked', color: 'stage-bookmarked', hex: '#64748b' },
      { id: 'Applied', label: '📝 Applied', color: 'stage-applied', hex: '#2563eb' },
      { id: 'Under Review', label: '🔍 Under Review', color: 'stage-review', hex: '#d97706' },
      { id: 'Awarded', label: '🎉 Awarded', color: 'stage-awarded', hex: '#16a34a' }
    ];

    const totalValue = apps.reduce((sum, a) => sum + (Number(a.awardAmount) || 0), 0);
    const awardedValue = apps
      .filter(a => a.stage === 'Awarded')
      .reduce((sum, a) => sum + (Number(a.awardAmount) || 0), 0);
    const totalCount = apps.length || 1;

    container.innerHTML = `
      <div class="pipeline-section">
        <div class="section-header" style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px;">
          <div>
            <h2 class="section-title">📋 'My Applications' Pipeline Dashboard</h2>
            <p class="section-subtitle">Track and organize your scholarship applications across all lifecycle stages.</p>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-outline btn-sm" id="btn-export-pipeline">📥 Export Pipeline CSV</button>
            <button class="btn btn-secondary btn-sm" id="btn-refresh-pipeline">🔄 Refresh Applications</button>
          </div>
        </div>

        <div class="pipeline-stats-bar">
          <div class="pipeline-stat-pill">
            <div class="kpi-label">Tracked Applications</div>
            <div class="kpi-value">${apps.length}</div>
          </div>
          <div class="pipeline-stat-pill">
            <div class="kpi-label">Total Pipeline Value</div>
            <div class="kpi-value">₹${totalValue.toLocaleString('en-IN')}</div>
          </div>
          <div class="pipeline-stat-pill">
            <div class="kpi-label">Sanctioned / Awarded</div>
            <div class="kpi-value" style="color:var(--success);">₹${awardedValue.toLocaleString('en-IN')}</div>
          </div>
        </div>

        <div class="pipeline-progress-strip" title="Distribution across application stages">
          ${stages.map(s => {
            const cnt = apps.filter(a => a.stage === s.id).length;
            const pct = Math.round((cnt / totalCount) * 100);
            return pct > 0 ? `<div style="width:${pct}%; background:${s.hex};" title="${s.id}: ${cnt}"></div>` : '';
          }).join('')}
        </div>

        <div class="kanban-board">
          ${stages.map((stage, stageIndex) => {
            const stageApps = apps.filter(a => a.stage === stage.id);
            const nextStage = stages[stageIndex + 1] ? stages[stageIndex + 1].id : null;
            return `
              <div class="kanban-column ${stage.color}">
                <div class="column-header">
                  <h3 class="column-title">${stage.label}</h3>
                  <span class="column-count">${stageApps.length}</span>
                </div>

                <div class="column-cards">
                  ${stageApps.length === 0 ? `
                    <div class="empty-column-placeholder">No applications in this stage.</div>
                  ` : stageApps.map(app => `
                    <div class="kanban-card" data-id="${app.scholarshipId}">
                      <div class="card-title-row">
                        <h4 class="app-title">${esc(app.scholarshipTitle)}</h4>
                      </div>
                      <p class="app-provider">🏛️ ${esc(app.provider)}</p>
                      <div class="app-amount">Grant: <strong>₹${Number(app.awardAmount).toLocaleString('en-IN')}</strong></div>

                      ${app.applicationRef ? `
                        <div class="app-ref-tag">Ref: <code>${esc(app.applicationRef)}</code></div>
                      ` : ''}

                      <div class="app-notes-row">
                        <p class="app-notes" style="margin:0; font-size:0.78rem; color:var(--text-muted);">
                          <em>${app.notes ? `"${esc(app.notes)}"` : 'No notes yet'}</em>
                        </p>
                        <button type="button" class="btn btn-secondary btn-xs btn-edit-note" data-id="${app.scholarshipId}" title="Edit application note">✎</button>
                      </div>

                      <div class="card-stage-actions">
                        <select class="stage-selector" data-id="${app.scholarshipId}">
                          ${stages.map(s => `
                            <option value="${s.id}" ${s.id === app.stage ? 'selected' : ''}>${s.label}</option>
                          `).join('')}
                        </select>
                        <div style="display:flex; align-items:center; gap:6px;">
                          ${nextStage ? `<button type="button" class="btn btn-primary btn-xs btn-advance-stage" data-id="${app.scholarshipId}" data-next="${nextStage}" title="Advance to ${nextStage}">Next →</button>` : ''}
                          <button class="btn-delete-app" data-id="${app.scholarshipId}" title="Delete Application">&times;</button>
                        </div>
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    this.bindEvents(container);
  },

  bindEvents(container) {
    // Stage Selector dropdowns
    container.querySelectorAll('.stage-selector').forEach(sel => {
      sel.addEventListener('change', async (e) => {
        const schId = e.target.getAttribute('data-id');
        const newStage = e.target.value;

        window.store.dispatch('UPDATE_APPLICATION_STAGE', { scholarshipId: schId, stage: newStage });

        // Persist to backend
        const currentApp = window.store.getState().applications.find(a => a.scholarshipId === schId);
        if (currentApp) {
          await window.API.saveApplication({ ...currentApp, stage: newStage });
        }

        window.store.dispatch('SHOW_TOAST', {
          type: 'info',
          message: `Application moved to '${newStage}' stage.`
        });

        this.render('pipeline-container');
      });
    });

    // Delete application
    container.querySelectorAll('.btn-delete-app').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const schId = e.target.getAttribute('data-id');
        await window.API.deleteApplication(schId);
        const apps = await window.API.fetchApplications();
        window.store.dispatch('SET_APPLICATIONS', apps);
        this.render('pipeline-container');

        window.store.dispatch('SHOW_TOAST', {
          type: 'warning',
          message: 'Application removed from pipeline.'
        });
      });
    });

    // Quick Advance Stage buttons
    container.querySelectorAll('.btn-advance-stage').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const schId = e.currentTarget.getAttribute('data-id');
        const nextStage = e.currentTarget.getAttribute('data-next');
        window.store.dispatch('UPDATE_APPLICATION_STAGE', { scholarshipId: schId, stage: nextStage });
        const currentApp = window.store.getState().applications.find(a => a.scholarshipId === schId);
        if (currentApp) {
          await window.API.saveApplication({ ...currentApp, stage: nextStage });
        }
        window.store.dispatch('SHOW_TOAST', { type: 'success', message: `Advanced application to '${nextStage}'.` });
        this.render('pipeline-container');
      });
    });

    // Inline Edit Note buttons
    container.querySelectorAll('.btn-edit-note').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const schId = e.currentTarget.getAttribute('data-id');
        const currentApp = window.store.getState().applications.find(a => a.scholarshipId === schId);
        if (!currentApp) return;
        const updatedNote = window.prompt('Update application note:', currentApp.notes || '');
        if (updatedNote === null) return;
        window.store.dispatch('UPDATE_APPLICATION_NOTES', { scholarshipId: schId, notes: updatedNote.trim() });
        await window.API.saveApplication({ ...currentApp, notes: updatedNote.trim() });
        window.store.dispatch('SHOW_TOAST', { type: 'info', message: 'Application note saved.' });
        this.render('pipeline-container');
      });
    });

    // Export Pipeline CSV
    const exportBtn = container.querySelector('#btn-export-pipeline');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        const apps = window.store.getState().applications || [];
        if (apps.length === 0) {
          window.store.dispatch('SHOW_TOAST', { type: 'warning', message: 'Your pipeline is empty.' });
          return;
        }
        const csvCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
        const headers = ['Scholarship ID', 'Title', 'Provider', 'Award Amount (INR)', 'Stage', 'Reference', 'Notes'];
        const rows = apps.map(a => [
          csvCell(a.scholarshipId),
          csvCell(a.scholarshipTitle),
          csvCell(a.provider),
          csvCell(a.awardAmount),
          csvCell(a.stage),
          csvCell(a.applicationRef || ''),
          csvCell(a.notes || '')
        ].join(','));
        const csv = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `scholarquest-pipeline-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        window.store.dispatch('SHOW_TOAST', { type: 'success', message: `Exported ${apps.length} pipeline applications.` });
      });
    }

    // Refresh button
    const refreshBtn = container.querySelector('#btn-refresh-pipeline');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', async () => {
        const apps = await window.API.fetchApplications();
        window.store.dispatch('SET_APPLICATIONS', apps);
        this.render('pipeline-container');
      });
    }
  }
};
