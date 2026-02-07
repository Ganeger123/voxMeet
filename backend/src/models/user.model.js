import { query } from '../config/database.js';

/**
 * User Model
 */
class User {
    /**
     * Find user by ID
     */
    static async findById(id) {
        const result = await query('SELECT * FROM profiles WHERE id = $1', [id]);
        return result.rows[0];
    }

    /**
     * Find user by email
     */
    static async findByEmail(email) {
        const result = await query(
            `SELECT p.*, u.email 
       FROM profiles p 
       JOIN auth.users u ON p.id = u.id 
       WHERE u.email = $1`,
            [email]
        );
        return result.rows[0];
    }

    /**
     * Update user profile
     */
    static async updateProfile(id, data) {
        const { name, country, bio, avatar_url } = data;
        const updates = [];
        const values = [];
        let paramCount = 1;

        if (name !== undefined) {
            updates.push(`name = $${paramCount++}`);
            values.push(name);
        }
        if (country !== undefined) {
            updates.push(`country = $${paramCount++}`);
            values.push(country);
        }
        if (bio !== undefined) {
            updates.push(`bio = $${paramCount++}`);
            values.push(bio);
        }
        if (avatar_url !== undefined) {
            updates.push(`avatar_url = $${paramCount++}`);
            values.push(avatar_url);
        }

        if (updates.length === 0) return null;

        values.push(id);
        const result = await query(
            `UPDATE profiles SET ${updates.join(', ')}, updated_at = NOW() WHERE id = $${paramCount} RETURNING *`,
            values
        );
        return result.rows[0];
    }

    /**
     * Update user languages
     */
    static async updateLanguages(userId, languages) {
        // Delete existing languages
        await query('DELETE FROM user_languages WHERE user_id = $1', [userId]);

        // Insert new languages
        if (languages.languages_spoken && languages.languages_spoken.length > 0) {
            for (const lang of languages.languages_spoken) {
                await query(
                    'INSERT INTO user_languages (user_id, language, level, is_learning) VALUES ($1, $2, $3, $4)',
                    [userId, lang.language, lang.level, false]
                );
            }
        }

        if (languages.languages_learning && languages.languages_learning.length > 0) {
            for (const lang of languages.languages_learning) {
                await query(
                    'INSERT INTO user_languages (user_id, language, level, is_learning) VALUES ($1, $2, $3, $4)',
                    [userId, lang.language, lang.level, true]
                );
            }
        }

        return await this.getUserLanguages(userId);
    }

    /**
     * Get user languages
     */
    static async getUserLanguages(userId) {
        const result = await query(
            'SELECT * FROM user_languages WHERE user_id = $1',
            [userId]
        );
        return {
            languages_spoken: result.rows.filter(l => !l.is_learning),
            languages_learning: result.rows.filter(l => l.is_learning),
        };
    }

    /**
     * Set user online status
     */
    static async setOnlineStatus(userId, isOnline) {
        const result = await query(
            'UPDATE profiles SET is_online = $1, last_seen = NOW() WHERE id = $2 RETURNING *',
            [isOnline, userId]
        );
        return result.rows[0];
    }

    /**
     * Discover users with filters
     */
    static async discover(filters = {}, excludeUserId = null) {
        let sql = `
      SELECT DISTINCT p.id, p.name, p.country, p.avatar_url, p.bio, p.is_online
      FROM profiles p
      LEFT JOIN user_languages ul ON p.id = ul.user_id
      WHERE 1=1
    `;
        const values = [];
        let paramCount = 1;

        if (excludeUserId) {
            sql += ` AND p.id != $${paramCount++}`;
            values.push(excludeUserId);
        }

        if (filters.language) {
            sql += ` AND ul.language = $${paramCount++}`;
            values.push(filters.language);
        }

        if (filters.country) {
            sql += ` AND p.country = $${paramCount++}`;
            values.push(filters.country);
        }

        sql += ' ORDER BY p.is_online DESC, p.last_seen DESC LIMIT 50';

        const result = await query(sql, values);
        return result.rows;
    }
}

export default User;
