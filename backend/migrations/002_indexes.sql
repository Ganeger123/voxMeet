-- Add performance indexes

-- Index for messages conversation lookup
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON public.messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON public.messages(created_at DESC);

-- Index for event participants
CREATE INDEX IF NOT EXISTS idx_event_participants_event_id ON public.event_participants(event_id);
CREATE INDEX IF NOT EXISTS idx_event_participants_user_id ON public.event_participants(user_id);

-- Index for user languages
CREATE INDEX IF NOT EXISTS idx_user_languages_user_id ON public.user_languages(user_id);
CREATE INDEX IF NOT EXISTS idx_user_languages_language ON public.user_languages(language);

-- Index for notifications
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON public.notifications(is_read);

-- Index for call sessions
CREATE INDEX IF NOT EXISTS idx_call_sessions_caller_id ON public.call_sessions(caller_id);
CREATE INDEX IF NOT EXISTS idx_call_sessions_callee_id ON public.call_sessions(callee_id);
CREATE INDEX IF NOT EXISTS idx_call_sessions_status ON public.call_sessions(status);

-- Index for live sessions
CREATE INDEX IF NOT EXISTS idx_live_sessions_event_id ON public.live_sessions(event_id);
CREATE INDEX IF NOT EXISTS idx_live_sessions_status ON public.live_sessions(status);

-- Index for session messages
CREATE INDEX IF NOT EXISTS idx_session_messages_session_id ON public.session_messages(session_id);

-- Index for events
CREATE INDEX IF NOT EXISTS idx_events_scheduled_at ON public.events(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_events_language ON public.events(language);
CREATE INDEX IF NOT EXISTS idx_events_is_active ON public.events(is_active);

-- Index for profiles
CREATE INDEX IF NOT EXISTS idx_profiles_country ON public.profiles(country);
CREATE INDEX IF NOT EXISTS idx_profiles_is_online ON public.profiles(is_online);
