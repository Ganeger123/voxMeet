import { motion } from 'framer-motion';
import { MessageCircle, Phone, Calendar, Users, Globe, Zap } from 'lucide-react';

const features = [
  {
    icon: Users,
    title: 'Find Partners',
    description: 'Discover language learners worldwide. Filter by language, level, and availability.',
    color: 'coral',
  },
  {
    icon: MessageCircle,
    title: 'Real-time Chat',
    description: 'Connect instantly with text messaging. Practice writing skills naturally.',
    color: 'teal',
  },
  {
    icon: Phone,
    title: 'Voice Calls',
    description: 'Jump on voice calls for real conversation practice. Improve speaking confidence.',
    color: 'accent',
  },
  {
    icon: Calendar,
    title: 'Language Events',
    description: 'Join or host practice sessions. Meet multiple partners in group conversations.',
    color: 'coral',
  },
  {
    icon: Globe,
    title: '50+ Languages',
    description: 'From Spanish to Mandarin, find native speakers and learners for any language.',
    color: 'teal',
  },
  {
    icon: Zap,
    title: 'Quick Match',
    description: 'Get matched instantly with available partners ready to practice now.',
    color: 'accent',
  },
];

const colorClasses = {
  coral: {
    bg: 'bg-coral-light',
    icon: 'text-coral',
  },
  teal: {
    bg: 'bg-teal-light',
    icon: 'text-teal',
  },
  accent: {
    bg: 'bg-peach',
    icon: 'text-accent',
  },
};

export function Features() {
  return (
    <section className="py-24 bg-background">
      <div className="container px-4">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Everything you need to{' '}
            <span className="text-gradient">practice languages</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Connect with native speakers, join conversation events, and track your progress — all in one place.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="group p-6 rounded-2xl bg-card shadow-card hover:shadow-elevated transition-all duration-300 hover:-translate-y-1"
            >
              <div className={`w-12 h-12 rounded-xl ${colorClasses[feature.color as keyof typeof colorClasses].bg} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                <feature.icon className={`w-6 h-6 ${colorClasses[feature.color as keyof typeof colorClasses].icon}`} />
              </div>
              <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
              <p className="text-muted-foreground">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
