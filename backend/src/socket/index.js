import { Server } from 'socket.io';
import supabase from '../config/supabase.js';
import setupChatHandlers from './chat.handler.js';
import setupSessionHandlers from './session.handler.js';
import setupCallSignaling from '../webrtc/signaling.handler.js';
import User from '../models/user.model.js';

/**
 * Initialize Socket.IO server
 */
export const initializeSocketIO = (httpServer) => {
    const io = new Server(httpServer, {
        cors: {
            origin: process.env.NODE_ENV === 'production'
                ? process.env.CLIENT_URL
                : '*',
            methods: ['GET', 'POST'],
            credentials: true,
        },
    });

    // Authentication middleware for Socket.IO
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth.token;

            if (!token) {
                return next(new Error('Authentication error: No token provided'));
            }

            // Validate token with Supabase
            const { data: { user }, error } = await supabase.auth.getUser(token);

            if (error || !user) {
                return next(new Error('Authentication error: Invalid token'));
            }

            // Attach user info to socket
            socket.userId = user.id;
            socket.userEmail = user.email;

            // Detect language from handshake
            socket.language = socket.handshake.headers['accept-language']?.split(',')[0]?.substring(0, 2) || 'ht';

            next();
        } catch (error) {
            console.error('Socket auth error:', error);
            next(new Error('Authentication error'));
        }
    });

    // Connection event
    io.on('connection', async (socket) => {
        const userId = socket.userId;
        console.log(`✅ User ${userId} connected via Socket.IO`);

        // Set user online
        await User.setOnlineStatus(userId, true);

        // Setup event handlers
        setupChatHandlers(io, socket);
        setupSessionHandlers(io, socket);
        setupCallSignaling(io, socket);

        // Handle disconnection
        socket.on('disconnect', async () => {
            console.log(`❌ User ${userId} disconnected`);

            // Set user offline
            await User.setOnlineStatus(userId, false);
        });
    });

    return io;
};

export default initializeSocketIO;
