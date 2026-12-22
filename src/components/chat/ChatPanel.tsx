'use client';

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { ArrowLeft, RotateCcw, Send } from 'lucide-react';
import type { ChatMode, PublicChatMessage } from '@/lib/supabase/types';

const QUICK_REPLIES = [
  'What do you build?',
  'Show me your best project',
  'How can I contact you?',
];

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

interface ChatPanelProps {
  messages: PublicChatMessage[];
  mode: ChatMode;
  isStreaming: boolean;
  isHydrating: boolean;
  error: string | null;
  lastFailedText: string | null;
  pendingPrompt: string | null;
  onConsumePendingPrompt: () => void;
  onSend: (text: string) => Promise<void>;
  onRetry: () => Promise<void>;
  onNewChat: () => void;
  onClose: () => void;
}

/**
 * Lazy-loaded WhatsApp-style dark glass chat panel.
 * Pure black/white/grey palette, zero horizontal divider lines,
 * full visualViewport mobile keyboard handling, and WCAG accessibility.
 */
export function ChatPanel({
  messages,
  mode,
  isStreaming,
  isHydrating,
  error,
  lastFailedText,
  pendingPrompt,
  onConsumePendingPrompt,
  onSend,
  onRetry,
  onNewChat,
  onClose,
}: ChatPanelProps) {
  const [input, setInput] = useState('');
  const [vpStyle, setVpStyle] = useState<{ height: string; top: string } | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // Move focus to input on open & handle Escape
  useEffect(() => {
    const id = window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 30);

    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  // Apply any prefilled prompt triggered from outside
  useEffect(() => {
    if (pendingPrompt) {
      setInput(pendingPrompt.slice(0, 500));
      onConsumePendingPrompt();
    }
  }, [pendingPrompt, onConsumePendingPrompt]);

  // Auto-grow textarea up to 4 lines
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 108)}px`;
  }, [input]);

  // Mobile: lock page scroll & adapt sheet to visualViewport so keyboard never covers input
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    if (!mq.matches) {
      setVpStyle(null);
      return;
    }

    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    const updateViewport = () => {
      const vv = window.visualViewport;
      if (vv) {
        setVpStyle({
          height: `${Math.round(vv.height)}px`,
          top: `${Math.round(vv.offsetTop)}px`,
        });
      }
    };
    updateViewport();
    window.visualViewport?.addEventListener('resize', updateViewport);
    window.visualViewport?.addEventListener('scroll', updateViewport);

    return () => {
      document.documentElement.style.overflow = prevOverflow;
      window.visualViewport?.removeEventListener('resize', updateViewport);
      window.visualViewport?.removeEventListener('scroll', updateViewport);
    };
  }, []);

  // Keep latest message visible
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [messages, isStreaming, error]);

  const submitMessage = async () => {
    const text = input.trim();
    if (!text || isStreaming || mode === 'ended') return;
    setInput('');
    await onSend(text);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitMessage();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submitMessage();
    }
  };

  const isRohanHere = mode === 'human';
  const isEnded = mode === 'ended';

  return (
    <section
      role="dialog"
      aria-label="Rohan's Assistant chat"
      style={
        vpStyle
          ? { height: vpStyle.height, top: vpStyle.top }
          : undefined
      }
      className="chat-panel-in glass-panel-strong fixed inset-x-0 top-0 z-[85] flex h-[100dvh] w-full flex-col overflow-hidden bg-black/92 text-white sm:inset-auto sm:bottom-[84px] sm:right-[max(1.25rem,env(safe-area-inset-right))] sm:z-[75] sm:h-[min(680px,calc(100dvh-100px))] sm:w-[390px] sm:rounded-[24px]"
    >
      {/* Header (separated by glass tone, zero divider lines) */}
      <div className="flex shrink-0 items-center justify-between bg-white/[0.06] px-4 py-3.5 pt-[max(0.875rem,env(safe-area-inset-top))] sm:pt-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-neutral-200 transition-colors hover:bg-white/[0.14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:hidden"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <div
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.07] font-display text-xs font-semibold tracking-[0.12em] text-white"
          >
            RS
          </div>

          <div className="min-w-0">
            <h2 className="truncate font-display text-[15px] font-medium tracking-tight text-white">
              Rohan&apos;s Assistant
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-neutral-400">
              {isRohanHere && (
                <span
                  aria-hidden="true"
                  className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-white"
                />
              )}
              <span className="truncate">
                {isRohanHere
                  ? 'Rohan is here'
                  : isEnded
                  ? 'Chat ended'
                  : 'AI assistant · Rohan replies 1:00 PM to 10:00 PM IST'}
              </span>
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={onNewChat}
            title="Start a new chat"
            aria-label="Start a new chat"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/[0.05] text-neutral-400 transition-colors hover:bg-white/[0.14] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Scrollable message list */}
      <div
        data-lenis-prevent
        aria-live="polite"
        className="flex-1 space-y-3 overflow-y-auto bg-black/55 px-4 py-4"
      >
        <div className="flex justify-center">
          <span className="rounded-full bg-white/[0.07] px-3 py-1 text-[10px] font-medium tracking-[0.12em] text-neutral-300">
            Today
          </span>
        </div>

        <p className="mx-auto max-w-[270px] rounded-xl bg-white/[0.04] px-3 py-2 text-center text-[11px] leading-relaxed text-neutral-400">
          AI assistant. Rohan may read and join this chat.
        </p>

        {isHydrating && messages.length === 0 && (
          <p className="text-center text-[11px] text-neutral-500">
            Restoring conversation…
          </p>
        )}

        {messages.map((msg) => {
          if (msg.sender === 'system') {
            return (
              <div key={msg.id} className="flex justify-center py-1">
                <span className="rounded-full bg-white/[0.05] px-3 py-1 text-center text-[10px] text-neutral-400">
                  {msg.content}
                </span>
              </div>
            );
          }

          const isVisitor = msg.sender === 'visitor';
          const isRohan = msg.sender === 'rohan';
          const time = formatTime(msg.createdAt);

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isVisitor ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[84%] rounded-2xl px-3.5 pb-2 pt-2.5 text-[13px] leading-relaxed ${
                  isVisitor
                    ? 'rounded-br-sm bg-neutral-100 text-black'
                    : isRohan
                    ? 'rounded-bl-sm border border-white/22 bg-white/[0.12] text-white'
                    : 'rounded-bl-sm border border-white/10 bg-white/[0.05] text-neutral-100'
                }`}
              >
                {isRohan && (
                  <p className="mb-1 text-[10px] font-semibold tracking-[0.06em] text-neutral-200">
                    Rohan
                  </p>
                )}

                {msg.content ? (
                  <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                ) : (
                  <span className="inline-flex items-center gap-1 py-1" aria-label="Typing">
                    <span className="typing-dot h-1.5 w-1.5 rounded-full bg-neutral-300" />
                    <span className="typing-dot typing-dot-2 h-1.5 w-1.5 rounded-full bg-neutral-300" />
                    <span className="typing-dot typing-dot-3 h-1.5 w-1.5 rounded-full bg-neutral-300" />
                  </span>
                )}

                {time && (
                  <span
                    className={`mt-1 block text-right text-[10px] leading-none ${
                      isVisitor ? 'text-neutral-600' : 'text-neutral-500'
                    }`}
                  >
                    {time}
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {isStreaming &&
          messages.length > 0 &&
          messages[messages.length - 1]?.sender === 'visitor' && (
            <div className="flex flex-col items-start">
              <div className="rounded-2xl rounded-bl-sm border border-white/10 bg-white/[0.05] px-4 py-3">
                <span className="inline-flex items-center gap-1" aria-label="Typing">
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-neutral-300" />
                  <span className="typing-dot typing-dot-2 h-1.5 w-1.5 rounded-full bg-neutral-300" />
                  <span className="typing-dot typing-dot-3 h-1.5 w-1.5 rounded-full bg-neutral-300" />
                </span>
              </div>
            </div>
          )}

        {error && (
          <div className="flex flex-col items-start">
            <div
              role="alert"
              className="max-w-[88%] space-y-2 rounded-2xl rounded-bl-sm border border-white/18 bg-white/[0.07] px-3.5 py-2.5 text-xs leading-relaxed text-neutral-200"
            >
              <p>{error}</p>
              {lastFailedText && !isEnded && (
                <button
                  type="button"
                  onClick={() => void onRetry()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-medium text-black transition-colors hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              )}
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Quick-reply chips before first message */}
      {messages.length === 0 && !isHydrating && !isEnded && (
        <div
          data-lenis-prevent
          className="no-scrollbar flex shrink-0 gap-2 overflow-x-auto bg-black/55 px-4 pb-2.5"
        >
          {QUICK_REPLIES.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => void onSend(chip)}
              disabled={isStreaming}
              className="shrink-0 whitespace-nowrap rounded-full border border-white/14 bg-white/[0.04] px-3.5 py-1.5 text-xs text-neutral-200 transition-colors hover:border-white/35 hover:bg-white/[0.1] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {chip}
            </button>
          ))}
        </div>
      )}

      {/* Input area (slightly different glass tone, zero divider lines) */}
      <div className="shrink-0 bg-white/[0.05] px-3.5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {isEnded ? (
          <button
            type="button"
            onClick={onNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-white py-2.5 text-xs font-medium text-black transition-colors hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Start a new chat</span>
          </button>
        ) : (
          <form onSubmit={handleSubmit} className="flex items-end gap-2">
            <div className="flex min-w-0 flex-1 items-end rounded-[24px] border border-white/12 bg-black/65 px-4 py-2">
              <textarea
                ref={textareaRef}
                rows={1}
                maxLength={500}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  isRohanHere
                    ? 'Message Rohan...'
                    : 'Message Rohan’s Assistant...'
                }
                aria-label="Message input"
                className="max-h-[108px] min-h-[22px] w-full resize-none bg-transparent text-[13px] leading-[1.45] text-white placeholder:text-neutral-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={!input.trim() || isStreaming}
              aria-label="Send message"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-black transition-colors hover:bg-neutral-200 disabled:cursor-not-allowed disabled:bg-white/20 disabled:text-neutral-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
