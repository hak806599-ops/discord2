/**
 * SHOP BOT Dashboard - Modern Redesign
 * Full-stack frontend with real Discord integration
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

  /**
   * Initialize the application
   */
  async init() {
    // Check authentication status
    await this.checkAuth();
    
    // If not authenticated, show landing page
    if (!this.state.authenticated) {
      this.renderLandingPage();
      return;
    }
    
    // Load server data
    await this.loadServers();
    
    // Auto-select first server
    if (this.state.servers.length > 0) {
      this.selectServer(this.state.servers[0].id);
    }
    
    this.render();
    this.setupEventListeners();
  }

  /**
   * Check authentication status
   */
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

  /**
   * Load servers from API
   */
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

  /**
   * Select a server
   */
  async selectServer(serverId) {
    this.state.selectedServerId = serverId;
    const server = this.state.servers.find(s => s.id === serverId);
    
    if (server) {
      try {
        // Fetch server details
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

  /**
   * Render the application
   */
  render() {
    const appContainer = document.getElementById('app');
    appContainer.innerHTML = '';

    if (this.state.loading) {
      appContainer.innerHTML = '<div style="display: flex; align-items: center; justify-content: center; height: 100vh; background: #0E0F14; color: #E6E8EE;"><h1>Loading...</h1></div>';
      return;
    }

    if (!this.state.authenticated) {
      return; // Already rendered landing page
    }

    // Main dashboard layout
    const dashboard = document.createElement('div');
    dashboard.className = 'dashboard-wrapper';

    // Sidebar with server list
    dashboard.appendChild(this.renderServerSidebar());

    // Main content area
    const mainContent = document.createElement('div');
    mainContent.className = 'dashboard-main';

    if (this.state.selectedServer) {
      mainContent.appendChild(this.renderServerManager());
      // Load auto-replies for selected server
      setTimeout(() => this.loadAutoReplies(this.state.selectedServerId), 500);
    } else {
      mainContent.innerHTML = '<div class="empty-state"><p>Select a server to manage</p></div>';
    }

    dashboard.appendChild(mainContent);
    appContainer.appendChild(dashboard);
  }

  /**
   * Render Landing Page
   */
  renderLandingPage() {
    const appContainer = document.getElementById('app');
    appContainer.innerHTML = '';

    const container = document.createElement('div');
    container.style.cssText = `
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100vh;
      background: linear-gradient(135deg, #0E0F14 0%, #1a1b23 100%);
      color: #E6E8EE;
      font-family: 'Inter', sans-serif;
    `;

    container.innerHTML = `
      <nav style="position: absolute; top: 0; left: 0; right: 0; padding: 20px 40px; display: flex; align-items: center; justify-content: space-between;">
        <div style="display: flex; align-items: center; gap: 10px; font-size: 24px; font-weight: 700;">
          <div style="background: #5C4DFF; width: 40px; height: 40px; border-radius: 8px; display: flex; align-items: center; justify-content: center;">S</div>
          ShopBot
        </div>
      </nav>
      
      <div style="text-align: center; z-index: 10;">
        <h1 style="font-size: 48px; font-weight: 700; margin-bottom: 20px; background: linear-gradient(135deg, #5C4DFF, #7B68EE); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;">
          Manage Your Discord Shop
        </h1>
        <p style="font-size: 18px; color: #8C92B0; margin-bottom: 40px; max-width: 600px;">
          Complete shop management system for Discord servers. Manage inventory, track sales, and grow your business.
        </p>
        <a href="/auth/discord" style="
          background: linear-gradient(135deg, #5C4DFF, #7B68EE);
          color: white;
          padding: 14px 32px;
          border-radius: 8px;
          text-decoration: none;
          font-weight: 600;
          display: inline-block;
          border: none;
          cursor: pointer;
          transition: transform 0.2s, box-shadow 0.2s;
          box-shadow: 0 8px 24px rgba(92, 77, 255, 0.3);
        " onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 12px 32px rgba(92, 77, 255, 0.4)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 8px 24px rgba(92, 77, 255, 0.3)'">
          Login with Discord
        </a>
      </div>
    `;

    appContainer.appendChild(container);
  }

  /**
   * Render Server Sidebar
   */
  renderServerSidebar() {
    const sidebar = document.createElement('div');
    sidebar.className = 'server-sidebar';
    sidebar.style.width = '100px';
    sidebar.style.padding = '16px 8px';
    sidebar.style.display = 'flex';
    sidebar.style.flexDirection = 'column';
    sidebar.style.alignItems = 'center';
    sidebar.style.gap = '12px';

    // ShopBot Logo
    const logo = document.createElement('div');
    logo.style.cssText = `
      width: 64px;
      height: 64px;
      background: linear-gradient(135deg, #5C4DFF, #7B68EE);
      border-radius: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: 700;
      font-size: 24px;
      margin-bottom: 8px;
      cursor: pointer;
      transition: all 0.2s;
      position: relative;
    `;
    logo.textContent = 'S';
    logo.onmouseover = () => {
      logo.style.transform = 'scale(1.1)';
      logo.style.boxShadow = '0 8px 24px rgba(92, 77, 255, 0.4)';
    };
    logo.onmouseout = () => {
      logo.style.transform = 'scale(1)';
      logo.style.boxShadow = 'none';
    };
    sidebar.appendChild(logo);

    // Server list
    const serverList = document.createElement('div');
    serverList.style.display = 'flex';
    serverList.style.flexDirection = 'column';
    serverList.style.gap = '8px';
    serverList.style.width = '100%';

    if (this.state.servers.length === 0) {
      serverList.innerHTML = '<div style="padding: 20px; text-align: center; color: #8C92B0; font-size: 12px;">No servers</div>';
    } else {
      this.state.servers.forEach(server => {
        const serverIconContainer = document.createElement('div');
        serverIconContainer.style.position = 'relative';
        serverIconContainer.style.width = '64px';
        serverIconContainer.style.height = '64px';
        serverIconContainer.style.margin = '0 auto';

        const serverIcon = document.createElement('img');
        serverIcon.src = server.icon;
        serverIcon.style.cssText = `
          width: 64px;
          height: 64px;
          border-radius: 16px;
          object-fit: cover;
          cursor: pointer;
          transition: all 0.2s;
          border: 2px solid transparent;
          box-sizing: border-box;
        `;
        
        // Tooltip
        const tooltip = document.createElement('div');
        tooltip.style.cssText = `
          position: absolute;
          bottom: 100%;
          left: 50%;
          transform: translateX(-50%);
          background: rgba(0, 0, 0, 0.9);
          color: #E6E8EE;
          padding: 8px 12px;
          border-radius: 6px;
          font-size: 12px;
          white-space: nowrap;
          margin-bottom: 8px;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.2s;
          z-index: 1000;
          max-width: 150px;
          overflow: hidden;
          text-overflow: ellipsis;
        `;
        tooltip.textContent = server.name;

        serverIcon.onmouseover = () => {
          serverIcon.style.border = '2px solid #5C4DFF';
          serverIcon.style.transform = 'scale(1.05)';
          tooltip.style.opacity = '1';
        };

        serverIcon.onmouseout = () => {
          if (this.state.selectedServerId !== server.id) {
            serverIcon.style.border = '2px solid transparent';
          }
          serverIcon.style.transform = 'scale(1)';
          tooltip.style.opacity = '0';
        };

        // Active state
        if (this.state.selectedServerId === server.id) {
          serverIcon.style.border = '2px solid #5C4DFF';
        }

        serverIcon.onclick = () => {
          if (!server.botInstalled) {
            // Open invite link in new tab
            window.open(server.inviteUrl || `https://discord.com/oauth2/authorize?client_id=1457145220729798656&permissions=8&scope=bot&guild_id=${server.id}`, '_blank');
          } else {
            this.selectServer(server.id);
          }
        };

        serverIconContainer.appendChild(serverIcon);
        serverIconContainer.appendChild(tooltip);
        serverList.appendChild(serverIconContainer);
      });
    }

    sidebar.appendChild(serverList);
    return sidebar;
  }

  /**
   * Render Server Manager (Main Content)
   */
  renderServerManager() {
    const container = document.createElement('div');
    container.className = 'server-manager';
    container.style.cssText = `
      flex: 1;
      display: flex;
      flex-direction: column;
      background: linear-gradient(135deg, #0E0F14 0%, #1a1b23 100%);
      overflow-y: auto;
    `;

    const server = this.state.selectedServer;

    // If bot not installed, show invite screen
    if (!server.botInstalled) {
      const inviteContainer = document.createElement('div');
      inviteContainer.style.cssText = `
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 100%;
        gap: 40px;
        text-align: center;
        padding: 40px;
        background: linear-gradient(135deg, rgba(92, 77, 255, 0.05) 0%, rgba(123, 104, 238, 0.05) 100%);
      `;

      inviteContainer.innerHTML = `
        <div style="animation: fadeInUp 0.6s ease;">
          <div style="font-size: 80px; margin-bottom: 30px; filter: drop-shadow(0 8px 24px rgba(92, 77, 255, 0.3));">🤖</div>
          <h1 style="color: #E6E8EE; font-size: 36px; margin-bottom: 15px; font-weight: 700;">Bot Not in Server</h1>
          <p style="color: #8C92B0; font-size: 16px; margin-bottom: 25px; max-width: 400px; line-height: 1.6;">
            Add ShopBot to <strong>${server.name}</strong> to unlock powerful shop management, inventory tracking, and sales analytics.
          </p>
          <div style="display: flex; gap: 15px; justify-content: center; flex-wrap: wrap; margin-top: 20px; font-size: 14px;">
            <div style="display: flex; align-items: center; gap: 8px; color: #8C92B0;">
              <span>✓</span>
              <span>Manage inventory</span>
            </div>
            <div style="display: flex; align-items: center; gap: 8px; color: #8C92B0;">
              <span>✓</span>
              <span>Track sales</span>
            </div>
            <div style="display: flex; align-items: center; gap: 8px; color: #8C92B0;">
              <span>✓</span>
              <span>Real-time analytics</span>
            </div>
          </div>
        </div>
      `;

      const inviteBtn = document.createElement('a');
      inviteBtn.href = server.inviteUrl;
      inviteBtn.target = '_blank';
      inviteBtn.rel = 'noopener noreferrer';
      inviteBtn.style.cssText = `
        background: linear-gradient(135deg, #5C4DFF, #7B68EE);
        color: white;
        padding: 16px 48px;
        border-radius: 10px;
        text-decoration: none;
        font-weight: 600;
        font-size: 16px;
        border: none;
        cursor: pointer;
        transition: all 0.3s ease;
        box-shadow: 0 12px 32px rgba(92, 77, 255, 0.4);
        display: inline-block;
      `;
      inviteBtn.textContent = '⚡ Invite Bot to Server';
      
      inviteBtn.onmouseover = () => {
        inviteBtn.style.transform = 'translateY(-4px)';
        inviteBtn.style.boxShadow = '0 16px 40px rgba(92, 77, 255, 0.6)';
      };
      inviteBtn.onmouseout = () => {
        inviteBtn.style.transform = 'translateY(0)';
        inviteBtn.style.boxShadow = '0 12px 32px rgba(92, 77, 255, 0.4)';
      };

      inviteContainer.appendChild(inviteBtn);
      container.appendChild(inviteContainer);
      return container;
    }

    // Premium Header with gradient
    const header = document.createElement('div');
    header.style.cssText = `
      padding: 40px;
      background: linear-gradient(135deg, rgba(92, 77, 255, 0.15) 0%, rgba(123, 104, 238, 0.1) 100%);
      border-bottom: 1px solid rgba(92, 77, 255, 0.2);
      display: flex;
      align-items: center;
      justify-content: space-between;
    `;

    const headerContent = document.createElement('div');
    headerContent.style.display = 'flex';
    headerContent.style.alignItems = 'center';
    headerContent.style.gap = '24px';

    const serverIcon = document.createElement('img');
    serverIcon.src = server.icon;
    serverIcon.style.cssText = `
      width: 80px;
      height: 80px;
      border-radius: 16px;
      object-fit: cover;
      box-shadow: 0 8px 24px rgba(92, 77, 255, 0.3);
      border: 2px solid rgba(92, 77, 255, 0.5);
    `;
    serverIcon.onerror = () => { serverIcon.src = `https://ui-avatars.com/api/?name=${server.name}&background=5C4DFF&color=fff&size=80`; };
    headerContent.appendChild(serverIcon);

    const headerText = document.createElement('div');
    headerText.innerHTML = `
      <h1 style="margin: 0 0 8px 0; color: #E6E8EE; font-size: 32px; font-weight: 700;">${server.name}</h1>
      <p style="margin: 0; color: #8C92B0; font-size: 14px;">Server ID: <code style="background: rgba(255,255,255,0.05); padding: 2px 6px; border-radius: 4px; font-family: monospace; font-size: 12px;">${server.id}</code></p>
    `;
    headerContent.appendChild(headerText);
    header.appendChild(headerContent);

    // User menu
    const userMenu = document.createElement('div');
    userMenu.style.cssText = `
      display: flex;
      align-items: center;
      gap: 16px;
    `;

    const userBtn = document.createElement('div');
    userBtn.style.cssText = `
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 16px;
      background: rgba(255, 255, 255, 0.05);
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.3s ease;
      border: 1px solid rgba(255, 255, 255, 0.1);
    `;
    userBtn.innerHTML = `
      <img src="${this.state.user.avatar}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover;" />
      <span style="color: #E6E8EE; font-size: 14px; font-weight: 500;">${this.state.user.username}</span>
    `;
    userBtn.onmouseover = () => {
      userBtn.style.background = 'rgba(255, 255, 255, 0.1)';
      userBtn.style.borderColor = 'rgba(92, 77, 255, 0.5)';
    };
    userBtn.onmouseout = () => {
      userBtn.style.background = 'rgba(255, 255, 255, 0.05)';
      userBtn.style.borderColor = 'rgba(255, 255, 255, 0.1)';
    };
    userMenu.appendChild(userBtn);

    const logoutBtn = document.createElement('button');
    logoutBtn.style.cssText = `
      padding: 10px 20px;
      background: rgba(255, 77, 77, 0.2);
      color: #FF4D4D;
      border: 1px solid rgba(255, 77, 77, 0.3);
      border-radius: 8px;
      cursor: pointer;
      font-weight: 600;
      transition: all 0.3s ease;
    `;
    logoutBtn.textContent = 'Logout';
    logoutBtn.onclick = () => this.logout();
    logoutBtn.onmouseover = () => {
      logoutBtn.style.background = 'rgba(255, 77, 77, 0.3)';
      logoutBtn.style.borderColor = 'rgba(255, 77, 77, 0.5)';
    };
    logoutBtn.onmouseout = () => {
      logoutBtn.style.background = 'rgba(255, 77, 77, 0.2)';
      logoutBtn.style.borderColor = 'rgba(255, 77, 77, 0.3)';
    };
    userMenu.appendChild(logoutBtn);
    header.appendChild(userMenu);

    container.appendChild(header);

    // Tab Navigation
    const tabs = document.createElement('div');
    tabs.style.cssText = `
      padding: 0 40px;
      border-bottom: 1px solid rgba(92, 77, 255, 0.2);
      display: flex;
      gap: 30px;
      background: linear-gradient(135deg, rgba(92, 77, 255, 0.05) 0%, rgba(123, 104, 238, 0.02) 100%);
    `;

    const tabButtons = [
      { id: 'overview', label: '📊 Overview', icon: '📊' },
      { id: 'autoreply', label: '🤖 Auto-Replies', icon: '🤖' }
    ];

    let currentTab = 'overview';
    const tabContents = {};

    tabButtons.forEach(tab => {
      const tabBtn = document.createElement('button');
      tabBtn.style.cssText = `
        padding: 16px 0;
        background: none;
        border: none;
        color: ${currentTab === tab.id ? '#5C4DFF' : '#8C92B0'};
        font-weight: 600;
        cursor: pointer;
        border-bottom: 3px solid ${currentTab === tab.id ? '#5C4DFF' : 'transparent'};
        transition: all 0.3s ease;
        font-size: 14px;
      `;
      tabBtn.textContent = tab.label;
      tabBtn.onclick = () => {
        currentTab = tab.id;
        // Update button styles
        document.querySelectorAll('[data-tab-btn]').forEach(btn => {
          const isActive = btn.dataset.tabId === tab.id;
          btn.style.color = isActive ? '#5C4DFF' : '#8C92B0';
          btn.style.borderBottomColor = isActive ? '#5C4DFF' : 'transparent';
        });
        // Show/hide content
        Object.keys(tabContents).forEach(key => {
          tabContents[key].style.display = key === tab.id ? 'block' : 'none';
        });
      };
      tabBtn.dataset.tabBtn = true;
      tabBtn.dataset.tabId = tab.id;
      tabs.appendChild(tabBtn);
    });

    container.appendChild(tabs);

    // Main content area
    const content = document.createElement('div');
    content.style.cssText = `
      flex: 1;
      padding: 40px;
      overflow-y: auto;
    `;

    // ============ OVERVIEW TAB ============
    const overviewTab = document.createElement('div');
    overviewTab.id = 'overview-tab';
    overviewTab.style.display = 'block';
    tabContents['overview'] = overviewTab;

    // Stats Grid
    const statsGrid = document.createElement('div');
    statsGrid.style.cssText = `
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 20px;
      margin-bottom: 40px;
    `;

    const stats = [
      { icon: '👥', label: 'Members', value: (server.members || 0).toLocaleString() },
      { icon: '🏷️', label: 'Roles', value: server.roles?.length || '0' },
      { icon: '#️⃣', label: 'Channels', value: server.channels?.length || '0' },
      { icon: '⚙️', label: 'Status', value: 'Active' }
    ];

    stats.forEach(stat => {
      const card = document.createElement('div');
      card.style.cssText = `
        padding: 24px;
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid rgba(92, 77, 255, 0.2);
        border-radius: 12px;
        transition: all 0.3s ease;
        cursor: pointer;
      `;
      card.innerHTML = `
        <div style="font-size: 36px; margin-bottom: 12px;">${stat.icon}</div>
        <div style="color: #8C92B0; font-size: 12px; font-weight: 600; text-transform: uppercase; margin-bottom: 8px;">${stat.label}</div>
        <div style="color: #E6E8EE; font-size: 28px; font-weight: 700;">${stat.value}</div>
      `;
      card.onmouseover = () => {
        card.style.background = 'rgba(92, 77, 255, 0.1)';
        card.style.borderColor = 'rgba(92, 77, 255, 0.4)';
        card.style.transform = 'translateY(-4px)';
        card.style.boxShadow = '0 12px 32px rgba(92, 77, 255, 0.2)';
      };
      card.onmouseout = () => {
        card.style.background = 'rgba(255, 255, 255, 0.03)';
        card.style.borderColor = 'rgba(92, 77, 255, 0.2)';
        card.style.transform = 'translateY(0)';
        card.style.boxShadow = 'none';
      };
      statsGrid.appendChild(card);
    });

    overviewTab.appendChild(statsGrid);

    // Roles Section
    if (server.roles && server.roles.length > 0) {
      const rolesSection = document.createElement('div');
      rolesSection.style.marginBottom = '40px';

      const rolesTitle = document.createElement('h2');
      rolesTitle.style.cssText = `
        color: #E6E8EE;
        font-size: 20px;
        font-weight: 700;
        margin: 0 0 20px 0;
        display: flex;
        align-items: center;
        gap: 10px;
      `;
      rolesTitle.innerHTML = `<span style="font-size: 24px;">🏷️</span> Server Roles`;
      rolesSection.appendChild(rolesTitle);
      
      const rolesList = document.createElement('div');
      rolesList.style.cssText = `
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
        gap: 12px;
      `;
      
      server.roles.slice(0, 12).forEach(role => {
        const roleTag = document.createElement('div');
        roleTag.style.cssText = `
          padding: 12px 16px;
          background: linear-gradient(135deg, rgba(92, 77, 255, 0.15) 0%, rgba(92, 77, 255, 0.05) 100%);
          border: 1px solid ${role.color || 'rgba(92, 77, 255, 0.3)'};
          border-radius: 8px;
          color: #E6E8EE;
          font-size: 13px;
          font-weight: 600;
          border-left: 4px solid ${role.color || '#5C4DFF'};
          transition: all 0.3s ease;
          cursor: pointer;
        `;
        roleTag.textContent = role.name;
        roleTag.onmouseover = () => {
          roleTag.style.background = `linear-gradient(135deg, ${role.color || '#5C4DFF'}20 0%, ${role.color || '#5C4DFF'}10 100%)`;
          roleTag.style.transform = 'translateY(-2px)';
          roleTag.style.boxShadow = `0 4px 12px ${role.color || '#5C4DFF'}30`;
        };
        roleTag.onmouseout = () => {
          roleTag.style.background = 'linear-gradient(135deg, rgba(92, 77, 255, 0.15) 0%, rgba(92, 77, 255, 0.05) 100%)';
          roleTag.style.transform = 'translateY(0)';
          roleTag.style.boxShadow = 'none';
        };
        rolesList.appendChild(roleTag);
      });
      
      rolesSection.appendChild(rolesList);
      overviewTab.appendChild(rolesSection);
    }

    // Channels Section
    if (server.channels && server.channels.length > 0) {
      const channelsSection = document.createElement('div');

      const channelsTitle = document.createElement('h2');
      channelsTitle.style.cssText = `
        color: #E6E8EE;
        font-size: 20px;
        font-weight: 700;
        margin: 0 0 20px 0;
        display: flex;
        align-items: center;
        gap: 10px;
      `;
      channelsTitle.innerHTML = `<span style="font-size: 24px;">#️⃣</span> Server Channels`;
      channelsSection.appendChild(channelsTitle);
      
      const channelsList = document.createElement('div');
      channelsList.style.cssText = `
        display: grid;
        gap: 10px;
      `;
      
      const textChannels = server.channels.filter(c => c.type === 'text').slice(0, 10);
      const voiceChannels = server.channels.filter(c => c.type === 'voice').slice(0, 10);

      textChannels.forEach(channel => {
        const channelTag = document.createElement('div');
        channelTag.style.cssText = `
          padding: 14px 16px;
          background: rgba(255, 255, 255, 0.03);
          border-left: 3px solid #5C4DFF;
          border-radius: 8px;
          color: #E6E8EE;
          font-size: 13px;
          display: flex;
          align-items: center;
          gap: 12px;
          transition: all 0.3s ease;
          cursor: pointer;
        `;
        channelTag.innerHTML = `<span style="font-size: 16px;">💬</span> <span style="font-weight: 500;">${channel.name}</span>`;
        channelTag.onmouseover = () => {
          channelTag.style.background = 'rgba(92, 77, 255, 0.1)';
          channelTag.style.transform = 'translateX(4px)';
        };
        channelTag.onmouseout = () => {
          channelTag.style.background = 'rgba(255, 255, 255, 0.03)';
          channelTag.style.transform = 'translateX(0)';
        };
        channelsList.appendChild(channelTag);
      });

      voiceChannels.forEach(channel => {
        const channelTag = document.createElement('div');
        channelTag.style.cssText = `
          padding: 14px 16px;
          background: rgba(255, 255, 255, 0.03);
          border-left: 3px solid #FF8C42;
          border-radius: 8px;
          color: #E6E8EE;
          font-size: 13px;
          display: flex;
          align-items: center;
          gap: 12px;
          transition: all 0.3s ease;
          cursor: pointer;
        `;
        channelTag.innerHTML = `<span style="font-size: 16px;">🔊</span> <span style="font-weight: 500;">${channel.name}</span>`;
        channelTag.onmouseover = () => {
          channelTag.style.background = 'rgba(255, 140, 66, 0.1)';
          channelTag.style.transform = 'translateX(4px)';
        };
        channelTag.onmouseout = () => {
          channelTag.style.background = 'rgba(255, 255, 255, 0.03)';
          channelTag.style.transform = 'translateX(0)';
        };
        channelsList.appendChild(channelTag);
      });
      
      channelsSection.appendChild(channelsList);
      overviewTab.appendChild(channelsSection);
    }

    // ============ AUTO-REPLY TAB ============
    const autoReplyTab = document.createElement('div');
    autoReplyTab.id = 'autoreply-tab';
    autoReplyTab.style.display = 'none';
    tabContents['autoreply'] = autoReplyTab;

    const arContent = document.createElement('div');
    arContent.style.cssText = `
      flex: 1;
      padding: 40px;
      overflow-y: auto;
    `;

    // Auto-Reply Header
    const arHeader = document.createElement('div');
    arHeader.style.cssText = `
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 30px;
    `;

    const arTitle = document.createElement('h2');
    arTitle.textContent = '🤖 Auto-Replies';
    arTitle.style.cssText = `
      color: #E6E8EE;
      font-size: 24px;
      font-weight: 700;
      margin: 0;
    `;
    arHeader.appendChild(arTitle);

    const arButtonGroup = document.createElement('div');
    arButtonGroup.style.cssText = `
      display: flex;
      gap: 12px;
    `;

    // Add new button
    const addAutoReplyBtn = document.createElement('button');
    addAutoReplyBtn.textContent = '+ New Auto-Reply';
    addAutoReplyBtn.style.cssText = `
      padding: 12px 24px;
      background: linear-gradient(135deg, #5C4DFF, #7B68EE);
      color: white;
      border: none;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
      box-shadow: 0 8px 24px rgba(92, 77, 255, 0.3);
    `;
    addAutoReplyBtn.onmouseover = () => {
      addAutoReplyBtn.style.transform = 'translateY(-2px)';
      addAutoReplyBtn.style.boxShadow = '0 12px 32px rgba(92, 77, 255, 0.4)';
    };
    addAutoReplyBtn.onmouseout = () => {
      addAutoReplyBtn.style.transform = 'translateY(0)';
      addAutoReplyBtn.style.boxShadow = '0 8px 24px rgba(92, 77, 255, 0.3)';
    };
    addAutoReplyBtn.onclick = () => this.showAutoReplyForm(server.id, null);
    arButtonGroup.appendChild(addAutoReplyBtn);

    arHeader.appendChild(arButtonGroup);
    arContent.appendChild(arHeader);

    // Auto-Reply Managing Box
    const managingBox = document.createElement('div');
    managingBox.style.cssText = `
      border: 2px solid #5C4DFF;
      border-radius: 14px;
      padding: 30px;
      background: linear-gradient(135deg, rgba(92, 77, 255, 0.05) 0%, rgba(123, 104, 238, 0.02) 100%);
      margin-bottom: 20px;
    `;

    const managingTitle = document.createElement('h3');
    managingTitle.style.cssText = `
      margin: 0 0 20px 0;
      color: #5C4DFF;
      font-size: 16px;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 10px;
    `;
    managingTitle.innerHTML = '⚙️ Managing Auto-Replies';
    managingBox.appendChild(managingTitle);

    // Auto-Reply List Container inside Managing box
    const arListContainer = document.createElement('div');
    arListContainer.id = `autoreply-list-${server.id}`;
    arListContainer.style.cssText = `
      display: grid;
      gap: 16px;
    `;
    managingBox.appendChild(arListContainer);

    arContent.appendChild(managingBox);
    autoReplyTab.appendChild(arContent);

    content.appendChild(overviewTab);
    content.appendChild(autoReplyTab);
    container.appendChild(content);

    // Load auto-replies for this server
    this.loadAutoReplies(server.id, arListContainer);

    return container;
  }

  /**
   * Load and display auto-replies for a server
   */
  async loadAutoReplies(serverId, container) {
    try {
      const response = await fetch(`/api/autoreply/${serverId}`);
      if (!response.ok) {
        container.innerHTML = '<div style="color: #8C92B0; padding: 40px; text-align: center;">No auto-replies yet. Create your first one!</div>';
        return;
      }

      const data = await response.json();
      const { autoReplies = [] } = data;

      if (autoReplies.length === 0) {
        container.innerHTML = '<div style="color: #8C92B0; padding: 40px; text-align: center;">No auto-replies yet. Create your first one!</div>';
        return;
      }

      container.innerHTML = '';
      autoReplies.forEach(ar => {
        const card = document.createElement('div');
        card.style.cssText = `
          padding: 20px;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(92, 77, 255, 0.2);
          border-radius: 12px;
          transition: all 0.3s ease;
        `;

        const cardHeader = document.createElement('div');
        cardHeader.style.cssText = `
          display: flex;
          justify-content: space-between;
          align-items: start;
          margin-bottom: 12px;
        `;

        const triggerInfo = document.createElement('div');
        triggerInfo.style.cssText = `
          flex: 1;
        `;
        triggerInfo.innerHTML = `
          <div style="color: #E6E8EE; font-weight: 600; margin-bottom: 4px;">
            <span style="background: rgba(92, 77, 255, 0.3); padding: 4px 8px; border-radius: 4px; font-size: 12px; text-transform: uppercase;">${ar.trigger.type}</span>
            <span style="margin-left: 12px; color: #8C92B0;">Triggered: ${ar.stats?.triggered || 0} times</span>
          </div>
          <div style="color: #8C92B0; font-size: 13px; margin-top: 4px;">Trigger: <code style="background: rgba(255,255,255,0.05); padding: 2px 6px; border-radius: 4px; font-family: monospace;">${ar.trigger.value}</code></div>
        `;
        cardHeader.appendChild(triggerInfo);

        const cardActions = document.createElement('div');
        cardActions.style.cssText = `
          display: flex;
          gap: 8px;
        `;

        const toggleBtn = document.createElement('button');
        toggleBtn.textContent = ar.enabled ? '✓ Enabled' : '✕ Disabled';
        toggleBtn.style.cssText = `
          padding: 6px 12px;
          background: ${ar.enabled ? 'rgba(76, 175, 80, 0.2)' : 'rgba(255, 77, 77, 0.2)'};
          color: ${ar.enabled ? '#4CAF50' : '#FF4D4D'};
          border: 1px solid ${ar.enabled ? 'rgba(76, 175, 80, 0.4)' : 'rgba(255, 77, 77, 0.4)'};
          border-radius: 6px;
          font-size: 12px;
          cursor: pointer;
          transition: all 0.3s ease;
        `;
        toggleBtn.onclick = () => this.toggleAutoReply(serverId, ar.id, toggleBtn);
        cardActions.appendChild(toggleBtn);

        const editBtn = document.createElement('button');
        editBtn.textContent = '✎ Edit';
        editBtn.style.cssText = `
          padding: 6px 12px;
          background: rgba(92, 77, 255, 0.2);
          color: #5C4DFF;
          border: 1px solid rgba(92, 77, 255, 0.4);
          border-radius: 6px;
          font-size: 12px;
          cursor: pointer;
          transition: all 0.3s ease;
        `;
        editBtn.onclick = () => this.showAutoReplyForm(serverId, ar.id);
        cardActions.appendChild(editBtn);

        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = '🗑 Delete';
        deleteBtn.style.cssText = `
          padding: 6px 12px;
          background: rgba(255, 77, 77, 0.2);
          color: #FF4D4D;
          border: 1px solid rgba(255, 77, 77, 0.4);
          border-radius: 6px;
          font-size: 12px;
          cursor: pointer;
          transition: all 0.3s ease;
        `;
        deleteBtn.onclick = () => this.deleteAutoReply(serverId, ar.id);
        cardActions.appendChild(deleteBtn);

        cardHeader.appendChild(cardActions);
        card.appendChild(cardHeader);

        // Response preview section
        const responseSection = document.createElement('div');
        responseSection.style.marginTop = '16px';

        // Text preview
        if (ar.response.text) {
          const textPreview = document.createElement('div');
          textPreview.style.cssText = `
            padding: 12px;
            background: rgba(92, 77, 255, 0.1);
            border-left: 3px solid #5C4DFF;
            border-radius: 6px;
            color: #8C92B0;
            font-size: 13px;
            margin-bottom: 12px;
            max-height: 80px;
            overflow: hidden;
            text-overflow: ellipsis;
          `;
          textPreview.textContent = ar.response.text;
          responseSection.appendChild(textPreview);
        }

        // Embed preview
        if (ar.response.embeds && ar.response.embeds.length > 0) {
          ar.response.embeds.forEach(embed => {
            const embedPreview = document.createElement('div');
            embedPreview.style.cssText = `
              padding: 12px;
              background: rgba(${parseInt(embed.color.slice(1,3), 16)}, ${parseInt(embed.color.slice(3,5), 16)}, ${parseInt(embed.color.slice(5,7), 16)}, 0.1);
              border-left: 4px solid ${embed.color || '#5C4DFF'};
              border-radius: 6px;
              color: #E6E8EE;
              font-size: 12px;
              margin-bottom: 12px;
            `;
            embedPreview.innerHTML = `
              <div style="font-weight: 600; margin-bottom: 4px;">📊 ${embed.title || 'Embed'}</div>
              <div style="color: #8C92B0; font-size: 11px; line-height: 1.4; max-height: 60px; overflow: hidden;">${embed.description || 'No description'}</div>
            `;
            responseSection.appendChild(embedPreview);
          });
        }

        // Image preview
        if (ar.response.image) {
          const imgPreview = document.createElement('div');
          imgPreview.style.cssText = `
            padding: 8px;
            background: rgba(255, 255, 255, 0.05);
            border: 1px solid rgba(92, 77, 255, 0.3);
            border-radius: 6px;
            margin-bottom: 12px;
          `;
          imgPreview.innerHTML = `
            <div style="font-size: 11px; color: #8C92B0; margin-bottom: 6px;">🖼 Image: <a href="${ar.response.image}" target="_blank" style="color: #5C4DFF; text-decoration: none;">View</a></div>
            <img src="${ar.response.image}" style="max-width: 100%; max-height: 150px; border-radius: 4px;" onerror="this.style.display='none'">
          `;
          responseSection.appendChild(imgPreview);
        }

        card.appendChild(responseSection);

        card.onmouseover = () => {
          card.style.background = 'rgba(92, 77, 255, 0.1)';
          card.style.borderColor = 'rgba(92, 77, 255, 0.4)';
        };
        card.onmouseout = () => {
          card.style.background = 'rgba(255, 255, 255, 0.03)';
          card.style.borderColor = 'rgba(92, 77, 255, 0.2)';
        };

        container.appendChild(card);
      });
    } catch (error) {
      console.error('Failed to load auto-replies:', error);
      container.innerHTML = '<div style="color: #FF6B6B; padding: 40px; text-align: center;">Failed to load auto-replies</div>';
    }
  }

  /**
   * Show auto-reply form (create/edit) - Advanced with embeds & images
   */
  showAutoReplyForm(serverId, autoReplyId) {
    const modal = document.createElement('div');
    modal.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.8);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      overflow-y: auto;
      padding: 20px 0;
    `;

    const form = document.createElement('div');
    form.style.cssText = `
      background: #1a1b23;
      border: 2px solid #5C4DFF;
      border-radius: 16px;
      padding: 40px;
      max-width: 800px;
      width: 95%;
      color: #E6E8EE;
    `;

    // Tabs for different response types
    const formTabs = document.createElement('div');
    formTabs.style.cssText = `
      display: flex;
      gap: 12px;
      margin-bottom: 30px;
      border-bottom: 1px solid rgba(92, 77, 255, 0.3);
      padding-bottom: 15px;
    `;

    const tabs = [
      { id: 'basic', label: '📝 Basic' },
      { id: 'embed', label: '🎨 Embed' },
      { id: 'image', label: '🖼 Image' }
    ];

    let activeTab = 'basic';
    const tabContents = {};

    tabs.forEach(tab => {
      const btn = document.createElement('button');
      btn.textContent = tab.label;
      btn.style.cssText = `
        padding: 10px 20px;
        background: none;
        border: none;
        color: ${activeTab === tab.id ? '#5C4DFF' : '#8C92B0'};
        cursor: pointer;
        font-weight: 600;
        border-bottom: 2px solid ${activeTab === tab.id ? '#5C4DFF' : 'transparent'};
        transition: all 0.3s ease;
      `;
      btn.onclick = () => {
        activeTab = tab.id;
        document.querySelectorAll('[data-form-tab]').forEach(t => {
          const isActive = t.dataset.tabId === tab.id;
          t.style.display = isActive ? 'block' : 'none';
          const tabBtn = document.querySelector(`[data-tab-btn="${tab.id}"]`);
          if (tabBtn) {
            tabBtn.style.color = isActive ? '#5C4DFF' : '#8C92B0';
            tabBtn.style.borderBottomColor = isActive ? '#5C4DFF' : 'transparent';
          }
        });
      };
      btn.dataset.tabBtn = tab.id;
      formTabs.appendChild(btn);
    });

    form.appendChild(formTabs);

    // Trigger section (common to all)
    const triggerSection = document.createElement('div');
    triggerSection.style.marginBottom = '30px';
    triggerSection.innerHTML = `
      <h3 style="color: #5C4DFF; margin: 0 0 15px 0; font-size: 14px; text-transform: uppercase;">⚡ Trigger Settings</h3>
      
      <div style="margin-bottom: 15px;">
        <label style="display: block; color: #8C92B0; font-size: 12px; margin-bottom: 6px; text-transform: uppercase;">Type</label>
        <select id="triggerType" style="width: 100%; padding: 10px; background: rgba(255,255,255,0.05); border: 1px solid rgba(92,77,255,0.3); border-radius: 6px; color: #E6E8EE;">
          <option value="contains">Contains</option>
          <option value="exact">Exact Match</option>
          <option value="regex">Regex</option>
        </select>
      </div>

      <div style="margin-bottom: 15px;">
        <label style="display: block; color: #8C92B0; font-size: 12px; margin-bottom: 6px; text-transform: uppercase;">Pattern</label>
        <input type="text" id="triggerValue" placeholder="e.g., hello world" style="width: 100%; padding: 10px; background: rgba(255,255,255,0.05); border: 1px solid rgba(92,77,255,0.3); border-radius: 6px; color: #E6E8EE; box-sizing: border-box;">
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
        <div>
          <label style="display: block; color: #8C92B0; font-size: 12px; margin-bottom: 6px; text-transform: uppercase;">Cooldown (ms)</label>
          <input type="number" id="cooldown" value="5000" min="0" style="width: 100%; padding: 10px; background: rgba(255,255,255,0.05); border: 1px solid rgba(92,77,255,0.3); border-radius: 6px; color: #E6E8EE; box-sizing: border-box;">
        </div>
        <div>
          <label style="display: block; color: #8C92B0; font-size: 12px; margin-bottom: 6px; text-transform: uppercase;">Case Sensitive</label>
          <input type="checkbox" id="caseSensitive" style="width: 20px; height: 20px; cursor: pointer;">
        </div>
      </div>
    `;
    form.appendChild(triggerSection);

    // ============ BASIC TAB ============
    const basicTab = document.createElement('div');
    basicTab.dataset.formTab = true;
    basicTab.dataset.tabId = 'basic';
    basicTab.style.display = 'block';
    basicTab.innerHTML = `
      <h3 style="color: #5C4DFF; margin: 0 0 15px 0; font-size: 14px; text-transform: uppercase;">💬 Text Response</h3>
      <textarea id="responseText" placeholder="Enter response text (supports {author}, {server}, {membercount}, {channel}, {date}, {time})" style="width: 100%; padding: 12px; background: rgba(255,255,255,0.05); border: 1px solid rgba(92,77,255,0.3); border-radius: 6px; color: #E6E8EE; box-sizing: border-box; min-height: 120px; font-family: monospace; font-size: 13px; margin-bottom: 15px;"></textarea>
      <div style="color: #8C92B0; font-size: 11px;">
        💡 Variables: {author}, {author.mention}, {server}, {membercount}, {channel}, {date}, {time}
      </div>
    `;
    tabContents['basic'] = basicTab;
    form.appendChild(basicTab);

    // ============ EMBED TAB ============
    const embedTab = document.createElement('div');
    embedTab.dataset.formTab = true;
    embedTab.dataset.tabId = 'embed';
    embedTab.style.display = 'none';
    
    const embedTabContent = document.createElement('div');
    embedTabContent.innerHTML = `
      <h3 style="color: #5C4DFF; margin: 0 0 15px 0; font-size: 14px; text-transform: uppercase;">🎨 Embed Message</h3>
      
      <div style="margin-bottom: 15px;">
        <label style="display: block; color: #8C92B0; font-size: 12px; margin-bottom: 6px; text-transform: uppercase;">Title</label>
        <input type="text" id="embedTitle" placeholder="Embed title" style="width: 100%; padding: 10px; background: rgba(255,255,255,0.05); border: 1px solid rgba(92,77,255,0.3); border-radius: 6px; color: #E6E8EE; box-sizing: border-box;">
      </div>

      <div style="margin-bottom: 15px;">
        <label style="display: block; color: #8C92B0; font-size: 12px; margin-bottom: 6px; text-transform: uppercase;">Description</label>
        <textarea id="embedDesc" placeholder="Embed description" style="width: 100%; padding: 10px; background: rgba(255,255,255,0.05); border: 1px solid rgba(92,77,255,0.3); border-radius: 6px; color: #E6E8EE; box-sizing: border-box; min-height: 100px;"></textarea>
      </div>

      <div style="margin-bottom: 15px;">
        <label style="display: block; color: #8C92B0; font-size: 12px; margin-bottom: 6px; text-transform: uppercase;">Color (Hex)</label>
        <input type="text" id="embedColor" value="#5C4DFF" placeholder="#5C4DFF" style="width: 100%; padding: 10px; background: rgba(255,255,255,0.05); border: 1px solid rgba(92,77,255,0.3); border-radius: 6px; color: #E6E8EE; box-sizing: border-box;">
      </div>

      <div style="margin-bottom: 15px;">
        <label style="display: block; color: #8C92B0; font-size: 12px; margin-bottom: 6px; text-transform: uppercase;">Thumbnail Image</label>
        <input type="file" id="embedThumbnailFile" accept="image/*" style="width: 100%; padding: 10px; background: rgba(255,255,255,0.05); border: 1px solid rgba(92,77,255,0.3); border-radius: 6px; color: #E6E8EE; box-sizing: border-box;">
        <div id="embedThumbPreview" style="margin-top: 10px; display: none;">
          <img id="embedThumbImg" style="max-width: 100%; max-height: 150px; border-radius: 6px;">
        </div>
      </div>

      <div style="margin-bottom: 15px;">
        <label style="display: block; color: #8C92B0; font-size: 12px; margin-bottom: 6px; text-transform: uppercase;">Footer Text</label>
        <input type="text" id="embedFooter" placeholder="Footer text" style="width: 100%; padding: 10px; background: rgba(255,255,255,0.05); border: 1px solid rgba(92,77,255,0.3); border-radius: 6px; color: #E6E8EE; box-sizing: border-box;">
      </div>
    `;
    
    embedTab.appendChild(embedTabContent);
    tabContents['embed'] = embedTab;
    form.appendChild(embedTab);

    // Handle embed thumbnail file upload
    const embedThumbFile = embedTabContent.querySelector('#embedThumbnailFile');
    const embedThumbPreview = embedTabContent.querySelector('#embedThumbPreview');
    const embedThumbImg = embedTabContent.querySelector('#embedThumbImg');
    
    embedThumbFile.onchange = (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          embedThumbImg.src = event.target.result;
          embedThumbPreview.style.display = 'block';
          embedThumbFile.dataset.base64 = event.target.result;
        };
        reader.readAsDataURL(file);
      }
    };

    // ============ IMAGE TAB ============
    const imageTab = document.createElement('div');
    imageTab.dataset.formTab = true;
    imageTab.dataset.tabId = 'image';
    imageTab.style.display = 'none';
    
    const imageTabContent = document.createElement('div');
    imageTabContent.innerHTML = `
      <h3 style="color: #5C4DFF; margin: 0 0 15px 0; font-size: 14px; text-transform: uppercase;">🖼 Image Response</h3>
      
      <div style="margin-bottom: 15px;">
        <label style="display: block; color: #8C92B0; font-size: 12px; margin-bottom: 6px; text-transform: uppercase;">Upload Image</label>
        <input type="file" id="imageFile" accept="image/*" style="width: 100%; padding: 10px; background: rgba(255,255,255,0.05); border: 1px solid rgba(92,77,255,0.3); border-radius: 6px; color: #E6E8EE; box-sizing: border-box;">
      </div>

      <div id="imagePreview" style="margin-bottom: 15px; border: 2px dashed rgba(92,77,255,0.3); border-radius: 8px; padding: 15px; text-align: center; display: none;">
        <img id="previewImg" style="max-width: 100%; max-height: 200px; border-radius: 6px;">
      </div>

      <div style="margin-bottom: 15px;">
        <label style="display: block; color: #8C92B0; font-size: 12px; margin-bottom: 6px; text-transform: uppercase;">Caption (Optional)</label>
        <textarea id="imageCaption" placeholder="Image caption/description" style="width: 100%; padding: 10px; background: rgba(255,255,255,0.05); border: 1px solid rgba(92,77,255,0.3); border-radius: 6px; color: #E6E8EE; box-sizing: border-box; min-height: 80px;"></textarea>
      </div>
    `;
    
    imageTab.appendChild(imageTabContent);
    tabContents['image'] = imageTab;
    form.appendChild(imageTab);

    // Handle image file upload
    const imageFile = imageTabContent.querySelector('#imageFile');
    const imagePreview = imageTabContent.querySelector('#imagePreview');
    const previewImg = imageTabContent.querySelector('#previewImg');
    
    imageFile.onchange = (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          previewImg.src = event.target.result;
          imagePreview.style.display = 'block';
          imageFile.dataset.base64 = event.target.result;
        };
        reader.readAsDataURL(file);
      }
    };

    // Buttons
    const buttonGroup = document.createElement('div');
    buttonGroup.style.cssText = `
      display: flex;
      gap: 12px;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid rgba(92, 77, 255, 0.3);
    `;

    const saveBtn = document.createElement('button');
    saveBtn.textContent = '💾 Save Auto-Reply';
    saveBtn.style.cssText = `
      flex: 1;
      padding: 14px;
      background: linear-gradient(135deg, #5C4DFF, #7B68EE);
      color: white;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      font-weight: 600;
      font-size: 14px;
      transition: all 0.3s ease;
      box-shadow: 0 8px 24px rgba(92, 77, 255, 0.3);
    `;
    saveBtn.onmouseover = () => {
      saveBtn.style.transform = 'translateY(-2px)';
      saveBtn.style.boxShadow = '0 12px 32px rgba(92, 77, 255, 0.5)';
    };
    saveBtn.onmouseout = () => {
      saveBtn.style.transform = 'translateY(0)';
      saveBtn.style.boxShadow = '0 8px 24px rgba(92, 77, 255, 0.3)';
    };
    saveBtn.onclick = () => this.saveAutoReply(serverId, autoReplyId, form, modal);
    buttonGroup.appendChild(saveBtn);

    const cancelBtn = document.createElement('button');
    cancelBtn.textContent = 'Cancel';
    cancelBtn.style.cssText = `
      flex: 1;
      padding: 14px;
      background: rgba(255,255,255,0.1);
      color: #E6E8EE;
      border: 1px solid rgba(255,255,255,0.2);
      border-radius: 8px;
      cursor: pointer;
      font-weight: 600;
      font-size: 14px;
      transition: all 0.3s ease;
    `;
    cancelBtn.onclick = () => modal.remove();
    buttonGroup.appendChild(cancelBtn);

    form.appendChild(buttonGroup);
    modal.appendChild(form);
    modal.onclick = (e) => {
      if (e.target === modal) modal.remove();
    };

    document.body.appendChild(modal);
  }

  /**
   * Save auto-reply
   */
  async saveAutoReply(serverId, autoReplyId, form, modal) {
    const triggerType = form.querySelector('#triggerType').value;
    const triggerValue = form.querySelector('#triggerValue').value;
    const cooldown = parseInt(form.querySelector('#cooldown').value) || 5000;

    if (!triggerValue) {
      alert('Please enter a trigger pattern');
      return;
    }

    // Build response object
    const response = { text: null, embeds: [], files: [] };
    
    // Text response
    const responseText = form.querySelector('#responseText').value;
    if (responseText) {
      response.text = responseText;
    }

    // Embed response
    const embedTitle = form.querySelector('#embedTitle').value;
    const embedDesc = form.querySelector('#embedDesc').value;
    if (embedTitle || embedDesc) {
      const embed = {
        title: embedTitle || 'Auto-Reply',
        description: embedDesc || '',
        color: form.querySelector('#embedColor').value || '#5C4DFF',
        footer: form.querySelector('#embedFooter').value || null,
        thumbnail: form.querySelector('#embedThumbnailFile').dataset.base64 || null
      };
      response.embeds.push(embed);
    }

    // Image response
    const imageFile = form.querySelector('#imageFile');
    const imageCaption = form.querySelector('#imageCaption').value;
    if (imageFile.dataset.base64) {
      response.image = imageFile.dataset.base64;
      if (imageCaption && !response.text) {
        response.text = imageCaption;
      }
    }

    if (!response.text && response.embeds.length === 0 && !response.image) {
      alert('Please provide at least text, an embed, or an image');
      return;
    }

    const data = {
      trigger: { 
        type: triggerType, 
        value: triggerValue,
        caseSensitive: form.querySelector('#caseSensitive')?.checked || false
      },
      response: {
        text: response.text,
        hasText: !!response.text,
        embeds: response.embeds,
        hasEmbeds: response.embeds.length > 0,
        image: response.image,
        hasImage: !!response.image
      },
      cooldown,
      enabled: true
    };

    try {
      const url = autoReplyId 
        ? `/api/autoreply/${serverId}/${autoReplyId}`
        : `/api/autoreply/${serverId}`;
      
      const method = autoReplyId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      if (res.ok) {
        modal.remove();
        this.loadAutoReplies(serverId, document.querySelector(`#autoreply-list-${serverId}`));
      } else {
        const error = await res.json();
        alert(`Failed to save: ${error.error}`);
      }
    } catch (error) {
      console.error('Error saving auto-reply:', error);
      alert('Error saving auto-reply');
    }
  }

  /**
   * Delete auto-reply
   */
  async deleteAutoReply(serverId, autoReplyId) {
    if (!confirm('Delete this auto-reply?')) return;

    try {
      const response = await fetch(`/api/autoreply/${serverId}/${autoReplyId}`, { method: 'DELETE' });
      if (response.ok) {
        this.loadAutoReplies(serverId, document.querySelector(`#autoreply-list-${serverId}`));
      }
    } catch (error) {
      console.error('Error deleting auto-reply:', error);
    }
  }

  /**
   * Toggle auto-reply enabled status
   */
  async toggleAutoReply(serverId, autoReplyId, btn) {
    try {
      const response = await fetch(`/api/autoreply/${serverId}/${autoReplyId}/toggle`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !btn.textContent.includes('Enabled') })
      });

      if (response.ok) {
        this.loadAutoReplies(serverId, document.querySelector(`#autoreply-list-${serverId}`));
      }
    } catch (error) {
      console.error('Error toggling auto-reply:', error);
    }
  }

  /**
   * Export auto-replies
   */
  async exportAutoReplies(serverId) {
    try {
      const response = await fetch(`/api/autoreply/${serverId}/export`);
      if (response.ok) {
        const data = await response.json();
        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `autoreply-backup-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Error exporting auto-replies:', error);
    }
  }

  /**
   * Import auto-replies
   */
  importAutoReplies(serverId) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      try {
        const file = e.target.files[0];
        const text = await file.text();
        const data = JSON.parse(text);

        const response = await fetch(`/api/autoreply/${serverId}/import`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });

        if (response.ok) {
          this.loadAutoReplies(serverId, document.querySelector(`#autoreply-list-${serverId}`));
          alert('Auto-replies imported successfully!');
        }
      } catch (error) {
        console.error('Error importing auto-replies:', error);
        alert('Error importing file');
      }
    };
    input.click();
  }

  /**
   * Show Auto-Reply Form
   */
  async showAutoReplyForm(serverId, autoReplyId = null) {
    const modal = document.createElement('div');
    modal.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.8);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    `;

    const modalContent = document.createElement('div');
    modalContent.style.cssText = `
      background: linear-gradient(135deg, #0E0F14 0%, #1a1b23 100%);
      border: 1px solid rgba(92, 77, 255, 0.3);
      border-radius: 16px;
      padding: 40px;
      max-width: 700px;
      width: 90%;
      max-height: 90vh;
      overflow-y: auto;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
    `;

    const title = document.createElement('h2');
    title.textContent = autoReplyId ? '✏️ Edit Auto-Reply' : '➕ Create New Auto-Reply';
    title.style.cssText = `
      color: #E6E8EE;
      font-size: 24px;
      font-weight: 700;
      margin: 0 0 30px 0;
    `;
    modalContent.appendChild(title);

    // Load auto-reply data if editing
    let arData = null;
    if (autoReplyId) {
      try {
        const res = await fetch(`/api/autoreply/${serverId}/${autoReplyId}`);
        if (res.ok) {
          const data = await res.json();
          arData = data.autoReply;
        }
      } catch (error) {
        console.error('Failed to load auto-reply:', error);
      }
    }

    // Form fields
    const form = document.createElement('form');
    form.style.display = 'flex';
    form.style.flexDirection = 'column';
    form.style.gap = '24px';

    // Trigger Type
    const triggerGroup = document.createElement('div');
    triggerGroup.innerHTML = `
      <label style="color: #E6E8EE; font-weight: 600; margin-bottom: 8px; display: block;">Trigger Type</label>
      <select id="triggerType" style="
        width: 100%;
        padding: 12px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(92, 77, 255, 0.3);
        border-radius: 8px;
        color: #E6E8EE;
        font-size: 14px;
      ">
        <option value="exact">Exact Match</option>
        <option value="contains">Contains</option>
        <option value="regex">Regex Pattern</option>
        <option value="custom">Custom Logic</option>
      </select>
    `;
    const triggerTypeSelect = triggerGroup.querySelector('select');
    if (arData) triggerTypeSelect.value = arData.trigger?.type || 'exact';
    form.appendChild(triggerGroup);

    // Trigger Value
    const triggerValueGroup = document.createElement('div');
    triggerValueGroup.innerHTML = `
      <label style="color: #E6E8EE; font-weight: 600; margin-bottom: 8px; display: block;">Trigger Value</label>
      <input type="text" id="triggerValue" placeholder="Enter trigger pattern..." style="
        width: 100%;
        padding: 12px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(92, 77, 255, 0.3);
        border-radius: 8px;
        color: #E6E8EE;
        font-size: 14px;
        box-sizing: border-box;
      " />
    `;
    const triggerValueInput = triggerValueGroup.querySelector('input');
    if (arData) triggerValueInput.value = arData.trigger?.value || '';
    form.appendChild(triggerValueGroup);

    // Response Text
    const responseGroup = document.createElement('div');
    responseGroup.innerHTML = `
      <label style="color: #E6E8EE; font-weight: 600; margin-bottom: 8px; display: block;">Response Text</label>
      <textarea id="responseText" placeholder="Enter response message... Use {author}, {server}, {membercount}, {time}, etc." style="
        width: 100%;
        padding: 12px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(92, 77, 255, 0.3);
        border-radius: 8px;
        color: #E6E8EE;
        font-size: 14px;
        font-family: monospace;
        min-height: 100px;
        box-sizing: border-box;
        resize: vertical;
      "></textarea>
      <div style="color: #8C92B0; font-size: 12px; margin-top: 8px;">
        Available variables: {author}, {author.mention}, {server}, {membercount}, {channel}, {date}, {time}, {timestamp}
      </div>
    `;
    const responseTextArea = responseGroup.querySelector('textarea');
    if (arData) responseTextArea.value = arData.response?.text || '';
    form.appendChild(responseGroup);

    // Cooldown
    const cooldownGroup = document.createElement('div');
    cooldownGroup.innerHTML = `
      <label style="color: #E6E8EE; font-weight: 600; margin-bottom: 8px; display: block;">Cooldown (seconds)</label>
      <input type="number" id="cooldown" min="0" max="3600" placeholder="0" style="
        width: 100%;
        padding: 12px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(92, 77, 255, 0.3);
        border-radius: 8px;
        color: #E6E8EE;
        font-size: 14px;
        box-sizing: border-box;
      " />
    `;
    const cooldownInput = cooldownGroup.querySelector('input');
    if (arData) cooldownInput.value = (arData.cooldown || 0) / 1000;
    form.appendChild(cooldownGroup);

    // Enabled Toggle
    const enabledGroup = document.createElement('div');
    enabledGroup.style.cssText = `
      display: flex;
      align-items: center;
      gap: 12px;
    `;
    const enabledCheckbox = document.createElement('input');
    enabledCheckbox.type = 'checkbox';
    enabledCheckbox.id = 'enabled';
    enabledCheckbox.style.cssText = `
      width: 20px;
      height: 20px;
      cursor: pointer;
    `;
    if (arData) enabledCheckbox.checked = arData.enabled !== false;
    else enabledCheckbox.checked = true;
    enabledGroup.appendChild(enabledCheckbox);

    const enabledLabel = document.createElement('label');
    enabledLabel.htmlFor = 'enabled';
    enabledLabel.textContent = 'Enabled';
    enabledLabel.style.cssText = `
      color: #E6E8EE;
      font-weight: 600;
      cursor: pointer;
    `;
    enabledGroup.appendChild(enabledLabel);
    form.appendChild(enabledGroup);

    // Form Buttons
    const buttonGroup = document.createElement('div');
    buttonGroup.style.cssText = `
      display: flex;
      gap: 12px;
      margin-top: 20px;
    `;

    const submitBtn = document.createElement('button');
    submitBtn.textContent = autoReplyId ? 'Update' : 'Create';
    submitBtn.style.cssText = `
      flex: 1;
      padding: 12px 24px;
      background: linear-gradient(135deg, #5C4DFF, #7B68EE);
      color: white;
      border: none;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
    `;
    submitBtn.type = 'submit';
    submitBtn.onmouseover = () => {
      submitBtn.style.transform = 'translateY(-2px)';
      submitBtn.style.boxShadow = '0 8px 24px rgba(92, 77, 255, 0.3)';
    };
    submitBtn.onmouseout = () => {
      submitBtn.style.transform = 'translateY(0)';
      submitBtn.style.boxShadow = 'none';
    };
    buttonGroup.appendChild(submitBtn);

    const cancelBtn = document.createElement('button');
    cancelBtn.textContent = 'Cancel';
    cancelBtn.type = 'button';
    cancelBtn.style.cssText = `
      flex: 1;
      padding: 12px 24px;
      background: rgba(255, 255, 255, 0.05);
      color: #E6E8EE;
      border: 1px solid rgba(92, 77, 255, 0.3);
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
    `;
    cancelBtn.onclick = () => {
      document.body.removeChild(modal);
    };
    buttonGroup.appendChild(cancelBtn);
    form.appendChild(buttonGroup);

    form.onsubmit = async (e) => {
      e.preventDefault();
      await this.saveAutoReply(serverId, autoReplyId, {
        trigger: {
          type: triggerTypeSelect.value,
          value: triggerValueInput.value
        },
        response: {
          text: responseTextArea.value,
          hasText: true
        },
        cooldown: parseInt(cooldownInput.value) * 1000 || 0,
        enabled: enabledCheckbox.checked
      });
      document.body.removeChild(modal);
      this.loadAutoReplies(serverId);
    };

    modalContent.appendChild(form);
    modal.appendChild(modalContent);
    document.body.appendChild(modal);
  }

  /**
   * Save Auto-Reply
   */
  async saveAutoReply(serverId, autoReplyId, data) {
    try {
      const method = autoReplyId ? 'PUT' : 'POST';
      const url = autoReplyId 
        ? `/api/autoreply/${serverId}/${autoReplyId}`
        : `/api/autoreply/${serverId}`;

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      if (response.ok) {
        this.showNotification(autoReplyId ? '✓ Updated' : '✓ Created', 'success');
      } else {
        this.showNotification('✗ Error saving auto-reply', 'error');
      }
    } catch (error) {
      console.error('Save error:', error);
      this.showNotification('✗ Network error', 'error');
    }
  }

  /**
   * Load Auto-Replies for server
   */
  async loadAutoReplies(serverId) {
    try {
      const response = await fetch(`/api/autoreply/${serverId}`);
      if (!response.ok) {
        console.error('Failed to load auto-replies');
        return;
      }

      const data = await response.json();
      const container = document.getElementById(`autoreply-list-${serverId}`);
      if (!container) return;

      container.innerHTML = '';

      if (!data.autoReplies || data.autoReplies.length === 0) {
        container.innerHTML = `
          <div style="
            text-align: center;
            padding: 60px 20px;
            color: #8C92B0;
          ">
            <div style="font-size: 48px; margin-bottom: 20px;">🦗</div>
            <p style="font-size: 16px; margin: 0;">No auto-replies yet</p>
            <p style="font-size: 14px; margin: 8px 0 0 0;">Create one to get started!</p>
          </div>
        `;
        return;
      }

      data.autoReplies.forEach(ar => {
        const card = document.createElement('div');
        card.style.cssText = `
          padding: 20px;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(92, 77, 255, 0.2);
          border-radius: 12px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          transition: all 0.3s ease;
        `;

        const info = document.createElement('div');
        info.style.flex = '1';
        info.innerHTML = `
          <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 8px;">
            <span style="
              padding: 6px 12px;
              background: rgba(92, 77, 255, 0.2);
              color: #5C4DFF;
              border-radius: 6px;
              font-size: 12px;
              font-weight: 600;
              text-transform: uppercase;
            ">${ar.trigger?.type || 'unknown'}</span>
            <span style="color: #E6E8EE; font-weight: 600;">${ar.trigger?.value || 'N/A'}</span>
          </div>
          <div style="color: #8C92B0; font-size: 14px;">${ar.response?.text?.substring(0, 60) || 'No response'}...</div>
          <div style="color: #6B7280; font-size: 12px; margin-top: 8px;">
            Triggered ${ar.stats?.triggered || 0} times
            ${ar.stats?.lastTriggered ? ` • Last: ${new Date(ar.stats.lastTriggered).toLocaleDateString()}` : ''}
          </div>
        `;
        card.appendChild(info);

        const actions = document.createElement('div');
        actions.style.cssText = `
          display: flex;
          gap: 10px;
          margin-left: 20px;
        `;

        const editBtn = document.createElement('button');
        editBtn.textContent = '✏️ Edit';
        editBtn.style.cssText = `
          padding: 8px 16px;
          background: rgba(92, 77, 255, 0.2);
          color: #5C4DFF;
          border: 1px solid rgba(92, 77, 255, 0.3);
          border-radius: 6px;
          cursor: pointer;
          font-size: 12px;
          font-weight: 600;
          transition: all 0.3s ease;
        `;
        editBtn.onclick = () => this.showAutoReplyForm(serverId, ar.id);
        editBtn.onmouseover = () => {
          editBtn.style.background = 'rgba(92, 77, 255, 0.3)';
        };
        editBtn.onmouseout = () => {
          editBtn.style.background = 'rgba(92, 77, 255, 0.2)';
        };
        actions.appendChild(editBtn);

        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = '🗑️ Delete';
        deleteBtn.style.cssText = `
          padding: 8px 16px;
          background: rgba(255, 77, 77, 0.2);
          color: #FF4D4D;
          border: 1px solid rgba(255, 77, 77, 0.3);
          border-radius: 6px;
          cursor: pointer;
          font-size: 12px;
          font-weight: 600;
          transition: all 0.3s ease;
        `;
        deleteBtn.onclick = () => this.deleteAutoReply(serverId, ar.id);
        deleteBtn.onmouseover = () => {
          deleteBtn.style.background = 'rgba(255, 77, 77, 0.3)';
        };
        deleteBtn.onmouseout = () => {
          deleteBtn.style.background = 'rgba(255, 77, 77, 0.2)';
        };
        actions.appendChild(deleteBtn);

        card.appendChild(actions);
        container.appendChild(card);

        card.onmouseover = () => {
          card.style.background = 'rgba(92, 77, 255, 0.1)';
          card.style.borderColor = 'rgba(92, 77, 255, 0.4)';
        };
        card.onmouseout = () => {
          card.style.background = 'rgba(255, 255, 255, 0.03)';
          card.style.borderColor = 'rgba(92, 77, 255, 0.2)';
        };
      });
    } catch (error) {
      console.error('Load error:', error);
    }
  }

  /**
   * Delete Auto-Reply
   */
  async deleteAutoReply(serverId, autoReplyId) {
    if (!confirm('Delete this auto-reply?')) return;

    try {
      const response = await fetch(`/api/autoreply/${serverId}/${autoReplyId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        this.showNotification('✓ Deleted', 'success');
        this.loadAutoReplies(serverId);
      } else {
        this.showNotification('✗ Failed to delete', 'error');
      }
    } catch (error) {
      console.error('Delete error:', error);
      this.showNotification('✗ Network error', 'error');
    }
  }

  /**
   * Export Auto-Replies
   */
  async exportAutoReplies(serverId) {
    try {
      const response = await fetch(`/api/autoreply/${serverId}/export`);
      if (response.ok) {
        const data = await response.json();
        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `autoreply-backup-${serverId}.json`;
        a.click();
        URL.revokeObjectURL(url);
        this.showNotification('✓ Exported', 'success');
      }
    } catch (error) {
      console.error('Export error:', error);
      this.showNotification('✗ Export failed', 'error');
    }
  }

  /**
   * Import Auto-Replies
   */
  async importAutoReplies(serverId) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      try {
        const text = await file.text();
        const data = JSON.parse(text);
        
        const response = await fetch(`/api/autoreply/${serverId}/import`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });

        if (response.ok) {
          const result = await response.json();
          this.showNotification(`✓ Imported ${result.imported} auto-replies`, 'success');
          this.loadAutoReplies(serverId);
        }
      } catch (error) {
        console.error('Import error:', error);
        this.showNotification('✗ Invalid file format', 'error');
      }
    };
    input.click();
  }

  /**
   * Show Notification
   */
  showNotification(message, type = 'info') {
    const notif = document.createElement('div');
    notif.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 16px 24px;
      background: ${type === 'success' ? '#10B981' : type === 'error' ? '#EF4444' : '#3B82F6'};
      color: white;
      border-radius: 8px;
      font-weight: 600;
      z-index: 2000;
      animation: slideIn 0.3s ease;
    `;
    notif.textContent = message;
    document.body.appendChild(notif);
    
    setTimeout(() => {
      notif.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => document.body.removeChild(notif), 300);
    }, 3000);
  }

  /**
   * Logout user
   */
  logout() {
    fetch('/auth/logout').then(() => {
      this.state.authenticated = false;
      this.state.user = null;
      window.location.href = '/';
    });
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    // Click on navbar logo to go home
    const logoBtn = document.querySelector('.navbar-logo');
    if (logoBtn) {
      logoBtn.addEventListener('click', () => this.navigate('landing'));
    }

    // Handle browser back/forward
    window.addEventListener('popstate', () => {
      this.currentPage = this.getCurrentPage();
      this.render();
    });
  }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.app = new ShopBotApp();
});
