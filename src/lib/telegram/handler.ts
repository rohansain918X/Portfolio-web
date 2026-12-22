import { getTelegramConfig } from '@/lib/env';
import { broadcastChatEvent, getSupabaseAdmin } from '@/lib/supabase/admin';
import type { ChatSessionRow } from '@/lib/supabase/types';
import { sendTelegramMessage, type TelegramUpdate } from '@/lib/telegram/client';
import { sanitizeText } from '@/lib/validation';

const SHORT_CODE_REGEX = /#([A-Z2-9]{6})\b/;

async function findSessionById(sessionId: string): Promise<ChatSessionRow | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const { data } = await supabase
    .from('chat_sessions')
    .select('*')
    .eq('id', sessionId)
    .maybeSingle();

  return (data as ChatSessionRow | null) ?? null;
}

async function findSessionByShortCode(rawCode: string): Promise<ChatSessionRow | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const code = rawCode.replace(/^#/, '').trim().toUpperCase();
  const { data } = await supabase
    .from('chat_sessions')
    .select('*')
    .eq('short_code', code)
    .maybeSingle();

  return (data as ChatSessionRow | null) ?? null;
}

/**
 * Resolve which visitor session a Telegram reply targets:
 * 1) Exact lookup in `telegram_message_links` by `reply_to_message.message_id`.
 * 2) Explicit short code argument (e.g. `/ai R4K9T2`).
 * 3) Fallback regex scan for `#R4K9T2` in the replied-to message text.
 */
async function resolveTargetSession(
  message: NonNullable<TelegramUpdate['message']>,
  explicitArg?: string
): Promise<ChatSessionRow | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  if (explicitArg) {
    const byArg = await findSessionByShortCode(explicitArg);
    if (byArg) return byArg;
  }

  const replyMsg = message.reply_to_message;
  if (replyMsg) {
    const { data: link } = await supabase
      .from('telegram_message_links')
      .select('session_id')
      .eq('telegram_message_id', replyMsg.message_id)
      .maybeSingle();

    if (link?.session_id) {
      const byLink = await findSessionById(link.session_id as string);
      if (byLink) return byLink;
    }

    const match = replyMsg.text?.match(SHORT_CODE_REGEX);
    if (match?.[1]) {
      const byRegex = await findSessionByShortCode(match[1]);
      if (byRegex) return byRegex;
    }
  }

  return null;
}

/**
 * Shared Telegram update processor used by BOTH:
 * - Production webhook: `src/app/api/telegram/route.ts`
 * - Local dev long polling: `scripts/telegram-poll.ts`
 *
 * Security: Strictly ignores updates unless `message.chat.id` matches
 * `TELEGRAM_CHAT_ID` and the sender is not a bot.
 */
