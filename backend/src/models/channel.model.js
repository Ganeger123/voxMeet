import { query } from '../config/database.js';

/**
 * Channel Model
 */
class Channel {
    /**
     * Create a new channel
     */
    static async create(data) {
        const { server_id, name, description, type, is_private } = data;
        
        const result = await query(
            `INSERT INTO channels (server_id, name, description, type, is_private)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [server_id, name, description || '', type || 'text', is_private || false]
        );
        return result.rows[0];
    }

    /**
     * Find channel by ID
     */
    static async findById(id) {
        const result = await query(
            `SELECT c.*, 
                    COUNT(DISTINCT sm.user_id) as member_count,
                    COUNT(DISTINCT m.id) as message_count
             FROM channels c
             LEFT JOIN server_members sm ON c.server_id = sm.server_id
             LEFT JOIN session_messages m ON c.id = m.channel_id
             WHERE c.id = $1
             GROUP BY c.id`,
            [id]
        );
        return result.rows[0];
    }

    /**
     * Get all channels for a server
     */
    static async findByServerId(server_id) {
        const result = await query(
            `SELECT c.*, COUNT(DISTINCT m.id) as message_count
             FROM channels c
             LEFT JOIN session_messages m ON c.id = m.channel_id
             WHERE c.server_id = $1
             ORDER BY c.position ASC, c.name ASC`,
            [server_id]
        );
        return result.rows;
    }

    /**
     * Update channel
     */
    static async update(id, data) {
        const { name, description, type, is_private, position } = data;
        const updates = [];
        const values = [];
        let paramCount = 1;

        if (name !== undefined) {
            updates.push(`name = $${paramCount++}`);
            values.push(name);
        }
        if (description !== undefined) {
            updates.push(`description = $${paramCount++}`);
            values.push(description);
        }
        if (type !== undefined) {
            updates.push(`type = $${paramCount++}`);
            values.push(type);
        }
        if (is_private !== undefined) {
            updates.push(`is_private = $${paramCount++}`);
            values.push(is_private);
        }
        if (position !== undefined) {
            updates.push(`position = $${paramCount++}`);
            values.push(position);
        }

        if (updates.length === 0) return null;

        updates.push(`updated_at = NOW()`);
        values.push(id);

        const result = await query(
            `UPDATE channels SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
            values
        );
        return result.rows[0];
    }

    /**
     * Delete channel
     */
    static async delete(id) {
        const result = await query(
            'DELETE FROM channels WHERE id = $1 RETURNING id',
            [id]
        );
        return result.rows[0];
    }

    /**
     * Get channel messages with pagination
     */
    static async getMessages(channel_id, limit = 50, offset = 0) {
        const result = await query(
            `SELECT m.id, m.content, m.sender_id, m.created_at, m.edited_at,
                    p.name as sender_name, p.avatar_url as sender_avatar,
                    (SELECT COUNT(*) FROM message_reactions WHERE message_id = m.id) as reaction_count
             FROM session_messages m
             JOIN profiles p ON m.sender_id = p.id
             WHERE m.channel_id = $1
             ORDER BY m.created_at DESC
             LIMIT $2 OFFSET $3`,
            [channel_id, limit, offset]
        );
        return result.rows;
    }

    /**
     * Get channel members (for private channels)
     */
    static async getMembers(channel_id) {
        const result = await query(
            `SELECT p.id, p.name, p.avatar_url, r.name as role, cm.joined_at
             FROM channel_members cm
             JOIN profiles p ON cm.user_id = p.id
             JOIN roles r ON cm.role_id = r.id
             WHERE cm.channel_id = $1
             ORDER BY cm.joined_at ASC`,
            [channel_id]
        );
        return result.rows;
    }

    /**
     * Check if user can access channel
     */
    static async canAccessChannel(channel_id, user_id) {
        const channel = await this.findById(channel_id);
        
        if (!channel.is_private) {
            // Public channel - check if user is in server
            const isMember = await query(
                'SELECT id FROM server_members WHERE server_id = $1 AND user_id = $2',
                [channel.server_id, user_id]
            );
            return isMember.rows.length > 0;
        } else {
            // Private channel - check if user is in channel
            const isMember = await query(
                'SELECT id FROM channel_members WHERE channel_id = $1 AND user_id = $2',
                [channel_id, user_id]
            );
            return isMember.rows.length > 0;
        }
    }
}

export default Channel;
