import { useState, useRef, useEffect } from 'react';
import { BookOpen, Copy, Check, Terminal, Server, Key, Webhook } from 'lucide-react';
import { cn } from '@/lib/utils';
import gsap from 'gsap';

const endpoints = [
  {
    category: 'Authentication',
    items: [
      {
        method: 'POST',
        endpoint: '/api/v1/auth/login',
        description: 'Authenticate and receive access token',
        code: `curl -X POST https://deflect.cloud/api/v1/auth/login \\
  -H "Content-Type: application/json" \\
  -d '{
    "username": "your_username",
    "password": "your_password"
  }'`,
      },
      {
        method: 'GET',
        endpoint: '/api/v1/auth/verify',
        description: 'Verify current authentication token',
        code: `curl -X GET https://deflect.cloud/api/v1/auth/verify \\
  -H "Authorization: Bearer YOUR_TOKEN"`,
      },
    ],
  },
  {
    category: 'Scripts',
    items: [
      {
        method: 'GET',
        endpoint: '/api/v1/scripts',
        description: 'List all available scripts',
        code: `curl -X GET https://deflect.cloud/api/v1/scripts \\
  -H "Authorization: Bearer YOUR_TOKEN"

// Response
{
  "scripts": [
    {
      "id": "1",
      "name": "aspect-ratio.lua",
      "uploaded_by": "illicit",
      "size": "0.88 KB",
      "subscribed": true
    }
  ]
}`,
      },
      {
        method: 'GET',
        endpoint: '/api/v1/scripts/:id/download',
        description: 'Download a specific script',
        code: `curl -X GET https://deflect.cloud/api/v1/scripts/1/download \\
  -H "Authorization: Bearer YOUR_TOKEN" \\
  --output script.lua`,
      },
      {
        method: 'POST',
        endpoint: '/api/v1/scripts',
        description: 'Upload a new script',
        code: `curl -X POST https://deflect.cloud/api/v1/scripts \\
  -H "Authorization: Bearer YOUR_TOKEN" \\
  -H "Content-Type: multipart/form-data" \\
  -F "file=@script.lua" \\
  -F "name=My Script" \\
  -F "description=A cool script"`,
      },
    ],
  },
  {
    category: 'Subscriptions',
    items: [
      {
        method: 'POST',
        endpoint: '/api/v1/scripts/:id/subscribe',
        description: 'Subscribe to a script',
        code: `curl -X POST https://deflect.cloud/api/v1/scripts/1/subscribe \\
  -H "Authorization: Bearer YOUR_TOKEN"`,
      },
      {
        method: 'DELETE',
        endpoint: '/api/v1/scripts/:id/subscribe',
        description: 'Unsubscribe from a script',
        code: `curl -X DELETE https://deflect.cloud/api/v1/scripts/1/subscribe \\
  -H "Authorization: Bearer YOUR_TOKEN"`,
      },
      {
        method: 'GET',
        endpoint: '/api/v1/subscriptions',
        description: 'Get all subscribed scripts',
        code: `curl -X GET https://deflect.cloud/api/v1/subscriptions \\
  -H "Authorization: Bearer YOUR_TOKEN"`,
      },
    ],
  },
  {
    category: 'C++ Loader',
    items: [
      {
        method: 'GET',
        endpoint: '/api/v1/loader/config',
        description: 'Get loader configuration',
        code: `// C++ Integration Example
#include "deflect_loader.h"

// Initialize the loader
DeflectLoader loader;
loader.initialize("YOUR_API_KEY");

// Fetch subscribed scripts
auto scripts = loader.getSubscribedScripts();

// Load a script
loader.loadScript(scripts[0].id);`,
      },
      {
        method: 'POST',
        endpoint: '/api/v1/loader/execute',
        description: 'Execute Lua code via loader',
        code: `// Execute Lua from C++
const char* luaCode = R"(
    print("Hello from Deflect Cloud!")
    local player = GetLocalPlayer()
    if player then
        print("Player found:", player.name)
    end
)";

loader.executeLua(luaCode);`,
      },
    ],
  },
];

const methodColors: Record<string, string> = {
  GET: 'bg-blue-500/20 text-blue-400',
  POST: 'bg-green-500/20 text-green-400',
  PUT: 'bg-yellow-500/20 text-yellow-400',
  DELETE: 'bg-red-500/20 text-red-400',
};

function CodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative mt-3">
      <pre className="code-block p-4 overflow-x-auto text-sm">
        <code className="text-gray-300 font-mono">{code}</code>
      </pre>
      <button
        onClick={handleCopy}
        className="absolute top-2 right-2 p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
      >
        {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
      </button>
    </div>
  );
}

export function APIDocsPage() {
  const [activeCategory, setActiveCategory] = useState('Authentication');
  const headerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const headerItems = headerRef.current?.querySelectorAll('.header-item');
    if (headerItems && headerItems.length > 0) {
      gsap.fromTo(
        headerItems,
        { y: 30, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, stagger: 0.1, ease: 'expo.out' }
      );
    }

    if (contentRef.current) {
      gsap.fromTo(
        contentRef.current,
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, delay: 0.3, ease: 'expo.out' }
      );
    }
  }, []);

  const activeEndpoints = endpoints.find((e) => e.category === activeCategory);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div ref={headerRef}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h1 className="header-item text-3xl font-bold text-white">API Documentation</h1>
            <p className="header-item text-gray-400">
              Integrate Deflect Cloud into your C++ projects
            </p>
          </div>
        </div>
      </div>

      {/* Quick Start Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Key, title: 'Get API Key', desc: 'Generate your access token' },
          { icon: Terminal, title: 'C++ SDK', desc: 'Download the loader SDK' },
          { icon: Server, title: 'Endpoints', desc: 'Explore available APIs' },
          { icon: Webhook, title: 'Webhooks', desc: 'Real-time notifications' },
        ].map((item, index) => {
          const Icon = item.icon;
          return (
            <div
              key={index}
              className="glass rounded-xl p-4 hover:border-purple-500/30 transition-colors cursor-pointer"
            >
              <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center mb-3">
                <Icon className="w-5 h-5 text-purple-400" />
              </div>
              <h3 className="font-medium text-white text-sm">{item.title}</h3>
              <p className="text-xs text-gray-500 mt-1">{item.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Main Content */}
      <div ref={contentRef} className="grid lg:grid-cols-4 gap-6">
        {/* Sidebar */}
        <div className="lg:col-span-1">
          <div className="glass rounded-xl overflow-hidden sticky top-4">
            <div className="p-4 border-b border-border">
              <h3 className="font-semibold text-white">Categories</h3>
            </div>
            <nav className="p-2">
              {endpoints.map((category) => (
                <button
                  key={category.category}
                  onClick={() => setActiveCategory(category.category)}
                  className={cn(
                    'w-full text-left px-3 py-2 rounded-lg text-sm transition-colors',
                    activeCategory === category.category
                      ? 'bg-purple-500/20 text-purple-400'
                      : 'text-gray-400 hover:bg-white/5 hover:text-white'
                  )}
                >
                  {category.category}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Content */}
        <div className="lg:col-span-3 space-y-6">
          <div className="glass rounded-xl p-6">
            <h2 className="text-xl font-bold text-white mb-6">{activeCategory}</h2>
            
            <div className="space-y-6">
              {activeEndpoints?.items.map((item, index) => (
                <div
                  key={index}
                  className="border border-border rounded-xl overflow-hidden"
                >
                  <div className="p-4 bg-white/5">
                    <div className="flex items-center gap-3 mb-2">
                      <span
                        className={cn(
                          'px-2 py-1 rounded text-xs font-mono font-medium',
                          methodColors[item.method]
                        )}
                      >
                        {item.method}
                      </span>
                      <code className="text-sm text-gray-300 font-mono">{item.endpoint}</code>
                    </div>
                    <p className="text-sm text-gray-400">{item.description}</p>
                  </div>
                  <CodeBlock code={item.code} />
                </div>
              ))}
            </div>
          </div>

          {/* C++ Integration Guide */}
          {activeCategory === 'C++ Loader' && (
            <div className="glass rounded-xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">Integration Guide</h3>
              <div className="space-y-4 text-sm text-gray-400">
                <p>
                  The Deflect Cloud C++ Loader provides a seamless way to load and execute Lua scripts
                  in your applications. Follow these steps to get started:
                </p>
                <ol className="list-decimal list-inside space-y-2 ml-2">
                  <li>Download the SDK from your profile page</li>
                  <li>Include <code className="text-purple-400">deflect_loader.h</code> in your project</li>
                  <li>Initialize with your API key</li>
                  <li>Fetch and load scripts from the cloud</li>
                </ol>
                <div className="mt-4 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                  <p className="text-yellow-400 text-xs">
                    <strong>Note:</strong> Ensure your application has internet access to fetch scripts.
                    Scripts are cached locally for offline use.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
