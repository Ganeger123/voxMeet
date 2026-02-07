import Event from '../models/event.model.js';
import Session from '../models/session.model.js';
import NotificationService from './notification.service.js';

/**
 * Session Scheduler Service
 * Auto-starts and auto-ends sessions based on event schedule
 */
class SessionScheduler {
    constructor() {
        this.scheduledJobs = new Map();
        this.checkInterval = null;
    }

    /**
     * Start the scheduler
     * Checks every minute for events that need to start
     */
    start() {
        console.log('📅 Session scheduler started');

        // Check immediately
        this.checkUpcomingEvents();

        // Then check every minute
        this.checkInterval = setInterval(() => {
            this.checkUpcomingEvents();
        }, 60 * 1000); // Every 1 minute
    }

    /**
     * Stop the scheduler
     */
    stop() {
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
            this.checkInterval = null;
        }

        // Clear all scheduled jobs
        this.scheduledJobs.forEach((timeout) => clearTimeout(timeout));
        this.scheduledJobs.clear();

        console.log('📅 Session scheduler stopped');
    }

    /**
     * Check for upcoming events and schedule notifications/sessions
     */
    async checkUpcomingEvents() {
        try {
            const upcomingEvents = await Event.findUpcoming();
            const now = new Date();

            for (const event of upcomingEvents) {
                const eventTime = new Date(event.scheduled_at);
                const timeDiff = eventTime - now;
                const minutesUntilEvent = Math.floor(timeDiff / (1000 * 60));

                // Send reminder 15 minutes before
                if (minutesUntilEvent === 15 && !this.scheduledJobs.has(`reminder-${event.id}`)) {
                    await this.scheduleEventReminder(event);
                }

                // Start session at event time
                if (minutesUntilEvent <= 0 && minutesUntilEvent > -5 && !this.scheduledJobs.has(`start-${event.id}`)) {
                    await this.startSession(event);
                }

                // End session after duration
                const minutesSinceStart = -minutesUntilEvent;
                if (minutesSinceStart >= event.duration_minutes && !this.scheduledJobs.has(`end-${event.id}`)) {
                    await this.endSession(event);
                }
            }
        } catch (error) {
            console.error('Error checking upcoming events:', error);
        }
    }

    /**
     * Schedule event reminder notification
     */
    async scheduleEventReminder(event) {
        try {
            console.log(`⏰ Sending reminder for event: ${event.title}`);

            // Get all participants
            const participants = await Event.getParticipants(event.event_id || event.id);

            // Send notification to each participant
            for (const participant of participants) {
                await NotificationService.onEventReminder(participant.id, event, 'ht');
            }

            this.scheduledJobs.set(`reminder-${event.id}`, true);
        } catch (error) {
            console.error('Error sending event reminder:', error);
        }
    }

    /**
     * Start a live session for an event
     */
    async startSession(event) {
        try {
            // Check if session already exists
            const existingSession = await Session.findByEventId(event.id);

            if (existingSession && existingSession.status === 'active') {
                console.log(`Session already active for event: ${event.title}`);
                return;
            }

            // Create new session
            const session = await Session.createFromEvent(event.id);
            console.log(`🎙️ Session started for event: ${event.title} (Session ID: ${session.id})`);

            this.scheduledJobs.set(`start-${event.id}`, true);
        } catch (error) {
            console.error('Error starting session:', error);
        }
    }

    /**
     * End a live session
     */
    async endSession(event) {
        try {
            const session = await Session.findByEventId(event.id);

            if (!session || session.status !== 'active') {
                return;
            }

            await Session.endSession(session.id);
            console.log(`🔕 Session ended for event: ${event.title}`);

            this.scheduledJobs.set(`end-${event.id}`, true);
        } catch (error) {
            console.error('Error ending session:', error);
        }
    }
}

// Export singleton instance
const sessionScheduler = new SessionScheduler();
export default sessionScheduler;
