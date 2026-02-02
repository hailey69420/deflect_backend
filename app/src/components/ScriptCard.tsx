import { useRef, useState } from 'react';
import { Trash2, Check, Plus, Download, Code2 } from 'lucide-react';
import type { Script } from '@/types';
import { useAppStore } from '@/store';
import { cn } from '@/lib/utils';
import gsap from 'gsap';

interface ScriptCardProps {
  script: Script;
  index: number;
}

export function ScriptCard({ script, index }: ScriptCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const { toggleSubscription, deleteScript, currentUser } = useAppStore();

  const handleMouseEnter = () => {
    setIsHovered(true);
    if (cardRef.current) {
      gsap.to(cardRef.current, {
        y: -8,
        scale: 1.02,
        duration: 0.3,
        ease: 'power2.out',
      });
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    if (cardRef.current) {
      gsap.to(cardRef.current, {
        y: 0,
        scale: 1,
        duration: 0.3,
        ease: 'power2.out',
      });
    }
  };

  const handleSubscribe = () => {
    toggleSubscription(script.id);
    
    // Button click animation
    if (cardRef.current) {
      gsap.fromTo(
        cardRef.current.querySelector('.subscribe-btn'),
        { scale: 0.95 },
        { scale: 1, duration: 0.2, ease: 'back.out(2)' }
      );
    }
  };

  const handleDelete = () => {
    gsap.to(cardRef.current, {
      scale: 0.9,
      opacity: 0,
      duration: 0.3,
      ease: 'power2.in',
      onComplete: () => deleteScript(script.id),
    });
  };

  const isOwner = currentUser?.username === script.uploadedBy;

  return (
    <div
      ref={cardRef}
      className={cn(
        'relative bg-card border border-border rounded-xl p-5',
        'transition-shadow duration-300',
        isHovered && 'shadow-glow-lg border-purple-500/30'
      )}
      style={{
        animationDelay: `${index * 0.1}s`,
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Delete button for owner */}
      {isOwner && (
        <button
          onClick={handleDelete}
          className={cn(
            'absolute top-3 right-3 p-2 rounded-lg',
            'bg-red-500/10 text-red-400 hover:bg-red-500/20',
            'transition-all duration-300',
            isHovered ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
          )}
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}

      {/* Icon and Info */}
      <div className="flex items-start gap-4 mb-4">
        <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center flex-shrink-0">
          <Code2 className="w-6 h-6 text-purple-400" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-white truncate pr-8">{script.name}</h3>
          <p className="text-sm text-muted-foreground">
            Uploaded by{' '}
            <span className="text-purple-400">{script.uploadedBy}</span>
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {script.uploadedAt} • {script.size}
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-4 mb-4 text-xs text-gray-500">
        <div className="flex items-center gap-1">
          <Download className="w-3.5 h-3.5" />
          <span>{script.downloads || 0}</span>
        </div>
        {script.version && (
          <span className="px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-400">
            v{script.version}
          </span>
        )}
      </div>

      {/* Subscribe Button */}
      <button
        onClick={handleSubscribe}
        className={cn(
          'subscribe-btn w-full py-2.5 px-4 rounded-lg font-medium text-sm',
          'transition-all duration-300 flex items-center justify-center gap-2',
          script.subscribed
            ? 'bg-green-500/20 text-green-400 border border-green-500/30 pulse-subscribed'
            : 'bg-purple-500/20 text-purple-400 border border-purple-500/30 hover:bg-purple-500/30'
        )}
      >
        {script.subscribed ? (
          <>
            <Check className="w-4 h-4" />
            Subscribed
          </>
        ) : (
          <>
            <Plus className="w-4 h-4" />
            Add to Cloud
          </>
        )}
      </button>

      {/* Hover glow effect */}
      <div
        className={cn(
          'absolute inset-0 rounded-xl pointer-events-none',
          'bg-gradient-to-br from-purple-500/5 to-green-500/5',
          'transition-opacity duration-300',
          isHovered ? 'opacity-100' : 'opacity-0'
        )}
      />
    </div>
  );
}
