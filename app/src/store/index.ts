import { create } from 'zustand';
import type { Script, User, ShoutboxMessage, ActivityItem } from '@/types';

interface AppState {
  // User
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  
  // Scripts
  scripts: Script[];
  setScripts: (scripts: Script[]) => void;
  toggleSubscription: (scriptId: string) => void;
  deleteScript: (scriptId: string) => void;
  
  // Shoutbox
  messages: ShoutboxMessage[];
  addMessage: (message: ShoutboxMessage) => void;
  
  // Activity
  activities: ActivityItem[];
  addActivity: (activity: ActivityItem) => void;
  
  // Navigation
  currentPage: 'home' | 'marketplace' | 'profile' | 'api-docs';
  setCurrentPage: (page: 'home' | 'marketplace' | 'profile' | 'api-docs') => void;
}

export const useAppStore = create<AppState>((set) => ({
  // User
  currentUser: {
    id: '1',
    username: 'hailey',
    role: 'admin',
    joinedAt: '2024-01-15',
    scriptsCount: 12,
    subscriptionsCount: 5,
    bio: 'Lua developer & C++ enthusiast',
  },
  setCurrentUser: (user) => set({ currentUser: user }),
  
  // Scripts
  scripts: [
    {
      id: '1',
      name: 'aspect-ratio.lua',
      uploadedBy: 'illicit',
      uploadedAt: 'Jan 29, 2026',
      size: '0.88 KB',
      subscribed: true,
      downloads: 234,
      version: '1.0.0',
    },
    {
      id: '2',
      name: 'fast-stop.lua',
      uploadedBy: 'illicit',
      uploadedAt: 'Jan 29, 2026',
      size: '2.19 KB',
      subscribed: false,
      downloads: 189,
      version: '1.2.0',
    },
    {
      id: '3',
      name: 'noduckcooldown.lua',
      uploadedBy: 'illicit',
      uploadedAt: 'Jan 28, 2026',
      size: '0.76 KB',
      subscribed: true,
      downloads: 456,
      version: '2.0.0',
    },
    {
      id: '4',
      name: 'oof-arrows.lua',
      uploadedBy: 'illicit',
      uploadedAt: 'Jan 28, 2026',
      size: '7.9 KB',
      subscribed: false,
      downloads: 123,
      version: '1.0.5',
    },
    {
      id: '5',
      name: 'rageaimbot.lua',
      uploadedBy: 'hailey',
      uploadedAt: 'Jan 28, 2026',
      size: '4.52 KB',
      subscribed: false,
      downloads: 892,
      version: '3.1.0',
    },
    {
      id: '6',
      name: 'velocity-graph.lua',
      uploadedBy: 'illicit',
      uploadedAt: 'Jan 28, 2026',
      size: '2.15 KB',
      subscribed: false,
      downloads: 567,
      version: '1.1.0',
    },
  ],
  setScripts: (scripts) => set({ scripts }),
  toggleSubscription: (scriptId) =>
    set((state) => ({
      scripts: state.scripts.map((s) =>
        s.id === scriptId ? { ...s, subscribed: !s.subscribed } : s
      ),
    })),
  deleteScript: (scriptId) =>
    set((state) => ({
      scripts: state.scripts.filter((s) => s.id !== scriptId),
    })),
  
  // Shoutbox
  messages: [
    {
      id: '1',
      user: { id: '2', username: 'illicit', role: 'developer', joinedAt: '2024-01-01', scriptsCount: 45, subscriptionsCount: 3 },
      message: 'Just uploaded a new velocity graph script! Check it out 🚀',
      timestamp: '2 minutes ago',
    },
    {
      id: '2',
      user: { id: '3', username: 'synapse', role: 'user', joinedAt: '2024-02-01', scriptsCount: 2, subscriptionsCount: 15 },
      message: 'Thanks for the fast-stop script, works perfectly!',
      timestamp: '15 minutes ago',
    },
    {
      id: '3',
      user: { id: '1', username: 'hailey', role: 'admin', joinedAt: '2024-01-15', scriptsCount: 12, subscriptionsCount: 5 },
      message: 'New API endpoints are live. Check the docs for details.',
      timestamp: '1 hour ago',
    },
    {
      id: '4',
      user: { id: '4', username: 'nova', role: 'user', joinedAt: '2024-03-01', scriptsCount: 0, subscriptionsCount: 8 },
      message: 'Anyone know how to integrate with the C++ loader?',
      timestamp: '2 hours ago',
    },
  ],
  addMessage: (message) =>
    set((state) => ({
      messages: [message, ...state.messages].slice(0, 50),
    })),
  
  // Activity
  activities: [
    {
      id: '1',
      type: 'upload',
      user: { id: '2', username: 'illicit', role: 'developer', joinedAt: '2024-01-01', scriptsCount: 45, subscriptionsCount: 3 },
      script: { id: '6', name: 'velocity-graph.lua', uploadedBy: 'illicit', uploadedAt: 'Jan 28, 2026', size: '2.15 KB', subscribed: false },
      timestamp: '2 minutes ago',
    },
    {
      id: '2',
      type: 'subscribe',
      user: { id: '3', username: 'synapse', role: 'user', joinedAt: '2024-02-01', scriptsCount: 2, subscriptionsCount: 15 },
      script: { id: '2', name: 'fast-stop.lua', uploadedBy: 'illicit', uploadedAt: 'Jan 29, 2026', size: '2.19 KB', subscribed: false },
      timestamp: '15 minutes ago',
    },
    {
      id: '3',
      type: 'update',
      user: { id: '2', username: 'illicit', role: 'developer', joinedAt: '2024-01-01', scriptsCount: 45, subscriptionsCount: 3 },
      script: { id: '1', name: 'aspect-ratio.lua', uploadedBy: 'illicit', uploadedAt: 'Jan 29, 2026', size: '0.88 KB', subscribed: true },
      timestamp: '1 hour ago',
    },
    {
      id: '4',
      type: 'subscribe',
      user: { id: '5', username: 'phantom', role: 'user', joinedAt: '2024-02-15', scriptsCount: 1, subscriptionsCount: 12 },
      script: { id: '3', name: 'noduckcooldown.lua', uploadedBy: 'illicit', uploadedAt: 'Jan 28, 2026', size: '0.76 KB', subscribed: true },
      timestamp: '3 hours ago',
    },
  ],
  addActivity: (activity) =>
    set((state) => ({
      activities: [activity, ...state.activities].slice(0, 20),
    })),
  
  // Navigation
  currentPage: 'home',
  setCurrentPage: (page) => set({ currentPage: page }),
}));
