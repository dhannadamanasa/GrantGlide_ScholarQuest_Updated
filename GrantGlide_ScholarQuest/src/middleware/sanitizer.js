/**
 * XSS Sanitization & Input Defense Utility.
 * Strips script tags, rogue HTML, javascript: pseudoprotocols, and event handler injections.
 */

class Sanitizer {
  /**
   * Sanitizes a single string against Cross-Site Scripting (XSS).
   * @param {string} str 
   * @returns {string}
   */
  static cleanString(str) {
    if (typeof str !== 'string') return str;

    return str
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Strip script tags
      .replace(/<[^>]+>/g, '') // Strip all HTML tags
      .replace(/javascript:/gi, '') // Strip javascript: URIs
      .replace(/on\w+\s*=/gi, '') // Strip inline event handlers (onerror=, onclick=)
      .replace(/["'<>`]/g, (char) => {
        const entityMap = {
          '"': '&quot;',
          "'": '&#39;',
          '<': '&lt;',
          '>': '&gt;',
          '`': '&#96;'
        };
        return entityMap[char] || char;
      })
      .trim();
  }

  /**
   * Recursively sanitizes object payload.
   * @param {Object} obj 
   */
  static cleanObject(obj) {
    if (!obj || typeof obj !== 'object') return obj;

    if (Array.isArray(obj)) {
      return obj.map(item => this.cleanObject(item));
    }

    const cleaned = {};
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'string') {
        cleaned[key] = this.cleanString(value);
      } else if (typeof value === 'object' && value !== null) {
        cleaned[key] = this.cleanObject(value);
      } else {
        cleaned[key] = value;
      }
    }
    return cleaned;
  }

  /**
   * Express middleware to sanitize req.body, req.query, and req.params automatically.
   */
  static middleware() {
    return (req, res, next) => {
      if (req.body && typeof req.body === 'object') {
        req.body = Sanitizer.cleanObject(req.body);
      }
      if (req.query && typeof req.query === 'object') {
        const cleanedQuery = Sanitizer.cleanObject(req.query);
        for (const key of Object.keys(cleanedQuery)) {
          try {
            req.query[key] = cleanedQuery[key];
          } catch (_) {
            // Express 5 req.query may expose a read-only getter
          }
        }
      }
      if (req.params && typeof req.params === 'object') {
        const cleanedParams = Sanitizer.cleanObject(req.params);
        for (const key of Object.keys(cleanedParams)) {
          req.params[key] = cleanedParams[key];
        }
      }
      next();
    };
  }
}

module.exports = Sanitizer;
