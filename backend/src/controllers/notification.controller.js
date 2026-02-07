import Notification from '../models/notification.model.js';

/**
 * Notification Controller
 */

// Get user notifications
export const getNotifications = async (req, res) => {
    try {
        const userId = req.userId;
        const { limit = 50 } = req.query;

        const notifications = await Notification.findByUser(userId, limit);
        const unreadCount = await Notification.getUnreadCount(userId);

        res.json({
            notifications,
            unread_count: unreadCount,
        });
    } catch (error) {
        console.error('Get notifications error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

// Mark notification as read
export const markAsRead = async (req, res) => {
    try {
        const notificationId = req.params.id;
        const userId = req.userId;

        const notification = await Notification.markAsRead(notificationId, userId);

        res.json({
            message: req.t('notification.marked_read'),
            notification,
        });
    } catch (error) {
        console.error('Mark notification as read error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

// Mark all notifications as read
export const markAllAsRead = async (req, res) => {
    try {
        const userId = req.userId;

        await Notification.markAllAsRead(userId);

        res.json({
            message: req.t('notification.all_marked_read'),
        });
    } catch (error) {
        console.error('Mark all as read error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

export default {
    getNotifications,
    markAsRead,
    markAllAsRead,
};
