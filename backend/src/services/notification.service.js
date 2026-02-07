import Notification from '../models/notification.model.js';
import User from '../models/user.model.js';
import i18next from '../config/i18n.js';

/**
 * Notification Service
 * Triggers notifications for various events
 */

class NotificationService {
    /**
     * Send notification for new message
     */
    static async onNewMessage(userId, message, language = 'ht') {
        try {
            const sender = await User.findById(message.sender_id);

            const title = i18next.t('notification.new_message', {
                lng: language,
                sender: sender?.name || 'Someone',
            });

            await Notification.create(userId, 'message', {
                title,
                body: message.content.substring(0, 100),
                message_id: message.id,
                sender_id: message.sender_id,
            });
        } catch (error) {
            console.error('Failed to create message notification:', error);
        }
    }

    /**
     * Send notification for incoming call
     */
    static async onIncomingCall(userId, callerId, callId, language = 'ht') {
        try {
            const caller = await User.findById(callerId);

            const title = i18next.t('notification.incoming_call', {
                lng: language,
                caller: caller?.name || 'Someone',
            });

            await Notification.create(userId, 'call', {
                title,
                body: '',
                call_id: callId,
                caller_id: callerId,
            });
        } catch (error) {
            console.error('Failed to create call notification:', error);
        }
    }

    /**
     * Send notification for event reminder (15 minutes before)
     */
    static async onEventReminder(userId, event, language = 'ht') {
        try {
            const title = i18next.t('notification.event_reminder', {
                lng: language,
                title: event.title,
                time: 15,
            });

            await Notification.create(userId, 'event_reminder', {
                title,
                body: event.description || '',
                event_id: event.id,
            });
        } catch (error) {
            console.error('Failed to create event reminder notification:', error);
        }
    }
}

export default NotificationService;
