/**
 * Security Utilities Module
 * Provides input validation, sanitization, and security middleware
 */

import crypto from 'crypto';
import { createHash } from 'crypto';

class SecurityUtils {
  /**
   * Sanitize string input (remove dangerous characters)
   */
  static sanitizeString(input) {
    if (typeof input !== 'string') {
      return '';
    }

    return input
      .trim()
      .replace(/[<>]/g, '') // Remove angle brackets
      .replace(/['"]/g, '') // Remove quotes
      .slice(0, 1000); // Limit length
  }

  /**
   * Sanitize HTML (escape dangerous characters)
   */
  static escapeHtml(text) {
    if (typeof text !== 'string') {
      return '';
    }

    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };

    return text.replace(/[&<>"']/g, char => map[char]);
  }

  /**
   * Validate email format
   */
  static validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(String(email).toLowerCase()) && email.length <= 254;
  }

  /**
   * Validate Discord ID (snowflake)
   */
  static validateDiscordId(id) {
    return /^\d{17,19}$/.test(id);
  }

  /**
   * Validate URL
   */
  static validateUrl(urlString) {
    try {
      const url = new URL(urlString);
      // Only allow http and https
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }

  /**
   * Hash password (never store passwords directly)
   */
  static hashPassword(password, salt = null) {
    if (password.length < 8 || password.length > 128) {
      throw new Error('Password must be between 8 and 128 characters');
    }

    const iterations = 100000;
    const keyLen = 64;
    const digest = 'sha512';

    // Generate salt if not provided
    let saltBuffer;
    if (salt === null) {
      saltBuffer = crypto.randomBytes(16);
    } else if (typeof salt === 'string') {
      saltBuffer = Buffer.from(salt, 'hex');
    } else {
      saltBuffer = salt;
    }

    // Derive key using PBKDF2
    const derivedKey = crypto.pbkdf2Sync(password, saltBuffer, iterations, keyLen, digest);

    return {
      hash: derivedKey.toString('hex'),
      salt: saltBuffer.toString('hex'),
      iterations,
      keyLen,
      digest
    };
  }

  /**
   * Verify password hash
   */
  static verifyPassword(password, storedHashObj) {
    if (!storedHashObj || typeof storedHashObj !== 'object') {
      return false;
    }

    const { hash: storedHash, salt: storedSalt, iterations, keyLen, digest } = storedHashObj;

    if (!storedHash || !storedSalt) {
      return false;
    }

    // Convert hex strings to Buffers
    const saltBuffer = Buffer.from(storedSalt, 'hex');
    const storedKeyBuffer = Buffer.from(storedHash, 'hex');

    // Use same parameters as hashPassword
    const derivedKey = crypto.pbkdf2Sync(
      password,
      saltBuffer,
      iterations || 100000,
      keyLen || 64,
      digest || 'sha512'
    );

    // Constant-time comparison
    try {
      return crypto.timingSafeEqual(derivedKey, storedKeyBuffer);
    } catch {
      return false;
    }
  }

  /**
   * Generate CSRF token
   */
  static generateCsrfToken() {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Verify CSRF token
   */
  static verifyCsrfToken(token, storedToken) {
    if (!token || !storedToken) {
      return false;
    }

    // Prevent timing attacks with constant-time comparison
    return crypto.timingSafeEqual(
      Buffer.from(token),
      Buffer.from(storedToken)
    );
  }

  /**
   * Rate limiting check
   */
  static checkRateLimit(identifier, limit = 10, windowMs = 60000) {
    // This should be called from rate limit middleware
    return true;
  }

  /**
   * Validate request input
   */
  static validateInput(input, rules) {
    const errors = [];

    for (const [field, fieldRules] of Object.entries(rules)) {
      const value = input[field];

      if (fieldRules.required && !value) {
        errors.push(`${field} is required`);
        continue;
      }

      if (value === undefined || value === null) {
        continue;
      }

      // Type validation
      if (fieldRules.type) {
        const actualType = Array.isArray(value) ? 'array' : typeof value;
        if (actualType !== fieldRules.type) {
          errors.push(`${field} must be ${fieldRules.type}`);
          continue;
        }
      }

      // String validation
      if (fieldRules.minLength && value.length < fieldRules.minLength) {
        errors.push(`${field} must be at least ${fieldRules.minLength} characters`);
      }

      if (fieldRules.maxLength && value.length > fieldRules.maxLength) {
        errors.push(`${field} must be at most ${fieldRules.maxLength} characters`);
      }

      // Pattern validation
      if (fieldRules.pattern && !fieldRules.pattern.test(value)) {
        errors.push(`${field} format is invalid`);
      }

      // Email validation
      if (fieldRules.email && !this.validateEmail(value)) {
        errors.push(`${field} must be a valid email`);
      }

      // Custom validation
      if (fieldRules.custom && !fieldRules.custom(value)) {
        errors.push(fieldRules.customMessage || `${field} validation failed`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Get client IP address
   */
  static getClientIp(req) {
    return (
      req.headers['x-forwarded-for']?.split(',')[0] ||
      req.headers['x-real-ip'] ||
      req.connection.remoteAddress ||
      req.socket.remoteAddress ||
      req.ip
    );
  }

  /**
   * Create fingerprint for device/session
   */
  static createFingerprint(req) {
    const components = [
      this.getClientIp(req),
      req.headers['user-agent'],
      req.headers['accept-language']
    ].filter(Boolean);

    return createHash('sha256')
      .update(components.join('|'))
      .digest('hex');
  }
}

export default SecurityUtils;
