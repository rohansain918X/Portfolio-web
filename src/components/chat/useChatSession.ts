'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getSupabaseBrowser } from '@/lib/supabase/browser';
import type { ChatMode, PublicChatMessage } from '@/lib/supabase/types';

const STORAGE_KEY = 'rs_portfolio_chat_session_v1';
const MESSAGES_STORAGE_KEY = 'rs_portfolio_chat_messages_v1';
const MAX_STORED_MESSAGES = 50;

interface StoredSession {
  sessionId: string;
  sessionToken: string;
  shortCode: string;
  realtimeChannel: string;
}

function readStoredSession(): StoredSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (
      parsed.sessionId &&
      parsed.sessionToken &&
      parsed.realtimeChannel &&
      parsed.shortCode
    ) {
      return parsed as StoredSession;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function saveStoredSession(session: StoredSession | null) {
  if (typeof window === 'undefined') return;
  try {
    if (!session) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore quota/privacy-mode errors
  }
}

function readStoredMessages(): PublicChatMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(MESSAGES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is PublicChatMessage =>
          Boolean(m) &&
          typeof m.id === 'string' &&
          typeof m.sender === 'string' &&
          typeof m.content === 'string' &&
          typeof m.createdAt === 'string'
      )
      .slice(-MAX_STORED_MESSAGES);
  } catch {
    return [];
  }
}

function saveStoredMessages(list: PublicChatMessage[]) {
  if (typeof window === 'undefined') return;
  try {
    if (list.length === 0) {
      window.localStorage.removeItem(MESSAGES_STORAGE_KEY);
    } else {
      window.localStorage.setItem(
        MESSAGES_STORAGE_KEY,
        JSON.stringify(list.slice(-MAX_STORED_MESSAGES))
      );
    }
  } catch {
    // Ignore storage errors
  }
}

interface UseChatSessionOptions {
  onIncomingReply?: () => void;
}

