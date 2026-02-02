import { useState, useRef, useEffect } from 'react';
import { Home, ShoppingBag, BookOpen, User, Shield, Code2 } from 'lucide-react';
import { useAppStore } from '@/store';
import { cn } from '@/lib/utils';
import gsap from 'gsap';

interface NavItem {
  id: 'home' | 'marketplace' | 'profile' | 'api-docs';
  label: string;
  icon: React.ElementType;
}

const navItems: NavItem[] = [
  { id: 'home', label: 'Dashboard', icon: Home },
  { id: 'marketplace', label: 'Marketplace', icon: ShoppingBag },
  { id: 'api-docs', label: 'API Docs', icon: BookOpen },
  { id: 'profile', label: 'Profile', icon: User },
];

export function Sidebar() {
  const [expanded, setExpanded] = useState(false);
  const { currentPage, setCurrentPage, currentUser } = useAppStore();
  const sidebarRef = useRef<HTMLDivElement>(null);
  const iconsRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    // Entrance animation
    gsap.fromTo(
      sidebarRef.current,
      { x: -100, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.8, ease: 'expo.out' }
    );

    iconsRef.current.forEach((icon, i) => {
      if (icon) {
        gsap.fromTo(
          icon,
          { scale: 0 },
          { scale: 1, duration: 0.4, delay: 0.2 + i * 0.05, ease: 'back.out(1.7)' }
        );
      }
    });
  }, []);

  const handleMouseMove = (e: React.MouseEvent, index: number) => {
    const icon = iconsRef.current[index];
    if (!icon) return;

    const rect = icon.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const deltaX = (e.clientX - centerX) * 0.1;
    const deltaY = (e.clientY - centerY) * 0.1;

    gsap.to(icon, {
      x: deltaX,
      y: deltaY,
      duration: 0.3,
      ease: 'power2.out',
    });
  };

  const handleMouseLeave = (index: number) => {
    const icon = iconsRef.current[index];
    if (!icon) return;

    gsap.to(icon, {
      x: 0,
      y: 0,
      duration: 0.3,
      ease: 'power2.out',
    });
  };

  return (
    <div
      ref={sidebarRef}
      className={cn(
        'fixed left-4 top-1/2 -translate-y-1/2 z-50 glass-strong rounded-2xl transition-all duration-500 ease-out',
        expanded ? 'w-56' : 'w-20'
      )}
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
    >
      <div className="p-4 flex flex-col items-center gap-6">
        {/* Logo */}
        <div className="flex items-center gap-3 w-full">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-600 to-purple-800 flex items-center justify-center flex-shrink-0">
            <Code2 className="w-6 h-6 text-white" />
          </div>
          {expanded && (
            <span className="font-bold text-lg gradient-text whitespace-nowrap overflow-hidden">
              deflect
            </span>
          )}
        </div>

        {/* Divider */}
        <div className="w-full h-px bg-gradient-to-r from-transparent via-purple-500/30 to-transparent" />

        {/* Navigation */}
        <nav className="flex flex-col gap-3 w-full">
          {navItems.map((item, index) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;

            return (
              <div
                key={item.id}
                ref={(el) => { iconsRef.current[index] = el; }}
                onMouseMove={(e) => handleMouseMove(e, index)}
                onMouseLeave={() => handleMouseLeave(index)}
              >
                <button
                  onClick={() => setCurrentPage(item.id)}
                  className={cn(
                    'w-full flex items-center gap-4 p-3 rounded-xl transition-all duration-300 group',
                    isActive
                      ? 'bg-purple-500/20 border border-purple-500/50 shadow-glow'
                      : 'hover:bg-white/5 border border-transparent'
                  )}
                >
                  <Icon
                    className={cn(
                      'w-5 h-5 flex-shrink-0 transition-colors',
                      isActive ? 'text-purple-400' : 'text-gray-400 group-hover:text-white'
                    )}
                  />
                  {expanded && (
                    <span
                      className={cn(
                        'text-sm font-medium whitespace-nowrap transition-colors',
                        isActive ? 'text-purple-400' : 'text-gray-400 group-hover:text-white'
                      )}
                    >
                      {item.label}
                    </span>
                  )}
                  {isActive && (
                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
                  )}
                </button>
              </div>
            );
          })}
        </nav>

        {/* Divider */}
        <div className="w-full h-px bg-gradient-to-r from-transparent via-purple-500/30 to-transparent" />

        {/* User */}
        <div className="flex items-center gap-3 w-full">
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-green-700 flex items-center justify-center flex-shrink-0">
              <span className="text-sm font-bold text-white">
                {currentUser?.username.charAt(0).toUpperCase()}
              </span>
            </div>
            {currentUser?.role === 'admin' && (
              <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-purple-500 flex items-center justify-center">
                <Shield className="w-2.5 h-2.5 text-white" />
              </div>
            )}
          </div>
          {expanded && (
            <div className="flex flex-col overflow-hidden">
              <span className="text-sm font-medium text-white truncate">
                {currentUser?.username}
              </span>
              <span className="text-xs text-gray-500 capitalize">
                {currentUser?.role}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
