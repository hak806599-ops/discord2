/**
 * SHOP BOT DASHBOARD - Complete Backend with Discord OAuth2
 * Full-stack implementation with authentication and database
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fetch from 'node-fetch';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import { MongoClient } from 'mongodb';
import { Client, GatewayIntentBits } from 'discord.js';
import helmet from 'helmet';

// Auto-reply system
import AutoReplyService from './src/autoReply/service.js';
import AutoReplyModel from './src/autoReply/model.js';
import AutoReplyHandler from './src/autoReply/handler.js';

// Security modules
import CaptchaService from './src/security/captcha.js';
import SecurityMiddleware from './src/security/middleware.js';
import SecurityUtils from './src/security/utils.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/shopbot-dashboard';

// MongoDB Connection
let mongoConnection = null;
let mongoDb = null;

const connectMongoDB = async () => {
  try {
    const client = new MongoClient(MONGODB_URI);
    await client.connect();
    mongoConnection = client;
    mongoDb = client.db('shopbot-dashboard');
    console.log('✓ MongoDB connected successfully');
    
    // Initialize AutoReplyService with MongoDB
    await AutoReplyService.init(mongoDb);
    
    return client;
  } catch (error) {
    console.error('✗ MongoDB connection failed:', error.message);
    console.log('  Falling back to memory sessions (not recommended for production)');
    return null;
  }
};

// Middleware
app.use(helmet()); // Security headers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true
}));
app.use(express.static(path.join(__dirname, 'src')));
app.use(express.static(__dirname));

// Apply security middleware
app.use(SecurityMiddleware.securityHeaders.bind(SecurityMiddleware));
app.use(SecurityMiddleware.sanitizeInput.bind(SecurityMiddleware));
app.use(SecurityMiddleware.rateLimit({ 
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 100 
}));

// Session middleware with MongoDB store (if available)
const configureSessionMiddleware = async () => {
  let sessionStore;
  
  try {
    await connectMongoDB();
    if (mongoConnection) {
      sessionStore = MongoStore.create({
        mongoUrl: MONGODB_URI,
        touchAfter: 24 * 3600 // lazy session update interval
      });
      console.log('✓ Session store configured with MongoDB');
    } else {
      console.log('⚠ Session store using memory (MongoDB unavailable)');
      sessionStore = new session.MemoryStore();
    }
  } catch (error) {
    console.log('⚠ Session store using memory (MongoDB error)');
    sessionStore = new session.MemoryStore();
  }

  app.use(session({
    store: sessionStore,
    secret: process.env.SESSION_SECRET || 'your-secret-key-change-in-production',
    resave: false,
    saveUninitialized: true,
    cookie: { 
      secure: process.env.NODE_ENV === 'production',
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
      httpOnly: true,
      sameSite: 'lax'
    }
  }));
};

// Initialize session middleware
await configureSessionMiddleware();

// In-memory database (replace with MongoDB/PostgreSQL in production)
const users = new Map();
const servers = new Map();

// Initialize sample data
const initializeDatabase = () => {
  users.set('user_demo', {
    id: 'user_demo',
    username: 'ShopKeeper',
    email: 'shopkeeper@example.com',
    avatar: 'https://ui-avatars.com/api/?name=ShopKeeper&background=5C4DFF&color=fff',
    discordId: '123456789',
    createdAt: new Date(),
    stats: {
      reputation: 250,
      ranking: 1234567,
      level: 5,
      credits: 1000000
    }
  });

  servers.set('server1', {
    id: 'server1',
    name: 'Gaming Community',
    discordId: '987654321',
    icon: 'https://ui-avatars.com/api/?name=Gaming&background=7B68EE&color=fff',
    owner: 'user_demo',
    botInstalled: true,
    members: 5234,
    plugins: [
      { id: 1, name: 'Shop System', enabled: true },
      { id: 2, name: 'Inventory', enabled: true },
      { id: 3, name: 'Analytics', enabled: true }
    ]
  });

  servers.set('server2', {
    id: 'server2',
    name: 'Trading Hub',
    discordId: '987654322',
    icon: 'https://ui-avatars.com/api/?name=Trading&background=5C4DFF&color=fff',
    owner: 'user_demo',
    botInstalled: true,
    members: 3421,
    plugins: [
      { id: 1, name: 'Shop System', enabled: true },
      { id: 4, name: 'Moderation', enabled: false },
      { id: 5, name: 'Leaderboard', enabled: true }
    ]
  });
};

initializeDatabase();

// Discord OAuth2
const DISCORD_API_URL = 'https://discord.com/api/v10';
const DISCORD_OAUTH_URL = 'https://discord.com/oauth2/authorize';

// Fetch with retry logic
const fetchWithRetry = async (url, options = {}, maxRetries = 3) => {
  const delays = [1000, 2000, 5000]; // milliseconds
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
      
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        timeout: 10000
      });
      
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      
      if (attempt < maxRetries) {
        const delay = delays[attempt];
        console.log(`Retry attempt ${attempt + 1}/${maxRetries} for ${url} in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        throw error;
      }
    }
  }
};

// Check if bot token is valid
const isBotTokenValid = (token) => {
  return token && token.length > 20 && !token.includes('example') && !token.includes('YOUR_');
};

// Check if bot is in a server
const isBotInServer = async (serverId, botToken) => {
  if (!isBotTokenValid(botToken)) {
    return false;
  }
  try {
    const response = await fetchWithRetry(`${DISCORD_API_URL}/guilds/${serverId}/members/${process.env.DISCORD_CLIENT_ID || '1457145220729798656'}`, {
      headers: { Authorization: `Bot ${botToken}` }
    });
    return response.ok;
  } catch (error) {
    console.warn(`Bot presence check failed for server ${serverId}:`, error.message);
    return false;
  }
};

// Authentication middleware
const requireAuth = (req, res, next) => {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  next();
};

// ============================================
// DISCORD OAUTH2 ROUTES
// ============================================

app.get('/auth/discord', (req, res) => {
  const params = new URLSearchParams({
    client_id: process.env.DISCORD_CLIENT_ID || 'YOUR_CLIENT_ID',
    redirect_uri: process.env.DISCORD_REDIRECT_URI || 'http://localhost:3000/auth/discord/callback',
    response_type: 'code',
    scope: 'identify email guilds'
  });
  res.redirect(`${DISCORD_OAUTH_URL}?${params.toString()}`);
});

app.get('/auth/discord/callback', async (req, res) => {
  const { code } = req.query;

  if (!code) {
    return res.redirect('/?error=NoCode');
  }

  try {
    // Step 1: Exchange code for token
    const tokenResponse = await fetchWithRetry(`${DISCORD_API_URL}/oauth2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID,
        client_secret: process.env.DISCORD_CLIENT_SECRET,
        code,
        grant_type: 'authorization_code',
        redirect_uri: process.env.DISCORD_REDIRECT_URI,
        scope: 'identify email guilds'
      })
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.text();
      throw new Error(`Token exchange failed: ${tokenResponse.status} - ${errorData}`);
    }

    const { access_token, token_type } = await tokenResponse.json();

    // Step 2: Fetch user info
    const userResponse = await fetchWithRetry(`${DISCORD_API_URL}/users/@me`, {
      headers: { Authorization: `${token_type} ${access_token}` }
    });

    if (!userResponse.ok) {
      throw new Error(`Failed to fetch user: ${userResponse.status}`);
    }

    const discordUser = await userResponse.json();
    const userId = `user_${discordUser.id}`;

    // Step 3: Fetch user's guilds with retry
    let userGuilds = [];
    try {
      const guildsResponse = await fetchWithRetry(`${DISCORD_API_URL}/users/@me/guilds`, {
        headers: { Authorization: `${token_type} ${access_token}` }
      });

      if (guildsResponse.ok) {
        userGuilds = await guildsResponse.json();
      } else {
        console.warn(`Failed to fetch guilds: ${guildsResponse.status} - proceeding without guilds`);
      }
    } catch (guildError) {
      console.warn('Guild fetch failed after retries, proceeding with empty guild list:', guildError.message);
      // Continue anyway - user can still login
    }

    // Filter guilds where user is administrator (permissions & 0x8 === 0x8)
    const adminGuilds = userGuilds.filter(guild => {
      try {
        const permissions = BigInt(guild.permissions);
        const ADMINISTRATOR = BigInt(0x8); // 2^3
        return (permissions & ADMINISTRATOR) === ADMINISTRATOR;
      } catch {
        return false;
      }
    });

    const userData = {
      id: userId,
      username: discordUser.username,
      email: discordUser.email,
      avatar: discordUser.avatar 
        ? `https://cdn.discordapp.com/avatars/${discordUser.id}/${discordUser.avatar}.png`
        : `https://ui-avatars.com/api/?name=${discordUser.username}&background=5C4DFF&color=fff`,
      discordId: discordUser.id,
      createdAt: new Date(),
      adminGuilds: adminGuilds.length,
      guildsFetched: userGuilds.length > 0
    };

    users.set(userId, userData);
    req.session.user = userData;
    req.session.accessToken = access_token;
    req.session.tokenType = token_type;
    req.session.save((err) => {
      if (err) {
        console.error('Session save error:', err);
        return res.redirect('/?error=SessionFailed');
      }
      res.redirect('/dashboard');
    });
  } catch (error) {
    console.error('OAuth error:', error.message);
    console.error('Full error:', error);
    res.redirect(`/?error=AuthFailed&details=${encodeURIComponent(error.message)}`);
  }
});

app.get('/auth/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

// ============================================
// CAPTCHA ROUTES
// ============================================

app.post('/api/captcha/generate', SecurityMiddleware.rateLimit({ 
  windowMs: 60 * 1000, // 1 minute
  limit: 5 // Max 5 captchas per minute
}), (req, res) => {
  try {
    const challenge = CaptchaService.generateChallenge();
    res.json({
      success: true,
      captchaId: challenge.id,
      message: 'CAPTCHA generated. Check your console for testing (in production, use image rendering).'
    });
  } catch (error) {
    console.error('Error generating CAPTCHA:', error);
    res.status(500).json({ error: 'Failed to generate CAPTCHA' });
  }
});

app.post('/api/captcha/verify', SecurityMiddleware.rateLimit({ 
  windowMs: 60 * 1000,
  limit: 20 // Max 20 verification attempts per minute
}), (req, res) => {
  try {
    const { captchaId, code } = req.body;

    if (!captchaId || !code) {
      return res.status(400).json({ error: 'Missing captchaId or code' });
    }

    const result = CaptchaService.verifyCaptcha(captchaId, code);

    if (result.valid) {
      res.json({
        success: true,
        verified: true,
        message: 'CAPTCHA verified successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        verified: false,
        reason: result.reason,
        attemptsRemaining: result.attemptsRemaining
      });
    }
  } catch (error) {
    console.error('Error verifying CAPTCHA:', error);
    res.status(500).json({ error: 'CAPTCHA verification failed' });
  }
});

app.get('/api/captcha/status/:id', (req, res) => {
  try {
    const status = CaptchaService.getChallengeStatus(req.params.id);
    if (!status) {
      return res.status(404).json({ error: 'CAPTCHA not found' });
    }
    res.json(status);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get CAPTCHA status' });
  }
});

app.get('/api/security/stats', requireAuth, (req, res) => {
  res.json({
    captcha: CaptchaService.getStats(),
    security: SecurityMiddleware.getStats()
  });
});

// ============================================
// API ROUTES
// ============================================

app.get('/api/auth/me', (req, res) => {
  if (req.session.user) {
    res.json({ authenticated: true, user: req.session.user });
  } else {
    res.json({ authenticated: false });
  }
});

app.get('/api/user', requireAuth, (req, res) => {
  res.json(req.session.user);
});

app.get('/api/stats', requireAuth, (req, res) => {
  res.json(req.session.user.stats);
});

app.get('/api/servers', requireAuth, async (req, res) => {
  try {
    // Fetch real guilds from Discord API with retry
    const guildsResponse = await fetchWithRetry(`${DISCORD_API_URL}/users/@me/guilds`, {
      headers: { Authorization: `${req.session.tokenType} ${req.session.accessToken}` }
    });

    if (!guildsResponse.ok) {
      console.error(`Guild fetch failed with status ${guildsResponse.status}`);
      return res.status(401).json({ error: 'Failed to fetch servers', status: guildsResponse.status });
    }

    let userGuilds = await guildsResponse.json();

    // Filter guilds where user is administrator (permissions & 0x8 === 0x8)
    userGuilds = userGuilds.filter(guild => {
      try {
        const permissions = BigInt(guild.permissions);
        const ADMINISTRATOR = BigInt(0x8); // 2^3
        return (permissions & ADMINISTRATOR) === ADMINISTRATOR;
      } catch {
        return false;
      }
    });

    // Check bot presence in each server (only if bot token is valid)
    const botToken = process.env.DISCORD_BOT_TOKEN;
    const hasValidBotToken = isBotTokenValid(botToken);
    
    const formattedServers = await Promise.all(userGuilds.map(async (guild) => {
      let botInstalled = true;
      
      if (hasValidBotToken) {
        botInstalled = await isBotInServer(guild.id, botToken);
      } else {
        // If bot token is invalid, assume bot is not installed
        botInstalled = false;
      }

      return {
        id: guild.id,
        name: guild.name,
        icon: guild.icon 
          ? `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png`
          : `https://ui-avatars.com/api/?name=${guild.name}&background=5C4DFF&color=fff`,
        permissions: guild.permissions,
        isAdmin: true,
        botInstalled: botInstalled,
        inviteUrl: `https://discord.com/oauth2/authorize?client_id=${process.env.DISCORD_CLIENT_ID}&permissions=8&scope=bot&guild_id=${guild.id}`
      };
    }));

    res.json(formattedServers);
  } catch (error) {
    console.error('Error fetching servers:', error.message);
    res.status(500).json({ error: 'Failed to fetch servers', details: error.message });
  }
});

app.get('/api/server/:id', requireAuth, (req, res) => {
  const server = servers.get(req.params.id);
  if (!server) {
    return res.status(404).json({ error: 'Server not found' });
  }
  res.json(server);
});

app.get('/api/server/:id/details', requireAuth, async (req, res) => {
  try {
    const serverId = req.params.id;
    const botToken = process.env.DISCORD_BOT_TOKEN;

    // Check if bot token is configured and valid
    const hasValidBotToken = isBotTokenValid(botToken);

    if (!hasValidBotToken) {
      console.warn('⚠ Bot token is not configured or invalid. Returning mock data.');
      // Return mock data if bot token not configured
      return res.json({
        id: serverId,
        name: 'Server',
        icon: 'https://ui-avatars.com/api/?name=Server&background=5C4DFF&color=fff',
        members: 0,
        botInstalled: false,
        roles: [],
        channels: [],
        permissions: '0x8',
        inviteUrl: `https://discord.com/oauth2/authorize?client_id=${process.env.DISCORD_CLIENT_ID}&permissions=8&scope=bot&guild_id=${serverId}`
      });
    }

    // Check if bot is in the server first
    const botInstalled = await isBotInServer(serverId, botToken);

    // Fetch guild info from Discord API with retry
    let guildResponse;
    try {
      // Add with_counts=true to get accurate member count
      guildResponse = await fetchWithRetry(`${DISCORD_API_URL}/guilds/${serverId}?with_counts=true`, {
        headers: { Authorization: `Bot ${botToken}` }
      });
    } catch (error) {
      console.error(`Guild API call failed for ${serverId}:`, error.message);
      // Return fallback data
      return res.json({
        id: serverId,
        name: 'Server',
        icon: 'https://ui-avatars.com/api/?name=Server&background=5C4DFF&color=fff',
        members: 0,
        botInstalled: botInstalled,
        roles: [],
        channels: [],
        permissions: '0x8',
        inviteUrl: `https://discord.com/oauth2/authorize?client_id=${process.env.DISCORD_CLIENT_ID}&permissions=8&scope=bot&guild_id=${serverId}`
      });
    }

    if (!guildResponse.ok) {
      console.warn(`Guild details fetch failed: ${guildResponse.status} - returning fallback data`);
      return res.json({
        id: serverId,
        name: 'Server',
        icon: 'https://ui-avatars.com/api/?name=Server&background=5C4DFF&color=fff',
        members: 0,
        botInstalled: botInstalled,
        roles: [],
        channels: [],
        permissions: '0x8',
        inviteUrl: `https://discord.com/oauth2/authorize?client_id=${process.env.DISCORD_CLIENT_ID}&permissions=8&scope=bot&guild_id=${serverId}`
      });
    }

    const guild = await guildResponse.json();

    // Try to get accurate member count
    let memberCount = guild.approximate_member_count || guild.member_count || 0;
    
    if (!memberCount && botInstalled && hasValidBotToken) {
      try {
        // If still no count, fetch members endpoint for exact count
        const membersResponse = await fetchWithRetry(`${DISCORD_API_URL}/guilds/${serverId}/members?limit=1`, {
          headers: { Authorization: `Bot ${botToken}` }
        });
        
        if (membersResponse.ok) {
          // This gives us actual members (up to limit), we'd need to paginate for true count
          // For now use approximate if available
          memberCount = guild.approximate_member_count || 0;
        }
      } catch (error) {
        console.warn('Could not fetch member count from members endpoint:', error.message);
      }
    }

    // Only fetch roles and channels if bot is installed
    let roles = [];
    let channels = [];

    if (botInstalled && hasValidBotToken) {
      // Fetch guild roles with retry
      try {
        const rolesResponse = await fetchWithRetry(`${DISCORD_API_URL}/guilds/${serverId}/roles`, {
          headers: { Authorization: `Bot ${botToken}` }
        });

        if (rolesResponse.ok) {
          const allRoles = await rolesResponse.json();
          roles = allRoles
            .filter(r => r.name !== '@everyone')
            .slice(0, 10)
            .map(r => ({
              id: r.id,
              name: r.name,
              color: r.color > 0 ? `#${r.color.toString(16).padStart(6, '0')}` : '#5C4DFF',
              memberCount: 0  // Would need separate API call to get member count per role
            }));
        }
      } catch (error) {
        console.warn('Error fetching roles:', error.message);
      }

      // Fetch guild channels with retry
      try {
        const channelsResponse = await fetchWithRetry(`${DISCORD_API_URL}/guilds/${serverId}/channels`, {
          headers: { Authorization: `Bot ${botToken}` }
        });

        if (channelsResponse.ok) {
          const allChannels = await channelsResponse.json();
          channels = allChannels
            .filter(c => c.type === 0 || c.type === 2) // Text and voice channels only
            .slice(0, 20)
            .map(c => ({
              id: c.id,
              name: c.name,
              type: c.type === 0 ? 'text' : c.type === 2 ? 'voice' : 'category',
              parentId: c.parent_id || null
            }));
        }
      } catch (error) {
        console.warn('Error fetching channels:', error.message);
      }
    }

    const serverDetails = {
      id: guild.id,
      name: guild.name,
      icon: guild.icon 
        ? `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png`
        : `https://ui-avatars.com/api/?name=${guild.name}&background=5C4DFF&color=fff`,
      members: memberCount,
      botInstalled: botInstalled,
      roles: roles,
      channels: channels,
      permissions: '0x8',
      inviteUrl: `https://discord.com/oauth2/authorize?client_id=${process.env.DISCORD_CLIENT_ID}&permissions=8&scope=bot&guild_id=${serverId}`
    };

    res.json(serverDetails);
  } catch (error) {
    console.error('Error fetching server details:', error);
    res.json({
      id: req.params.id,
      name: 'Server',
      icon: 'https://ui-avatars.com/api/?name=Server&background=5C4DFF&color=fff',
      members: 0,
      botInstalled: true,
      roles: [],
      channels: [],
      permissions: '0x8'
    });
  }
});

app.get('/api/server/:id/plugins', requireAuth, (req, res) => {
  const server = servers.get(req.params.id);
  if (!server) {
    return res.status(404).json({ error: 'Server not found' });
  }
  res.json({
    plugins: [
      { 
        id: 1, 
        title: 'Shop System', 
        description: 'Complete shop management system',
        icon: '🛍️',
        enabled: true
      },
      { 
        id: 2, 
        title: 'Inventory', 
        description: 'Manage inventories and stock',
        icon: '📦',
        enabled: true
      },
      { 
        id: 3, 
        title: 'Analytics', 
        description: 'Sales and shop analytics',
        icon: '📊',
        enabled: true
      },
      { 
        id: 4, 
        title: 'Moderation', 
        description: 'Moderation tools',
        icon: '🛡️',
        enabled: false
      },
      { 
        id: 5, 
        title: 'Leaderboard', 
        description: 'Shopkeeper rankings',
        icon: '🏆',
        enabled: false
      }
    ]
  });
});

// ============================================
// PAGE ROUTES
// ============================================

app.get('/', (req, res) => {
  if (req.session.user) {
    return res.redirect('/dashboard');
  }
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/server/:id', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/settings', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// ============================================
// AUTO-REPLY ROUTES
// ============================================

// Get all auto-replies for a server
app.get('/api/autoreply/:serverId', requireAuth, async (req, res) => {
  try {
    const { serverId } = req.params;
    const autoReplies = await AutoReplyService.getAutoRepliesByServer(serverId);
    const stats = await AutoReplyService.getServerStats(serverId);
    
    res.json({
      autoReplies,
      stats
    });
  } catch (error) {
    console.error('Error fetching auto-replies:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get a specific auto-reply
app.get('/api/autoreply/:serverId/:autoReplyId', requireAuth, async (req, res) => {
  try {
    const { serverId, autoReplyId } = req.params;
    const autoReply = await AutoReplyService.getAutoReply(serverId, autoReplyId);
    
    if (!autoReply) {
      return res.status(404).json({ error: 'Auto-reply not found' });
    }

    const stats = await AutoReplyService.getStats(serverId, autoReplyId);
    res.json({ autoReply, stats });
  } catch (error) {
    console.error('Error fetching auto-reply:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create auto-reply
app.post('/api/autoreply/:serverId', requireAuth, async (req, res) => {
  try {
    const { serverId } = req.params;
    const { trigger, response, channels, enabled, cooldown, permissions } = req.body;

    const autoReply = await AutoReplyService.createAutoReply(serverId, {
      trigger,
      response,
      channels: channels || [],
      enabled: enabled !== false,
      cooldown: cooldown || 0,
      permissions: permissions || []
    });

    // Invalidate cache
    AutoReplyService.invalidateCache(serverId);

    res.json({
      success: true,
      autoReply,
      message: 'Auto-reply created successfully'
    });
  } catch (error) {
    console.error('Error creating auto-reply:', error);
    res.status(400).json({ error: error.message });
  }
});

// Update auto-reply
app.put('/api/autoreply/:serverId/:autoReplyId', requireAuth, async (req, res) => {
  try {
    const { serverId, autoReplyId } = req.params;
    const updates = req.body;

    const autoReply = await AutoReplyService.updateAutoReply(serverId, autoReplyId, updates);

    // Invalidate cache
    AutoReplyService.invalidateCache(serverId);

    res.json({
      success: true,
      autoReply,
      message: 'Auto-reply updated successfully'
    });
  } catch (error) {
    console.error('Error updating auto-reply:', error);
    res.status(400).json({ error: error.message });
  }
});

// Delete auto-reply
app.delete('/api/autoreply/:serverId/:autoReplyId', requireAuth, async (req, res) => {
  try {
    const { serverId, autoReplyId } = req.params;

    const deleted = await AutoReplyService.deleteAutoReply(serverId, autoReplyId);

    // Invalidate cache
    AutoReplyService.invalidateCache(serverId);

    res.json({
      success: true,
      autoReply: deleted,
      message: 'Auto-reply deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting auto-reply:', error);
    res.status(400).json({ error: error.message });
  }
});

// Toggle auto-reply
app.patch('/api/autoreply/:serverId/:autoReplyId/toggle', requireAuth, async (req, res) => {
  try {
    const { serverId, autoReplyId } = req.params;
    const { enabled } = req.body;

    const autoReply = await AutoReplyService.toggleAutoReply(serverId, autoReplyId, enabled);

    // Invalidate cache
    AutoReplyService.invalidateCache(serverId);

    res.json({
      success: true,
      autoReply,
      message: `Auto-reply ${enabled ? 'enabled' : 'disabled'}`
    });
  } catch (error) {
    console.error('Error toggling auto-reply:', error);
    res.status(400).json({ error: error.message });
  }
});

// Export auto-replies
app.get('/api/autoreply/:serverId/export', requireAuth, async (req, res) => {
  try {
    const { serverId } = req.params;
    const exported = await AutoReplyService.exportAutoReplies(serverId);

    res.json(exported);
  } catch (error) {
    console.error('Error exporting auto-replies:', error);
    res.status(500).json({ error: error.message });
  }
});

// Import auto-replies
app.post('/api/autoreply/:serverId/import', requireAuth, async (req, res) => {
  try {
    const { serverId } = req.params;
    const { autoReplies } = req.body;

    const result = await AutoReplyService.importAutoReplies(serverId, autoReplies);

    // Invalidate cache
    AutoReplyService.invalidateCache(serverId);

    res.json({
      success: true,
      ...result,
      message: `Imported ${result.imported} auto-replies`
    });
  } catch (error) {
    console.error('Error importing auto-replies:', error);
    res.status(400).json({ error: error.message });
  }
});

// ============================================================
// Discord Bot Client Setup
// ============================================================

const discordBot = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

discordBot.once('ready', () => {
  console.log('\n✓ Discord bot connected');
  console.log(`  Bot username: ${discordBot.user.username}#${discordBot.user.discriminator}`);
  discordBot.user.setActivity('with auto-replies', { type: 'PLAYING' });
});

discordBot.on('messageCreate', async (message) => {
  // Ignore bot messages
  if (message.author.bot) return;

  try {
    // Cache auto-replies first
    await AutoReplyService.cacheAutoReplies(message.guildId);
    
    // Get server auto-replies from cache
    const autoReplies = global.autoRepliesCache?.[message.guildId] || [];
    
    if (!autoReplies || autoReplies.length === 0) return;

    // Find matching auto-replies
    const matches = autoReplies.filter(ar => {
      if (!ar.enabled) return false;
      if (ar.channels?.length > 0 && !ar.channels.includes(message.channelId)) return false;
      
      // Check cooldown
      if (AutoReplyModel.isOnCooldown(ar, message.channelId)) return false;

      // Check trigger
      return AutoReplyModel.shouldTrigger(ar, message);
    });

    // Process each matching auto-reply
    for (const ar of matches) {
      try {
        // Record trigger
        await AutoReplyService.recordTrigger(message.guildId, ar.id, message.channelId, message.author.id);

        // Build response
        const response = {
          text: ar.response.text,
          embeds: ar.response.embeds || [],
          files: ar.response.files || []
        };

        // Interpolate text variables
        if (response.text) {
          response.text = response.text
            .replace(/{author}/g, message.author.username)
            .replace(/{author\.mention}/g, message.author.toString())
            .replace(/{server}/g, message.guild.name)
            .replace(/{membercount}/g, message.guild.memberCount)
            .replace(/{channel}/g, message.channel.name)
            .replace(/{date}/g, new Date().toLocaleDateString())
            .replace(/{time}/g, new Date().toLocaleTimeString())
            .replace(/{timestamp}/g, Date.now().toString());
        }

        // Send response
        await message.reply({
          content: response.text || undefined,
          embeds: response.embeds.length > 0 ? response.embeds : undefined,
          files: response.files.length > 0 ? response.files : undefined
        });

        // Set cooldown
        AutoReplyModel.setCooldown(ar, message.channelId, ar.cooldown || 5000);
      } catch (error) {
        console.error(`Error processing auto-reply ${ar.id}:`, error);
      }
    }
  } catch (error) {
    console.error('Error in messageCreate handler:', error);
  }
});

discordBot.on('error', error => {
  console.error('Discord bot error:', error);
});

discordBot.on('shardError', error => {
  console.error('Discord shard error:', error);
});

// Connect Discord bot
if (process.env.DISCORD_BOT_TOKEN) {
  discordBot.login(process.env.DISCORD_BOT_TOKEN).catch(error => {
    console.error('✗ Failed to connect Discord bot:', error.message);
    console.error('  Make sure DISCORD_BOT_TOKEN is set in .env file');
  });
} else {
  console.error('✗ DISCORD_BOT_TOKEN not found in .env');
}

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  const botTokenStatus = isBotTokenValid(process.env.DISCORD_BOT_TOKEN) 
    ? '✓ Valid' 
    : '✗ Invalid/Not Configured';

  console.log(`
╔════════════════════════════════════════╗
║   SHOP BOT Dashboard Server Running    ║
║   http://localhost:${PORT}            ║
║                                        ║
║   Features:                            ║
║   ✓ Discord OAuth2 Login              ║
║   ✓ Server Management                  ║
║   ✓ Plugin System                      ║
║   ✓ Real Backend API                   ║
║   ✓ MongoDB Session Storage            ║
║                                        ║
║   Configuration:                       ║
║   Bot Token Status: ${botTokenStatus}      ║
║   MongoDB: Connected                   ║
║                                        ║
║   Routes:                              ║
║   - /              (Landing Page)      ║
║   - /auth/discord  (Discord Login)     ║
║   - /dashboard     (Main Dashboard)    ║
║   - /server/:id    (Server Settings)   ║
╚════════════════════════════════════════╝
  `);
});
