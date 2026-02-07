import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, MapPin, MessageCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface Profile {
  id: string;
  name: string;
  avatar_url: string | null;
  country: string | null;
  bio: string | null;
  is_online: boolean;
}

interface UserLanguage {
  language: string;
  level: string;
  is_learning: boolean;
}

const LANGUAGES = [
  'All Languages', 'English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese', 
  'Russian', 'Chinese', 'Japanese', 'Korean', 'Arabic', 'Hindi',
];

export default function Discover() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [userLanguages, setUserLanguages] = useState<Record<string, UserLanguage[]>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [languageFilter, setLanguageFilter] = useState('All Languages');

  useEffect(() => {
    async function fetchProfiles() {
      setLoading(true);
      
      // Fetch profiles
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('*')
        .neq('id', user?.id || '');

      if (profilesData) {
        setProfiles(profilesData);

        // Fetch languages for all users
        const { data: languagesData } = await supabase
          .from('user_languages')
          .select('*')
          .in('user_id', profilesData.map(p => p.id));

        if (languagesData) {
          const grouped = languagesData.reduce((acc, lang) => {
            if (!acc[lang.user_id]) acc[lang.user_id] = [];
            acc[lang.user_id].push(lang);
            return acc;
          }, {} as Record<string, UserLanguage[]>);
          setUserLanguages(grouped);
        }
      }

      setLoading(false);
    }

    if (user) fetchProfiles();
  }, [user]);

  const filteredProfiles = profiles.filter((profile) => {
    const matchesSearch = profile.name.toLowerCase().includes(search.toLowerCase()) ||
      profile.country?.toLowerCase().includes(search.toLowerCase());

    if (languageFilter === 'All Languages') return matchesSearch;

    const languages = userLanguages[profile.id] || [];
    const matchesLanguage = languages.some(l => l.language === languageFilter);

    return matchesSearch && matchesLanguage;
  });

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold mb-2">Find Language Partners</h1>
          <p className="text-muted-foreground">Connect with learners from around the world</p>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex flex-col sm:flex-row gap-4 mb-8"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or country..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={languageFilter} onValueChange={setLanguageFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map((lang) => (
                <SelectItem key={lang} value={lang}>{lang}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </motion.div>

        {/* Users grid */}
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-48 bg-muted rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : filteredProfiles.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <p className="text-lg">No users found</p>
            <p className="text-sm">Try adjusting your filters</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProfiles.map((profile, index) => {
              const languages = userLanguages[profile.id] || [];
              const speaks = languages.filter(l => !l.is_learning);
              const learns = languages.filter(l => l.is_learning);

              return (
                <motion.div
                  key={profile.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + index * 0.05 }}
                  className="bg-card rounded-2xl p-6 shadow-card hover:shadow-elevated transition-all"
                >
                  <div className="flex items-start gap-4 mb-4">
                    <div className="relative">
                      <Avatar className="w-14 h-14">
                        <AvatarImage src={profile.avatar_url || undefined} />
                        <AvatarFallback className="bg-coral-light text-coral text-lg">
                          {profile.name?.charAt(0).toUpperCase() || '?'}
                        </AvatarFallback>
                      </Avatar>
                      {profile.is_online && (
                        <div className="absolute bottom-0 right-0 w-4 h-4 bg-teal rounded-full border-2 border-card" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-lg truncate">{profile.name}</h3>
                      {profile.country && (
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <MapPin className="w-3 h-3" />
                          {profile.country}
                        </div>
                      )}
                    </div>
                  </div>

                  {profile.bio && (
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{profile.bio}</p>
                  )}

                  {/* Languages */}
                  <div className="space-y-2 mb-4">
                    {speaks.length > 0 && (
                      <div>
                        <span className="text-xs text-muted-foreground">Speaks: </span>
                        <span className="text-sm">
                          {speaks.map(l => l.language).join(', ')}
                        </span>
                      </div>
                    )}
                    {learns.length > 0 && (
                      <div>
                        <span className="text-xs text-muted-foreground">Learning: </span>
                        <span className="text-sm">
                          {learns.map(l => l.language).join(', ')}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Link to={`/user/${profile.id}`} className="flex-1">
                      <Button variant="outline" className="w-full">View Profile</Button>
                    </Link>
                    <Button variant="coral" size="icon">
                      <MessageCircle className="w-4 h-4" />
                    </Button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