export async function handleTelegramUpdate(update: TelegramUpdate): Promise<{
  handled: boolean;
  reason?: string;
}> {
  const cfg = getTelegramConfig();
  if (!cfg) return { handled: false, reason: 'telegram_not_configured' };

  const message = update.message;
  if (!message || !message.text) {
    return { handled: false, reason: 'no_text_message' };
  }

  // Strictly restrict commands & replies to Rohan's own Telegram chat ID.
  if (String(message.chat.id) !== String(cfg.chatId)) {
    return { handled: false, reason: 'unauthorized_chat' };
  }

  if (message.from?.is_bot) {
    return { handled: false, reason: 'ignore_bot' };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    await sendTelegramMessage(
      'Supabase is not configured yet. Add your Supabase keys in .env.local.',
      message.message_id
    );
    return { handled: false, reason: 'supabase_not_configured' };
  }

  const rawText = sanitizeText(message.text, 2000);
  if (!rawText) return { handled: false, reason: 'empty_text' };

  // Strip optional @botname suffix from Telegram commands (e.g. /ai@MyBot)
  const parts = rawText.split(/\s+/);
  const firstToken = parts[0]?.toLowerCase().split('@')[0] ?? '';
  const arg = parts[1];

  // --- Helper command: /sessions ---
  if (firstToken === '/sessions') {
    const { data: sessions } = await supabase
      .from('chat_sessions')
      .select('short_code, mode, last_message_at')
      .order('last_message_at', { ascending: false })
      .limit(10);

    if (!sessions || sessions.length === 0) {
      await sendTelegramMessage('No chat sessions recorded yet.', message.message_id);
      return { handled: true, reason: 'sessions_empty' };
    }

    const lines = sessions.map((s) => {
      const when = new Date(s.last_message_at as string).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
      return `#${s.short_code}  [${String(s.mode).toUpperCase()}]  (${when} IST)`;
    });

    await sendTelegramMessage(
      `Recent chat sessions:\n\n${lines.join('\n')}\n\nCommands:\n• Reply to a message to talk live as Rohan\n• /ai <CODE> — hand back to AI\n• /end <CODE> — close chat`,
      message.message_id
    );
    return { handled: true, reason: 'sessions_listed' };
  }

  // --- Command: /ai (hand session back to Gemini AI) ---
  if (firstToken === '/ai') {
    const session = await resolveTargetSession(message, arg);
    if (!session) {
      await sendTelegramMessage(
        'Reply to a session message with /ai, or use /ai <SESSION_CODE>. Run /sessions to see codes.',
        message.message_id
      );
      return { handled: true, reason: 'ai_missing_target' };
    }

    const now = new Date().toISOString();
    await supabase
      .from('chat_sessions')
      .update({ mode: 'ai', last_message_at: now })
      .eq('id', session.id);

    const notice = 'Rohan handed the chat back to his AI assistant.';
    const { data: sysMsg } = await supabase
      .from('chat_messages')
      .insert({
        session_id: session.id,
        sender: 'system',
        content: notice,
      })
      .select('id, sender, content, created_at')
      .single();

    await broadcastChatEvent(session.realtime_channel, 'session_mode', {
      mode: 'ai',
      notice,
    });
    if (sysMsg) {
      await broadcastChatEvent(session.realtime_channel, 'new_message', {
        message: {
          id: sysMsg.id as string,
          sender: 'system',
          content: sysMsg.content as string,
          createdAt: sysMsg.created_at as string,
        },
        mode: 'ai',
      });
    }

    await sendTelegramMessage(
      `[#${session.short_code}] Handed back to AI.`,
      message.message_id
    );
    return { handled: true, reason: 'handed_to_ai' };
  }

  // --- Command: /end (close the session) ---
  if (firstToken === '/end') {
    const session = await resolveTargetSession(message, arg);
    if (!session) {
      await sendTelegramMessage(
        'Reply to a session message with /end, or use /end <SESSION_CODE>. Run /sessions to see codes.',
        message.message_id
      );
      return { handled: true, reason: 'end_missing_target' };
    }

    const now = new Date().toISOString();
    await supabase
      .from('chat_sessions')
      .update({ mode: 'ended', last_message_at: now })
      .eq('id', session.id);

    const notice = 'This chat session has ended. You can start a new chat anytime.';
    const { data: sysMsg } = await supabase
      .from('chat_messages')
      .insert({
        session_id: session.id,
        sender: 'system',
        content: notice,
      })
      .select('id, sender, content, created_at')
      .single();

    await broadcastChatEvent(session.realtime_channel, 'session_mode', {
      mode: 'ended',
      notice,
    });
    if (sysMsg) {
      await broadcastChatEvent(session.realtime_channel, 'new_message', {
        message: {
          id: sysMsg.id as string,
          sender: 'system',
          content: sysMsg.content as string,
          createdAt: sysMsg.created_at as string,
        },
        mode: 'ended',
      });
    }

    await sendTelegramMessage(
      `[#${session.short_code}] Chat closed.`,
      message.message_id
    );
    return { handled: true, reason: 'session_ended' };
  }

  // --- Help / start ---
  if (firstToken === '/start' || firstToken === '/help') {
    await sendTelegramMessage(
      [
        'Portfolio Live Handoff Bot ready.',
        '',
        '• Reply directly to any mirrored message to chat live as "Rohan" (AI pauses automatically).',
        '• /ai [CODE] — hand chat back to Gemini AI',
        '• /end [CODE] — close the chat session',
        '• /sessions — list recent visitor sessions',
      ].join('\n'),
      message.message_id
    );
    return { handled: true, reason: 'help_sent' };
  }

  // --- Normal reply from Rohan -> show live in visitor chat & pause AI ---
  const session = await resolveTargetSession(message);
  if (!session) {
    await sendTelegramMessage(
      'To reply to a visitor, use Telegram’s Reply feature on one of their mirrored messages. Use /sessions to list recent chats.',
      message.message_id
    );
    return { handled: true, reason: 'reply_without_target' };
  }

  const now = new Date().toISOString();
  await supabase
    .from('chat_sessions')
    .update({ mode: 'human', last_message_at: now })
    .eq('id', session.id);

  const { data: savedMsg, error: insertError } = await supabase
    .from('chat_messages')
    .insert({
      session_id: session.id,
      sender: 'rohan',
      content: rawText,
      telegram_message_id: message.message_id,
    })
    .select('id, sender, content, created_at')
    .single();

  if (insertError || !savedMsg) {
    console.error('[telegram] failed saving Rohan reply:', insertError);
    await sendTelegramMessage(
      `[#${session.short_code}] Could not save reply to database.`,
      message.message_id
    );
    return { handled: false, reason: 'db_insert_failed' };
  }

  // Link Rohan's own message ID too so replying to it continues the thread.
  await supabase.from('telegram_message_links').upsert({
    telegram_message_id: message.message_id,
    session_id: session.id,
  });

  await broadcastChatEvent(session.realtime_channel, 'new_message', {
    message: {
      id: savedMsg.id as string,
      sender: 'rohan',
      content: savedMsg.content as string,
      createdAt: savedMsg.created_at as string,
    },
    mode: 'human',
  });

  await sendTelegramMessage(
    `[#${session.short_code}] Sent live to visitor as Rohan (AI paused).`,
    message.message_id
  );
  return { handled: true, reason: 'rohan_reply_sent' };
}
