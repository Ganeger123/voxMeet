import { query } from '../config/database.js';
import crypto from 'crypto';

/**
 * Server Model
 */
class Server {
    /**
     * Create a new server
     */
    static async create(data) {
        const { name, description, owner_id, icon_url } = data;
        const invite_code = crypto.randomBytes(8).toString('hex').toUpperCase();
        
        const result = await query(
            `INSERT INTO servers (name, description, owner_id, icon_url, invite_code, public)
             VALUES ($1, $2, $3, $4, $5, true)
             RETURNING *`,
            [name, description || '', owner_id, icon_url || null, invite_code]
        );
        
        // Add owner as admin member
        if (result.rows[0]) {
            const adminRole = await query('SELECT id FROM roles WHERE name = $1', ['admin']);
            if (adminRole.rows[0]) {
                await query(
                    `INSERT INTO server_members (server_id, user_id, role_id)
                     VALUES ($1, $2, $3)`,
                    [result.rows[0].id, owner_id, adminRole.rows[0].id]
                );
            }
        }
        
        return result.rows[0];
    }

    /**
     * Find server by ID
     */
    static async findById(id) {
        const result = await query(
            `SELECT s.*, 
                    COUNT(sm.id) as member_count,
                    COUNT(c.id) as channel_count
             FROM servers s
             LEFT JOIN server_members sm ON s.id = sm.server_id
             LEFT JOIN channels c ON s.id = c.server_id
             WHERE s.id = $1
             GROUP BY s.id`,
            [id]
        );
        return result.rows[0];
    }

    /**
     * Find server by invite code
     */
    static async findByInviteCode(invite_code) {
        const result = await query(
            `SELECT s.*, 
                    COUNT(sm.id) as member_count
             FROM servers s
             LEFT JOIN server_members sm ON s.id = sm.server_id
             WHERE s.invite_code = $1
             GROUP BY s.id`,
            [invite_code]
        );
        return result.rows[0];
    }

    /**
     * Get all servers for a user
     */
    static async findUserServers(user_id) {
        const result = await query(
            `SELECT s.*, 
                    COUNT(sm.id) as member_count,
                    COUNT(c.id) as channel_count
             FROM servers s
             JOIN server_members sm ON s.id = sm.server_id
             LEFT JOIN channels c ON s.id = c.server_id
             WHERE sm.user_id = $1
             GROUP BY s.id
             ORDER BY s.created_at DESC`,
            [user_id]
        );
        return result.rows;
    }

    /**
     * Update server
     */
    static async update(id, data) {
        const { name, description, icon_url } = data;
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
        if (icon_url !== undefined) {
            updates.push(`icon_url = $${paramCount++}`);
            values.push(icon_url);
        }

        if (updates.length === 0) return null;

        updates.push(`updated_at = NOW()`);
        values.push(id);

        const result = await query(
            `UPDATE servers SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
            values
        );
        return result.rows[0];
    }

    /**
     * Delete server
     */
    static async delete(id) {
        const result = await query(
            'DELETE FROM servers WHERE id = $1 RETURNING id',
            [id]
        );
        return result.rows[0];
    }

    /**
     * Get server members
     */
    static async getMembers(server_id) {
        const result = await query(
            `SELECT p.id, p.name, p.avatar_url, r.name as role, sm.joined_at
             FROM server_members sm
             JOIN profiles p ON sm.user_id = p.id
             JOIN roles r ON sm.role_id = r.id
             WHERE sm.server_id = $1
             ORDER BY sm.joined_at ASC`,
            [server_id]
        );
        return result.rows;
    }

    /**
     * Check if user is member of server
     */
    static async isMember(server_id, user_id) {
        const result = await query(
            'SELECT id FROM server_members WHERE server_id = $1 AND user_id = $2',
            [server_id, user_id]
        );
        return result.rows.length > 0;
    }

    /**
     * Get user's role in server
     */
    static async getUserRole(server_id, user_id) {
        const result = await query(
            `SELECT r.* FROM server_members sm
             JOIN roles r ON sm.role_id = r.id
             WHERE sm.server_id = $1 AND sm.user_id = $2`,
            [server_id, user_id]
        );
        return result.rows[0];
    }
}

export default Server;
