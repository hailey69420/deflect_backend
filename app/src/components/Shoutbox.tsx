import { useState, useRef, useEffect } from 'react';
import { Send, MessageSquare } from 'lucide-react';
import { useAppStore } from '@/store';
import type { ShoutboxMessage } from '@/types';
import { cn } from '@/lib/utils';
import gsap from 'gsap';

export function Shoutbox() {
  const [message, setMessage] = useState('');
  const { messages, addMessage, currentUser } = useAppStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !currentUser) return;

    const newMessage: ShoutboxMessage = {
      id: Date.now().toString(),
      user: currentUser,
      message: message.trim(),
      timestamp: 'Just now',
    };

    addMessage(newMessage);
    setMessage('');

    // Animate new message
    setTimeout(() => {
      const newMsgEl = messagesEndRef.current?.previousElementSibling;
      if (newMsgEl) {
        gsap.fromTo(
          newMsgEl,
          { opacity: 0, y: 20 },
          { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }
        );
      }
    }, 50);
  };

  return (
    <div className="glass rounded-xl overflow-hidden flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
          <MessageSquare className="w-4 h-4 text-purple-400" />
        </div>
        <div>
          <h3 className="font-semibold text-white">Shoutbox</h3>
          <p className="text-xs text-gray-500">Community chat</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-xs text-gray-500">{messages.length} messages</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-80">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              'group flex gap-3 p-3 rounded-lg transition-colors',
              'hover:bg-white/5'
            )}
          >
            <div
              className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold',
                msg.user.role === 'admin'
                  ? 'bg-purple-500/30 text-purple-400'
                  : msg.user.role === 'developer'
                  ? 'bg-green-500/30 text-green-400'
                  : 'bg-gray-500/30 text-gray-400'
              )}
            >
              {msg.user.username.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span
                  className={cn(
                    'text-sm font-medium',
                    msg.user.role === 'admin'
                      ? 'text-purple-400'
                      : msg.user.role === 'developer'
                      ? 'text-green-400'
                      : 'text-white'
                  )}
                >
                  {msg.user.username}
                </span>
                <span className="text-xs text-gray-500">{msg.timestamp}</span>
              </div>
              <p className="text-sm text-gray-300 break-words">{msg.message}</p>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="p-4 border-t border-border flex gap-2"
      >
        <input
          ref={inputRef}
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 bg-black/50 border border-purple-500/30 rounded-lg px-4 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/30"
        />
        <button
          type="submit"
          disabled={!message.trim()}
          className={cn(
            'p-2 rounded-lg transition-all duration-300',
            message.trim()
              ? 'bg-purple-500 text-white hover:bg-purple-600'
              : 'bg-gray-700 text-gray-500 cursor-not-allowed'
          )}
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
