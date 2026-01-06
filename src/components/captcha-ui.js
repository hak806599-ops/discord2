/**
 * CAPTCHA Integration Module for Frontend
 * Provides CAPTCHA functionality for forms
 */

class CaptchaUI {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    if (!this.container) {
      throw new Error(`Container not found for ID: ${containerId}`);
    }
    this.captchaId = null;
    this.code = '';
    this.setupElements();
  }

  setupElements() {
    this.container.innerHTML = `
      <div class="captcha-container">
        <div class="captcha-header">
          <h3>Security Verification</h3>
          <p>Enter the 6-character code below</p>
        </div>
        
        <div class="captcha-display">
          <div class="captcha-box">
            <div class="captcha-text" id="captchaCode">?????? </div>
            <button type="button" class="captcha-refresh" id="refreshBtn" title="Get new code">
              🔄 New Code
            </button>
          </div>
        </div>

        <div class="captcha-input">
          <input 
            type="text" 
            id="captchaInput" 
            placeholder="Enter code here"
            maxlength="6"
            autocomplete="off"
          />
          <button type="button" class="captcha-verify" id="verifyBtn">Verify</button>
        </div>

        <div class="captcha-status" id="status"></div>
        
        <div class="captcha-attempts" id="attempts"></div>
      </div>

      <style>
        /* Blocky Modern CAPTCHA Style with RGB Colors and Animations */
        
        * {
          box-sizing: border-box;
        }

        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes pulse {
          0%, 100% { 
            box-shadow: 0 0 0 0 rgba(255, 107, 107, 0.7);
          }
          50% { 
            box-shadow: 0 0 0 10px rgba(255, 107, 107, 0);
          }
        }

        @keyframes glow {
          0%, 100% { 
            text-shadow: 0 0 10px rgba(255, 107, 107, 0.5);
          }
          50% { 
            text-shadow: 0 0 20px rgba(107, 255, 200, 0.8);
          }
        }

        @keyframes bounce {
          0%, 100% { 
            transform: translateY(0);
          }
          50% { 
            transform: translateY(-8px);
          }
        }

        @keyframes shimmer {
          0% { 
            background-position: -1000px 0;
          }
          100% { 
            background-position: 1000px 0;
          }
        }

        @keyframes colorShift {
          0% { 
            background: rgb(255, 107, 107);
            box-shadow: 0 0 20px rgb(255, 107, 107);
          }
          25% { 
            background: rgb(255, 179, 102);
            box-shadow: 0 0 20px rgb(255, 179, 102);
          }
          50% { 
            background: rgb(102, 255, 178);
            box-shadow: 0 0 20px rgb(102, 255, 178);
          }
          75% { 
            background: rgb(107, 178, 255);
            box-shadow: 0 0 20px rgb(107, 178, 255);
          }
          100% { 
            background: rgb(255, 107, 107);
            box-shadow: 0 0 20px rgb(255, 107, 107);
          }
        }

        .captcha-container {
          max-width: 450px;
          padding: 0;
          background: rgb(25, 30, 45);
          color: white;
          animation: slideIn 0.6s ease-out;
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          border: 4px solid rgb(255, 107, 107);
          position: relative;
          overflow: hidden;
        }

        .captcha-container::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 4px;
          background: linear-gradient(90deg, 
            rgb(255, 107, 107) 0%,
            rgb(107, 255, 200) 25%,
            rgb(107, 178, 255) 50%,
            rgb(255, 179, 102) 75%,
            rgb(255, 107, 107) 100%);
          background-size: 200% 100%;
          animation: shimmer 3s infinite;
        }

        .captcha-header {
          text-align: center;
          padding: 30px 25px 25px;
          background: linear-gradient(135deg, rgb(35, 40, 60) 0%, rgb(45, 50, 70) 100%);
          border-bottom: 4px solid rgb(255, 107, 107);
          position: relative;
        }

        .captcha-header::after {
          content: '';
          position: absolute;
          bottom: -4px;
          left: 0;
          width: 100%;
          height: 4px;
          background: linear-gradient(90deg, rgb(107, 255, 200), rgb(107, 178, 255));
        }

        .captcha-header h3 {
          margin: 0 0 8px 0;
          font-size: 24px;
          font-weight: 900;
          letter-spacing: 2px;
          background: linear-gradient(135deg, rgb(255, 107, 107), rgb(107, 255, 200));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          text-transform: uppercase;
        }

        .captcha-header p {
          margin: 0;
          font-size: 13px;
          color: rgb(200, 200, 200);
          font-weight: 500;
          letter-spacing: 0.5px;
        }

        .captcha-display {
          background: rgb(35, 40, 60);
          padding: 30px 25px;
          position: relative;
          border-bottom: 2px solid rgb(255, 107, 107);
        }

        .captcha-display::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: 
            linear-gradient(45deg, transparent 30%, rgba(255, 107, 107, 0.1) 50%, transparent 70%);
          animation: shimmer 2s infinite;
          pointer-events: none;
        }

        .captcha-box {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: rgb(50, 55, 80);
          padding: 25px;
          border: 4px solid rgb(107, 178, 255);
          position: relative;
          box-shadow: 
            inset 0 0 10px rgba(107, 178, 255, 0.3),
            0 0 20px rgba(107, 178, 255, 0.2);
        }

        .captcha-box:hover {
          border-color: rgb(107, 255, 200);
          box-shadow: 
            inset 0 0 15px rgba(107, 255, 200, 0.4),
            0 0 30px rgba(107, 255, 200, 0.3);
          transition: all 0.3s ease;
        }

        .captcha-text {
          font-size: 48px;
          font-weight: 900;
          font-family: 'Courier New', monospace;
          letter-spacing: 12px;
          flex: 1;
          text-align: center;
          user-select: none;
          color: rgb(255, 107, 107);
          animation: glow 2s ease-in-out infinite;
          text-shadow: 
            0 0 10px rgb(255, 107, 107),
            0 4px 15px rgba(255, 107, 107, 0.3);
        }

        .captcha-refresh {
          background: rgb(107, 178, 255);
          color: white;
          border: none;
          padding: 14px 16px;
          font-size: 20px;
          cursor: pointer;
          transition: all 0.3s ease;
          font-weight: 700;
          box-shadow: 0 4px 15px rgba(107, 178, 255, 0.4);
          position: relative;
          overflow: hidden;
          margin-left: 15px;
        }

        .captcha-refresh::before {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
          transition: left 0.5s;
        }

        .captcha-refresh:hover {
          background: rgb(107, 255, 200);
          box-shadow: 0 8px 25px rgba(107, 255, 200, 0.5);
          transform: scale(1.05);
        }

        .captcha-refresh:hover::before {
          left: 100%;
        }

        .captcha-refresh:active {
          transform: scale(0.98);
        }

        .captcha-input {
          display: flex;
          gap: 12px;
          padding: 25px;
          background: rgb(35, 40, 60);
          border-bottom: 2px solid rgb(255, 107, 107);
        }

        .captcha-input input {
          flex: 1;
          padding: 16px;
          font-size: 18px;
          font-weight: 700;
          letter-spacing: 6px;
          text-transform: uppercase;
          text-align: center;
          border: 4px solid rgb(255, 179, 102);
          background: rgb(50, 55, 80);
          color: rgb(255, 179, 102);
          transition: all 0.3s ease;
          box-shadow: inset 0 0 10px rgba(255, 179, 102, 0.1);
        }

        .captcha-input input::placeholder {
          color: rgb(100, 110, 130);
        }

        .captcha-input input:focus {
          outline: none;
          border-color: rgb(107, 255, 200);
          box-shadow: 
            inset 0 0 10px rgba(107, 255, 200, 0.2),
            0 0 20px rgba(107, 255, 200, 0.3);
          color: rgb(107, 255, 200);
        }

        .captcha-input input:hover {
          border-color: rgb(255, 179, 102);
          box-shadow: 
            inset 0 0 15px rgba(255, 179, 102, 0.2),
            0 0 15px rgba(255, 179, 102, 0.2);
        }

        .captcha-verify {
          padding: 16px 28px;
          background: linear-gradient(135deg, rgb(255, 107, 107), rgb(255, 179, 102));
          color: white;
          border: none;
          font-weight: 800;
          font-size: 15px;
          cursor: pointer;
          transition: all 0.3s ease;
          white-space: nowrap;
          letter-spacing: 1px;
          text-transform: uppercase;
          box-shadow: 0 6px 20px rgba(255, 107, 107, 0.4);
          position: relative;
          overflow: hidden;
        }

        .captcha-verify::before {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.4), transparent);
          transition: left 0.6s;
        }

        .captcha-verify:hover {
          transform: translateY(-3px) scale(1.02);
          box-shadow: 0 10px 30px rgba(255, 107, 107, 0.6);
          background: linear-gradient(135deg, rgb(107, 255, 200), rgb(107, 178, 255));
        }

        .captcha-verify:hover::before {
          left: 100%;
        }

        .captcha-verify:active {
          transform: translateY(-1px) scale(0.99);
        }

        .captcha-verify:disabled {
          opacity: 0.5;
          cursor: not-allowed;
          transform: none;
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.3);
        }

        .captcha-status {
          text-align: center;
          font-size: 15px;
          min-height: 24px;
          padding: 12px 25px;
          background: rgb(35, 40, 60);
          font-weight: 600;
          letter-spacing: 0.5px;
        }

        .captcha-status.success {
          color: rgb(102, 255, 178);
          animation: pulse 0.6s ease-out;
          text-shadow: 0 0 10px rgba(102, 255, 178, 0.5);
        }

        .captcha-status.error {
          color: rgb(255, 107, 107);
          animation: bounce 0.5s ease;
          text-shadow: 0 0 10px rgba(255, 107, 107, 0.5);
        }

        .captcha-attempts {
          text-align: center;
          font-size: 12px;
          padding: 15px 25px;
          background: rgb(45, 50, 70);
          color: rgb(150, 160, 180);
          font-weight: 600;
          border-top: 2px solid rgb(107, 178, 255);
        }

        .loading {
          display: inline-block;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from { 
            transform: rotate(0deg);
          }
          to { 
            transform: rotate(360deg);
          }
        }
      </style>
    `;

    this.codeDisplay = document.getElementById('captchaCode');
    this.codeInput = document.getElementById('captchaInput');
    this.verifyBtn = document.getElementById('verifyBtn');
    this.refreshBtn = document.getElementById('refreshBtn');
    this.statusDiv = document.getElementById('status');
    this.attemptsDiv = document.getElementById('attempts');

    this.attachEventListeners();
  }

  attachEventListeners() {
    this.refreshBtn.addEventListener('click', () => this.generateNewCode());
    this.verifyBtn.addEventListener('click', () => this.verify());
    this.codeInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.verify();
    });
    this.codeInput.addEventListener('input', (e) => {
      e.target.value = e.target.value.toUpperCase();
    });

    // Generate initial code
    this.generateNewCode();
  }

  async generateNewCode() {
    this.statusDiv.textContent = 'Generating code...';
    this.statusDiv.className = '';

    try {
      const response = await fetch('/api/captcha/generate', {
        method: 'POST'
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      let data;
      try {
        data = await response.json();
      } catch (parseError) {
        console.error('Failed to parse CAPTCHA response as JSON:', parseError);
        this.showError('Invalid response from server');
        this.captchaId = null;
        this.codeInput.value = '';
        return;
      }

      if (!data || typeof data.captchaId !== 'string') {
        console.error('Invalid CAPTCHA response structure:', data);
        this.showError('Invalid response from server');
        this.captchaId = null;
        this.codeInput.value = '';
        return;
      }

      this.captchaId = data.captchaId;
      this.codeInput.value = '';
      this.codeInput.focus();
      this.statusDiv.textContent = 'Ready. Enter the code.';
      this.statusDiv.className = '';

      // In production, load actual image
      // For demo, show placeholder
      this.showDemoCode();
    } catch (error) {
      this.showError('Failed to generate code. Try again.');
      console.error('CAPTCHA generation error:', error);
      this.captchaId = null;
      this.codeInput.value = '';
    }
  }

  showDemoCode() {
    // In production, this would show an actual image
    // For demo, generate random code display
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let display = '';
    for (let i = 0; i < 6; i++) {
      const randomIndex = crypto.getRandomValues(new Uint8Array(1))[0] % chars.length;
      display += chars.charAt(randomIndex) + ' ';
    }
    this.codeDisplay.textContent = display;
  }

  async verify() {
    const code = this.codeInput.value.trim();

    if (!code || code.length !== 6) {
      this.showError('Please enter a 6-character code');
      return;
    }

    if (!this.captchaId) {
      this.showError('CAPTCHA not initialized. Refresh the page.');
      return;
    }

    this.verifyBtn.disabled = true;
    this.statusDiv.textContent = 'Verifying...';
    this.statusDiv.className = '';

    try {
      const response = await fetch('/api/captcha/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          captchaId: this.captchaId,
          code: code
        })
      });

      const data = await response.json();

      if (data.verified) {
        this.showSuccess('CAPTCHA verified! ✓');
        this.codeInput.disabled = true;
        this.verifyBtn.disabled = true;
        this.refreshBtn.disabled = true;

        // Dispatch event for form submission
        document.dispatchEvent(new CustomEvent('captchaVerified', {
          detail: { captchaId: this.captchaId }
        }));
      } else {
        this.showError(data.reason);
        if (data.attemptsRemaining) {
          this.attemptsDiv.textContent = `${data.attemptsRemaining} attempts remaining`;
        }
        this.codeInput.value = '';
        this.codeInput.focus();
      }
    } catch (error) {
      this.showError('Verification failed. Try again.');
      console.error('CAPTCHA verification error:', error);
    } finally {
      this.verifyBtn.disabled = false;
    }
  }

  showSuccess(message) {
    this.statusDiv.textContent = message;
    this.statusDiv.className = 'success';
  }

  showError(message) {
    this.statusDiv.textContent = '✗ ' + message;
    this.statusDiv.className = 'error';
  }

  getVerifiedId() {
    return this.captchaId;
  }

  isVerified() {
    return this.codeInput.disabled; // Disabled when verified
  }
}

// Export for use
window.CaptchaUI = CaptchaUI;

// Example usage:
/*
// In HTML:
<div id="captcha"></div>

// In JavaScript:
const captcha = new CaptchaUI('captcha');

// Listen for verification:
document.addEventListener('captchaVerified', (e) => {
  const captchaId = e.detail.captchaId;
  // Submit form with captchaId
  submitForm({ captchaId: captchaId, ...formData });
});

// Check if verified:
if (captcha.isVerified()) {
  const id = captcha.getVerifiedId();
  // Use verified captcha ID
}
*/
