import { useState, useEffect, useRef } from 'react';
import { Upload, Search, Filter, Code2 } from 'lucide-react';
import { ScriptCard } from '@/components/ScriptCard';
import { useAppStore } from '@/store';
import { cn } from '@/lib/utils';
import gsap from 'gsap';

export function MarketplacePage() {
  const { scripts } = useAppStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'subscribed' | 'mine'>('all');
  const headerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Header animation
    const headerItems = headerRef.current?.querySelectorAll('.header-item');
    if (headerItems && headerItems.length > 0) {
      gsap.fromTo(
        headerItems,
        { y: 50, opacity: 0 },
        { y: 0, opacity: 1, duration: 1, stagger: 0.1, ease: 'expo.out' }
      );
    }

    // Grid animation
    const scriptCards = gridRef.current?.querySelectorAll('.script-card');
    if (scriptCards && scriptCards.length > 0) {
      gsap.fromTo(
        scriptCards,
        { rotateX: 90, opacity: 0 },
        {
          rotateX: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.1,
          delay: 0.3,
          ease: 'expo.out',
        }
      );
    }
  }, []);

  const filteredScripts = scripts.filter((script) => {
    const matchesSearch = script.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         script.uploadedBy.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (filter === 'subscribed') return matchesSearch && script.subscribed;
    if (filter === 'mine') return matchesSearch && script.uploadedBy === 'hailey';
    return matchesSearch;
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div ref={headerRef} className="relative">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h1 className="header-item text-5xl md:text-7xl font-bold text-white mb-2">
              Marketplace
            </h1>
            <p className="header-item text-gray-400">
              Discover and subscribe to powerful Lua scripts
            </p>
          </div>
          <button className="header-item btn-liquid flex items-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-medium transition-colors">
            <Upload className="w-5 h-5" />
            Upload Script
          </button>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
          <input
            type="text"
            placeholder="Search scripts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-card border border-border rounded-xl text-white placeholder:text-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/30"
          />
        </div>
        <div className="flex gap-2">
          {(['all', 'subscribed', 'mine'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                'px-4 py-3 rounded-xl font-medium text-sm capitalize transition-all',
                filter === f
                  ? 'bg-purple-500/20 text-purple-400 border border-purple-500/50'
                  : 'bg-card text-gray-400 border border-border hover:border-purple-500/30'
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Filter className="w-4 h-4" />
        <span>Showing {filteredScripts.length} scripts</span>
      </div>

      {/* Scripts Grid */}
      {filteredScripts.length > 0 ? (
        <div
          ref={gridRef}
          className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
          style={{ perspective: '1000px' }}
        >
          {filteredScripts.map((script, index) => (
            <div key={script.id} className="script-card" style={{ transformStyle: 'preserve-3d' }}>
              <ScriptCard script={script} index={index} />
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <div className="w-20 h-20 rounded-2xl bg-purple-500/10 flex items-center justify-center mx-auto mb-4">
            <Code2 className="w-10 h-10 text-purple-400" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">No scripts found</h3>
          <p className="text-gray-500">
            Try adjusting your search or filter criteria
          </p>
        </div>
      )}
    </div>
  );
}
