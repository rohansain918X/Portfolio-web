'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { MessageSquare, X } from 'lucide-react';
import { useChat } from '@/components/chat/ChatProvider';
import { useChatSession } from '@/components/chat/useChatSession';

const TOOLTIP_DISMISSED_KEY = 'rs_chat_tooltip_dismissed_v1';

const ChatPanel = dynamic(
  () => import('@/components/chat/ChatPanel').then((m) => m.ChatPanel),
  { ssr: false }
);

/**
 * Tiny fixed bottom-right round glass launcher mounted in the root layout.
 * Holds `useChatSession` so unread badges and live Telegram replies arrive
 * even while the lazy-loaded ChatPanel stays closed.
 */
export function ChatLauncher() {
  const {
    isOpen,
    toggleChat,
    closeChat,
    pendingPrompt,
    consumePendingPrompt,
    unreadCount,
    addUnread,
    launcherRef,
  } = useChat();

  const sessionApi = useChatSession({
    onIncomingReply: addUnread,
  });

  const [showTooltip, setShowTooltip] = useState(false);

  // Show dismissible "Ask me anything" tooltip ~6s after load if never dismissed
  useEffect(() => {
    if (isOpen) {
      setShowTooltip(false);
      return;
    }

    let dismissed = false;
    try {
      dismissed = window.localStorage.getItem(TOOLTIP_DISMISSED_KEY) === '1';
    } catch {
      dismissed = false;
    }
    if (dismissed) return;

    const timer = window.setTimeout(() => {
      setShowTooltip(true);
    }, 6000);

    return () => window.clearTimeout(timer);
  }, [isOpen]);

  const dismissTooltip = () => {
    setShowTooltip(false);
    try {
      window.localStorage.setItem(TOOLTIP_DISMISSED_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <>
      {isOpen && (
        <ChatPanel
          messages={sessionApi.messages}
          mode={sessionApi.mode}
          isStreaming={sessionApi.isStreaming}
          isHydrating={sessionApi.isHydrating}
          error={sessionApi.error}
          lastFailedText={sessionApi.lastFailedText}
          pendingPrompt={pendingPrompt}
          onConsumePendingPrompt={consumePendingPrompt}
          onSend={sessionApi.sendMessage}
          onRetry={sessionApi.retryLast}
          onNewChat={sessionApi.startNewChat}
          onClose={closeChat}
        />
      )}

      {/* Fixed bottom-right launcher with safe-area insets */}
      <div className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-[max(1.25rem,env(safe-area-inset-right))] z-[80] flex items-center gap-3">
        {showTooltip && !isOpen && (
          <div className="glass-panel flex items-center gap-2 rounded-full py-2 pl-4 pr-2 text-xs text-neutral-100">
            <button
              type="button"
              onClick={() => {
                dismissTooltip();
                toggleChat();
              }}
              className="whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Ask me anything
            </button>
            <button
              type="button"
              onClick={dismissTooltip}
              aria-label="Dismiss tip"
              className="inline-flex h-5 w-5 items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        )}

        <button
          ref={launcherRef}
          type="button"
          onClick={() => {
            if (showTooltip) dismissTooltip();
            toggleChat();
          }}
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Close chat assistant' : 'Open chat assistant'}
          className="chat-launcher-pulse glass-panel-strong relative inline-flex h-14 w-14 items-center justify-center rounded-full text-white transition-colors hover:border-white/30 hover:bg-white/[0.1] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          {isOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <MessageSquare className="h-5 w-5" aria-hidden="true" />
          )}

          {unreadCount > 0 && !isOpen && (
            <span
              aria-label={`${unreadCount} unread messages`}
              className="absolute -right-0.5 -top-0.5 inline-flex min-w-[20px] items-center justify-center rounded-full bg-white px-1.5 py-0.5 text-[10px] font-semibold leading-none text-black"
            >
              {unreadCount}
            </span>
          )}
        </button>
      </div>
    </>
  );
}
