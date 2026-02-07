import { query } from '../config/database.js';

/**
 * Session Model (Live Practice Sessions)
 */
class Session {
    /**
     * Create session from event
     */
    static async createFromEvent(eventId) {
        // Get event participants
        const participantsResult = await query(
            'SELECT user_id FROM event_participants WHERE event_id = $1',
            [eventId]
        );

        const participants = participantsResult.rows.map(r => r.user_id);

        const result = await query(
            `INSERT INTO live_sessions (event_id, participants, status)
       VALUES ($1, $2, 'active')
       RETURNING *`,
            [eventId, JSON.stringify(participants)]
        );

        return result.rows[0];
    }

    /**
     * Find session by ID
     */
    static async findById(id) {
        const result = await query(
            `SELECT s.*, e.title as event_title, e.language, e.level
       FROM live_sessions s
       JOIN events e ON s.event_id = e.id
       WHERE s.id = $1`,
            [id]
        );

        if (result.rows.length > 0) {
            const session = result.rows[0];
            // Parse participants JSON
            session.participants = JSON.parse(session.participants || '[]');
            return session;
        }

        return null;
    }

    /**
     * Find active session by event ID
     */
    static async findByEventId(eventId) {
        const result = await query(
            `SELECT * FROM live_sessions 
       WHERE event_id = $1 AND status = 'active'
       ORDER BY started_at DESC 
       LIMIT 1`,
            [eventId]
        );

        if (result.rows.length > 0) {
            const session = result.rows[0];
            session.participants = JSON.parse(session.participants || '[]');
            return session;
        }

        return null;
    }

    /**
     * End session
     */
    static async endSession(sessionId) {
        const result = await query(
            `UPDATE live_sessions 
       SET status = 'ended', ended_at = NOW() 
       WHERE id = $1 
       RETURNING *`,
            [sessionId]
        );
        return result.rows[0];
    }

    /**
     * Add participant to session (for late joiners)
     */
    static async addParticipant(sessionId, userId) {
        const session = await this.findById(sessionId);
        if (!session) return null;

        const participants = session.participants || [];
        if (!participants.includes(userId)) {
            participants.push(userId);

            const result = await query(
                'UPDATE live_sessions SET participants = $1 WHERE id = $2 RETURNING *',
                [JSON.stringify(participants), sessionId]
            );
            return result.rows[0];
        }

        return session;
    }

    /**
     * Remove participant from session
     */
    static async removeParticipant(sessionId, userId) {
        const session = await this.findById(sessionId);
        if (!session) return null;

        const participants = session.participants || [];
        const updatedParticipants = participants.filter(id => id !== userId);

        const result = await query(
            'UPDATE live_sessions SET participants = $1 WHERE id = $2 RETURNING *',
            [JSON.stringify(updatedParticipants), sessionId]
        );
        return result.rows[0];
    }

    /**
     * Create session message
     */
    static async createMessage(sessionId, senderId, content) {
        const result = await query(
            `INSERT INTO session_messages (session_id, sender_id, content)
       VALUES ($1, $2, $3)
       RETURNING *`,
            [sessionId, senderId, content]
        );
        return result.rows[0];
    }

    /**
     * Get session messages
     */
    static async getMessages(sessionId, limit = 100) {
        const result = await query(
            `SELECT sm.*, p.name as sender_name, p.avatar_url as sender_avatar
       FROM session_messages sm
       JOIN profiles p ON sm.sender_id = p.id
       WHERE sm.session_id = $1
       ORDER BY sm.created_at ASC
       LIMIT $2`,
            [sessionId, limit]
        );
        return result.rows;
    }
}

export default Session;
