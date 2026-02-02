import { useEffect } from 'react';
import { ParticleBackground } from '@/components/ParticleBackground';
import { Sidebar } from '@/components/Sidebar';
import { HomePage } from '@/pages/HomePage';
import { MarketplacePage } from '@/pages/MarketplacePage';
import { ProfilePage } from '@/pages/ProfilePage';
import { APIDocsPage } from '@/pages/APIDocsPage';
import { useAppStore } from '@/store';
import { cn } from '@/lib/utils';

function App() {
  const { currentPage } = useAppStore();

  useEffect(() => {
    // Add noise overlay
    const noise = document.createElement('div');
    noise.className = 'noise-overlay';
    document.body.appendChild(noise);

    return () => {
      document.body.removeChild(noise);
    };
  }, []);

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <HomePage />;
      case 'marketplace':
        return <MarketplacePage />;
      case 'profile':
        return <ProfilePage />;
      case 'api-docs':
        return <APIDocsPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen bg-black text-white overflow-x-hidden">
      {/* Particle Background */}
      <ParticleBackground />

      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <main
        className={cn(
          'min-h-screen transition-all duration-500',
          'pl-28 pr-4 py-8 md:pl-32 md:pr-8 lg:pr-12'
        )}
      >
        <div className="max-w-7xl mx-auto relative z-10">
          {renderPage()}
        </div>
      </main>
    </div>
  );
}

export default App;
