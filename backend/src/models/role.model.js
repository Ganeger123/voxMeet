import { query } from '../config/database.js';

/**
 * Role Model
 */
class Role {
    /**
     * Get all roles
     */
    static async findAll() {
        const result = await query('SELECT * FROM roles ORDER BY name ASC');
        return result.rows;
    }

    /**
     * Find role by ID
     */
    static async findById(id) {
        const result = await query('SELECT * FROM roles WHERE id = $1', [id]);
        return result.rows[0];
    }

    /**
     * Find role by name
     */
    static async findByName(name) {
        const result = await query('SELECT * FROM roles WHERE name = $1', [name]);
        return result.rows[0];
    }

    /**
     * Check if role has permission
     */
    static hasPermission(role, permission) {
        if (!role || !role.permissions) return false;
        return role.permissions.includes(permission);
    }

    /**
     * Get user role in server
     */
    static async getUserServerRole(server_id, user_id) {
        const result = await query(
            `SELECT r.* FROM server_members sm
             JOIN roles r ON sm.role_id = r.id
             WHERE sm.server_id = $1 AND sm.user_id = $2`,
            [server_id, user_id]
        );
        return result.rows[0];
    }

    /**
     * Get user role in channel
     */
    static async getUserChannelRole(channel_id, user_id) {
        const result = await query(
            `SELECT r.* FROM channel_members cm
             JOIN roles r ON cm.role_id = r.id
             WHERE cm.channel_id = $1 AND cm.user_id = $2`,
            [channel_id, user_id]
        );
        return result.rows[0];
    }
}

export default Role;
