# Auto-Reply System - Complete Guide

## Overview

A production-ready, fully configurable auto-reply system for Discord bots with:
- ✅ Multiple trigger types (exact, contains, regex, custom)
- ✅ Flexible channel targeting (global or specific channels)
- ✅ Rich response formatting (text, images, embeds)
- ✅ Multiple embed support with full customization
- ✅ Permission-based execution
- ✅ Cooldown system to prevent spam
- ✅ Statistics tracking and monitoring
- ✅ Import/export functionality for backups
- ✅ REST API for dashboard management
- ✅ Safety features to prevent abuse and infinite loops

## System Components

### 1. Model (`src/autoReply/model.js`)
Defines the data structure and validation for auto-replies.

**Key Methods:**
- `createAutoReply()` - Create new auto-reply with defaults
- `validate()` - Validate auto-reply configuration
- `createEmbed()` - Create Discord embed objects
- `shouldTrigger()` - Check if auto-reply matches a message
- `isOnCooldown()` - Check cooldown status
- `toDiscordEmbed()` - Convert to Discord API format

### 2. Service (`src/autoReply/service.js`)
Business logic layer for managing auto-replies.

**Key Methods:**
- `createAutoReply()` - CRUD Create
- `getAutoRepliesByServer()` - CRUD Read (all)
- `getAutoReply()` - CRUD Read (specific)
- `updateAutoReply()` - CRUD Update
- `deleteAutoReply()` - CRUD Delete
- `toggleAutoReply()` - Enable/disable
- `findMatches()` - Find matching auto-replies for a message
- `recordTrigger()` - Track statistics
- `getStats()` - Get auto-reply statistics
- `exportAutoReplies()` - Backup as JSON
- `importAutoReplies()` - Restore from JSON
- `validateMessageSafety()` - Spam/abuse detection

### 3. Handler (`src/autoReply/handler.js`)
Processes messages and sends responses.

**Key Methods:**
- `processMessage()` - Main message handler
- `getUserPermissions()` - Extract user permissions
- `buildResponse()` - Construct response object
- `interpolateText()` - Replace variables in text
- `sendResponse()` - Send to Discord channel
- `createFromCommand()` - Parse command arguments

### 4. API Endpoints (`server.js`)
REST endpoints for dashboard integration.

```
GET    /api/autoreply/:serverId              - Get all auto-replies + stats
GET    /api/autoreply/:serverId/:autoReplyId - Get specific auto-reply
POST   /api/autoreply/:serverId              - Create auto-reply
PUT    /api/autoreply/:serverId/:autoReplyId - Update auto-reply
DELETE /api/autoreply/:serverId/:autoReplyId - Delete auto-reply
PATCH  /api/autoreply/:serverId/:autoReplyId/toggle - Enable/disable
GET    /api/autoreply/:serverId/export       - Backup all auto-replies
POST   /api/autoreply/:serverId/import       - Restore from backup
```

## Creating Auto-Replies

### Simple Text Response

```javascript
const autoReply = AutoReplyService.createAutoReply('serverId', {
  trigger: {
    type: 'contains',
    value: 'hello',
    caseSensitive: false
  },
  response: {
    text: 'Hello there! 👋',
    hasText: true,
    hasImage: false,
    hasEmbeds: false
  },
  channels: [],           // Global
  cooldown: 5000         // 5 seconds
});
```

### Response with Embed

```javascript
const autoReply = AutoReplyService.createAutoReply('serverId', {
  trigger: {
    type: 'exact',
    value: 'help'
  },
  response: {
    text: 'Here\'s how we can help:',
    hasText: true,
    hasEmbeds: true,
    embeds: [
      AutoReplyModel.createEmbed({
        title: 'Help Center',
        description: 'Choose an option:',
        fields: [
          { name: '📖 Documentation', value: 'https://docs.example.com' },
          { name: '💬 Support', value: 'Use #support channel' },
          { name: '🐛 Report Bug', value: 'https://bug.report.example.com' }
        ],
        color: '#5C4DFF',
        footer: { text: 'Bot Help System' }
      })
    ]
  },
  permissions: [] // Available to everyone
});
```

### Regex-Based Trigger

```javascript
const autoReply = AutoReplyService.createAutoReply('serverId', {
  trigger: {
    type: 'regex',
    value: '^(hi|hello|hey)\\s*$',
    caseSensitive: false
  },
  response: {
    text: 'Greetings! {author} said {trigger} in {channel}',
    hasText: true
  },
  channels: ['channelId1', 'channelId2'], // Specific channels only
  cooldown: 3000
});
```

### Multi-Embed Response