export function useChatSession(options?: UseChatSessionOptions) {
  const [messages, setMessages] = useState<PublicChatMessage[]>([]);
  const [mode, setMode] = useState<ChatMode>('ai');
  const [session, setSession] = useState<StoredSession | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isHydrating, setIsHydrating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedText, setLastFailedText] = useState<string | null>(null);
  const [liveConnected, setLiveConnected] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const hydratedRef = useRef(false);
  const onIncomingReplyRef = useRef(options?.onIncomingReply);

  useEffect(() => {
    onIncomingReplyRef.current = options?.onIncomingReply;
  }, [options?.onIncomingReply]);

  // Persist last 50 messages to localStorage whenever they change (after initial hydrate)
  useEffect(() => {
    if (!hydratedRef.current) return;
    saveStoredMessages(messages);
  }, [messages]);

  // Restore local messages & server session once on mount
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;

    const cachedMsgs = readStoredMessages();
    if (cachedMsgs.length > 0) {
      setMessages(cachedMsgs);
    }

    const stored = readStoredSession();
    if (!stored) return;

    setSession(stored);
    setIsHydrating(true);

    fetch(`/api/chat/session?sessionId=${encodeURIComponent(stored.sessionId)}`, {
      headers: {
        'x-session-token': stored.sessionToken,
      },
      cache: 'no-store',
    })
      .then(async (res) => {
        if (res.status === 403 || res.status === 404) {
          saveStoredSession(null);
          setSession(null);
          return;
        }
        if (!res.ok) return;
        const data = (await res.json()) as {
          configured?: boolean;
          mode?: ChatMode;
          shortCode?: string;
          realtimeChannel?: string;
          messages?: PublicChatMessage[];
        };
        if (data.configured === false) return;
        if (data.mode) setMode(data.mode);
        if (Array.isArray(data.messages)) {
          setMessages(data.messages.slice(-MAX_STORED_MESSAGES));
        }
        if (data.realtimeChannel && data.shortCode) {
          const updated: StoredSession = {
            ...stored,
            shortCode: data.shortCode,
            realtimeChannel: data.realtimeChannel,
          };
          setSession(updated);
          saveStoredSession(updated);
        }
      })
      .catch(() => {
        // Keep localStorage history usable if hydration fails
      })
      .finally(() => {
        setIsHydrating(false);
      });
  }, []);

  // Subscribe to visitor's unguessable Supabase Realtime Broadcast channel
  useEffect(() => {
    const channelName = session?.realtimeChannel;
    if (!channelName) {
      setLiveConnected(false);
      return;
    }

    const supabase = getSupabaseBrowser();
    if (!supabase) {
      setLiveConnected(false);
      return;
    }

    const channel = supabase
      .channel(channelName, {
        config: {
          broadcast: { self: false },
        },
      })
      .on('broadcast', { event: 'new_message' }, ({ payload }) => {
        const data = payload as {
          message?: PublicChatMessage;
          mode?: ChatMode;
        };
        if (data.mode) setMode(data.mode);
        if (data.message?.id) {
          let added = false;
          setMessages((prev) => {
            if (prev.some((m) => m.id === data.message!.id)) return prev;
            added = true;
            return [...prev, data.message!].slice(-MAX_STORED_MESSAGES);
          });
          if (
            added &&
            (data.message.sender === 'rohan' || data.message.sender === 'ai')
          ) {
            onIncomingReplyRef.current?.();
          }
        }
      })
      .on('broadcast', { event: 'session_mode' }, ({ payload }) => {
        const data = payload as { mode?: ChatMode };
        if (data.mode) setMode(data.mode);
      })
      .subscribe((status) => {
        setLiveConnected(status === 'SUBSCRIBED');
      });

    return () => {
      setLiveConnected(false);
      void supabase.removeChannel(channel);
    };
  }, [session?.realtimeChannel]);

  const startNewChat = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    saveStoredSession(null);
    saveStoredMessages([]);
    setSession(null);
    setMessages([]);
    setMode('ai');
    setError(null);
    setLastFailedText(null);
    setIsStreaming(false);
  }, []);

  const sendMessage = useCallback(
    async (rawInput: string, isRetry = false) => {
      const content = rawInput.trim().slice(0, 500);
      if (!content || isStreaming || mode === 'ended') return;

      setError(null);
      setLastFailedText(null);

      const localVisitorId = `local-v-${Date.now()}`;
      const historySnapshot = messages
        .filter((m) => m.sender === 'visitor' || m.sender === 'ai' || m.sender === 'rohan')
        .slice(-12)
        .map((m) => ({
          role: m.sender === 'visitor' ? ('user' as const) : ('model' as const),
          text: m.content,
        }));

      if (!isRetry) {
        const visitorMsg: PublicChatMessage = {
          id: localVisitorId,
          sender: 'visitor',
          content,
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, visitorMsg].slice(-MAX_STORED_MESSAGES));
      }

      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            message: content,
            sessionId: session?.sessionId,
            sessionToken: session?.sessionToken,
            history: historySnapshot,
          }),
        });

        const contentType = res.headers.get('content-type') || '';

        if (!res.ok) {
          let errMessage = 'Could not send message right now.';
          try {
            const data = (await res.json()) as {
              error?: string;
              mode?: ChatMode;
              sessionId?: string;
              shortCode?: string;
              sessionToken?: string;
              realtimeChannel?: string;
            };
            if (data.error) errMessage = data.error;
            if (data.mode === 'ended') setMode('ended');
            if (
              data.sessionId &&
              data.sessionToken &&
              data.shortCode &&
              data.realtimeChannel
            ) {
              const saved: StoredSession = {
                sessionId: data.sessionId,
                sessionToken: data.sessionToken,
                shortCode: data.shortCode,
                realtimeChannel: data.realtimeChannel,
              };
              setSession(saved);
              saveStoredSession(saved);
            }
          } catch {
            // Keep default message
          }
          setError(errMessage);
          setLastFailedText(content);
          setIsStreaming(false);
          return;
        }

        // Human handoff mode returns JSON ack without invoking Gemini
        if (contentType.includes('application/json')) {
          const data = (await res.json()) as {
            mode?: ChatMode;
            sessionId?: string;
            shortCode?: string;
            sessionToken?: string;
            realtimeChannel?: string;
            visitorMessageId?: string;
          };
          if (data.mode) setMode(data.mode);
          if (
            data.sessionId &&
            data.sessionToken &&
            data.shortCode &&
            data.realtimeChannel
          ) {
            const saved: StoredSession = {
              sessionId: data.sessionId,
              sessionToken: data.sessionToken,
              shortCode: data.shortCode,
              realtimeChannel: data.realtimeChannel,
            };
            setSession(saved);
            saveStoredSession(saved);
          }
          if (data.visitorMessageId && !isRetry) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === localVisitorId ? { ...m, id: data.visitorMessageId! } : m
              )
            );
          }
          setIsStreaming(false);
          return;
        }

        const hdrSessionId = res.headers.get('X-Session-Id');
        const hdrShortCode = res.headers.get('X-Session-Short-Code');
        const hdrToken = res.headers.get('X-Session-Token');
        const hdrChannel = res.headers.get('X-Realtime-Channel');
        const hdrVisitorId = res.headers.get('X-Visitor-Message-Id');

        if (hdrSessionId && hdrShortCode && hdrToken && hdrChannel) {
          const updated: StoredSession = {
            sessionId: hdrSessionId,
            shortCode: hdrShortCode,
            sessionToken: hdrToken,
            realtimeChannel: hdrChannel,
          };
          setSession(updated);
          saveStoredSession(updated);
        }

        if (hdrVisitorId && !isRetry) {
          setMessages((prev) =>
            prev.map((m) => (m.id === localVisitorId ? { ...m, id: hdrVisitorId } : m))
          );
        }

        const aiMessageId = `stream-ai-${Date.now()}`;
        setMessages((prev) =>
          [
            ...prev,
            {
              id: aiMessageId,
              sender: 'ai' as const,
              content: '',
              createdAt: new Date().toISOString(),
            },
          ].slice(-MAX_STORED_MESSAGES)
        );

        const reader = res.body?.getReader();
        if (!reader) {
          throw new Error('Missing stream reader');
        }

        const decoder = new TextDecoder();
        let accumulated = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          accumulated += decoder.decode(value, { stream: true });
          const snapshot = accumulated;
          setMessages((prev) =>
            prev.map((m) => (m.id === aiMessageId ? { ...m, content: snapshot } : m))
          );
        }

        if (accumulated.trim()) {
          onIncomingReplyRef.current?.();
        }
      } catch (err) {
        if ((err as { name?: string })?.name !== 'AbortError') {
          setError('Connection interrupted. Please try again.');
          setLastFailedText(content);
        }
      } finally {
        abortRef.current = null;
        setIsStreaming(false);
      }
    },
    [isStreaming, messages, mode, session]
  );

  const retryLast = useCallback(async () => {
    if (!lastFailedText) return;
    await sendMessage(lastFailedText, true);
  }, [lastFailedText, sendMessage]);

  return {
    messages,
    mode,
    session,
    isStreaming,
    isHydrating,
    error,
    lastFailedText,
    liveConnected,
    sendMessage,
    retryLast,
    startNewChat,
  };
}
