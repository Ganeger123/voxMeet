import { query } from '../config/database.js';

/**
 * Event Model
 */
class Event {
    /**
     * Create a new event
     */
    static async create(hostId, eventData) {
        const { title, description, language, level, scheduled_at, duration_minutes, max_participants } = eventData;

        const result = await query(
            `INSERT INTO events (host_id, title, description, language, level, scheduled_at, duration_minutes, max_participants)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
            [hostId, title, description, language, level, scheduled_at, duration_minutes, max_participants]
        );

        return result.rows[0];
    }

    /**
     * Find event by ID
     */
    static async findById(id) {
        const result = await query(
            `SELECT e.*, p.name as host_name, p.avatar_url as host_avatar,
      (SELECT COUNT(*) FROM event_participants WHERE event_id = e.id) as participant_count
       FROM events e
       JOIN profiles p ON e.host_id = p.id
       WHERE e.id = $1`,
            [id]
        );
        return result.rows[0];
    }

    /**
     * Find upcoming events with filters
     */
    static async findUpcoming(filters = {}) {
        let sql = `
      SELECT e.*, p.name as host_name, p.avatar_url as host_avatar,
      (SELECT COUNT(*) FROM event_participants WHERE event_id = e.id) as participant_count
      FROM events e
      JOIN profiles p ON e.host_id = p.id
      WHERE e.is_active = true AND e.scheduled_at > NOW()
    `;
        const values = [];
        let paramCount = 1;

        if (filters.language) {
            sql += ` AND e.language = $${paramCount++}`;
            values.push(filters.language);
        }

        if (filters.level) {
            sql += ` AND e.level = $${paramCount++}`;
            values.push(filters.level);
        }

        sql += ' ORDER BY e.scheduled_at ASC LIMIT 50';

        const result = await query(sql, values);
        return result.rows;
    }

    /**
     * Join event
     */
    static async joinEvent(eventId, userId) {
        const result = await query(
            `INSERT INTO event_participants (event_id, user_id)
       VALUES ($1, $2)
       ON CONFLICT (event_id, user_id) DO NOTHING
       RETURNING *`,
            [eventId, userId]
        );
        return result.rows[0];
    }

    /**
     * Leave event
     */
    static async leaveEvent(eventId, userId) {
        const result = await query(
            'DELETE FROM event_participants WHERE event_id = $1 AND user_id = $2 RETURNING *',
            [eventId, userId]
        );
        return result.rows[0];
    }

    /**
     * Check if user is participant
     */
    static async isParticipant(eventId, userId) {
        const result = await query(
            'SELECT * FROM event_participants WHERE event_id = $1 AND user_id = $2',
            [eventId, userId]
        );
        return result.rows.length > 0;
    }

    /**
     * Get event participants
     */
    static async getParticipants(eventId) {
        const result = await query(
            `SELECT p.id, p.name, p.avatar_url, p.is_online, ep.joined_at
       FROM event_participants ep
       JOIN profiles p ON ep.user_id = p.id
       WHERE ep.event_id = $1
       ORDER BY ep.joined_at ASC`,
            [eventId]
        );
        return result.rows;
    }

    /**
     * Update event
     */
    static async update(eventId, hostId, data) {
        const { title, description, level, scheduled_at, duration_minutes, max_participants } = data;
        const updates = [];
        const values = [];
        let paramCount = 1;

        if (title !== undefined) {
            updates.push(`title = $${paramCount++}`);
            values.push(title);
        }
        if (description !== undefined) {
            updates.push(`description = $${paramCount++}`);
            values.push(description);
        }
        if (level !== undefined) {
            updates.push(`level = $${paramCount++}`);
            values.push(level);
        }
        if (scheduled_at !== undefined) {
            updates.push(`scheduled_at = $${paramCount++}`);
            values.push(scheduled_at);
        }
        if (duration_minutes !== undefined) {
            updates.push(`duration_minutes = $${paramCount++}`);
            values.push(duration_minutes);
        }
        if (max_participants !== undefined) {
            updates.push(`max_participants = $${paramCount++}`);
            values.push(max_participants);
        }

        if (updates.length === 0) return null;

        values.push(eventId, hostId);
        const result = await query(
            `UPDATE events SET ${updates.join(', ')}, updated_at = NOW() 
       WHERE id = $${paramCount++} AND host_id = $${paramCount} 
       RETURNING *`,
            values
        );
        return result.rows[0];
    }

    /**
     * Delete event
     */
    static async delete(eventId, hostId) {
        const result = await query(
            'DELETE FROM events WHERE id = $1 AND host_id = $2 RETURNING *',
            [eventId, hostId]
        );
        return result.rows[0];
    }

    /**
     * Check if event is full
     */
    static async isFull(eventId) {
        const result = await query(
            `SELECT 
        (SELECT COUNT(*) FROM event_participants WHERE event_id = $1) as current_count,
        max_participants
       FROM events WHERE id = $1`,
            [eventId]
        );

        if (result.rows.length === 0) return true;

        const { current_count, max_participants } = result.rows[0];
        return parseInt(current_count) >= max_participants;
    }
}

export default Event;
