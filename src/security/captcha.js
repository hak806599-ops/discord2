/**
 * CAPTCHA System Module
 * Provides secure CAPTCHA verification for form submissions
 */

import crypto from 'crypto';

class CaptchaService {
  constructor() {
    // Store active captcha challenges in memory with expiry
    this.challenges = new Map();
    this.cleanupInterval = null;
    this.startCleanupInterval();
  }

  /**
   * Generate a new CAPTCHA challenge
   */
  generateChallenge() {
    const id = crypto.randomBytes(16).toString('hex');
    const code = this.generateCode();
    
    const challenge = {
      id,
      code,
      attempts: 0,
      maxAttempts: 5,
      createdAt: Date.now(),
      expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutes
      verified: false
    };

    this.challenges.set(id, challenge);
    return { id, createdAt: challenge.createdAt };
  }

  /**
   * Generate random CAPTCHA code
   */
  generateCode() {
    // Generate a 6-character alphanumeric code
    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  /**
   * Verify CAPTCHA code
   */
  verifyCaptcha(captchaId, userCode) {
    const challenge = this.challenges.get(captchaId);

    // Check if challenge exists
    if (!challenge) {
      return { valid: false, reason: 'CAPTCHA not found or expired' };
    }

    // Check if already verified
    if (challenge.verified) {
      return { valid: false, reason: 'CAPTCHA already used' };
    }

    // Check if expired
    if (challenge.expiresAt < Date.now()) {
      this.challenges.delete(captchaId);
      return { valid: false, reason: 'CAPTCHA expired' };
    }

    // Check max attempts
    if (challenge.attempts >= challenge.maxAttempts) {
      this.challenges.delete(captchaId);
      return { valid: false, reason: 'Too many attempts' };
    }

    challenge.attempts++;

    // Verify code (case-insensitive)
    if (userCode.toUpperCase() === challenge.code) {
      challenge.verified = true;
      challenge.verifiedAt = Date.now();
      return { valid: true, verified: true };
    }

    return { 
      valid: false, 
      reason: 'Incorrect code',
      attemptsRemaining: challenge.maxAttempts - challenge.attempts
    };
  }

  /**
   * Verify and consume CAPTCHA (marks as used)
   */
  consumeCaptcha(captchaId) {
    const challenge = this.challenges.get(captchaId);

    if (!challenge) {
      return false;
    }

    if (!challenge.verified) {
      return false;
    }

    this.challenges.delete(captchaId);
    return true;
  }

  /**
   * Get challenge status
   */
  getChallengeStatus(captchaId) {
    const challenge = this.challenges.get(captchaId);

    if (!challenge) {
      return null;
    }

    return {
      id: challenge.id,
      attempts: challenge.attempts,
      maxAttempts: challenge.maxAttempts,
      verified: challenge.verified,
      remaining: challenge.maxAttempts - challenge.attempts,
      expiresIn: Math.max(0, challenge.expiresAt - Date.now())
    };
  }

  /**
   * Clean up expired challenges
   */
  cleanup() {
    const now = Date.now();
    const expired = [];

    for (const [id, challenge] of this.challenges.entries()) {
      if (challenge.expiresAt < now) {
        expired.push(id);
      }
    }

    expired.forEach(id => this.challenges.delete(id));

    if (expired.length > 0) {
      console.log(`✓ Cleaned up ${expired.length} expired CAPTCHA challenges`);
    }

    return expired.length;
  }

  /**
   * Start automatic cleanup interval
   */
  startCleanupInterval() {
    // Cleanup every 5 minutes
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
   * Clear all challenges
   */
  clearAll() {
    const count = this.challenges.size;
    this.challenges.clear();
    console.log(`✓ Cleared ${count} CAPTCHA challenges`);
  }

  /**
   * Get statistics
   */
  getStats() {
    return {
      totalActive: this.challenges.size,
      verified: Array.from(this.challenges.values()).filter(c => c.verified).length,
      pending: Array.from(this.challenges.values()).filter(c => !c.verified).length
    };
  }
}

// Export singleton instance
export default new CaptchaService();
