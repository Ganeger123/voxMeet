import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { detectLanguage } from './config/i18n.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { apiLimiter } from './middlewares/rateLimit.js';
import pool from './config/database.js';
import { initializeSocketIO } from './socket/index.js';
import sessionScheduler from './services/session.scheduler.js';

// Import routes
import userRoutes from './routes/user.routes.js';
import messageRoutes from './routes/message.routes.js';
import eventRoutes from './routes/event.routes.js';
import sessionRoutes from './routes/session.routes.js';
import notificationRoutes from './routes/notification.routes.js';

// Load environment variables
dotenv.config();

const app = express();
const httpServer = createServer(app);
const PORT = process.env.PORT || 3001;

// Initialize Socket.IO
const io = initializeSocketIO(httpServer);

// Middleware
app.use(helmet()); // Security headers
app.use(cors({
    origin: process.env.NODE_ENV === 'production'
        ? process.env.CLIENT_URL
        : '*',
    credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(detectLanguage); // Language detection

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        message: 'Speak Easy Connect Backend',
        timestamp: new Date().toISOString(),
    });
});

// API routes
app.use('/api/users', apiLimiter, userRoutes);
app.use('/api/conversations', apiLimiter, messageRoutes);
app.use('/api/events', apiLimiter, eventRoutes);
app.use('/api/sessions', apiLimiter, sessionRoutes);
app.use('/api/notifications', apiLimiter, notificationRoutes);

// 404 handler
app.use(notFoundHandler);

// Error handler
app.use(errorHandler);

// Test database connection
pool.query('SELECT NOW()', (err, res) => {
    if (err) {
        console.error('❌ Database connection failed:', err);
        process.exit(1);
    }
    console.log('✅ Database connected at:', res.rows[0].now);
});

// Start server
httpServer.listen(PORT, () => {
    console.log('');
    console.log('╔══════════════════════════════════════════╗');
    console.log('║  🚀 Speak Easy Connect Backend           ║');
    console.log('╚══════════════════════════════════════════╝');
    console.log('');
    console.log(`🌐 Server running on port ${PORT}`);
    console.log(`📡 Socket.IO enabled`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🗣️  Default language: Haitian Creole (ht)`);
    console.log('');
    console.log(`🔗 Health check: http://localhost:${PORT}/health`);
    console.log(`📚 API base URL: http://localhost:${PORT}/api`);
    console.log('');

    // Start session scheduler
    sessionScheduler.start();
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    sessionScheduler.stop();
    httpServer.close(() => {
        console.log('HTTP server closed');
        pool.end(() => {
            console.log('Database pool closed');
            process.exit(0);
        });
    });
});

export default app;
