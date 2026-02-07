import express from 'express';
import { authenticateToken } from '../middlewares/auth.js';
import { validate, schemas } from '../middlewares/validation.js';
import * as eventController from '../controllers/event.controller.js';

const router = express.Router();

// Get upcoming events
router.get('/', authenticateToken, eventController.getEvents);

// Create event
router.post('/', authenticateToken, validate(schemas.createEvent), eventController.createEvent);

// Get event details
router.get('/:id', authenticateToken, eventController.getEventById);

// Update event
router.put('/:id', authenticateToken, validate(schemas.updateEvent), eventController.updateEvent);

// Delete event
router.delete('/:id', authenticateToken, eventController.deleteEvent);

// Join event
router.post('/:id/join', authenticateToken, eventController.joinEvent);

// Leave event
router.delete('/:id/leave', authenticateToken, eventController.leaveEvent);

export default router;
