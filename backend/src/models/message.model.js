import { query } from '../config/database.js';

/**
 * Message Model
 */
class Message {
    /**
     * Create a new message
     */
    static async create(conversationId, senderId, content) {
        const result = await query(
            `INSERT INTO messages (conversation_id, sender_id, content) 
       VALUES ($1, $2, $3) 
       RETURNING *`,
            [conversationId, senderId, content]
        );
        return result.rows[0];
    }

    /**
     * Find messages by conversation
     */
    static async findByConversation(conversationId, limit = 50, offset = 0) {
        const result = await query(
            `SELECT m.*, p.name as sender_name, p.avatar_url as sender_avatar
       FROM messages m
       JOIN profiles p ON m.sender_id = p.id
       WHERE m.conversation_id = $1
       ORDER BY m.created_at DESC
       LIMIT $2 OFFSET $3`,
            [conversationId, limit, offset]
        );
        return result.rows.reverse(); // Return in ascending order
    }

    /**
     * Mark message as read
     */
    static async markAsRead(messageId) {
        const result = await query(
            'UPDATE messages SET is_read = true WHERE id = $1 RETURNING *',
            [messageId]
        );
        return result.rows[0];
    }

    /**
     * Mark all messages in conversation as read
     */
    static async markConversationAsRead(conversationId, userId) {
        const result = await query(
            `UPDATE messages 
       SET is_read = true 
       WHERE conversation_id = $1 
       AND sender_id != $2 
       AND is_read = false 
       RETURNING *`,
            [conversationId, userId]
        );
        return result.rows;
    }

    /**
     * Get unread message count for user
     */
    static async getUnreadCount(userId) {
        const result = await query(
            `SELECT COUNT(*) as count
       FROM messages m
       JOIN conversations c ON m.conversation_id = c.id
       WHERE (c.user1_id = $1 OR c.user2_id = $1)
       AND m.sender_id != $1
       AND m.is_read = false`,
            [userId]
        );
        return parseInt(result.rows[0].count);
    }
}

export default Message;
