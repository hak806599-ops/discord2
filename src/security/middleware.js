/**
 * Security Middleware
 * CSRF protection, rate limiting, security headers, and more
 */

import SecurityUtils from './utils.js';

class SecurityMiddleware {
  constructor() {
    this.rateLimitStore = new Map(); // identifier -> { requests: [], ip: string }
    this.csrfTokenStore = new Map(); // sessionId -> token
    this.cleanupInterval = null;
    this.startCleanupInterval();
  }

  /**
   * CSRF Token Middleware - Generate and validate CSRF tokens
   */
  csrfProtection(req, res, next) {
    const sessionId = req.sessionID;

    // Generate token if not exists
    if (!this.csrfTokenStore.has(sessionId)) {
      const token = SecurityUtils.generateCsrfToken();
      this.csrfTokenStore.set(sessionId, token);
    }

    const token = this.csrfTokenStore.get(sessionId);

    // For GET requests, send token
    if (req.method === 'GET') {
      res.locals.csrfToken = token;
      return next();
    }

    // For POST/PUT/DELETE requests, verify token
    const userToken = req.body._csrf || req.headers['x-csrf-token'];

    if (!userToken) {
      return res.status(403).json({ error: 'CSRF token missing' });
    }

    try {
      if (!SecurityUtils.verifyCsrfToken(userToken, token)) {
        // Regenerate token on failed verification
        this.csrfTokenStore.delete(sessionId);
        return res.status(403).json({ error: 'Invalid CSRF token' });
      }

      next();
    } catch (error) {
      return res.status(403).json({ error: 'CSRF verification failed' });
    }
  }

  /**
   * Rate Limiting Middleware
   */
  rateLimit(options = {}) {
    const {
      windowMs = 60000, // 1 minute
      limit = 100,
      message = 'Too many requests',
      skipSuccessfulRequests = false,
      keyGenerator = (req) => SecurityUtils.getClientIp(req)
    } = options;

    return (req, res, next) => {
      const key = keyGenerator(req);
      const now = Date.now();

      // Initialize or get existing data for key
      if (!this.rateLimitStore.has(key)) {
        this.rateLimitStore.set(key, {
          requests: [],
          ip: SecurityUtils.getClientIp(req)
        });
      }

      const data = this.rateLimitStore.get(key);

      // Remove old requests outside window
      data.requests = data.requests.filter(time => now - time < windowMs);

      // Check limit
      if (data.requests.length >= limit) {
        res.setHeader('Retry-After', Math.ceil(windowMs / 1000));
        return res.status(429).json({ error: message });
      }

      // Record request
      data.requests.push(now);

      // Add headers
      res.setHeader('X-RateLimit-Limit', limit);
      res.setHeader('X-RateLimit-Remaining', limit - data.requests.length);
      res.setHeader('X-RateLimit-Reset', now + windowMs);

      next();
    };
  }

  /**
   * Security Headers Middleware
   */
  securityHeaders(req, res, next) {
    // Prevent clickjacking
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');

    // Prevent MIME type sniffing
    res.setHeader('X-Content-Type-Options', 'nosniff');

    // Enable XSS protection
    res.setHeader('X-XSS-Protection', '1; mode=block');

    // Referrer policy
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    // Content Security Policy
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; " +
      "script-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.discordapp.com; " +
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
      "img-src 'self' data: https:; " +
      "connect-src 'self' https://discord.com https://cdn.discordapp.com; " +
      "font-src https://fonts.gstatic.com"
    );

    // Disable caching for sensitive content
    if (req.path.includes('/api/')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }

    next();
  }

  /**
   * Input Sanitization Middleware
   */
  sanitizeInput(req, res, next) {
    // Sanitize query parameters
    for (const [key, value] of Object.entries(req.query)) {
      if (typeof value === 'string') {
        req.query[key] = SecurityUtils.sanitizeString(value);
      }
    }

    // Sanitize body parameters
    if (req.body && typeof req.body === 'object') {
      const sanitized = {};
      for (const [key, value] of Object.entries(req.body)) {
        if (typeof value === 'string') {
          sanitized[key] = SecurityUtils.sanitizeString(value);
        } else {
          sanitized[key] = value;
        }
      }
      req.body = sanitized;
    }

    next();
  }

  /**
   * Request validation middleware
   */
  validateRequest(rules) {
    return (req, res, next) => {
      const input = { ...req.body, ...req.query };
      const validation = SecurityUtils.validateInput(input, rules);

      if (!validation.isValid) {
        return res.status(400).json({ 
          error: 'Validation failed',
          details: validation.errors
        });
      }

      req.validatedInput = input;
      next();
    };
  }

  /**
   * Device fingerprint verification
   */
  verifyFingerprint(req, res, next) {
    const currentFingerprint = SecurityUtils.createFingerprint(req);

    if (req.session.fingerprint && req.session.fingerprint !== currentFingerprint) {
      console.warn(`Fingerprint mismatch for session ${req.sessionID}`);
      // Note: Not enforcing this now as it can cause issues with proxies
    }

    if (!req.session.fingerprint) {
      req.session.fingerprint = currentFingerprint;
    }

    next();
  }

  /**
   * Clean up old rate limit records
   */
  cleanup() {
    const now = Date.now();
    const expired = [];

    for (const [key, data] of this.rateLimitStore.entries()) {
      data.requests = data.requests.filter(time => now - time < 60000 * 5); // Keep 5 minutes

      if (data.requests.length === 0) {
        expired.push(key);
      }
    }

    expired.forEach(key => this.rateLimitStore.delete(key));

    if (expired.length > 0) {
      console.log(`✓ Cleaned up ${expired.length} rate limit records`);
    }

    return expired.length;
  }

  /**
   * Start cleanup interval
   */
  startCleanupInterval() {
    this.cleanupInterval = setInterval(() => this.cleanup(), 5 * 60 * 1000);
  }

  /**
   * Stop cleanup interval
   */
  stopCleanupInterval() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }

  /**
   * Get statistics
   */
  getStats() {
    return {
      rateLimitRecords: this.rateLimitStore.size,
      csrfTokens: this.csrfTokenStore.size
    };
  }
}

export default new SecurityMiddleware();
