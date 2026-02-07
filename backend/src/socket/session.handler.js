import Session from '../models/session.model.js';
import Event from '../models/event.model.js';

/**
 * Socket.IO Session Handler
 * Handles live practice session events (group audio + chat)
 */
export const setupSessionHandlers = (io, socket) => {
    const userId = socket.userId;

    // Join session
    socket.on('join_session', async ({ sessionId }) => {
        try {
            const session = await Session.findById(sessionId);

            if (!session) {
                socket.emit('error', { message: 'Session not found' });
                return;
            }

            // Verify user is participant
            const isParticipant = await Event.isParticipant(session.event_id, userId);
            if (!isParticipant) {
                socket.emit('error', { message: 'You are not a participant in this session' });
                return;
            }

            // Join session room
            socket.join(`session:${sessionId}`);

            // Notify other participants
            socket.to(`session:${sessionId}`).emit('participant_joined', {
                userId,
                sessionId,
            });

            // Send current participants list
            const participants = session.participants || [];
            socket.emit('session_participants', { participants });

            console.log(`User ${userId} joined session ${sessionId}`);
        } catch (error) {
            console.error('Join session error:', error);
            socket.emit('error', { message: 'Failed to join session' });
        }
    });

    // Leave session
    socket.on('leave_session', async ({ sessionId }) => {
        try {
            socket.leave(`session:${sessionId}`);

            // Notify other participants
            socket.to(`session:${sessionId}`).emit('participant_left', {
                userId,
                sessionId,
            });

            console.log(`User ${userId} left session ${sessionId}`);
        } catch (error) {
            console.error('Leave session error:', error);
        }
    });

    // Session group chat message
    socket.on('session_message', async ({ sessionId, content }) => {
        try {
            const session = await Session.findById(sessionId);

            if (!session) {
                socket.emit('error', { message: 'Session not found' });
                return;
            }

            // Verify user is participant
            const isParticipant = await Event.isParticipant(session.event_id, userId);
            if (!isParticipant) {
                socket.emit('error', { message: 'Unauthorized' });
                return;
            }

            // Save message
            const message = await Session.createMessage(sessionId, userId, content);

            // Broadcast to session room
            io.to(`session:${sessionId}`).emit('session_new_message', message);
        } catch (error) {
            console.error('Session message error:', error);
            socket.emit('error', { message: 'Failed to send message' });
        }
    });

    // WebRTC signaling for group audio

    // Peer offer (user sends audio offer to another peer)
    socket.on('peer_offer', ({ sessionId, targetUserId, offer }) => {
        // Forward offer to target user
        io.to(`user:${targetUserId}`).emit('peer_offer', {
            fromUserId: userId,
            sessionId,
            offer,
        });
    });

    // Peer answer (user responds to audio offer)
    socket.on('peer_answer', ({ sessionId, targetUserId, answer }) => {
        // Forward answer to target user
        io.to(`user:${targetUserId}`).emit('peer_answer', {
            fromUserId: userId,
            sessionId,
            answer,
        });
    });

    // ICE candidate exchange
    socket.on('peer_ice_candidate', ({ sessionId, targetUserId, candidate }) => {
        // Forward ICE candidate to target user
        io.to(`user:${targetUserId}`).emit('peer_ice_candidate', {
            fromUserId: userId,
            sessionId,
            candidate,
        });
    });

    // Disconnect from all sessions
    socket.on('disconnect', () => {
        // Socket.io automatically removes from all rooms
        console.log(`User ${userId} disconnected from all sessions`);
    });
};

export default setupSessionHandlers;
