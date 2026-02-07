import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Calendar, Clock, Users, Plus, MapPin } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

interface Event {
  id: string;
  title: string;
  description: string | null;
  language: string;
  level: string;
  scheduled_at: string;
  duration_minutes: number;
  max_participants: number;
  host_id: string;
  host?: { name: string; avatar_url: string | null };
  participant_count?: number;
}

const LANGUAGES = [
  'English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese', 
  'Russian', 'Chinese', 'Japanese', 'Korean', 'Arabic', 'Hindi',
];

const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;

export default function Events() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [language, setLanguage] = useState('');
  const [level, setLevel] = useState<string>('intermediate');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [duration, setDuration] = useState('60');
  const [maxParticipants, setMaxParticipants] = useState('10');

  useEffect(() => {
    fetchEvents();
  }, []);

  async function fetchEvents() {
    setLoading(true);

    const { data: eventsData } = await supabase
      .from('events')
      .select('*')
      .gte('scheduled_at', new Date().toISOString())
      .order('scheduled_at', { ascending: true });

    if (eventsData) {
      // Fetch hosts
      const hostIds = [...new Set(eventsData.map(e => e.host_id))];
      const { data: hosts } = await supabase
        .from('profiles')
        .select('id, name, avatar_url')
        .in('id', hostIds);

      // Fetch participant counts
      const { data: participants } = await supabase
        .from('event_participants')
        .select('event_id');

      const participantCounts = participants?.reduce((acc, p) => {
        acc[p.event_id] = (acc[p.event_id] || 0) + 1;
        return acc;
      }, {} as Record<string, number>) || {};

      const enrichedEvents = eventsData.map(event => ({
        ...event,
        host: hosts?.find(h => h.id === event.host_id),
        participant_count: participantCounts[event.id] || 0,
      }));

      setEvents(enrichedEvents);
    }

    setLoading(false);
  }

  async function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;

    setCreating(true);

    const scheduledAt = new Date(`${date}T${time}`);

    const { error } = await supabase.from('events').insert({
      host_id: user.id,
      title,
      description: description || null,
      language,
      level: level as typeof LEVELS[number],
      scheduled_at: scheduledAt.toISOString(),
      duration_minutes: parseInt(duration),
      max_participants: parseInt(maxParticipants),
    });

    if (error) {
      toast({
        title: 'Error creating event',
        description: error.message,
        variant: 'destructive',
      });
    } else {
      toast({
        title: 'Event created!',
        description: 'Your practice session is now live.',
      });
      setCreateOpen(false);
      resetForm();
      fetchEvents();
    }

    setCreating(false);
  }

  function resetForm() {
    setTitle('');
    setDescription('');
    setLanguage('');
    setLevel('intermediate');
    setDate('');
    setTime('');
    setDuration('60');
    setMaxParticipants('10');
  }

  async function handleJoinEvent(eventId: string) {
    if (!user) return;

    const { error } = await supabase.from('event_participants').insert({
      event_id: eventId,
      user_id: user.id,
    });

    if (error) {
      if (error.code === '23505') {
        toast({
          title: 'Already joined',
          description: "You've already joined this event.",
        });
      } else {
        toast({
          title: 'Error joining event',
          description: error.message,
          variant: 'destructive',
        });
      }
    } else {
      toast({
        title: 'Joined!',
        description: 'You have successfully joined the event.',
      });
      fetchEvents();
    }
  }

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8"
        >
          <div>
            <h1 className="text-3xl font-bold mb-2">Language Practice Events</h1>
            <p className="text-muted-foreground">Join group sessions or create your own</p>
          </div>

          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button variant="coral" size="lg">
                <Plus className="w-4 h-4 mr-2" />
                Create Event
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Create Practice Event</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateEvent} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Event Title</Label>
                  <Input
                    id="title"
                    placeholder="e.g., Spanish Conversation Practice"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description (optional)</Label>
                  <Textarea
                    id="description"
                    placeholder="What will you practice?"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={2}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Language</Label>
                    <Select value={language} onValueChange={setLanguage} required>
                      <SelectTrigger>
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        {LANGUAGES.map((lang) => (
                          <SelectItem key={lang} value={lang}>{lang}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Level</Label>
                    <Select value={level} onValueChange={setLevel}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {LEVELS.map((l) => (
                          <SelectItem key={l} value={l} className="capitalize">{l}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="date">Date</Label>
                    <Input
                      id="date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="time">Time</Label>
                    <Input
                      id="time"
                      type="time"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="duration">Duration (minutes)</Label>
                    <Select value={duration} onValueChange={setDuration}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="30">30 min</SelectItem>
                        <SelectItem value="45">45 min</SelectItem>
                        <SelectItem value="60">60 min</SelectItem>
                        <SelectItem value="90">90 min</SelectItem>
                        <SelectItem value="120">120 min</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="max">Max Participants</Label>
                    <Select value={maxParticipants} onValueChange={setMaxParticipants}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[2, 4, 6, 8, 10, 15, 20].map((n) => (
                          <SelectItem key={n} value={n.toString()}>{n} people</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Button type="submit" variant="coral" className="w-full" disabled={creating || !language}>
                  {creating ? 'Creating...' : 'Create Event'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </motion.div>

        {/* Events list */}
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-56 bg-muted rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Calendar className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="text-lg mb-2">No upcoming events</p>
            <p className="text-sm mb-4">Be the first to create one!</p>
            <Button variant="coral" onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create Event
            </Button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {events.map((event, index) => (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + index * 0.05 }}
                className="bg-card rounded-2xl p-6 shadow-card hover:shadow-elevated transition-all"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-coral-light text-coral">
                    {event.language}
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-teal-light text-teal capitalize">
                    {event.level}
                  </span>
                </div>

                <h3 className="font-semibold text-lg mb-2 line-clamp-2">{event.title}</h3>
                
                {event.description && (
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{event.description}</p>
                )}

                <div className="space-y-2 mb-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    {format(new Date(event.scheduled_at), 'EEEE, MMM d')}
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    {format(new Date(event.scheduled_at), 'h:mm a')} · {event.duration_minutes} min
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    {event.participant_count || 0} / {event.max_participants} joined
                  </div>
                </div>

                <Button 
                  variant="coral" 
                  className="w-full"
                  onClick={() => handleJoinEvent(event.id)}
                  disabled={event.host_id === user?.id}
                >
                  {event.host_id === user?.id ? 'Your Event' : 'Join Event'}
                </Button>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