```javascript
const autoReply = AutoReplyService.createAutoReply('serverId', {
  trigger: {
    type: 'contains',
    value: 'stats'
  },
  response: {
    hasEmbeds: true,
    embeds: [
      AutoReplyModel.createEmbed({
        title: 'Server Statistics',
        description: 'Current stats:',
        fields: [
          { name: 'Members', value: '{membercount}' },
          { name: 'Channels', value: '42', inline: true },
          { name: 'Roles', value: '15', inline: true }
        ]
      }),
      AutoReplyModel.createEmbed({
        title: 'Activity',
        description: 'Last 24 hours',
        fields: [
          { name: 'Messages', value: '1,234' },
          { name: 'New Users', value: '12' }
        ]
      })
    ]
  }
});
```

## Text Interpolation

Available variables that are replaced in response text:

| Variable | Result |
|----------|--------|
| `{author}` | Username of message author |
| `{author.id}` | User ID |
| `{author.mention}` | Mention format `<@userid>` |
| `{server}` | Server name |
| `{server.id}` | Server ID |
| `{membercount}` | Total members in server |
| `{channel}` | Current channel name |
| `{channel.id}` | Channel ID |
| `{date}` | Current date |
| `{time}` | Current time |
| `{timestamp}` | Unix timestamp |

### Example

```
Message: "Hello bot"
Response text: "Hi {author}! Welcome to {server}! ({membercount} members)"
Output: "Hi John! Welcome to My Server! (150 members)"
```

## Trigger Types

### Exact Match
Message must exactly match the trigger value.

```javascript
trigger: { type: 'exact', value: 'hello' }
// Matches: "hello"
// Not: "hello world", "Hello", "hello!"
```

### Contains
Message must contain the trigger value.

```javascript
trigger: { type: 'contains', value: 'help' }
// Matches: "I need help", "Can you help?", "HELP"
// Not: "helpful" (substring only in word)
```

### Regex
Message matches a regular expression pattern.

```javascript
trigger: { type: 'regex', value: '^(hi|hello|hey)$' }
// Matches: "hi", "hello", "hey"
// Not: "hi there", "saying hello"
```

### Custom
Advanced: Use custom JavaScript function (must implement in model).

```javascript
trigger: {
  type: 'custom',
  customFunction: (message) => message.author.id === 'userId'
}
```

## Response Formats

### Text Only
```javascript
response: {
  text: 'Response text',
  hasText: true,
  hasImage: false,
  hasEmbeds: false
}
```

### Image Only
```javascript
response: {
  image: 'https://example.com/image.png',
  hasText: false,
  hasImage: true,
  hasEmbeds: false
}
```

### Text + Image
```javascript
response: {
  text: 'Check this:',
  image: 'https://example.com/image.png',
  hasText: true,
  hasImage: true,
  hasEmbeds: false
}
```

### Text + Embed
```javascript
response: {
  text: 'Information:',
  hasText: true,
  hasEmbeds: true,
  embeds: [{ title: 'Info', description: 'Details' }]
}
```

### Multiple Embeds
```javascript
response: {
  hasEmbeds: true,
  embeds: [
    { title: 'First' },
    { title: 'Second' },
    { title: 'Third' }
  ]
}
```

### Full Featured
```javascript
response: {
  text: 'Text here',
  image: 'image.png',
  hasText: true,
  hasImage: true,
  hasEmbeds: true,
  embeds: [...]
}
```

## Embed Customization

Create rich embeds with full control:

```javascript
AutoReplyModel.createEmbed({
  title: 'Embed Title',
  description: 'Main description text',
  fields: [
    { name: 'Field 1', value: 'Value 1', inline: true },
    { name: 'Field 2', value: 'Value 2', inline: true },
    { name: 'Field 3', value: 'Full width value', inline: false }
  ],
  color: '#5C4DFF',           // Hex or decimal
  footer: { text: 'Footer text' },
  thumbnail: 'https://example.com/thumb.png',
  image: 'https://example.com/image.png',
  url: 'https://example.com',
  author: {
    name: 'Author Name',
    icon_url: 'https://example.com/icon.png'
  }
})
```

## Channel Targeting

### Global (All Channels)
```javascript
channels: []  // Empty array = available everywhere
```

### Specific Channel
```javascript
channels: ['channelId123']
```

### Multiple Channels
```javascript
channels: ['channelId1', 'channelId2', 'channelId3']
```

## Permission Control

Require specific permissions to trigger auto-reply:

```javascript
// Available to everyone
permissions: []

// Admin only
permissions: ['ADMINISTRATOR']

// Mods or admins
permissions: ['ADMINISTRATOR', 'MANAGE_GUILD', 'MANAGE_MESSAGES']

// Specific roles (via Discord member roles)
permissions: ['MODERATE_MEMBERS']
```

## Cooldowns

Prevent spam with per-auto-reply cooldowns:

```javascript
cooldown: 5000  // 5 seconds between triggers (per channel)
cooldown: 0     // No cooldown
```

## Statistics & Monitoring

Track auto-reply usage:

