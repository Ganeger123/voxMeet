import Call from '../models/call.model.js';
import NotificationService from '../services/notification.service.js';

/**
 * WebRTC Signaling Handler for 1-to-1 Audio Calls
 * Handles call initiation, offer/answer exchange, and ICE candidates
 */
export const setupCallSignaling = (io, socket) => {
    const userId = socket.userId;

    // Initiate call
    socket.on('call_initiate', async ({ calleeId }) => {
        try {
            // Check if callee is online
            const calleeSockets = await io.in(`user:${calleeId}`).allSockets();

            if (calleeSockets.size === 0) {
                socket.emit('call_failed', { reason: 'User is offline' });
                return;
            }

            // Check if callee has an active call
            const existingCall = await Call.findActiveCall(calleeId);
            if (existingCall) {
                socket.emit('call_failed', { reason: 'User is busy' });
                return;
            }

            // Create call session
            const call = await Call.create(userId, calleeId);

            // Notify callee
            io.to(`user:${calleeId}`).emit('incoming_call', {
                callId: call.id,
                callerId: userId,
            });

            // Send notification
            await NotificationService.onIncomingCall(calleeId, userId, call.id, socket.language || 'ht');

            // Confirm to caller
            socket.emit('call_initiated', {
                callId: call.id,
                calleeId,
            });
        } catch (error) {
            console.error('Call initiate error:', error);
            socket.emit('call_failed', { reason: 'Server error' });
        }
    });

    // Send call offer (WebRTC SDP)
    socket.on('call_offer', async ({ callId, offer }) => {
        try {
            const call = await Call.findById(callId);

            if (!call || call.caller_id !== userId) {
                socket.emit('error', { message: 'Invalid call' });
                return;
            }

            // Forward offer to callee
            io.to(`user:${call.callee_id}`).emit('call_offer', {
                callId,
                offer,
            });
        } catch (error) {
            console.error('Call offer error:', error);
        }
    });

    // Send call answer (WebRTC SDP)
    socket.on('call_answer', async ({ callId, answer }) => {
        try {
            const call = await Call.findById(callId);

            if (!call || call.callee_id !== userId) {
                socket.emit('error', { message: 'Invalid call' });
                return;
            }

            // Update call status to active
            await Call.accept(callId);

            // Forward answer to caller
            io.to(`user:${call.caller_id}`).emit('call_answer', {
                callId,
                answer,
            });
        } catch (error) {
            console.error('Call answer error:', error);
        }
    });

    // ICE candidate exchange
    socket.on('ice_candidate', async ({ callId, candidate }) => {
        try {
            const call = await Call.findById(callId);

            if (!call) {
                return;
            }

            // Determine recipient (the other party in the call)
            const recipientId = call.caller_id === userId ? call.callee_id : call.caller_id;

            // Forward ICE candidate
            io.to(`user:${recipientId}`).emit('ice_candidate', {
                callId,
                candidate,
            });
        } catch (error) {
            console.error('ICE candidate error:', error);
        }
    });

    // Accept call
    socket.on('call_accept', async ({ callId }) => {
        try {
            const call = await Call.findById(callId);

            if (!call || call.callee_id !== userId) {
                socket.emit('error', { message: 'Invalid call' });
                return;
            }

            // Notify caller that call was accepted
            io.to(`user:${call.caller_id}`).emit('call_accepted', {
                callId,
                calleeId: userId,
            });
        } catch (error) {
            console.error('Call accept error:', error);
        }
    });

    // Reject call
    socket.on('call_reject', async ({ callId }) => {
        try {
            const call = await Call.findById(callId);

            if (!call || call.callee_id !== userId) {
                socket.emit('error', { message: 'Invalid call' });
                return;
            }

            // Update call status
            await Call.reject(callId);

            // Notify caller
            io.to(`user:${call.caller_id}`).emit('call_rejected', {
                callId,
            });
        } catch (error) {
            console.error('Call reject error:', error);
        }
    });

    // End call
    socket.on('call_end', async ({ callId }) => {
        try {
            const call = await Call.findById(callId);

            if (!call) {
                return;
            }

            // Verify user is part of the call
            if (call.caller_id !== userId && call.callee_id !== userId) {
                socket.emit('error', { message: 'Unauthorized' });
                return;
            }

            // Update call status
            await Call.end(callId);

            // Notify other party
            const otherUserId = call.caller_id === userId ? call.callee_id : call.caller_id;
            io.to(`user:${otherUserId}`).emit('call_ended', {
                callId,
                endedBy: userId,
            });

            // Confirm to user who ended the call
            socket.emit('call_ended', {
                callId,
                endedBy: userId,
            });
        } catch (error) {
            console.error('Call end error:', error);
        }
    });
};

export default setupCallSignaling;
