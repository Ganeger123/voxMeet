import { query } from '../config/database.js';
import crypto from 'crypto';

/**
 * Invite Model
 */
class Invite {
    /**
     * Create a new invite
     */
    static async create(data) {
        const { server_id, created_by_id, max_uses, expires_at } = data;
        const invite_code = crypto.randomBytes(6).toString('hex').toUpperCase();
        
        const result = await query(
            `INSERT INTO invites (server_id, created_by_id, invite_code, max_uses, expires_at)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [server_id, created_by_id, invite_code, max_uses || null, expires_at || null]
        );
        return result.rows[0];
    }

    /**
     * Find invite by code
     */
    static async findByCode(invite_code) {
        const result = await query(
            `SELECT i.*, s.name as server_name, s.icon_url as server_icon,
                    COUNT(sm.id) as current_members
             FROM invites i
             JOIN servers s ON i.server_id = s.id
             LEFT JOIN server_members sm ON s.id = sm.server_id
             WHERE i.invite_code = $1
             GROUP BY i.id, s.id`,
            [invite_code]
        );
        return result.rows[0];
    }

    /**
     * Get all invites for a server
     */
    static async findByServerId(server_id) {
        const result = await query(
            `SELECT i.*, p.name as created_by_name
             FROM invites i
             JOIN profiles p ON i.created_by_id = p.id
             WHERE i.server_id = $1
             ORDER BY i.created_at DESC`,
            [server_id]
        );
        return result.rows;
    }

    /**
     * Check if invite is valid
     */
    static async isValid(invite_code) {
        const invite = await this.findByCode(invite_code);
        
        if (!invite) return false;
        
        // Check if expired
        if (invite.expires_at && new Date(invite.expires_at) < new Date()) {
            return false;
        }
        
        // Check if max uses reached
        if (invite.max_uses && invite.uses >= invite.max_uses) {
            return false;
        }
        
        return true;
    }

    /**
     * Increment invite uses
     */
    static async incrementUses(invite_code) {
        const result = await query(
            'UPDATE invites SET uses = uses + 1 WHERE invite_code = $1 RETURNING *',
            [invite_code]
        );
        return result.rows[0];
    }

    /**
     * Delete invite
     */
    static async delete(id) {
        const result = await query(
            'DELETE FROM invites WHERE id = $1 RETURNING id',
            [id]
        );
        return result.rows[0];
    }
}

export default Invite;
