'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Lock,
  LogOut,
  MailOpen,
  RefreshCw,
  Trash2,
} from 'lucide-react';

interface InboxMessage {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  project_type?: string | null;
  timeline?: string | null;
  budget_range?: string | null;
  message: string;
  is_read: boolean;
  created_at: string;
}

export function AdminDashboard({ initialAuthenticated }: { initialAuthenticated: boolean }) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [activeChats, setActiveChats] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const fetchMessages = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/admin/messages', { cache: 'no-store' });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        messages?: InboxMessage[];
        activeChatSessions?: number;
        error?: string;
      };
      if (!res.ok) {
        setLoadError(data.error || 'Could not load messages.');
        return;
      }
      setMessages(data.messages ?? []);
      setActiveChats(data.activeChatSessions ?? 0);
    } catch {
      setLoadError('Network error while loading messages.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) {
      void fetchMessages();
    }
  }, [authenticated, fetchMessages]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setAuthError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setAuthError(data.error || 'Sign-in failed.');
        return;
      }
      setPassword('');
      setAuthenticated(true);
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    setAuthenticated(false);
    setMessages([]);
  };

  const toggleRead = async (msg: InboxMessage) => {
    const next = !msg.is_read;
    const res = await fetch('/api/admin/messages', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: msg.id, isRead: next }),
    });
    if (res.ok) {
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, is_read: next } : m))
      );
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/admin/messages?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== id));
    }
  };

  if (!authenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-black px-5 text-white">
        <div className="w-full max-w-sm border border-white/18 bg-neutral-950 p-7">
          <div className="mb-6 flex items-center justify-between">
            <span className="inline-flex h-8 w-8 items-center justify-center border border-white/20">
              <Lock className="h-3.5 w-3.5 text-neutral-300" aria-hidden="true" />
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-neutral-400 transition-colors hover:text-white"
            >
              <ArrowLeft className="h-3 w-3" aria-hidden="true" />
              <span>Portfolio</span>
            </Link>
          </div>

          <h1 className="font-display text-2xl font-medium tracking-tight">
            Admin Inbox
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-neutral-500">
            Enter your{' '}
            <code className="font-mono text-neutral-300">ADMIN_PASSWORD</code>{' '}
            from <code className="font-mono text-neutral-300">.env.local</code>{' '}
            to read contact messages.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="admin-password"
                className="block text-[10px] uppercase tracking-[0.22em] text-neutral-400"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-2 w-full border border-white/20 bg-black px-3 py-2.5 text-sm text-white focus:border-white focus:outline-none"
              />
            </div>

            {authError && (
              <p role="alert" className="text-xs text-neutral-300">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn || !password}
              className="w-full border border-white bg-white py-2.5 text-xs font-medium uppercase tracking-[0.2em] text-black transition-colors hover:bg-neutral-200 disabled:opacity-50"
            >
              {loggingIn ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const unreadCount = messages.filter((m) => !m.is_read).length;

  return (
    <main className="min-h-screen bg-black px-5 py-10 text-white sm:px-8 lg:px-12">
      <div className="mx-auto max-w-5xl">
        <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-3xl px-6 py-5">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-neutral-500 transition-colors hover:text-white"
            >
              <ArrowLeft className="h-3 w-3" aria-hidden="true" />
              <span>Back to portfolio</span>
            </Link>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
              Contact Inbox
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void fetchMessages()}
              disabled={loading}
              className="glass-panel inline-flex items-center gap-2 rounded-full px-4 py-2 text-[11px] uppercase tracking-[0.18em] text-neutral-300 transition-colors hover:border-white/30 hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="glass-panel inline-flex items-center gap-2 rounded-full px-4 py-2 text-[11px] uppercase tracking-[0.18em] text-neutral-300 transition-colors hover:border-white/30 hover:bg-white hover:text-black"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="glass-panel rounded-2xl p-5">
            <p className="text-[10px] uppercase tracking-[0.22em] text-neutral-500">
              Total Messages
            </p>
            <p className="mt-2 font-display text-2xl">{messages.length}</p>
          </div>
          <div className="glass-panel rounded-2xl p-5">
            <p className="text-[10px] uppercase tracking-[0.22em] text-neutral-500">
              Unread
            </p>
            <p className="mt-2 font-display text-2xl">{unreadCount}</p>
          </div>
          <div className="glass-panel rounded-2xl p-5">
            <p className="text-[10px] uppercase tracking-[0.22em] text-neutral-500">
              Active Chat Sessions
            </p>
            <p className="mt-2 font-display text-2xl">{activeChats}</p>
          </div>
        </div>

        {loadError && (
          <div className="mt-6 border border-white/25 bg-neutral-950 p-4 text-xs text-neutral-300">
            {loadError}
          </div>
        )}

        <div className="mt-8 space-y-4">
          {!loading && messages.length === 0 && !loadError && (
            <div className="border border-white/12 bg-neutral-950 p-10 text-center text-sm text-neutral-500">
              No contact messages yet.
            </div>
          )}

          {messages.map((msg) => (
            <article
              key={msg.id}
              className={`glass-panel rounded-2xl p-5 sm:p-6 ${
                msg.is_read ? 'opacity-80' : 'border-white/25'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    {!msg.is_read && (
                      <span className="h-1.5 w-1.5 rounded-full bg-white" aria-label="Unread" />
                    )}
                    <h2 className="font-display text-lg font-medium text-white">
                      {msg.name}
                    </h2>
                  </div>
                  <a
                    href={`mailto:${msg.email}`}
                    className="mt-0.5 inline-block text-xs text-neutral-400 hover:text-white"
                  >
                    {msg.email}
                  </a>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase tracking-[0.18em] text-neutral-500">
                    {new Date(msg.created_at).toLocaleString('en-IN', {
                      timeZone: 'Asia/Kolkata',
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    IST
                  </span>
                </div>
              </div>

              {(msg.phone || msg.project_type || msg.timeline || msg.budget_range) && (
                <div className="mt-3 flex flex-wrap gap-2 text-[10px] uppercase tracking-[0.16em] text-neutral-300">
                  {msg.project_type && (
                    <span className="rounded-full bg-white/[0.07] px-2.5 py-1">
                      {msg.project_type}
                    </span>
                  )}
                  {msg.timeline && (
                    <span className="rounded-full bg-white/[0.07] px-2.5 py-1">
                      {msg.timeline}
                    </span>
                  )}
                  {msg.budget_range && (
                    <span className="rounded-full bg-white/[0.07] px-2.5 py-1">
                      {msg.budget_range}
                    </span>
                  )}
                  {msg.phone && (
                    <span className="rounded-full bg-white/[0.07] px-2.5 py-1">
                      {msg.phone}
                    </span>
                  )}
                </div>
              )}

              <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-neutral-200">
                {msg.message}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void toggleRead(msg)}
                  className="inline-flex items-center gap-1.5 border border-white/20 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-neutral-300 transition-colors hover:border-white hover:text-white"
                >
                  {msg.is_read ? (
                    <>
                      <MailOpen className="h-3 w-3" />
                      <span>Mark unread</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-3 w-3" />
                      <span>Mark read</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(msg.id)}
                  className="inline-flex items-center gap-1.5 border border-white/15 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-neutral-500 transition-colors hover:border-white/40 hover:text-white"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Delete</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
