import { query } from '../config/database.js';

/**
 * Conversation Model
 */
class Conversation {
    /**
     * Find or create conversation between two users
     */
    static async findOrCreate(user1Id, user2Id) {
        // Ensure user1Id < user2Id for consistency
        const [smallerId, largerId] = [user1Id, user2Id].sort();

        // Try to find existing conversation
        let result = await query(
            `SELECT * FROM conversations 
       WHERE (user1_id = $1 AND user2_id = $2) 
       OR (user1_id = $2 AND user2_id = $1)`,
            [smallerId, largerId]
        );

        if (result.rows.length > 0) {
            return result.rows[0];
        }

        // Create new conversation
        result = await query(
            `INSERT INTO conversations (user1_id, user2_id) 
       VALUES ($1, $2) 
       RETURNING *`,
            [smallerId, largerId]
        );

        return result.rows[0];
    }

    /**
     * Find conversations for a user
     */
    static async findByUserId(userId) {
        const result = await query(
            `SELECT c.*, 
              CASE 
                WHEN c.user1_id = $1 THEN p2.name 
                ELSE p1.name 
              END as other_user_name,
              CASE 
                WHEN c.user1_id = $1 THEN c.user2_id 
                ELSE c.user1_id 
              END as other_user_id,
              CASE 
                WHEN c.user1_id = $1 THEN p2.avatar_url 
                ELSE p1.avatar_url 
              END as other_user_avatar,
              CASE 
                WHEN c.user1_id = $1 THEN p2.is_online 
                ELSE p1.is_online 
              END as other_user_online
       FROM conversations c
       JOIN profiles p1 ON c.user1_id = p1.id
       JOIN profiles p2 ON c.user2_id = p2.id
       WHERE c.user1_id = $1 OR c.user2_id = $1
       ORDER BY c.last_message_at DESC`,
            [userId]
        );
        return result.rows;
    }

    /**
     * Update last message timestamp
     */
    static async updateLastMessage(conversationId) {
        const result = await query(
            'UPDATE conversations SET last_message_at = NOW() WHERE id = $1 RETURNING *',
            [conversationId]
        );
        return result.rows[0];
    }

    /**
     * Find conversation by ID
     */
    static async findById(id) {
        const result = await query('SELECT * FROM conversations WHERE id = $1', [id]);
        return result.rows[0];
    }
}

export default Conversation;
