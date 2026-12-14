/**
 * Live Deadline Countdown Timer Utility
 * Maintains stable target timestamps per scholarship and ticks live days/hours/minutes/seconds.
 */

window.CountdownTimer = {
  _targets: {},

  getTargetTimestamp(scholarshipId, daysRemaining) {
    const key = scholarshipId || `days_${daysRemaining}`;
    if (!this._targets[key]) {
      const days = Math.max(0, Number(daysRemaining) || 0);
      // Place deadline at daysRemaining * 24h from initial render so live hours/minutes/seconds tick down
      this._targets[key] = Date.now() + (days * 24 * 60 * 60 * 1000);
    }
    return this._targets[key];
  },

  getUrgencyBadge(daysRemaining) {
    if (daysRemaining <= 3) {
      return {
        cls: 'badge-danger',
        label: `🚨 Critical: ${daysRemaining} Days Left`,
        isCritical: true
      };
    } else if (daysRemaining <= 15) {
      return {
        cls: 'badge-warning',
        label: `⏰ Urgent: ${daysRemaining} Days Remaining`,
        isCritical: false
      };
    } else {
      return {
        cls: 'badge-success',
        label: `⏳ ${daysRemaining} Days Remaining`,
        isCritical: false
      };
    }
  },

  formatTimeBreakdown(daysRemaining, scholarshipId) {
    const target = this.getTargetTimestamp(scholarshipId, daysRemaining);
    const diffMs = Math.max(0, target - Date.now());
    const totalSeconds = Math.floor(diffMs / 1000);
    const d = Math.floor(totalSeconds / 86400);
    const h = Math.floor((totalSeconds % 86400) / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return `${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s`;
  },

  startLiveClock() {
    if (this._intervalId) return;
    this._intervalId = setInterval(() => {
      document.querySelectorAll('.live-countdown-clock').forEach(el => {
        const id = el.getAttribute('data-id');
        const days = Number(el.getAttribute('data-days')) || 0;
        el.textContent = `⏱ ${this.formatTimeBreakdown(days, id)}`;
      });
    }, 1000);
  }
};
