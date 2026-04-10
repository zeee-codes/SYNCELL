'use client';

import { useMemo, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { safeFetchJson } from '@/lib/safeFetch';
import { getCurrentUserRole } from '@/services/authService';
import type { UserRole } from '@/types/domain';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

export function AIChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const canSend = useMemo(() => input.trim().length > 0 && !loading, [input, loading]);

  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    setInput('');
    setLoading(true);
    const userMsg: ChatMessage = { id: crypto.randomUUID(), role: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);

    let role: UserRole = 'user';
    try {
      role = (await getCurrentUserRole()) || 'user';
    } catch {
      role = 'user';
    }

    const result = await safeFetchJson<{ summary: string; error?: string }>('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role,
        prompt: trimmed,
        context: { source: 'chatbot' },
      }),
    });

    if (!result.ok || !result.data) {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: result.error?.message || 'AI is temporarily unavailable. Please retry.',
        },
      ]);
      setLoading(false);
      return;
    }
    const summary = result.data.summary;

    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: 'assistant', text: summary },
    ]);
    setLoading(false);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="w-[330px] rounded-2xl border border-white/15 bg-slate-950/95 p-4 shadow-2xl backdrop-blur-md">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Syncell AI Assistant</h2>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md p-1 text-slate-300 hover:bg-white/10"
              aria-label="Close chatbot"
            >
              <X size={16} />
            </button>
          </div>
          <div className="h-64 space-y-2 overflow-y-auto rounded-lg border border-white/10 bg-white/5 p-2">
            {messages.length === 0 ? (
              <p className="text-xs text-slate-300">
                Ask about reports, timeline interpretation, or next medical steps.
              </p>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  className={`rounded-lg px-2 py-1 text-xs ${
                    message.role === 'user'
                      ? 'ml-8 bg-cyan-500/20 text-cyan-100'
                      : 'mr-8 bg-white/10 text-slate-100'
                  }`}
                >
                  {message.text}
                </div>
              ))
            )}
          </div>
          <div className="mt-3 flex gap-2">
            <Input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask Syncell AI..."
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  void sendMessage();
                }
              }}
            />
            <Button onClick={() => void sendMessage()} disabled={!canSend}>
              Send
            </Button>
          </div>
        </div>
      ) : (
        <Button className="rounded-full px-4 py-3 shadow-xl" onClick={() => setOpen(true)}>
          <MessageCircle className="mr-2 h-4 w-4" />
          AI
        </Button>
      )}
    </div>
  );
}
