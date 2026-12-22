import { NextResponse } from 'next/server';
import { safeEqual, sha256Hex } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import type { ChatSessionRow } from '@/lib/supabase/types';
import { uuidSchema } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Rehydrate an existing visitor chat session on page reload.
 * Authenticated using the visitor's high-entropy capability token passed via
 * `x-session-token` header so no one can enumerate or read other sessions.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawSessionId = searchParams.get('sessionId') || '';
  const sessionToken = request.headers.get('x-session-token') || '';

  const parsedId = uuidSchema.safeParse(rawSessionId);
  if (!parsedId.success || sessionToken.length < 16) {
    return NextResponse.json({ error: 'Invalid session credentials.' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ configured: false, messages: [] }, { status: 200 });
  }

  const { data: session } = await supabase
    .from('chat_sessions')
    .select('*')
    .eq('id', parsedId.data)
    .maybeSingle();

  if (!session) {
    return NextResponse.json({ error: 'Session not found.' }, { status: 404 });
  }

  const row = session as ChatSessionRow;
  if (!safeEqual(sha256Hex(sessionToken), row.token_hash)) {
    return NextResponse.json({ error: 'Unauthorized session token.' }, { status: 403 });
  }

  const { data: messages } = await supabase
    .from('chat_messages')
    .select('id, sender, content, created_at')
    .eq('session_id', row.id)
    .order('created_at', { ascending: true })
    .limit(100);

  return NextResponse.json({
    sessionId: row.id,
    shortCode: row.short_code,
    realtimeChannel: row.realtime_channel,
    mode: row.mode,
    messages: (messages ?? []).map((m) => ({
      id: m.id as string,
      sender: m.sender as string,
      content: m.content as string,
      createdAt: m.created_at as string,
    })),
  });
}
