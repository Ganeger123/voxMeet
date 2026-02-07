import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Calendar, Users, MessageCircle, ArrowRight, Clock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { format } from 'date-fns';

interface Event {
  id: string;
  title: string;
  language: string;
  level: string;
  scheduled_at: string;
  host_id: string;
}

interface Profile {
  id: string;
  name: string;
  avatar_url: string | null;
  country: string | null;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [upcomingEvents, setUpcomingEvents] = useState<Event[]>([]);
  const [suggestedUsers, setSuggestedUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Placeholder: Fetch logic removed to decouple from Supabase.
    // In the future, this should fetch from the Python backend.
    setLoading(false);
  }, []);

  const userName = user?.username || 'there';

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto">
        {/* Welcome header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold mb-2">
            Welcome back, <span className="text-gradient">{userName}</span>! 👋
          </h1>
          <p className="text-muted-foreground">Ready to practice some languages today?</p>
        </motion.div>

        {/* Quick actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid md:grid-cols-3 gap-4 mb-8"
        >
          <Link to="/discover" className="block">
            <div className="p-6 rounded-2xl bg-coral-light hover:shadow-card transition-all group">
              <Users className="w-8 h-8 text-coral mb-3 group-hover:scale-110 transition-transform" />
              <h3 className="font-semibold text-lg mb-1">Find Partners</h3>
              <p className="text-muted-foreground text-sm">Discover language learners</p>
            </div>
          </Link>

          <Link to="/events" className="block">
            <div className="p-6 rounded-2xl bg-teal-light hover:shadow-card transition-all group">
              <Calendar className="w-8 h-8 text-teal mb-3 group-hover:scale-110 transition-transform" />
              <h3 className="font-semibold text-lg mb-1">Join Events</h3>
              <p className="text-muted-foreground text-sm">Practice in group sessions</p>
            </div>
          </Link>

          <Link to="/messages" className="block">
            <div className="p-6 rounded-2xl bg-peach hover:shadow-card transition-all group">
              <MessageCircle className="w-8 h-8 text-accent mb-3 group-hover:scale-110 transition-transform" />
              <h3 className="font-semibold text-lg mb-1">Messages</h3>
              <p className="text-muted-foreground text-sm">Chat with your partners</p>
            </div>
          </Link>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Upcoming events */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-card rounded-2xl p-6 shadow-card"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Upcoming Events</h2>
              <Link to="/events">
                <Button variant="ghost" size="sm">
                  View all <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>

            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-20 bg-muted rounded-xl animate-pulse" />
                ))}
              </div>
            ) : upcomingEvents.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No upcoming events</p>
                <Link to="/events">
                  <Button variant="coral" size="sm" className="mt-3">
                    Browse Events
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingEvents.map((event) => (
                  <div
                    key={event.id}
                    className="p-4 rounded-xl bg-muted hover:bg-muted/80 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium">{event.title}</span>
                      <span className="text-xs px-2 py-1 rounded-full bg-teal-light text-teal capitalize">
                        {event.level}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {format(new Date(event.scheduled_at), 'MMM d, h:mm a')}
                      </span>
                      <span>{event.language}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>

          {/* Suggested partners */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-card rounded-2xl p-6 shadow-card"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Suggested Partners</h2>
              <Link to="/discover">
                <Button variant="ghost" size="sm">
                  View all <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>

            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-16 bg-muted rounded-xl animate-pulse" />
                ))}
              </div>
            ) : suggestedUsers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No users found yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {suggestedUsers.map((profile) => (
                  <div
                    key={profile.id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-muted hover:bg-muted/80 transition-colors"
                  >
                    <Avatar>
                      <AvatarImage src={profile.avatar_url || undefined} />
                      <AvatarFallback className="bg-coral-light text-coral">
                        {profile.name?.charAt(0).toUpperCase() || '?'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{profile.name}</div>
                      {profile.country && (
                        <div className="text-sm text-muted-foreground">{profile.country}</div>
                      )}
                    </div>
                    <Link to={`/user/${profile.id}`}>
                      <Button variant="ghost" size="sm">View</Button>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </DashboardLayout>
  );
}
