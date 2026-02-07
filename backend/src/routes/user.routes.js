import express from 'express';
import { authenticateToken } from '../middlewares/auth.js';
import { validate, schemas } from '../middlewares/validation.js';
import * as userController from '../controllers/user.controller.js';

const router = express.Router();

// Get current user profile
router.get('/me', authenticateToken, userController.getProfile);

// Get user profile by ID
router.get('/:id', authenticateToken, userController.getProfile);

// Update user profile
router.put('/me', authenticateToken, validate(schemas.updateProfile), userController.updateProfile);

// Update user languages
router.put('/me/languages', authenticateToken, validate(schemas.updateLanguages), userController.updateLanguages);

// Update online status
router.put('/me/status', authenticateToken, userController.updateStatus);

// Discover users
router.get('/', authenticateToken, userController.discoverUsers);

export default router;
