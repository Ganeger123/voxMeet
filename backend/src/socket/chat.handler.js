import Conversation from '../models/conversation.model.js';
import Message from '../models/message.model.js';
import NotificationService from '../services/notification.service.js';

/**
 * Socket.IO Chat Handler
 * Handles real-time messaging events
 */
export const setupChatHandlers = (io, socket) => {
    const userId = socket.userId;

    // Join user's personal room for notifications
    socket.join(`user:${userId}`);

    // Join conversation room
    socket.on('join_conversation', async (conversationId) => {
        try {
            const conversation = await Conversation.findById(conversationId);

            if (!conversation) {
                socket.emit('error', { message: 'Conversation not found' });
                return;
            }

            // Verify user is part of conversation
            if (conversation.user1_id !== userId && conversation.user2_id !== userId) {
                socket.emit('error', { message: 'Unauthorized' });
                return;
            }

            socket.join(`conversation:${conversationId}`);
            console.log(`User ${userId} joined conversation ${conversationId}`);
        } catch (error) {
            console.error('Join conversation error:', error);
            socket.emit('error', { message: 'Failed to join conversation' });
        }
    });

    // Send message via Socket.IO
    socket.on('send_message', async ({ conversationId, content }) => {
        try {
            const conversation = await Conversation.findById(conversationId);

            if (!conversation) {
                socket.emit('error', { message: 'Conversation not found' });
                return;
            }

            // Verify user is part of conversation
            if (conversation.user1_id !== userId && conversation.user2_id !== userId) {
                socket.emit('error', { message: 'Unauthorized' });
                return;
            }

            // Create message
            const message = await Message.create(conversationId, userId, content);
            await Conversation.updateLastMessage(conversationId);

            // Broadcast to conversation room
            io.to(`conversation:${conversationId}`).emit('new_message', message);

            // Send notification to recipient
            const recipientId = conversation.user1_id === userId ? conversation.user2_id : conversation.user1_id;

            // Emit real-time notification
            io.to(`user:${recipientId}`).emit('notification', {
                type: 'message',
                message,
            });

            // Store notification in database
            await NotificationService.onNewMessage(recipientId, message, socket.language || 'ht');

        } catch (error) {
            console.error('Send message error:', error);
            socket.emit('error', { message: 'Failed to send message' });
        }
    });

    // Typing indicator start
    socket.on('typing_start', ({ conversationId }) => {
        socket.to(`conversation:${conversationId}`).emit('user_typing', { userId });
    });

    // Typing indicator stop
    socket.on('typing_stop', ({ conversationId }) => {
        socket.to(`conversation:${conversationId}`).emit('user_stopped_typing', { userId });
    });

    // Mark message as read
    socket.on('message_read', async ({ messageId }) => {
        try {
            const message = await Message.markAsRead(messageId);

            if (message) {
                // Notify sender that message was read
                socket.to(`user:${message.sender_id}`).emit('message_read_receipt', {
                    messageId,
                    readBy: userId,
                });
            }
        } catch (error) {
            console.error('Mark message read error:', error);
        }
    });

    // Leave conversation
    socket.on('leave_conversation', (conversationId) => {
        socket.leave(`conversation:${conversationId}`);
        console.log(`User ${userId} left conversation ${conversationId}`);
    });
};

export default setupChatHandlers;
