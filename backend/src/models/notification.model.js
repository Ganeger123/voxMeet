import { query } from '../config/database.js';

/**
 * Notification Model
 */
class Notification {
    /**
     * Create a new notification
     */
    static async create(userId, type, data) {
        const { title, body } = data;

        const result = await query(
            `INSERT INTO notifications (user_id, type, title, body, data)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
            [userId, type, title, body, JSON.stringify(data)]
        );

        return result.rows[0];
    }

    /**
     * Find notifications by user
     */
    static async findByUser(userId, limit = 50) {
        const result = await query(
            `SELECT * FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
            [userId, limit]
        );
        return result.rows;
    }

    /**
     * Mark notification as read
     */
    static async markAsRead(notificationId, userId) {
        const result = await query(
            `UPDATE notifications 
       SET is_read = true 
       WHERE id = $1 AND user_id = $2 
       RETURNING *`,
            [notificationId, userId]
        );
        return result.rows[0];
    }

    /**
     * Mark all notifications as read for user
     */
    static async markAllAsRead(userId) {
        const result = await query(
            'UPDATE notifications SET is_read = true WHERE user_id = $1 AND is_read = false RETURNING *',
            [userId]
        );
        return result.rows;
    }

    /**
     * Get unread count
     */
    static async getUnreadCount(userId) {
        const result = await query(
            'SELECT COUNT(*) as count FROM notifications WHERE user_id = $1 AND is_read = false',
            [userId]
        );
        return parseInt(result.rows[0].count);
    }

    /**
     * Delete old read notifications (older than 30 days)
     */
    static async cleanupOldNotifications() {
        const result = await query(
            `DELETE FROM notifications 
       WHERE is_read = true 
       AND created_at < NOW() - INTERVAL '30 days'
       RETURNING *`
        );
        return result.rows;
    }
}

export default Notification;
