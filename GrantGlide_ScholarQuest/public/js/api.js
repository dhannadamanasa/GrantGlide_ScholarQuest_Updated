/**
 * HTTP API Service Layer
 * Encapsulates network operations, safe JSON parsing, Express/Live-Server multi-port resolution,
 * and seamless LocalEngine fallback when opened standalone or without the Node server.
 */

window.API = {
  getBaseUrl() {
    if (window.location.protocol === 'file:') return null;
    if (window.location.port === '3000') return '';
    // If opened via VS Code Live Server or another local static server, try localhost:3000
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return 'http://localhost:3000';
    }
    return '';
  },

  async _requestJson(path, options = {}) {
    const baseUrl = this.getBaseUrl();
    if (baseUrl === null) {
      throw new Error('STANDALONE_FILE_MODE');
    }

    const res = await fetch(`${baseUrl}${path}`, options);
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : {};
    } catch (_) {
      throw new Error(`Invalid JSON response (${res.status}) from ${path}`);
    }

    if (!res.ok) {
      const err = new Error(json.error || `Server responded with ${res.status}`);
      err.isValidationError = res.status >= 400 && res.status < 500 && json.success === false && path === '/api/match';
      err.details = json.details;
      throw err;
    }

    return json;
  },

  async fetchScholarships(query = {}) {
    try {
      const params = new URLSearchParams(query);
      const qs = params.toString();
      const json = await this._requestJson(`/api/scholarships${qs ? '?' + qs : ''}`);
      return json.data || [];
    } catch (err) {
      if (window.LocalEngine) {
        return window.LocalEngine.fetchScholarships(query);
      }
      return [];
    }
  },

  async matchProfile(profile) {
    try {
      return await this._requestJson('/api/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile)
      });
    } catch (err) {
      if (err.isValidationError) {
        window.store.dispatch('SHOW_TOAST', {
          type: 'error',
          message: err.details ? err.details[0] : err.message
        });
        throw err;
      }
      if (window.LocalEngine) {
        return window.LocalEngine.matchProfile(profile);
      }
      window.store.dispatch('SHOW_TOAST', {
        type: 'error',
        message: `Matching API error: ${err.message}`
      });
      throw err;
    }
  },

  async fetchApplications() {
    try {
      const json = await this._requestJson('/api/applications');
      return json.data || [];
    } catch (err) {
      if (window.LocalEngine) {
        return window.LocalEngine.fetchApplications();
      }
      return [];
    }
  },

  async saveApplication(appData) {
    try {
      const json = await this._requestJson('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(appData)
      });
      return json.data;
    } catch (err) {
      if (window.LocalEngine) {
        return window.LocalEngine.saveApplication(appData);
      }
      window.store.dispatch('SHOW_TOAST', {
        type: 'error',
        message: `Save error: ${err.message}`
      });
      throw err;
    }
  },

  async deleteApplication(id) {
    try {
      const json = await this._requestJson(`/api/applications/${encodeURIComponent(id)}`, { method: 'DELETE' });
      return json.success;
    } catch (err) {
      if (window.LocalEngine) {
        return window.LocalEngine.deleteApplication(id);
      }
      return false;
    }
  },

  async evaluateDocuments(scholarshipId, studentDocuments) {
    try {
      const json = await this._requestJson('/api/documents/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scholarshipId, studentDocuments })
      });
      return json.checklist;
    } catch (err) {
      if (window.LocalEngine) {
        return window.LocalEngine.evaluateDocuments(scholarshipId, studentDocuments);
      }
      return null;
    }
  },

  async optimizeFinancialAid(params) {
    try {
      // Send lightweight IDs to avoid double-escaping and reduce payload size
      const compactParams = {
        ...params,
        eligibleScholarships: Array.isArray(params.eligibleScholarships)
          ? params.eligibleScholarships.map(s => ({ id: s.id, awardAmount: s.awardAmount, title: s.title, provider: s.provider, conflictsWith: s.conflictsWith, daysRemaining: s.daysRemaining }))
          : undefined
      };
      const json = await this._requestJson('/api/optimize-aid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(compactParams)
      });
      return json.optimization;
    } catch (err) {
      if (window.LocalEngine) {
        return window.LocalEngine.optimizeFinancialAid(params);
      }
      throw err;
    }
  },

  async simulateWhatsApp(params) {
    try {
      const json = await this._requestJson('/api/whatsapp-simulator/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params)
      });
      return json.alert;
    } catch (err) {
      if (window.LocalEngine) {
        return window.LocalEngine.simulateWhatsApp(params);
      }
      throw err;
    }
  }
};
