/**
 * Auto-Reply Model
 * Defines the structure for auto-reply configurations
 */

export default class AutoReplyModel {
  /**
   * Create a new auto-reply
   */
  static createAutoReply({
    id = this.generateId(),
    serverId,
    trigger = {},
    response = {},
    channels = [],
    enabled = true,
    cooldown = 0,
    permissions = [],
    createdAt = new Date(),
    updatedAt = new Date(),
    stats = { triggered: 0, lastTriggered: null }
  } = {}) {
    return {
      id,
      serverId,
      trigger: {
        type: trigger.type || 'exact', // 'exact', 'contains', 'regex', 'custom'
        value: trigger.value || '',
        caseSensitive: trigger.caseSensitive !== false,
        ...trigger
      },
      response: {
        text: response.text || '',
        hasText: response.hasText !== false,
        hasImage: response.hasImage || false,
        image: response.image || null,
        embeds: response.embeds || [],
        hasEmbeds: response.hasEmbeds || false,
        ...response
      },
      channels: channels, // Empty array = global, or specific channel IDs
      enabled,
      cooldown, // milliseconds, 0 = no cooldown
      permissions: permissions || [], // Required permissions to trigger
      createdAt,
      updatedAt,
      stats
    };
  }

  /**
   * Generate unique ID for auto-reply
   */
  static generateId() {
    return `ar_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Validate auto-reply data
   */
  static validate(autoReply) {
    const errors = [];

    if (!autoReply.serverId) errors.push('serverId is required');
    if (!autoReply.trigger?.value) errors.push('trigger value is required');
    if (!autoReply.response?.text && !autoReply.response?.image && !autoReply.response?.embeds?.length) {
      errors.push('response must include text, image, or at least one embed');
    }

    // Validate trigger type
    const validTriggerTypes = ['exact', 'contains', 'regex', 'custom'];
    if (!validTriggerTypes.includes(autoReply.trigger?.type)) {
      errors.push(`trigger type must be one of: ${validTriggerTypes.join(', ')}`);
    }

    // Validate regex if regex type
    if (autoReply.trigger?.type === 'regex') {
      try {
        new RegExp(autoReply.trigger.value);
      } catch (e) {
        errors.push(`invalid regex pattern: ${e.message}`);
      }
    }

    // Validate embeds
    if (autoReply.response?.embeds && Array.isArray(autoReply.response.embeds)) {
      autoReply.response.embeds.forEach((embed, idx) => {
        if (!embed.title && !embed.description) {
          errors.push(`embed ${idx} must have title or description`);
        }
      });
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Create embed object with validation
   */
  static createEmbed({
    title = '',
    description = '',
    fields = [],
    color = '#5C4DFF',
    footer = null,
    thumbnail = null,
    image = null,
    url = null,
    author = null
  } = {}) {
    return {
      title,
      description,
      fields: fields.map(f => ({
        name: f.name || 'Field',
        value: f.value || '',
        inline: f.inline !== false
      })),
      color: this.normalizeColor(color),
      footer,
      thumbnail,
      image,
      url,
      author
    };
  }

  /**
   * Normalize color (hex or decimal)
   */
  static normalizeColor(color) {
    if (!color) return '#5C4DFF';
    if (typeof color === 'number') {
      return `#${color.toString(16).padStart(6, '0')}`;
    }
    if (typeof color === 'string') {
      if (color.startsWith('#')) return color;
      if (/^[0-9a-fA-F]{6}$/.test(color)) return `#${color}`;
    }
    return '#5C4DFF';
  }

  /**
   * Check if auto-reply should trigger for a message
   */
  static shouldTrigger(autoReply, message, userPermissions = []) {
    if (!autoReply.enabled) return false;

    // Check channel restrictions
    if (autoReply.channels.length > 0 && !autoReply.channels.includes(message.channelId)) {
      return false;
    }

    // Check permissions
    if (autoReply.permissions && autoReply.permissions.length > 0) {
      const hasPermission = autoReply.permissions.some(perm => userPermissions.includes(perm));
      if (!hasPermission) return false;
    }

    // Check trigger match
    const content = message.content || '';
    const triggerValue = autoReply.trigger.value;
    const caseSensitive = autoReply.trigger.caseSensitive;

    const checkContent = caseSensitive ? content : content.toLowerCase();
    const checkTrigger = caseSensitive ? triggerValue : triggerValue.toLowerCase();

    switch (autoReply.trigger.type) {
      case 'exact':
        return checkContent === checkTrigger;

      case 'contains':
        return checkContent.includes(checkTrigger);

      case 'regex':
        try {
          const regex = new RegExp(triggerValue, caseSensitive ? 'g' : 'gi');
          return regex.test(content);
        } catch {
          return false;
        }

      case 'custom':
        // Custom logic passed as function (for advanced use)
        return autoReply.trigger.customFunction?.(message) || false;

      default:
        return false;
    }
  }

  /**
   * Check if on cooldown
   */
  static isOnCooldown(autoReply, userIdOrChannelId) {
    if (!autoReply.cooldown || autoReply.cooldown === 0) return false;

    const cooldownKey = `ar_cd_${autoReply.id}_${userIdOrChannelId}`;
    const lastTrigger = global.autoReplyCooldowns?.[cooldownKey];

    if (!lastTrigger) return false;

    const timeSinceLastTrigger = Date.now() - lastTrigger;
    return timeSinceLastTrigger < autoReply.cooldown;
  }

  /**
   * Set cooldown
   */
  static setCooldown(autoReply, userIdOrChannelId) {
    if (!global.autoReplyCooldowns) {
      global.autoReplyCooldowns = {};
    }
    const cooldownKey = `ar_cd_${autoReply.id}_${userIdOrChannelId}`;
    global.autoReplyCooldowns[cooldownKey] = Date.now();
  }

  /**
   * Convert auto-reply to Discord embed format
   */
  static toDiscordEmbed(embedData) {
    if (!embedData) return null;

    const embed = {
      title: embedData.title || undefined,
      description: embedData.description || undefined,
      fields: embedData.fields && embedData.fields.length > 0 ? embedData.fields : undefined,
      color: this.hexToDecimal(embedData.color),
      footer: embedData.footer,
      thumbnail: embedData.thumbnail ? { url: embedData.thumbnail } : undefined,
      image: embedData.image ? { url: embedData.image } : undefined,
      url: embedData.url || undefined,
      author: embedData.author
    };

    // Remove undefined values
    Object.keys(embed).forEach(key => embed[key] === undefined && delete embed[key]);
    return embed;
  }

  /**
   * Convert hex color to decimal for Discord
   */
  static hexToDecimal(hex) {
    if (!hex) return 0x5C4DFF;
    const cleaned = hex.replace('#', '');
    return parseInt(cleaned, 16);
  }
}
