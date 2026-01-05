/**
 * Auto-Reply Service
 * Handles CRUD operations and business logic for auto-replies
 * MongoDB-backed storage for persistence
 */

import AutoReplyModel from './model.js';

class AutoReplyService {
  constructor() {
    this.db = null;
    this.collection = null;
    this.cooldowns = new Map(); // In-memory cooldowns only
  }

  /**
   * Initialize MongoDB connection
   */
  async init(mongoDb) {
    try {
      this.db = mongoDb;
      this.collection = this.db.collection('autoReplies');
      
      // Create indexes
      await this.collection.createIndex({ serverId: 1 });
      await this.collection.createIndex({ 'trigger.value': 1 });
      
      console.log('✓ Auto-reply MongoDB collection ready');
    } catch (error) {
      console.error('Failed to init AutoReplyService:', error);
      throw error;
    }
  }

  /**
   * Create a new auto-reply
   */
  async createAutoReply(serverId, autoReplyData) {
    const autoReply = AutoReplyModel.createAutoReply({
      serverId,
      ...autoReplyData
    });

    const validation = AutoReplyModel.validate(autoReply);
    if (!validation.isValid) {
      throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
    }

    await this.collection.insertOne(autoReply);
    console.log(`✓ Auto-reply created: ${autoReply.id}`);
    return autoReply;
  }

  /**
   * Get all auto-replies for a server
   */
  async getAutoRepliesByServer(serverId) {
    return await this.collection.find({ serverId }).toArray();
  }

  /**
   * Get a specific auto-reply (sync version for message handler)
   */
  getAutoRepliesByServerSync(serverId) {
    // Note: This is called from message handler, needs to be sync
    // Will be cached in memory
    return global.autoRepliesCache?.[serverId] || [];
  }

  /**
   * Get a specific auto-reply
   */
  async getAutoReply(serverId, autoReplyId) {
    return await this.collection.findOne({ serverId, id: autoReplyId });
  }

  /**
   * Update an auto-reply
   */
  async updateAutoReply(serverId, autoReplyId, updates) {
    const existing = await this.collection.findOne({ serverId, id: autoReplyId });

    if (!existing) {
      throw new Error(`Auto-reply not found: ${autoReplyId}`);
    }

    const updated = {
      ...existing,
      ...updates,
      id: existing.id,
      serverId: existing.serverId,
      createdAt: existing.createdAt,
      updatedAt: new Date()
    };

    const validation = AutoReplyModel.validate(updated);
    if (!validation.isValid) {
      throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
    }

    await this.collection.updateOne(
      { serverId, id: autoReplyId },
      { $set: updated }
    );

    return updated;
  }

  /**
   * Delete an auto-reply
   */
  async deleteAutoReply(serverId, autoReplyId) {
    const result = await this.collection.deleteOne({ serverId, id: autoReplyId });
    if (result.deletedCount === 0) {
      throw new Error(`Auto-reply not found: ${autoReplyId}`);
    }
    return { id: autoReplyId, deleted: true };
  }

  /**
   * Toggle auto-reply enabled status
   */
  async toggleAutoReply(serverId, autoReplyId, enabled) {
    return await this.updateAutoReply(serverId, autoReplyId, { enabled });
  }

  /**
   * Find matching auto-replies for a message
   */
  async findMatches(serverId, message, userPermissions = []) {
    const autoReplies = await this.getAutoRepliesByServer(serverId);
    
    return autoReplies.filter(ar => {
      if (!ar.enabled) return false;
      if (ar.channels?.length > 0 && !ar.channels.includes(message.channelId)) return false;
      if (ar.permissions?.length > 0) {
        if (!userPermissions.some(p => ar.permissions.includes(p))) return false;
      }
      if (AutoReplyModel.isOnCooldown(ar, message.channelId)) return false;
      return AutoReplyModel.shouldTrigger(ar, message);
    });
  }

  /**
   * Record a trigger event
   */
  async recordTrigger(serverId, autoReplyId, channelId, userId) {
    await this.collection.updateOne(
      { serverId, id: autoReplyId },
      {
        $set: {
          'stats.lastTriggered': new Date(),
          'stats.lastTriggeredBy': userId,
          'stats.lastTriggeredIn': channelId
        },
        $inc: { 'stats.triggered': 1 }
      }
    );
  }

  /**
   * Get statistics for an auto-reply
   */
  async getStats(serverId, autoReplyId) {
    const ar = await this.getAutoReply(serverId, autoReplyId);
    return ar?.stats || { triggered: 0, lastTriggered: null };
  }

  /**
   * Get server-wide statistics
   */
  async getServerStats(serverId) {
    const autoReplies = await this.getAutoRepliesByServer(serverId);
    const totalTriggers = autoReplies.reduce((sum, ar) => sum + (ar.stats?.triggered || 0), 0);
    
    return {
      totalAutoReplies: autoReplies.length,
      totalTriggers,
      enabledCount: autoReplies.filter(ar => ar.enabled).length,
      replies: autoReplies.map(ar => ({
        id: ar.id,
        trigger: ar.trigger.value,
        enabled: ar.enabled,
        triggered: ar.stats?.triggered || 0
      }))
    };
  }

  /**
   * Export auto-replies for backup
   */
  async exportAutoReplies(serverId) {
    const autoReplies = await this.getAutoRepliesByServer(serverId);
    return {
      serverId,
      exportedAt: new Date(),
      count: autoReplies.length,
      autoReplies
    };
  }

  /**
   * Import auto-replies from backup
   */
  async importAutoReplies(serverId, autoReplies) {
    const results = { imported: 0, errors: [] };

    for (const ar of autoReplies) {
      try {
        const validation = AutoReplyModel.validate(ar);
        if (!validation.isValid) {
          results.errors.push(`${ar.id}: ${validation.errors.join(', ')}`);
          continue;
        }

        await this.collection.updateOne(
          { serverId, id: ar.id },
          { $set: { ...ar, serverId } },
          { upsert: true }
        );
        results.imported++;
      } catch (error) {
        results.errors.push(`${ar.id}: ${error.message}`);
      }
    }

    return results;
  }

  /**
   * Validate message safety
   */
  validateMessageSafety(message, botId) {
    // Self-message check
    if (message.author.id === botId) {
      return { safe: false, reason: 'Self message' };
    }

    // Empty content check
    if (!message.content || message.content.trim().length === 0) {
      return { safe: false, reason: 'Empty message' };
    }

    // Mention spam check
    const mentions = message.mentions.size;
    if (mentions > 10) {
      return { safe: false, reason: 'Too many mentions' };
    }

    return { safe: true };
  }

  /**
   * Cache auto-replies in memory for fast access
   */
  async cacheAutoReplies(serverId) {
    const autoReplies = await this.getAutoRepliesByServer(serverId);
    if (!global.autoRepliesCache) {
      global.autoRepliesCache = {};
    }
    global.autoRepliesCache[serverId] = autoReplies;
  }

  /**
   * Invalidate cache
   */
  invalidateCache(serverId) {
    if (global.autoRepliesCache) {
      delete global.autoRepliesCache[serverId];
    }
  }

  /**
   * Invalidate all caches
   */
  invalidateAllCaches() {
    global.autoRepliesCache = {};
  }
}

// Export singleton instance
export default new AutoReplyService();
