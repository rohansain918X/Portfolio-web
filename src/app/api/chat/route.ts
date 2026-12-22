import { PROFILE } from '@/config/profile';
import { streamGeminiReply, type ConversationTurn } from '@/lib/ai/gemini';
import {
  generateRealtimeChannel,
  generateSessionToken,
  generateShortCode,
  safeEqual,
  sha256Hex,
} from '@/lib/auth';
import { getClientIp, getGeminiConfig } from '@/lib/env';
import { enforceRateLimit } from '@/lib/rate-limit';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import type { ChatSessionRow } from '@/lib/supabase/types';
import { sendTelegramMessage } from '@/lib/telegram/client';
import { chatRequestSchema } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function jsonError(message: string, status: number, extra?: Record<string, unknown>) {
  return new Response(JSON.stringify({ error: message, ...extra }), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

async function createChatSession() {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  // Retry a few times in the extremely rare case of a short_code collision.
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const id = crypto.randomUUID();
    const shortCode = generateShortCode();
    const sessionToken = generateSessionToken();
    const tokenHash = sha256Hex(sessionToken);
    const realtimeChannel = generateRealtimeChannel(id);

    const { data, error } = await supabase
      .from('chat_sessions')
      .insert({
        id,
        short_code: shortCode,
        token_hash: tokenHash,
        realtime_channel: realtimeChannel,
        mode: 'ai',
      })
      .select('*')
      .single();

    if (!error && data) {
      return { session: data as ChatSessionRow, sessionToken, isNew: true };
    }

    if (error) {
      console.error('[api/chat] createChatSession failed:', error.code, error.message);
      // Only retry on rare short_code/unique collisions; stop immediately on schema/auth errors.
      if (error.code !== '23505') {
        return null;
      }
    }
  }

  return null;
}

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const ipHash = sha256Hex(`chat:${ip}`);

  // Per-IP rate limit: 25 messages / 10 minutes
  const ipAllowed = await enforceRateLimit(`chat:ip:${ipHash}`, 600, 25);
  if (!ipAllowed) {
    return jsonError(
      `Too many messages right now. Please wait a bit or email ${PROFILE.email}.`,
      429
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  const parsed = chatRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || 'Invalid message.', 400);
  }

  const { message, sessionId, sessionToken, history: clientHistory } = parsed.data;
  const supabase = getSupabaseAdmin();
  const geminiCfg = getGeminiConfig();

  // If Supabase is not configured yet, return helpful 503 if Gemini is also unset,
  // or allow stateless streaming preview if only GEMINI_API_KEY is present.
  if (!supabase && !geminiCfg) {
    return jsonError(
      `The AI assistant isn't connected yet. Please use the contact form or email ${PROFILE.email}.`,
      503
    );
  }

  let activeSession: ChatSessionRow | null = null;
  let issuedToken: string | null = null;
  let isNewSession = false;
  let visitorMessageId = '';
  let history: ConversationTurn[] = [];

  if (supabase) {
    // Attempt to resume existing session strictly if both ID and capability token match.
    if (sessionId && sessionToken) {
      const { data: existing } = await supabase
        .from('chat_sessions')
        .select('*')
        .eq('id', sessionId)
        .maybeSingle();

      if (existing) {
        const row = existing as ChatSessionRow;
        if (safeEqual(sha256Hex(sessionToken), row.token_hash)) {
          activeSession = row;
          issuedToken = sessionToken;
        }
      }
    }

    if (!activeSession) {
      const created = await createChatSession();
      if (!created) {
        return jsonError('Could not initialize chat session. Please try again.', 500);
      }
      activeSession = created.session;
      issuedToken = created.sessionToken;
      isNewSession = true;
    }

    // Per-session rate limit: 12 messages / 60 seconds
    const sessionAllowed = await enforceRateLimit(
      `chat:session:${activeSession.id}`,
      60,
      12
    );
    if (!sessionAllowed) {
      return jsonError('Slow down a bit — please wait a few seconds before sending again.', 429);
    }

    if (activeSession.mode === 'ended') {
      return jsonError(
        'This chat session has ended. Start a new chat to send another message.',
        409,
        { mode: 'ended' }
      );
    }

    // Load recent conversation turns before saving the new visitor message.
    const { data: pastRows } = await supabase
      .from('chat_messages')
      .select('sender, content')
      .eq('session_id', activeSession.id)
      .in('sender', ['visitor', 'ai', 'rohan'])
      .order('created_at', { ascending: false })
      .limit(12);

    if (pastRows && pastRows.length > 0) {
      history = pastRows
        .reverse()
        .map((row) => ({
          role: row.sender === 'visitor' ? ('user' as const) : ('model' as const),
          text: String(row.content),
        }));
    }

    // Save visitor message
    const { data: savedVisitor, error: saveErr } = await supabase
      .from('chat_messages')
      .insert({
        session_id: activeSession.id,
        sender: 'visitor',
        content: message,
      })
      .select('id, created_at')
      .single();

    if (saveErr || !savedVisitor) {
      console.error('[api/chat] failed saving visitor message:', saveErr);
      return jsonError('Could not save your message. Please try again.', 500);
    }
    visitorMessageId = savedVisitor.id as string;

    await supabase
      .from('chat_sessions')
      .update({ last_message_at: new Date().toISOString() })
      .eq('id', activeSession.id);

    // Mirror visitor message to Telegram and link its message ID for native replies.
    const tgLabel = isNewSession
      ? `[#${activeSession.short_code}] New Visitor:\n${message}\n\n(Reply to this message to join live as Rohan)`
      : `[#${activeSession.short_code}] Visitor:\n${message}`;

    const tgResult = await sendTelegramMessage(tgLabel);
    if (tgResult?.messageId) {
      await supabase
        .from('chat_messages')
        .update({ telegram_message_id: tgResult.messageId })
        .eq('id', visitorMessageId);

      await supabase.from('telegram_message_links').upsert({
        telegram_message_id: tgResult.messageId,
        session_id: activeSession.id,
      });
    }

    // If Rohan has taken over the chat, pause AI and confirm delivery.
    if (activeSession.mode === 'human') {
      return new Response(
        JSON.stringify({
          mode: 'human',
          sessionId: activeSession.id,
          shortCode: activeSession.short_code,
          sessionToken: issuedToken,
          realtimeChannel: activeSession.realtime_channel,
          visitorMessageId,
          notice: 'Delivered to Rohan directly (AI paused for this chat).',
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store',
          },
        }
      );
    }
  } else {
    // Stateless preview fallback if Gemini is set before Supabase
    history = (clientHistory ?? []).slice(-12);
  }

  if (!geminiCfg) {
    return jsonError(
      `Gemini AI isn't configured yet. Your message was saved — or email ${PROFILE.email}.`,
      503,
      activeSession && issuedToken
        ? {
            sessionId: activeSession.id,
            shortCode: activeSession.short_code,
            sessionToken: issuedToken,
            realtimeChannel: activeSession.realtime_channel,
            visitorMessageId,
          }
        : undefined
    );
  }

  const encoder = new TextEncoder();
  const sessionSnapshot = activeSession;
  const responseHeaders = new Headers({
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'X-Chat-Mode': 'ai',
  });

  if (sessionSnapshot && issuedToken) {
    responseHeaders.set('X-Session-Id', sessionSnapshot.id);
    responseHeaders.set('X-Session-Short-Code', sessionSnapshot.short_code);
    responseHeaders.set('X-Session-Token', issuedToken);
    responseHeaders.set('X-Realtime-Channel', sessionSnapshot.realtime_channel);
    responseHeaders.set('X-Visitor-Message-Id', visitorMessageId);
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let fullReply = '';
      let emitBuffer = '';
      let hidingMarker = false;
      const MARKER_START = '[[LEAD_READY:';

      const flushSafeChunk = (text: string) => {
        if (!text) return;
        controller.enqueue(encoder.encode(text));
      };

      try {
        for await (const chunk of streamGeminiReply(history, message)) {
          fullReply += chunk;
          if (hidingMarker) continue;

          emitBuffer += chunk;
          const markerIdx = emitBuffer.indexOf(MARKER_START);
          if (markerIdx !== -1) {
            flushSafeChunk(emitBuffer.slice(0, markerIdx).trimEnd());
            emitBuffer = '';
            hidingMarker = true;
            continue;
          }

          // Hold back a tiny tail only when buffer could be starting the marker
          const safeLen = emitBuffer.length - MARKER_START.length;
          if (safeLen > 0) {
            flushSafeChunk(emitBuffer.slice(0, safeLen));
            emitBuffer = emitBuffer.slice(safeLen);
          }
        }

        if (!hidingMarker && emitBuffer) {
          flushSafeChunk(emitBuffer);
        }

        // Extract optional lead marker and forward summary to Rohan's Telegram
        const leadMatch = fullReply.match(/\[\[LEAD_READY:\s*([^\]]+)\]\]/);
        const cleanedReply = fullReply
          .replace(/\[\[LEAD_READY:\s*[^\]]+\]\]/g, '')
          .trim();

        if (leadMatch?.[1]) {
          const leadSummary = leadMatch[1].trim().slice(0, 800);
          const sessionTag = sessionSnapshot ? ` [#${sessionSnapshot.short_code}]` : '';
          await sendTelegramMessage(
            `New lead (via AI Chat)${sessionTag}\n${leadSummary}\n\nLatest visitor note: ${message}`
          );
        }

        if (supabase && sessionSnapshot && cleanedReply) {
          const { data: savedAi } = await supabase
            .from('chat_messages')
            .insert({
              session_id: sessionSnapshot.id,
              sender: 'ai',
              content: cleanedReply.slice(0, 4000),
            })
            .select('id')
            .single();

          await supabase
            .from('chat_sessions')
            .update({ last_message_at: new Date().toISOString() })
            .eq('id', sessionSnapshot.id);

          const tgAiResult = await sendTelegramMessage(
            `[#${sessionSnapshot.short_code}] AI:\n${cleanedReply}`
          );
          if (tgAiResult?.messageId) {
            if (savedAi?.id) {
              await supabase
                .from('chat_messages')
                .update({ telegram_message_id: tgAiResult.messageId })
                .eq('id', savedAi.id as string);
            }
            await supabase.from('telegram_message_links').upsert({
              telegram_message_id: tgAiResult.messageId,
              session_id: sessionSnapshot.id,
            });
          }
        }
      } catch (err) {
        console.error('[api/chat] Gemini streaming error:', err);
        const fallbackMsg = `\nSorry, I hit a quick snag replying. Please reach out via the quote form or ${PROFILE.email}.`;
        controller.enqueue(encoder.encode(fallbackMsg));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: responseHeaders,
  });
}
