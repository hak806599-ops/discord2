/**
 * Auto-Reply Handler
 * Processes messages and triggers auto-replies
 */

import AutoReplyService from './service.js';
import AutoReplyModel from './model.js';

class AutoReplyHandler {
  /**
   * Process a message for auto-reply triggers
   */
  static async processMessage(message, botId, options = {}) {
    try {
      // Validate message safety
      const safetyCheck = AutoReplyService.validateMessageSafety(message, botId);
      if (!safetyCheck.safe) {
        console.log(`⊘ Message skipped: ${safetyCheck.reason}`);
        return null;
      }

      // Get user permissions (requires discord.js message object with guild/member)
      const userPermissions = this.getUserPermissions(message);

      // Find matching auto-replies
      const matches = AutoReplyService.findMatches(
        message.guildId,
        message,
        userPermissions
      );

      if (matches.length === 0) {
        return null;
      }

      // Use first match or random based on option
      const autoReply = options.randomMatch
        ? matches[Math.floor(Math.random() * matches.length)]
        : matches[0];

      // Record the trigger
      AutoReplyService.recordTrigger(
        message.guildId,
        autoReply.id,
        message.author.id,
        message.channelId
      );

      // Format and return response
      return this.buildResponse(autoReply, message);

    } catch (error) {
      console.error('Error processing auto-reply:', error);
      return null;
    }
  }

  /**
   * Extract user permissions from message
   */
  static getUserPermissions(message) {
    if (!message.member?.permissions) {
      return [];
    }

    const permissionStrings = [];
    const permissions = message.member.permissions;

    // Convert permission flags to strings
    if (permissions.has('ADMINISTRATOR')) permissionStrings.push('ADMINISTRATOR');
    if (permissions.has('MANAGE_GUILD')) permissionStrings.push('MANAGE_GUILD');
    if (permissions.has('MANAGE_MESSAGES')) permissionStrings.push('MANAGE_MESSAGES');
    if (permissions.has('MANAGE_CHANNELS')) permissionStrings.push('MANAGE_CHANNELS');
    if (permissions.has('MODERATE_MEMBERS')) permissionStrings.push('MODERATE_MEMBERS');

    return permissionStrings;
  }

  /**
   * Build response object for sending
   */
  static buildResponse(autoReply, sourceMessage) {
    const response = {
      autoReplyId: autoReply.id,
      timestamp: new Date(),
      sourceMessageId: sourceMessage.id,
      sourceChannelId: sourceMessage.channelId,
      sourceAuthorId: sourceMessage.author.id
    };

    // Add text if enabled
    if (autoReply.response.hasText && autoReply.response.text) {
      response.text = this.interpolateText(autoReply.response.text, sourceMessage);
    }

    // Add image if enabled
    if (autoReply.response.hasImage && autoReply.response.image) {
      response.image = autoReply.response.image;
    }

    // Add embeds if enabled
    if (autoReply.response.hasEmbeds && autoReply.response.embeds.length > 0) {
      response.embeds = autoReply.response.embeds
        .map(embed => AutoReplyModel.toDiscordEmbed(embed))
        .filter(embed => Object.keys(embed).length > 0);
    }

    return response;
  }

  /**
   * Interpolate variables in response text
   * Supports: {author}, {server}, {channel}, {date}, {time}
   */
  static interpolateText(text, sourceMessage) {
    let interpolated = text;

    // Author variables
    interpolated = interpolated.replace('{author}', sourceMessage.author.username);
    interpolated = interpolated.replace('{author.id}', sourceMessage.author.id);
    interpolated = interpolated.replace('{author.mention}', `<@${sourceMessage.author.id}>`);

    // Server variables
    if (sourceMessage.guild) {
      interpolated = interpolated.replace('{server}', sourceMessage.guild.name);
      interpolated = interpolated.replace('{server.id}', sourceMessage.guild.id);
      interpolated = interpolated.replace('{membercount}', sourceMessage.guild.memberCount || '?');
    }

    // Channel variables
    interpolated = interpolated.replace('{channel}', sourceMessage.channel.name || 'unknown');
    interpolated = interpolated.replace('{channel.id}', sourceMessage.channelId);

    // Time variables
    const now = new Date();
    interpolated = interpolated.replace('{date}', now.toLocaleDateString());
    interpolated = interpolated.replace('{time}', now.toLocaleTimeString());
    interpolated = interpolated.replace('{timestamp}', now.getTime());

    return interpolated;
  }

  /**
   * Send auto-reply response to channel
   */
  static async sendResponse(channel, response, options = {}) {
    try {
      const sendOptions = {};

      // Add text content
      if (response.text) {
        sendOptions.content = response.text;
      }

      // Add embeds
      if (response.embeds && response.embeds.length > 0) {
        sendOptions.embeds = response.embeds.slice(0, 10); // Discord limit: 10 embeds max
      }

      // Add image as file if provided
      if (response.image && !sendOptions.embeds?.some(e => e.image?.url === response.image)) {
        sendOptions.files = [response.image];
      }

      // Add reply to original message if option enabled
      if (options.replyToSource && response.sourceMessageId) {
        sendOptions.reply = {
          messageReference: response.sourceMessageId,
          failIfNotExists: false
        };
      }

      // Send with rate limit safety
      if (!sendOptions.content && !sendOptions.embeds && !sendOptions.files) {
        console.warn('⊘ Auto-reply has no content to send');
        return null;
      }

      const sent = await channel.send(sendOptions);
      console.log(`✓ Auto-reply sent in channel ${channel.id}`);
      return sent;

    } catch (error) {
      console.error('Error sending auto-reply:', error);
      return null;
    }
  }

  /**
   * Create auto-reply from command
   */
  static createFromCommand(serverId, commandArgs) {
    /**
     * Expected format:
     * trigger=[type]:[value]
     * response=[text | image | embed]
     * channels=[list or "global"]
     * cooldown=[ms]
     */

    const autoReplyData = {
      trigger: this.parseTrigger(commandArgs.trigger),
      response: this.parseResponse(commandArgs.response),
      channels: this.parseChannels(commandArgs.channels),
      cooldown: parseInt(commandArgs.cooldown) || 0,
      permissions: this.parsePermissions(commandArgs.permissions)
    };

    return AutoReplyService.createAutoReply(serverId, autoReplyData);
  }

  /**
   * Parse trigger string
   */
  static parseTrigger(triggerString) {
    // Format: "type:value" or just "value" (defaults to contains)
    if (!triggerString) {
      throw new Error('Trigger is required');
    }

    const parts = triggerString.split(':');
    const type = ['exact', 'contains', 'regex', 'custom'].includes(parts[0])
      ? parts[0]
      : 'contains';

    const value = type === triggerString ? triggerString : parts.slice(1).join(':');

    return {
      type,
      value,
      caseSensitive: false
    };
  }

  /**
   * Parse response string
   */
  static parseResponse(responseString) {
    // This would parse JSON or a special format
    // For now, simple text response
    return {
      text: responseString,
      hasText: true,
      hasImage: false,
      hasEmbeds: false
    };
  }

  /**
   * Parse channels list
   */
  static parseChannels(channelsString) {
    if (!channelsString || channelsString === 'global') {
      return [];
    }

    return channelsString.split(',').map(ch => ch.trim());
  }

  /**
   * Parse permissions list
   */
  static parsePermissions(permissionsString) {
    if (!permissionsString) {
      return [];
    }

    return permissionsString.split(',').map(p => p.trim().toUpperCase());
  }
}

export default AutoReplyHandler;
