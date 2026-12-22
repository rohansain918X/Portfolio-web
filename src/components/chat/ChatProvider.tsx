'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';

const OPEN_STATE_KEY = 'rs_chat_panel_open_v1';

interface ChatContextValue {
  isOpen: boolean;
  openChat: (prefillPrompt?: string) => void;
  closeChat: () => void;
  toggleChat: () => void;
  pendingPrompt: string | null;
  consumePendingPrompt: () => void;
  unreadCount: number;
  addUnread: () => void;
  clearUnread: () => void;
  launcherRef: RefObject<HTMLButtonElement | null>;
}

const ChatContext = createContext<ChatContextValue>({
  isOpen: false,
  openChat: () => {},
  closeChat: () => {},
  toggleChat: () => {},
  pendingPrompt: null,
  consumePendingPrompt: () => {},
  unreadCount: 0,
  addUnread: () => {},
  clearUnread: () => {},
  launcherRef: { current: null },
});

export function ChatProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const launcherRef = useRef<HTMLButtonElement | null>(null);
  const mountedRef = useRef(false);
  const isOpenRef = useRef(false);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  // Restore open/closed state from sessionStorage after hydration
  useEffect(() => {
    if (mountedRef.current) return;
    mountedRef.current = true;
    try {
      if (window.sessionStorage.getItem(OPEN_STATE_KEY) === '1') {
        setIsOpen(true);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const persistOpen = (next: boolean) => {
    try {
      window.sessionStorage.setItem(OPEN_STATE_KEY, next ? '1' : '0');
    } catch {
      // Ignore storage access errors
    }
  };

  const openChat = useCallback((prefillPrompt?: string) => {
    if (prefillPrompt && prefillPrompt.trim()) {
      setPendingPrompt(prefillPrompt.trim());
    }
    setIsOpen(true);
    setUnreadCount(0);
    persistOpen(true);
  }, []);

  const closeChat = useCallback(() => {
    setIsOpen(false);
    persistOpen(false);
    window.setTimeout(() => {
      launcherRef.current?.focus();
    }, 0);
  }, []);

  const toggleChat = useCallback(() => {
    setIsOpen((prev) => {
      const next = !prev;
      persistOpen(next);
      if (next) {
        setUnreadCount(0);
      } else {
        window.setTimeout(() => launcherRef.current?.focus(), 0);
      }
      return next;
    });
  }, []);

  const consumePendingPrompt = useCallback(() => setPendingPrompt(null), []);
  const clearUnread = useCallback(() => setUnreadCount(0), []);

  const addUnread = useCallback(() => {
    if (!isOpenRef.current) {
      setUnreadCount((c) => Math.min(99, c + 1));
    }
  }, []);

  return (
    <ChatContext.Provider
      value={{
        isOpen,
        openChat,
        closeChat,
        toggleChat,
        pendingPrompt,
        consumePendingPrompt,
        unreadCount,
        addUnread,
        clearUnread,
        launcherRef,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  return useContext(ChatContext);
}
