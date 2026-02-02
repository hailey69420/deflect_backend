import { useEffect, useRef } from 'react';
import { Zap, Shield, Code2, Users, TrendingUp, Clock } from 'lucide-react';
import { Shoutbox } from '@/components/Shoutbox';
import { ActivityFeed } from '@/components/ActivityFeed';
import { useAppStore } from '@/store';
import gsap from 'gsap';

const stats = [
  { label: 'Total Scripts', value: '1,234', icon: Code2, change: '+12%' },
  { label: 'Active Users', value: '5,678', icon: Users, change: '+8%' },
  { label: 'Downloads', value: '89.2K', icon: TrendingUp, change: '+23%' },
  { label: 'Uptime', value: '99.9%', icon: Clock, change: 'Stable' },
];

const features = [
  {
    icon: Zap,
    title: 'Lightning Fast',
    description: 'Optimized Lua scripts that load in milliseconds with minimal overhead.',
  },
  {
    icon: Shield,
    title: 'Secure by Design',
    description: 'All scripts are verified and sandboxed to ensure your safety.',
  },
  {
    icon: Code2,
    title: 'Easy Integration',
    description: 'Simple C++ loader with one-line script injection.',
  },
];

export function HomePage() {
  const { scripts, currentUser } = useAppStore();
  const heroRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const featuresRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Hero animation
    const heroItems = heroRef.current?.querySelectorAll('.hero-item');
    if (heroItems && heroItems.length > 0) {
      gsap.fromTo(
        heroItems,
        { y: 30, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, stagger: 0.1, ease: 'expo.out' }
      );
    }

    // Stats animation
    const statCards = statsRef.current?.querySelectorAll('.stat-card');
    if (statCards && statCards.length > 0) {
      gsap.fromTo(
        statCards,
        { y: 20, opacity: 0, scale: 0.95 },
        { y: 0, opacity: 1, scale: 1, duration: 0.6, stagger: 0.1, delay: 0.3, ease: 'expo.out' }
      );
    }

    // Features animation
    const featureCards = featuresRef.current?.querySelectorAll('.feature-card');
    if (featureCards && featureCards.length > 0) {
      gsap.fromTo(
        featureCards,
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, stagger: 0.1, delay: 0.5, ease: 'expo.out' }
      );
    }
  }, []);

  const subscribedScripts = scripts.filter((s) => s.subscribed);

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div ref={heroRef} className="relative overflow-hidden rounded-2xl glass p-8">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-transparent to-green-500/10" />
        <div className="relative z-10">
          <div className="hero-item inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 text-purple-400 text-sm mb-4">
            <Zap className="w-4 h-4" />
            <span>Welcome back, {currentUser?.username}!</span>
          </div>
          <h1 className="hero-item text-4xl md:text-5xl font-bold text-white mb-4">
            Deflect <span className="gradient-text">Cloud</span>
          </h1>
          <p className="hero-item text-lg text-gray-400 max-w-2xl">
            The premier Lua script marketplace for C++ projects. Browse, subscribe, and 
            inject powerful scripts with our secure cloud loader.
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div ref={statsRef} className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div
              key={index}
              className="stat-card glass rounded-xl p-4 hover:border-purple-500/30 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-purple-400" />
                </div>
                <span className="text-xs text-green-400 font-medium">{stat.change}</span>
              </div>
              <p className="text-2xl font-bold text-white">{stat.value}</p>
              <p className="text-sm text-gray-500">{stat.label}</p>
            </div>
          );
        })}
      </div>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Column - Shoutbox & Activity */}
        <div className="lg:col-span-2 space-y-6">
          <Shoutbox />
          <ActivityFeed />
        </div>

        {/* Right Column - Features & Subscribed Scripts */}
        <div className="space-y-6">
          {/* Features */}
          <div ref={featuresRef} className="glass rounded-xl p-4">
            <h3 className="font-semibold text-white mb-4">Why Deflect?</h3>
            <div className="space-y-3">
              {features.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={index}
                    className="feature-card flex gap-3 p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                      <Icon className="w-5 h-5 text-purple-400" />
                    </div>
                    <div>
                      <h4 className="font-medium text-white text-sm">{feature.title}</h4>
                      <p className="text-xs text-gray-500 mt-1">{feature.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Subscribed Scripts */}
          <div className="glass rounded-xl p-4">
            <h3 className="font-semibold text-white mb-4">Your Scripts</h3>
            {subscribedScripts.length > 0 ? (
              <div className="space-y-2">
                {subscribedScripts.map((script) => (
                  <div
                    key={script.id}
                    className="flex items-center gap-3 p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-green-500/20 flex items-center justify-center">
                      <Code2 className="w-4 h-4 text-green-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate">{script.name}</p>
                      <p className="text-xs text-gray-500">{script.size}</p>
                    </div>
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <Code2 className="w-10 h-10 text-gray-600 mx-auto mb-2" />
                <p className="text-sm text-gray-500">No subscribed scripts yet</p>
                <p className="text-xs text-gray-600 mt-1">
                  Visit the marketplace to get started
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
