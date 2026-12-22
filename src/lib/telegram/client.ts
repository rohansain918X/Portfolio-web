import { getTelegramConfig } from '@/lib/env';

export interface TelegramSendResult {
  messageId: number;
}

export interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    text?: string;
    chat: {
      id: number;
      type: string;
    };
    from?: {
      id: number;
      is_bot?: boolean;
      first_name?: string;
      username?: string;
    };
    reply_to_message?: {
      message_id: number;
      text?: string;
    };
  };
}

/**
 * Low-level Telegram Bot API caller. Uses native fetch (works in Next.js,
 * Vercel serverless, and Node 20+ CLI scripts alike).
 */
async function callTelegramApi<T>(
  method: string,
  body?: Record<string, unknown>
): Promise<T | null> {
  const cfg = getTelegramConfig();
  if (!cfg) return null;

  const url = `https://api.telegram.org/bot${cfg.botToken}/${method}`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.error(`[telegram] ${method} HTTP ${res.status}:`, errText);
      return null;
    }

    const json = (await res.json()) as { ok: boolean; result?: T; description?: string };
    if (!json.ok) {
      console.error(`[telegram] ${method} API error:`, json.description);
      return null;
    }

    return json.result ?? null;
  } catch (err) {
    console.error(`[telegram] ${method} fetch error:`, err);
    return null;
  }
}

/** Send a plain-text message (no fragile Markdown escaping errors). */
export async function sendTelegramMessage(
  text: string,
  replyToMessageId?: number
): Promise<TelegramSendResult | null> {
  const cfg = getTelegramConfig();
  if (!cfg) return null;

  // Telegram caps single messages at 4096 UTF-16 code units.
  const safeText = text.length > 3900 ? `${text.slice(0, 3900)}…` : text;

  const payload: Record<string, unknown> = {
    chat_id: cfg.chatId,
    text: safeText,
    disable_web_page_preview: true,
  };
  if (replyToMessageId) {
    payload.reply_to_message_id = replyToMessageId;
  }

  const result = await callTelegramApi<{ message_id: number }>('sendMessage', payload);
  if (!result?.message_id) return null;
  return { messageId: result.message_id };
}

/** Fetch updates via long polling (used exclusively by local `scripts/telegram-poll.ts`). */
export async function getTelegramUpdates(
  offset: number,
  timeoutSeconds = 25
): Promise<TelegramUpdate[]> {
  const result = await callTelegramApi<TelegramUpdate[]>('getUpdates', {
    offset,
    timeout: timeoutSeconds,
    allowed_updates: ['message'],
  });
  return Array.isArray(result) ? result : [];
}

/** Remove an active webhook so local long polling can receive updates cleanly. */
export async function deleteTelegramWebhook(): Promise<boolean> {
  const result = await callTelegramApi<boolean>('deleteWebhook', {
    drop_pending_updates: false,
  });
  return Boolean(result);
}
