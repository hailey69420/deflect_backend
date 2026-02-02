import { Upload, Plus, Minus, RefreshCw } from 'lucide-react';
import { useAppStore } from '@/store';
import type { ActivityItem } from '@/types';
import { cn } from '@/lib/utils';

const activityIcons = {
  upload: { icon: Upload, color: 'text-purple-400', bg: 'bg-purple-500/20' },
  subscribe: { icon: Plus, color: 'text-green-400', bg: 'bg-green-500/20' },
  unsubscribe: { icon: Minus, color: 'text-red-400', bg: 'bg-red-500/20' },
  update: { icon: RefreshCw, color: 'text-blue-400', bg: 'bg-blue-500/20' },
};

function ActivityItemComponent({ activity }: { activity: ActivityItem }) {
  const config = activityIcons[activity.type];
  const Icon = config.icon;

  return (
    <div className="flex items-start gap-3 p-3 rounded-lg hover:bg-white/5 transition-colors">
      <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0', config.bg)}>
        <Icon className={cn('w-4 h-4', config.color)} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-300">
          <span
            className={cn(
              'font-medium',
              activity.user.role === 'admin'
                ? 'text-purple-400'
                : activity.user.role === 'developer'
                ? 'text-green-400'
                : 'text-white'
            )}
          >
            {activity.user.username}
          </span>{' '}
          {activity.type === 'upload' && 'uploaded'}
          {activity.type === 'subscribe' && 'subscribed to'}
          {activity.type === 'unsubscribe' && 'unsubscribed from'}
          {activity.type === 'update' && 'updated'}{' '}
          {activity.script && (
            <span className="text-purple-400 font-medium">{activity.script.name}</span>
          )}
        </p>
        <p className="text-xs text-gray-500 mt-1">{activity.timestamp}</p>
      </div>
    </div>
  );
}

export function ActivityFeed() {
  const { activities } = useAppStore();

  return (
    <div className="glass rounded-xl overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <h3 className="font-semibold text-white">Recent Activity</h3>
        <p className="text-xs text-gray-500 mt-1">Latest actions from the community</p>
      </div>

      {/* Activities */}
      <div className="p-2 space-y-1 max-h-80 overflow-y-auto">
        {activities.map((activity) => (
          <ActivityItemComponent key={activity.id} activity={activity} />
        ))}
      </div>
    </div>
  );
}
