import { useState, useRef, useEffect } from 'react';
import { User, Shield, Code2, Download, Calendar, Edit2, Save, Mail, Globe, Github } from 'lucide-react';
import { useAppStore } from '@/store';
import { cn } from '@/lib/utils';
import gsap from 'gsap';

export function ProfilePage() {
  const { currentUser, scripts } = useAppStore();
  const [isEditing, setIsEditing] = useState(false);
  const [bio, setBio] = useState(currentUser?.bio || '');
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const profileItems = profileRef.current?.querySelectorAll('.profile-item');
    if (profileItems && profileItems.length > 0) {
      gsap.fromTo(
        profileItems,
        { y: 30, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, stagger: 0.1, ease: 'expo.out' }
      );
    }
  }, []);

  const userScripts = scripts.filter((s) => s.uploadedBy === currentUser?.username);
  const subscribedScripts = scripts.filter((s) => s.subscribed);
  const totalDownloads = userScripts.reduce((acc, s) => acc + (s.downloads || 0), 0);

  const handleSaveBio = () => {
    setIsEditing(false);
    // In a real app, this would update the user profile
  };

  if (!currentUser) {
    return (
      <div className="text-center py-16">
        <User className="w-16 h-16 text-gray-600 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Not logged in</h2>
        <p className="text-gray-500">Please log in to view your profile</p>
      </div>
    );
  }

  return (
    <div ref={profileRef} className="space-y-8">
      {/* Profile Header */}
      <div className="glass rounded-2xl p-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-transparent to-green-500/10" />
        
        <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-6">
          {/* Avatar */}
          <div className="profile-item relative">
            <div className="w-24 h-24 md:w-32 md:h-32 rounded-2xl bg-gradient-to-br from-purple-600 to-purple-800 flex items-center justify-center">
              <span className="text-4xl md:text-5xl font-bold text-white">
                {currentUser.username.charAt(0).toUpperCase()}
              </span>
            </div>
            {currentUser.role === 'admin' && (
              <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center border-4 border-black">
                <Shield className="w-4 h-4 text-white" />
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 text-center md:text-left">
            <div className="profile-item flex items-center justify-center md:justify-start gap-3 mb-2">
              <h1 className="text-3xl md:text-4xl font-bold text-white">
                {currentUser.username}
              </h1>
              <span
                className={cn(
                  'px-3 py-1 rounded-full text-xs font-medium capitalize',
                  currentUser.role === 'admin'
                    ? 'bg-purple-500/20 text-purple-400'
                    : currentUser.role === 'developer'
                    ? 'bg-green-500/20 text-green-400'
                    : 'bg-gray-500/20 text-gray-400'
                )}
              >
                {currentUser.role}
              </span>
            </div>

            <div className="profile-item flex items-center justify-center md:justify-start gap-4 text-sm text-gray-500 mb-4">
              <div className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                <span>Joined {currentUser.joinedAt}</span>
              </div>
              <div className="flex items-center gap-1">
                <Code2 className="w-4 h-4" />
                <span>{userScripts.length} scripts</span>
              </div>
              <div className="flex items-center gap-1">
                <Download className="w-4 h-4" />
                <span>{totalDownloads} downloads</span>
              </div>
            </div>

            {/* Bio */}
            <div className="profile-item">
              {isEditing ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Add a bio..."
                    className="flex-1 max-w-md px-4 py-2 bg-black/50 border border-purple-500/30 rounded-lg text-white text-sm focus:outline-none focus:border-purple-500"
                    autoFocus
                  />
                  <button
                    onClick={handleSaveBio}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                  >
                    <Save className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-center md:justify-start gap-2">
                  <p className="text-gray-400">
                    {bio || 'No bio yet'}
                  </p>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="p-1 text-gray-500 hover:text-purple-400 transition-colors"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Scripts', value: userScripts.length, icon: Code2 },
          { label: 'Subscriptions', value: subscribedScripts.length, icon: Download },
          { label: 'Downloads', value: totalDownloads, icon: Download },
          { label: 'Reputation', value: '1.2K', icon: User },
        ].map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div
              key={index}
              className="profile-item glass rounded-xl p-4 text-center hover:border-purple-500/30 transition-colors"
            >
              <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center mx-auto mb-2">
                <Icon className="w-5 h-5 text-purple-400" />
              </div>
              <p className="text-2xl font-bold text-white">{stat.value}</p>
              <p className="text-sm text-gray-500">{stat.label}</p>
            </div>
          );
        })}
      </div>

      {/* Two Column Layout */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* My Scripts */}
        <div className="glass rounded-xl overflow-hidden">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <h3 className="font-semibold text-white">My Scripts</h3>
            <span className="text-sm text-gray-500">{userScripts.length} total</span>
          </div>
          <div className="p-2 max-h-80 overflow-y-auto">
            {userScripts.length > 0 ? (
              <div className="space-y-1">
                {userScripts.map((script) => (
                  <div
                    key={script.id}
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                      <Code2 className="w-5 h-5 text-purple-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white font-medium truncate">{script.name}</p>
                      <p className="text-xs text-gray-500">
                        {script.downloads} downloads • {script.size}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'px-2 py-1 rounded-full text-xs',
                        script.subscribed
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-gray-500/20 text-gray-400'
                      )}
                    >
                      {script.subscribed ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Code2 className="w-10 h-10 text-gray-600 mx-auto mb-2" />
                <p className="text-sm text-gray-500">No scripts uploaded yet</p>
              </div>
            )}
          </div>
        </div>

        {/* Subscribed Scripts */}
        <div className="glass rounded-xl overflow-hidden">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <h3 className="font-semibold text-white">Subscribed</h3>
            <span className="text-sm text-gray-500">{subscribedScripts.length} active</span>
          </div>
          <div className="p-2 max-h-80 overflow-y-auto">
            {subscribedScripts.length > 0 ? (
              <div className="space-y-1">
                {subscribedScripts.map((script) => (
                  <div
                    key={script.id}
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                      <Code2 className="w-5 h-5 text-green-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white font-medium truncate">{script.name}</p>
                      <p className="text-xs text-gray-500">
                        by {script.uploadedBy} • {script.size}
                      </p>
                    </div>
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Download className="w-10 h-10 text-gray-600 mx-auto mb-2" />
                <p className="text-sm text-gray-500">No active subscriptions</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Social Links */}
      <div className="glass rounded-xl p-4">
        <h3 className="font-semibold text-white mb-4">Connect</h3>
        <div className="flex gap-3">
          {[
            { icon: Github, label: 'GitHub' },
            { icon: Globe, label: 'Website' },
            { icon: Mail, label: 'Email' },
          ].map((social, index) => {
            const Icon = social.icon;
            return (
              <button
                key={index}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
              >
                <Icon className="w-4 h-4" />
                <span className="text-sm">{social.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