```javascript
const stats = AutoReplyService.getStats(serverId, autoReplyId);
// Returns: { triggered: 42, lastTriggered: Date, lastTriggeredBy: userId }

const serverStats = AutoReplyService.getServerStats(serverId);
// Returns: { totalAutoReplies, totalTriggers, enabledCount, replies: [...] }
```

## Backup & Restore

Export and import for disaster recovery:

```javascript
// Backup
const backup = AutoReplyService.exportAutoReplies(serverId);
// Save to file: JSON.stringify(backup)

// Restore
const result = AutoReplyService.importAutoReplies(serverId, autoReplies);
// Returns: { imported: 5, errors: [], total: 5 }
```

## Safety Features

### Automatic Protections
1. **Self-message detection** - Never replies to own messages
2. **Empty message filtering** - Ignores blank messages
3. **Mention spam detection** - Rejects messages with >10 mentions
4. **Cooldown system** - Prevents rapid-fire triggers
5. **Permission checks** - Respects user permissions
6. **Rate limiting** - Respects Discord API limits

### Validation
All auto-replies are validated on create/update:
- Trigger value is required
- Response must have text, image, or embed
- Regex patterns are compiled and tested
- Embed titles require text content

## Integration with Discord Bot

```javascript
import AutoReplyHandler from './src/autoReply/handler.js';
import AutoReplyService from './src/autoReply/service.js';

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;

  // Process message for auto-replies
  const response = await AutoReplyHandler.processMessage(
    message,
    client.user.id,
    { randomMatch: false }
  );

  if (response) {
    // Send auto-reply
    await AutoReplyHandler.sendResponse(
      message.channel,
      response,
      { replyToSource: false }
    );
  }
});
```

## API Examples

### Create Auto-Reply via API

```bash
curl -X POST http://localhost:3000/api/autoreply/serverId \
  -H "Content-Type: application/json" \
  -d '{
    "trigger": { "type": "contains", "value": "help" },
    "response": { "text": "How can I help?", "hasText": true },
    "channels": [],
    "cooldown": 5000
  }'
```

### Get All Auto-Replies

```bash
curl http://localhost:3000/api/autoreply/serverId
```

### Update Auto-Reply

```bash
curl -X PUT http://localhost:3000/api/autoreply/serverId/autoReplyId \
  -H "Content-Type: application/json" \
  -d '{ "enabled": false }'
```

### Delete Auto-Reply

```bash
curl -X DELETE http://localhost:3000/api/autoreply/serverId/autoReplyId
```

### Export Backup

```bash
curl http://localhost:3000/api/autoreply/serverId/export > backup.json
```

### Import Backup

```bash
curl -X POST http://localhost:3000/api/autoreply/serverId/import \
  -H "Content-Type: application/json" \
  -d @backup.json
```

## Best Practices

1. **Use specific triggers** - Avoid overly broad patterns
2. **Set reasonable cooldowns** - 5-60 seconds typically
3. **Limit global responses** - Use channel targeting when possible
4. **Test before deployment** - Verify triggers and responses
5. **Monitor statistics** - Track false positives
6. **Document your auto-replies** - Note the purpose
7. **Backup regularly** - Export before major changes
8. **Use permissions** - Restrict sensitive responses
9. **Clean up unused** - Delete old/broken auto-replies
10. **Log triggers** - Monitor for abuse

## Extending the System

### Adding Custom Trigger Types

Modify `AutoReplyModel.shouldTrigger()`:

```javascript
case 'myCustomType':
  return autoReply.trigger.customLogic(message);
```

### Adding Response Types

Extend `AutoReplyService.formatResponse()`:

```javascript
if (autoReply.response.hasCustom) {
  response.custom = await buildCustomResponse(autoReply);
}
```

### Adding Embeds Features

Enhance `AutoReplyModel.createEmbed()`:

```javascript
// Add new properties
embed.timestamp = new Date();
embed.video = videoUrl;
```

## Troubleshooting

### Auto-reply not triggering?
- Check if enabled: `autoReply.enabled === true`
- Verify channel restriction: `autoReply.channels` includes current channel
- Check cooldown: Use `AutoReplyModel.isOnCooldown()`
- Test trigger: Run `AutoReplyModel.shouldTrigger()`

### Text not interpolating?
- Ensure variable name is correct (case-sensitive)
- Verify message object has required properties
- Check for typos in `{ }` format

### Embed not showing?
- Title or description required
- Max 10 embeds per message
- Fields must have both name and value
- Color must be valid hex or decimal

### Cooldown not working?
- Check cooldown is > 0 (0 = disabled)
- Verify `global.autoReplyCooldowns` is initialized
- Check channel ID is being used (not user ID)

## Contributing

To extend or modify the system:

1. Test changes in isolation
2. Update documentation
3. Add validation for new features
4. Include error handling
5. Follow existing code style

## License

Part of ShopBot Dashboard System

## Support

See `DOCUMENTATION.md` for comprehensive examples and reference.
