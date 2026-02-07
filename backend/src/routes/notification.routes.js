import express from 'express';
import { authenticateToken } from '../middlewares/auth.js';
import * as notificationController from '../controllers/notification.controller.js';

const router = express.Router();

// Get user notifications
router.get('/', authenticateToken, notificationController.getNotifications);

// Mark notification as read
router.put('/:id/read', authenticateToken, notificationController.markAsRead);

// Mark all notifications as read
router.put('/read-all', authenticateToken, notificationController.markAllAsRead);

export default router;
