import Session from '../models/session.model.js';
import Event from '../models/event.model.js';

/**
 * Session Controller
 */

// Get session details
export const getSession = async (req, res) => {
    try {
        const sessionId = req.params.id;
        const session = await Session.findById(sessionId);

        if (!session) {
            return res.status(404).json({ error: req.t('session.not_found') });
        }

        // Get session messages
        const messages = await Session.getMessages(sessionId);

        res.json({
            session,
            messages,
        });
    } catch (error) {
        console.error('Get session error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

// Join session (verify participant)
export const joinSession = async (req, res) => {
    try {
        const sessionId = req.params.id;
        const userId = req.userId;

        const session = await Session.findById(sessionId);
        if (!session) {
            return res.status(404).json({ error: req.t('session.not_found') });
        }

        // Verify user is participant in the event
        const isParticipant = await Event.isParticipant(session.event_id, userId);
        if (!isParticipant) {
            return res.status(403).json({ error: req.t('session.not_participant') });
        }

        res.json({
            message: req.t('session.joined'),
            session,
        });
    } catch (error) {
        console.error('Join session error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

// Leave session
export const leaveSession = async (req, res) => {
    try {
        const sessionId = req.params.id;
        const userId = req.userId;

        await Session.removeParticipant(sessionId, userId);

        res.json({
            message: req.t('session.left'),
        });
    } catch (error) {
        console.error('Leave session error:', error);
        res.status(500).json({ error: req.t('error.server_error') });
    }
};

export default {
    getSession,
    joinSession,
    leaveSession,
};
