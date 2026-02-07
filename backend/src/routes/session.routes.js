import express from 'express';
import { authenticateToken } from '../middlewares/auth.js';
import * as sessionController from '../controllers/session.controller.js';

const router = express.Router();

// Get session details
router.get('/:id', authenticateToken, sessionController.getSession);

// Join session
router.post('/:id/join', authenticateToken, sessionController.joinSession);

// Leave session
router.delete('/:id/leave', authenticateToken, sessionController.leaveSession);

export default router;
