import Event from '../models/event.model.js';

/**
 * Event Controller
 */

// Create event
export const createEvent = async (req, res) => {
    try {
        const hostId = req.userId;
        const event = await Event.create(hostId, req.validatedBody);

        res.status(201).json({
            message: req.t('event.created'),
            event,
        });
    } catch (error) {
        console.error('Create event error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

// Get upcoming events
export const getEvents = async (req, res) => {
    try {
        const { language, level } = req.query;
        const filters = {};

        if (language) filters.language = language;
        if (level) filters.level = level;

        const events = await Event.findUpcoming(filters);

        res.json({ events });
    } catch (error) {
        console.error('Get events error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

// Get event details
export const getEventById = async (req, res) => {
    try {
        const eventId = req.params.id;
        const event = await Event.findById(eventId);

        if (!event) {
            return res.status(404).json({ error: req.t('event.not_found') });
        }

        // Get participants
        const participants = await Event.getParticipants(eventId);

        res.json({
            event,
            participants,
        });
    } catch (error) {
        console.error('Get event error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

// Join event
export const joinEvent = async (req, res) => {
    try {
        const eventId = req.params.id;
        const userId = req.userId;

        // Check if event exists
        const event = await Event.findById(eventId);
        if (!event) {
            return res.status(404).json({ error: req.t('event.not_found') });
        }

        // Check if already joined
        const isAlreadyParticipant = await Event.isParticipant(eventId, userId);
        if (isAlreadyParticipant) {
            return res.status(400).json({ error: req.t('event.already_joined') });
        }

        // Check if event is full
        const isFull = await Event.isFull(eventId);
        if (isFull) {
            return res.status(400).json({ error: req.t('event.full') });
        }

        await Event.joinEvent(eventId, userId);

        res.json({
            message: req.t('event.joined'),
        });
    } catch (error) {
        console.error('Join event error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

// Leave event
export const leaveEvent = async (req, res) => {
    try {
        const eventId = req.params.id;
        const userId = req.userId;

        await Event.leaveEvent(eventId, userId);

        res.json({
            message: req.t('event.left'),
        });
    } catch (error) {
        console.error('Leave event error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

// Update event (host only)
export const updateEvent = async (req, res) => {
    try {
        const eventId = req.params.id;
        const hostId = req.userId;

        const updated = await Event.update(eventId, hostId, req.validatedBody);

        if (!updated) {
            return res.status(403).json({ error: req.t('event.not_host') });
        }

        res.json({
            message: req.t('event.updated'),
            event: updated,
        });
    } catch (error) {
        console.error('Update event error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

// Delete event (host only)
export const deleteEvent = async (req, res) => {
    try {
        const eventId = req.params.id;
        const hostId = req.userId;

        const deleted = await Event.delete(eventId, hostId);

        if (!deleted) {
            return res.status(403).json({ error: req.t('event.not_host') });
        }

        res.json({
            message: req.t('event.deleted'),
        });
    } catch (error) {
        console.error('Delete event error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

export default {
    createEvent,
    getEvents,
    getEventById,
    joinEvent,
    leaveEvent,
    updateEvent,
    deleteEvent,
};
