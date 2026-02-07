import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Globe, ArrowRight, Plus, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

const LANGUAGES = [
  'English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese', 'Russian',
  'Chinese', 'Japanese', 'Korean', 'Arabic', 'Hindi', 'Dutch', 'Polish',
  'Swedish', 'Norwegian', 'Danish', 'Finnish', 'Greek', 'Turkish', 'Vietnamese',
];

const COUNTRIES = [
  'United States', 'United Kingdom', 'Canada', 'Australia', 'Germany', 'France',
  'Spain', 'Italy', 'Brazil', 'Mexico', 'Japan', 'South Korea', 'China', 'India',
  'Russia', 'Netherlands', 'Sweden', 'Norway', 'Poland', 'Turkey', 'Argentina',
];

const LEVELS = ['beginner', 'intermediate', 'advanced', 'native'] as const;

type LanguageEntry = {
  language: string;
  level: typeof LEVELS[number];
  isLearning: boolean;
};

export default function Onboarding() {
  const [step, setStep] = useState(1);
  const [country, setCountry] = useState('');
  const [bio, setBio] = useState('');
  const [speakLanguages, setSpeakLanguages] = useState<LanguageEntry[]>([
    { language: '', level: 'native', isLearning: false }
  ]);
  const [learnLanguages, setLearnLanguages] = useState<LanguageEntry[]>([
    { language: '', level: 'beginner', isLearning: true }
  ]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const addLanguage = (isLearning: boolean) => {
    const newEntry: LanguageEntry = {
      language: '',
      level: isLearning ? 'beginner' : 'intermediate',
      isLearning
    };
    if (isLearning) {
      setLearnLanguages([...learnLanguages, newEntry]);
    } else {
      setSpeakLanguages([...speakLanguages, newEntry]);
    }
  };

  const removeLanguage = (index: number, isLearning: boolean) => {
    if (isLearning) {
      setLearnLanguages(learnLanguages.filter((_, i) => i !== index));
    } else {
      setSpeakLanguages(speakLanguages.filter((_, i) => i !== index));
    }
  };

  const updateLanguage = (index: number, field: keyof LanguageEntry, value: string, isLearning: boolean) => {
    const setter = isLearning ? setLearnLanguages : setSpeakLanguages;
    const languages = isLearning ? learnLanguages : speakLanguages;
    setter(languages.map((lang, i) => 
      i === index ? { ...lang, [field]: value } : lang
    ));
  };

  const handleSubmit = async () => {
    if (!user) return;
    setLoading(true);

    try {
      // Update profile
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ country, bio })
        .eq('id', user.id);

      if (profileError) throw profileError;

      // Insert languages
      const allLanguages = [
        ...speakLanguages.filter(l => l.language).map(l => ({
          user_id: user.id,
          language: l.language,
          level: l.level,
          is_learning: false
        })),
        ...learnLanguages.filter(l => l.language).map(l => ({
          user_id: user.id,
          language: l.language,
          level: l.level,
          is_learning: true
        }))
      ];

      if (allLanguages.length > 0) {
        const { error: langError } = await supabase
          .from('user_languages')
          .insert(allLanguages);

        if (langError) throw langError;
      }

      toast({
        title: 'Profile complete!',
        description: "You're ready to start practicing.",
      });
      navigate('/dashboard');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Something went wrong';
      toast({
        title: 'Error saving profile',
        description: message,
        variant: 'destructive',
      });
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-surface py-12 px-4">
      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -right-40 w-80 h-80 bg-coral-light rounded-full blur-3xl opacity-60" />
        <div className="absolute bottom-1/4 -left-40 w-96 h-96 bg-teal-light rounded-full blur-3xl opacity-60" />
      </div>

      <div className="max-w-xl mx-auto relative z-10">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="w-10 h-10 rounded-xl bg-gradient-hero flex items-center justify-center">
            <Globe className="w-6 h-6 text-white" />
          </div>
          <span className="text-2xl font-bold">LinguaConnect</span>
        </div>

        {/* Progress */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-2 rounded-full transition-all ${
                s <= step ? 'w-12 bg-coral' : 'w-8 bg-muted'
              }`}
            />
          ))}
        </div>

        <motion.div
          key={step}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="bg-card rounded-2xl shadow-elevated p-8"
        >
          {step === 1 && (
            <>
              <h2 className="text-2xl font-bold mb-2">Where are you from?</h2>
              <p className="text-muted-foreground mb-6">This helps us connect you with learners worldwide</p>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Country</Label>
                  <Select value={country} onValueChange={setCountry}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select your country" />
                    </SelectTrigger>
                    <SelectContent>
                      {COUNTRIES.map((c) => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Bio (optional)</Label>
                  <Textarea
                    placeholder="Tell others about yourself..."
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={3}
                  />
                </div>
              </div>

              <Button 
                variant="coral" 
                className="w-full mt-6" 
                size="lg"
                onClick={() => setStep(2)}
                disabled={!country}
              >
                Continue <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="text-2xl font-bold mb-2">Languages you speak</h2>
              <p className="text-muted-foreground mb-6">Add languages you can help others learn</p>

              <div className="space-y-4">
                {speakLanguages.map((lang, index) => (
                  <div key={index} className="flex gap-2">
                    <Select 
                      value={lang.language} 
                      onValueChange={(v) => updateLanguage(index, 'language', v, false)}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Select language" />
                      </SelectTrigger>
                      <SelectContent>
                        {LANGUAGES.map((l) => (
                          <SelectItem key={l} value={l}>{l}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select 
                      value={lang.level} 
                      onValueChange={(v) => updateLanguage(index, 'level', v, false)}
                    >
                      <SelectTrigger className="w-36">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {LEVELS.map((l) => (
                          <SelectItem key={l} value={l} className="capitalize">{l}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {speakLanguages.length > 1 && (
                      <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={() => removeLanguage(index, false)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => addLanguage(false)}
                >
                  <Plus className="w-4 h-4 mr-2" /> Add another language
                </Button>
              </div>

              <div className="flex gap-3 mt-6">
                <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button 
                  variant="coral" 
                  className="flex-1"
                  onClick={() => setStep(3)}
                  disabled={!speakLanguages.some(l => l.language)}
                >
                  Continue <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h2 className="text-2xl font-bold mb-2">Languages you're learning</h2>
              <p className="text-muted-foreground mb-6">What languages do you want to practice?</p>

              <div className="space-y-4">
                {learnLanguages.map((lang, index) => (
                  <div key={index} className="flex gap-2">
                    <Select 
                      value={lang.language} 
                      onValueChange={(v) => updateLanguage(index, 'language', v, true)}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Select language" />
                      </SelectTrigger>
                      <SelectContent>
                        {LANGUAGES.map((l) => (
                          <SelectItem key={l} value={l}>{l}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select 
                      value={lang.level} 
                      onValueChange={(v) => updateLanguage(index, 'level', v, true)}
                    >
                      <SelectTrigger className="w-36">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {LEVELS.filter(l => l !== 'native').map((l) => (
                          <SelectItem key={l} value={l} className="capitalize">{l}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {learnLanguages.length > 1 && (
                      <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={() => removeLanguage(index, true)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => addLanguage(true)}
                >
                  <Plus className="w-4 h-4 mr-2" /> Add another language
                </Button>
              </div>

              <div className="flex gap-3 mt-6">
                <Button variant="outline" className="flex-1" onClick={() => setStep(2)}>
                  Back
                </Button>
                <Button 
                  variant="coral" 
                  className="flex-1"
                  onClick={handleSubmit}
                  disabled={loading || !learnLanguages.some(l => l.language)}
                >
                  {loading ? 'Saving...' : 'Complete Setup'}
                </Button>
              </div>
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
}
