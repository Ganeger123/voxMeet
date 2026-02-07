import { query } from '../config/database.js';

/**
 * Call Model (for audio calling)
 */
class Call {
    /**
     * Create a new call session
     */
    static async create(callerId, calleeId) {
        const result = await query(
            `INSERT INTO call_sessions (caller_id, callee_id, status)
       VALUES ($1, $2, 'pending')
       RETURNING *`,
            [callerId, calleeId]
        );
        return result.rows[0];
    }

    /**
     * Find call by ID
     */
    static async findById(id) {
        const result = await query('SELECT * FROM call_sessions WHERE id = $1', [id]);
        return result.rows[0];
    }

    /**
     * Update call status
     */
    static async updateStatus(callId, status) {
        const result = await query(
            'UPDATE call_sessions SET status = $1 WHERE id = $2 RETURNING *',
            [status, callId]
        );
        return result.rows[0];
    }

    /**
     * Accept call
     */
    static async accept(callId) {
        const result = await query(
            `UPDATE call_sessions 
       SET status = 'active', started_at = NOW() 
       WHERE id = $1 AND status = 'pending' 
       RETURNING *`,
            [callId]
        );
        return result.rows[0];
    }

    /**
     * Reject call
     */
    static async reject(callId) {
        const result = await query(
            `UPDATE call_sessions 
       SET status = 'rejected', ended_at = NOW() 
       WHERE id = $1 AND status = 'pending' 
       RETURNING *`,
            [callId]
        );
        return result.rows[0];
    }

    /**
     * End call
     */
    static async end(callId) {
        const result = await query(
            `UPDATE call_sessions 
       SET status = 'ended', ended_at = NOW() 
       WHERE id = $1 AND status = 'active' 
       RETURNING *`,
            [callId]
        );
        return result.rows[0];
    }

    /**
     * Find active call for user
     */
    static async findActiveCall(userId) {
        const result = await query(
            `SELECT * FROM call_sessions 
       WHERE (caller_id = $1 OR callee_id = $1) 
       AND status IN ('pending', 'active')
       ORDER BY created_at DESC
       LIMIT 1`,
            [userId]
        );
        return result.rows[0];
    }

    /**
     * Get call history for user
     */
    static async getHistory(userId, limit = 20) {
        const result = await query(
            `SELECT cs.*, 
              CASE 
                WHEN cs.caller_id = $1 THEN p2.name 
                ELSE p1.name 
              END as other_user_name,
              CASE 
                WHEN cs.caller_id = $1 THEN cs.callee_id 
                ELSE cs.caller_id 
              END as other_user_id,
              CASE 
                WHEN cs.caller_id = $1 THEN 'outgoing' 
                ELSE 'incoming' 
              END as call_direction
       FROM call_sessions cs
       JOIN profiles p1 ON cs.caller_id = p1.id
       JOIN profiles p2 ON cs.callee_id = p2.id
       WHERE cs.caller_id = $1 OR cs.callee_id = $1
       ORDER BY cs.created_at DESC
       LIMIT $2`,
            [userId, limit]
        );
        return result.rows;
    }
}

export default Call;
