import Conversation from '../models/conversation.model.js';
import Message from '../models/message.model.js';
import NotificationService from '../services/notification.service.js';

/**
 * Message Controller
 */

// Get user conversations
export const getConversations = async (req, res) => {
    try {
        const userId = req.userId;
        const conversations = await Conversation.findByUserId(userId);

        res.json({ conversations });
    } catch (error) {
        console.error('Get conversations error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

// Get conversation messages
export const getMessages = async (req, res) => {
    try {
        const conversationId = req.params.id;
        const { limit = 50, offset = 0 } = req.query;

        // Verify user is part of conversation
        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
            return res.status(404).json({ error: req.t('message.conversation_not_found') });
        }

        if (conversation.user1_id !== req.userId && conversation.user2_id !== req.userId) {
            return res.status(403).json({ error: req.t('auth.forbidden') });
        }

        const messages = await Message.findByConversation(conversationId, limit, offset);

        res.json({ messages });
    } catch (error) {
        console.error('Get messages error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

// Send message (REST endpoint, also available via Socket.IO)
export const sendMessage = async (req, res) => {
    try {
        const conversationId = req.params.id;
        const { content } = req.validatedBody;
        const senderId = req.userId;

        // Verify conversation exists and user is participant
        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
            return res.status(404).json({ error: req.t('message.conversation_not_found') });
        }

        if (conversation.user1_id !== senderId && conversation.user2_id !== senderId) {
            return res.status(403).json({ error: req.t('auth.forbidden') });
        }

        const message = await Message.create(conversationId, senderId, content);
        await Conversation.updateLastMessage(conversationId);

        // Trigger notification for recipient
        const recipientId = conversation.user1_id === senderId ? conversation.user2_id : conversation.user1_id;
        await NotificationService.onNewMessage(recipientId, message, req.language);

        res.status(201).json({
            message: req.t('message.sent'),
            data: message,
        });
    } catch (error) {
        console.error('Send message error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

// Mark message as read
export const markAsRead = async (req, res) => {
    try {
        const messageId = req.params.id;
        const message = await Message.markAsRead(messageId);

        res.json({
            message: req.t('message.marked_read'),
            data: message,
        });
    } catch (error) {
        console.error('Mark as read error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

// Create or get conversation
export const createConversation = async (req, res) => {
    try {
        const { otherUserId } = req.body;
        const userId = req.userId;

        if (userId === otherUserId) {
            return res.status(400).json({ error: req.t('error.bad_request') });
        }

        const conversation = await Conversation.findOrCreate(userId, otherUserId);

        res.json({ conversation });
    } catch (error) {
        console.error('Create conversation error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

export default {
    getConversations,
    getMessages,
    sendMessage,
    markAsRead,
    createConversation,
};
