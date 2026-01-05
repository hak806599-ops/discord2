/**
 * AUTO-REPLY SYSTEM - QUICK START GUIDE
 * Get up and running in 5 minutes
 */

// ============================================================
// 1. CREATE YOUR FIRST AUTO-REPLY
// ============================================================

import AutoReplyService from './src/autoReply/service.js';
import AutoReplyModel from './src/autoReply/model.js';

// Simple text response
const simpleReply = AutoReplyService.createAutoReply('YOUR_SERVER_ID', {
  trigger: {
    type: 'contains',
    value: 'hello'
  },
  response: {
    text: 'Hello! 👋',
    hasText: true
  }
});

console.log('Created:', simpleReply.id);

// ============================================================
// 2. ADD TO YOUR DISCORD BOT
// ============================================================

import AutoReplyHandler from './src/autoReply/handler.js';

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;

  // Check for auto-reply triggers
  const response = await AutoReplyHandler.processMessage(
    message,
    client.user.id
  );

  if (response) {
    // Send it!
    await AutoReplyHandler.sendResponse(message.channel, response);
  }
});

// ============================================================
// 3. MANAGE VIA API
// ============================================================

// Create
// POST /api/autoreply/serverId
// Body: { trigger: {...}, response: {...} }

// Get all
// GET /api/autoreply/serverId

// Update
// PUT /api/autoreply/serverId/autoReplyId
// Body: { ...updates... }

// Delete
// DELETE /api/autoreply/serverId/autoReplyId

// Enable/disable
// PATCH /api/autoreply/serverId/autoReplyId/toggle
// Body: { enabled: true/false }

// ============================================================
// 4. COMMON EXAMPLES
// ============================================================

// Welcome message
AutoReplyService.createAutoReply(serverId, {
  trigger: { type: 'exact', value: 'welcome' },
  response: {
    text: 'Welcome to {server}! We have {membercount} members.',
    hasText: true
  },
  cooldown: 10000
});

// Help with embed
AutoReplyService.createAutoReply(serverId, {
  trigger: { type: 'contains', value: 'help' },
  response: {
    text: 'Here\'s how to get help:',
    hasText: true,
    hasEmbeds: true,
    embeds: [
      AutoReplyModel.createEmbed({
        title: 'Help Center',
        description: 'Choose an option:',
        fields: [
          { name: '📖 Docs', value: 'Visit our docs' },
          { name: '💬 Support', value: 'Use #support' }
        ],
        color: '#5C4DFF'
      })
    ]
  }
});

// Admin command
AutoReplyService.createAutoReply(serverId, {
  trigger: { type: 'regex', value: '^admin' },
  response: { text: 'Admin command detected!', hasText: true },
  permissions: ['ADMINISTRATOR'],
  channels: ['admin-channel-id']
});

// Greetings (case-insensitive)
AutoReplyService.createAutoReply(serverId, {
  trigger: { type: 'regex', value: '^(hi|hello|hey)$', caseSensitive: false },
  response: {
    text: 'Hey {author}! 👋',
    hasText: true
  }
});

// ============================================================
// 5. BEST PRACTICES
// ============================================================

/*
 * ✓ DO
 * - Use specific triggers
 * - Set cooldowns (3-30 seconds)
 * - Test before deploying
 * - Monitor stats
 * - Use channel targeting for broad triggers
 * - Document your auto-replies
 * - Back up regularly
 * 
 * ✗ DON'T
 * - Use overly broad triggers (e.g., single letters)
 * - Set cooldown to 0 for popular triggers
 * - Create auto-replies that mention many users
 * - Use regex without testing first
 * - Forget to enable error handling
 * - Keep broken/unused auto-replies
 */

// ============================================================
// 6. DEBUGGING
// ============================================================

// Check if auto-reply would trigger
const wouldTrigger = AutoReplyModel.shouldTrigger(
  autoReply,
  messageObject,
  userPermissions
);

// Check cooldown status
const isCooldown = AutoReplyModel.isOnCooldown(autoReply, channelId);

// Get stats
const stats = AutoReplyService.getStats(serverId, autoReplyId);
console.log(`Triggered ${stats.triggered} times`);

// Get all for server
const all = AutoReplyService.getAutoRepliesByServer(serverId);
console.log(`Server has ${all.length} auto-replies`);

// ============================================================
// 7. ADVANCED FEATURES
// ============================================================

// Multiple embeds
const multiEmbed = AutoReplyService.createAutoReply(serverId, {
  trigger: { type: 'exact', value: 'stats' },
  response: {
    hasEmbeds: true,
    embeds: [
      AutoReplyModel.createEmbed({
        title: 'Statistics',
        fields: [{ name: 'Members', value: '{membercount}' }]
      }),
      AutoReplyModel.createEmbed({
        title: 'More Stats',
        description: 'Additional information'
      })
    ]
  }
});

// Text interpolation
const interpolated = AutoReplyService.createAutoReply(serverId, {
  trigger: { type: 'contains', value: 'info' },
  response: {
    text: `
      Author: {author}
      Server: {server}
      Channel: {channel}
      Time: {time}
    `,
    hasText: true
  }
});

// Channel-specific
const channelSpecific = AutoReplyService.createAutoReply(serverId, {
  trigger: { type: 'contains', value: 'announce' },
  response: { text: 'Announcement!', hasText: true },
  channels: ['announcement-channel-id'] // Only here
});

// Permission-restricted
const restricted = AutoReplyService.createAutoReply(serverId, {
  trigger: { type: 'exact', value: 'admin' },
  response: { text: 'Admin panel', hasText: true },
  permissions: ['ADMINISTRATOR'] // Admins only
});

// ============================================================
// 8. BACKUP & RESTORE
// ============================================================

// Export all auto-replies
const backup = AutoReplyService.exportAutoReplies(serverId);
fs.writeFileSync('backup.json', JSON.stringify(backup, null, 2));

// Restore from backup
const imported = AutoReplyService.importAutoReplies(
  serverId,
  backup.autoReplies
);
console.log(`Imported ${imported.imported} auto-replies`);

// ============================================================
// 9. TROUBLESHOOTING
// ============================================================

/*
 * Auto-reply not triggering?
 * 1. Check if enabled
 * 2. Check channel targeting
 * 3. Test trigger matching
 * 4. Check cooldown
 * 5. Verify permissions
 * 
 * Response not showing?
 * 1. Check embed validation
 * 2. Verify Discord permissions
 * 3. Check rate limits
 * 4. See console for errors
 * 
 * Issues with text?
 * 1. Check variable names
 * 2. Verify message has required props
 * 3. Test interpolation function
 * 4. Look for console warnings
 */

// ============================================================
// 10. NEXT STEPS
// ============================================================

/*
 * 1. Read src/autoReply/README.md for full documentation
 * 2. Check src/autoReply/DOCUMENTATION.md for examples
 * 3. Integrate with dashboard UI
 * 4. Add MongoDB storage (replace memory store)
 * 5. Implement admin commands for management
 * 6. Set up monitoring and alerts
 * 7. Create user documentation
 * 8. Test with real Discord server
 */

module.exports = {
  quickStart: true,
  documentation: 'See README.md',
  examples: 'See DOCUMENTATION.md'
};
