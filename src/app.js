/**
 * ShopBot Dashboard - Bot-Landing Design System
 * Modern Discord-inspired interface with Discord Blurple theme
 */

class ShopBotApp {
  constructor() {
    this.state = {
      authenticated: false,
      user: null,
      servers: [],
      selectedServerId: null,
      selectedServer: null,
      loading: true
    };

    this.init();
  }

  async init() {
    await this.checkAuth();
    
    if (!this.state.authenticated) {
      this.renderLandingPage();
      return;
    }
    
    await this.loadServers();
    
    if (this.state.servers.length > 0) {
      this.selectServer(this.state.servers[0].id);
    }
    
    this.render();
    this.setupEventListeners();
  }

  async checkAuth() {
    try {
      const response = await fetch('/api/auth/me');
      const data = await response.json();
      
      this.state.authenticated = data.authenticated;
      if (data.authenticated) {
        this.state.user = data.user;
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      this.state.authenticated = false;
    }
    
    this.state.loading = false;
  }

  async loadServers() {
    try {
      const response = await fetch('/api/servers');
      if (response.ok) {
        this.state.servers = await response.json();
      }
    } catch (error) {
      console.error('Failed to load servers:', error);
    }
  }

  async selectServer(serverId) {
    this.state.selectedServerId = serverId;
    const server = this.state.servers.find(s => s.id === serverId);
    
    if (server) {
      try {
        const response = await fetch(`/api/server/${serverId}/details`);
        if (response.ok) {
          this.state.selectedServer = await response.json();
        } else {
          this.state.selectedServer = server;
        }
      } catch (error) {
        console.error('Failed to load server details:', error);
        this.state.selectedServer = server;
      }
    }
    
    this.render();
  }

  render() {
    const appContainer = document.getElementById('app');
    appContainer.innerHTML = '';

    if (this.state.loading) {
      appContainer.innerHTML = `
        <div class="flex-center" style="height: 100vh; background: hsl(var(--background));">
          <h1 style="color: hsl(var(--foreground));">Loading...</h1>
        </div>
      `;
      return;
    }

    if (!this.state.authenticated) {
      return;
    }

    const dashboard = document.createElement('div');
    dashboard.className = 'dashboard-wrapper';

    dashboard.appendChild(this.renderNavbar());
    dashboard.appendChild(this.renderServerSidebar());
    
    const mainContent = document.createElement('div');
    mainContent.className = 'dashboard-content';

    if (this.state.selectedServer) {
      mainContent.appendChild(this.renderServerManager());
      setTimeout(() => this.loadAutoReplies(this.state.selectedServerId), 500);
    } else {
      mainContent.innerHTML = '<div class="text-center p-4"><p class="text-muted">Select a server to manage</p></div>';
    }

    dashboard.appendChild(mainContent);
    appContainer.appendChild(dashboard);
  }

  renderNavbar() {
    const nav = document.createElement('nav');
    nav.className = 'navbar';
    nav.innerHTML = `
      <div class="navbar-logo">
        <div class="navbar-logo-icon">S</div>
        <span class="navbar-logo-text">ShopBot</span>
      </div>
      <ul class="navbar-menu">
        <li class="navbar-menu-item">Dashboard</li>
        <li class="navbar-menu-item">Settings</li>
        <li class="navbar-menu-item">Docs</li>
        <li class="navbar-menu-item premium">Premium</li>
      </ul>
    `;
    return nav;
  }

  renderLandingPage() {
    const appContainer = document.getElementById('app');
    appContainer.innerHTML = '';

    const page = document.createElement('div');
    page.style.cssText = `
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      background: hsl(var(--background));
      color: hsl(var(--foreground));
    `;

    page.innerHTML = `
      <nav class="navbar">
        <div class="navbar-logo">
          <div class="navbar-logo-icon">S</div>
          <span class="navbar-logo-text">ShopBot</span>
        </div>
        <ul class="navbar-menu">
          <li class="navbar-menu-item">Features</li>
          <li class="navbar-menu-item">Pricing</li>
          <li class="navbar-menu-item">Docs</li>
        </ul>
      </nav>

      <section class="hero-section">
        <div class="hero-content">
          <div class="hero-badge">✨ Discord Shop Management</div>
          <h1 class="hero-title">Manage Your Discord Shop with Ease</h1>
          <p class="hero-subtitle">Complete shop management system for Discord servers. Manage inventory, track sales, and grow your business 24/7.</p>
          <div class="hero-buttons">
            <a href="/auth/discord" class="btn btn-primary">Login with Discord</a>
            <button class="btn btn-secondary">Learn More</button>
          </div>
        </div>
      </section>

      <section style="padding: 80px 40px; text-align: center; max-width: 1200px; margin: 0 auto;">
        <h2 style="font-size: 32px; font-weight: 700; margin-bottom: 48px; color: hsl(var(--foreground));">Features</h2>
        <div class="plugin-grid" style="grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));">
          <div class="card">
            <div style="font-size: 32px; margin-bottom: 16px;">🛍️</div>
            <h3 style="font-size: 18px; font-weight: 700; margin-bottom: 8px; color: hsl(var(--foreground));">Automated Shop</h3>
            <p class="text-muted">Set up your products, prices, and stock. Let the bot handle the transactions 24/7.</p>
          </div>
          <div class="card">
            <div style="font-size: 32px; margin-bottom: 16px;">🔒</div>
            <h3 style="font-size: 18px; font-weight: 700; margin-bottom: 8px; color: hsl(var(--foreground));">Secure Transactions</h3>
            <p class="text-muted">Advanced verification systems to ensure every purchase is legitimate and safe.</p>
          </div>
          <div class="card">
            <div style="font-size: 32px; margin-bottom: 16px;">⚡</div>
            <h3 style="font-size: 18px; font-weight: 700; margin-bottom: 8px; color: hsl(var(--foreground));">Instant Delivery</h3>
            <p class="text-muted">Digital goods delivered to customers immediately after purchase confirmation.</p>
          </div>
          <div class="card">
            <div style="font-size: 32px; margin-bottom: 16px;">📊</div>
            <h3 style="font-size: 18px; font-weight: 700; margin-bottom: 8px; color: hsl(var(--foreground));">Analytics</h3>
            <p class="text-muted">Track your sales, revenue, and popular items with comprehensive analytics.</p>
          </div>
        </div>
      </section>
    `;

    appContainer.appendChild(page);
  }

  renderServerSidebar() {
    const sidebar = document.createElement('div');
    sidebar.className = 'server-sidebar';
    sidebar.innerHTML = `
      <div class="server-info">
        <div class="server-avatar">${this.state.selectedServer?.name?.charAt(0) || 'S'}</div>
        <div class="server-name">
          <div class="server-name-text">${this.state.selectedServer?.name || 'ShopBot'}</div>
          <div class="server-dropdown">v2.0</div>
        </div>
      </div>

      <div class="server-nav-list">
        ${this.state.servers.map(server => `
          <button class="server-nav-item ${this.state.selectedServerId === server.id ? 'active' : ''}" 
                  onclick="app.selectServer('${server.id}')">
            <span class="server-nav-icon">🏪</span>
            <span>${server.name}</span>
          </button>
        `).join('')}
      </div>

      <div style="padding-top: 20px; border-top: 1px solid hsl(var(--border));">
        <button onclick="fetch('/auth/logout').then(() => location.reload())" class="btn btn-secondary" style="width: 100%;">
          Logout
        </button>
      </div>
    `;
    return sidebar;
  }

  renderServerManager() {
    const manager = document.createElement('div');
    manager.className = 'server-layout';
    
    const mainArea = document.createElement('div');
    mainArea.className = 'server-main';
    mainArea.innerHTML = `
      <div class="server-header">
        <h1 class="server-header-title">${this.state.selectedServer?.name}</h1>
        <p class="server-header-subtitle">Manage your shop and auto-replies</p>
      </div>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; margin-bottom: 40px;">
        <div class="stat-card">
          <div class="stat-label">Total Sales</div>
          <div class="stat-value">$2,450</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Products</div>
          <div class="stat-value">24</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Auto-Replies</div>
          <div class="stat-value">12</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Active Users</div>
          <div class="stat-value">156</div>
        </div>
      </div>

      <div class="card" style="margin-bottom: 32px;">
        <div class="card-header">
          <h2 class="card-title">Auto-Replies</h2>
          <p class="card-description">Manage automatic responses for your server</p>
        </div>
        <div id="auto-replies-list" class="card-content"></div>
        <div class="card-footer">
          <button class="btn btn-primary" onclick="app.openAddAutoReplyModal()">Add Auto-Reply</button>
        </div>
      </div>
    `;

    manager.appendChild(mainArea);

    const sidebar = document.createElement('div');
    sidebar.className = 'profile-panel';
    sidebar.innerHTML = `
      <div class="profile-avatar">${this.state.user?.username?.charAt(0) || 'U'}</div>
      <div class="profile-username">${this.state.user?.username || 'User'}</div>
      <div class="profile-version">Premium • v2.0</div>
      
      <button class="profile-btn" onclick="location.href='/auth/logout'">
        Logout
      </button>

      <div class="profile-options">
        <button class="profile-option" onclick="alert('Settings')">
          <span class="profile-option-icon">⚙️</span>
          <span>Settings</span>
        </button>
        <button class="profile-option" onclick="alert('Support')">
          <span class="profile-option-icon">💬</span>
          <span>Support</span>
        </button>
        <button class="profile-option" onclick="alert('Documentation')">
          <span class="profile-option-icon">📖</span>
          <span>Documentation</span>
        </button>
      </div>
    `;

    manager.appendChild(sidebar);
    return manager;
  }

  async loadAutoReplies(serverId) {
    try {
      const response = await fetch(`/api/server/${serverId}/auto-replies`);
      const replies = await response.json();
      
      const list = document.getElementById('auto-replies-list');
      if (list) {
        if (replies.length === 0) {
          list.innerHTML = '<p class="text-muted">No auto-replies configured</p>';
        } else {
          list.innerHTML = replies.map(reply => `
            <div class="card" style="margin-bottom: 12px; padding: 16px;">
              <div style="display: flex; justify-content: space-between; align-items: start;">
                <div>
                  <div class="card-title" style="margin-bottom: 4px;">${reply.trigger}</div>
                  <div class="card-description">${reply.response}</div>
                </div>
                <button class="btn btn-outline" style="padding: 6px 12px; font-size: 12px;" onclick="app.deleteAutoReply('${reply.id}')">Delete</button>
              </div>
            </div>
          `).join('');
        }
      }
    } catch (error) {
      console.error('Failed to load auto-replies:', error);
    }
  }

  openAddAutoReplyModal() {
    const modal = document.createElement('div');
    modal.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.7);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1001;
    `;

    modal.innerHTML = `
      <div class="modal" style="max-width: 500px; width: 90%;">
        <div style="padding: 24px;">
          <h2 class="card-title">Add Auto-Reply</h2>
          <div style="margin-top: 24px; display: flex; flex-direction: column; gap: 16px;">
            <div>
              <label style="display: block; margin-bottom: 8px; font-weight: 600; color: hsl(var(--foreground));">Trigger Word</label>
              <input type="text" id="reply-trigger" placeholder="e.g., !help" class="card-content" style="padding: 10px 14px; border: 1px solid hsl(var(--border)); border-radius: calc(var(--radius) - 2px); background: hsl(var(--input)); color: hsl(var(--foreground));" />
            </div>
            <div>
              <label style="display: block; margin-bottom: 8px; font-weight: 600; color: hsl(var(--foreground));">Response</label>
              <textarea id="reply-response" placeholder="Auto-reply message..." class="card-content" style="padding: 10px 14px; border: 1px solid hsl(var(--border)); border-radius: calc(var(--radius) - 2px); background: hsl(var(--input)); color: hsl(var(--foreground)); min-height: 100px; resize: vertical;"></textarea>
            </div>
            <div style="display: flex; gap: 12px; justify-content: flex-end;">
              <button class="btn btn-outline" onclick="this.closest('div').parentElement.parentElement.remove()">Cancel</button>
              <button class="btn btn-primary" onclick="app.saveAutoReply(); this.closest('div').parentElement.parentElement.remove()">Save</button>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
  }

  async saveAutoReply() {
    const trigger = document.getElementById('reply-trigger').value;
    const response = document.getElementById('reply-response').value;

    if (!trigger || !response) {
      alert('Please fill in all fields');
      return;
    }

    try {
      const res = await fetch(`/api/server/${this.state.selectedServerId}/auto-replies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trigger, response })
      });

      if (res.ok) {
        this.loadAutoReplies(this.state.selectedServerId);
      }
    } catch (error) {
      console.error('Failed to save auto-reply:', error);
    }
  }

  async deleteAutoReply(id) {
    if (confirm('Delete this auto-reply?')) {
      try {
        await fetch(`/api/server/${this.state.selectedServerId}/auto-replies/${id}`, { method: 'DELETE' });
        this.loadAutoReplies(this.state.selectedServerId);
      } catch (error) {
        console.error('Failed to delete auto-reply:', error);
      }
    }
  }

  setupEventListeners() {
    // Event listeners setup
  }
}

// Initialize app
const app = new ShopBotApp();
