import express from 'express';
import { authenticateToken } from '../middlewares/auth.js';
import { validate, schemas } from '../middlewares/validation.js';
import { messageLimiter } from '../middlewares/rateLimit.js';
import * as messageController from '../controllers/message.controller.js';

const router = express.Router();

// Get user conversations
router.get('/', authenticateToken, messageController.getConversations);

// Create or get conversation
router.post('/', authenticateToken, messageController.createConversation);

// Get conversation messages
router.get('/:id/messages', authenticateToken, messageController.getMessages);

// Send message
router.post('/:id/messages', authenticateToken, messageLimiter, validate(schemas.sendMessage), messageController.sendMessage);

// Mark message as read
router.put('/messages/:id/read', authenticateToken, messageController.markAsRead);

export default router;
