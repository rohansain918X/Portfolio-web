import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { adminPatchMessageSchema, uuidSchema } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function requireAdmin() {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Supabase is not configured yet. Add your Supabase keys in .env.local.' },
      { status: 503 }
    );
  }

  const [msgResult, { count: activeSessions }] = await Promise.all([
    supabase
      .from('contact_messages')
      .select('id, name, email, phone, project_type, timeline, budget_range, message, is_read, created_at')
      .order('created_at', { ascending: false })
      .limit(200),
    supabase
      .from('chat_sessions')
      .select('id', { count: 'exact', head: true })
      .in('mode', ['ai', 'human']),
  ]);

  let messages = msgResult.data;
  let error = msgResult.error;

  if (error?.code === '42703') {
    const fallback = await supabase
      .from('contact_messages')
      .select('id, name, email, message, is_read, created_at')
      .order('created_at', { ascending: false })
      .limit(200);
    messages = (fallback.data ?? []).map((m) => ({
      ...m,
      phone: null,
      project_type: null,
      timeline: null,
      budget_range: null,
    }));
    error = fallback.error;
  }

  if (error) {
    console.error('[api/admin/messages] fetch failed:', error);
    return NextResponse.json({ error: 'Could not load messages.' }, { status: 500 });
  }

  return NextResponse.json({
    messages: messages ?? [],
    activeChatSessions: activeSessions ?? 0,
  });
}

export async function PATCH(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase not configured.' }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = adminPatchMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const { error } = await supabase
    .from('contact_messages')
    .update({ is_read: parsed.data.isRead })
    .eq('id', parsed.data.id);

  if (error) {
    return NextResponse.json({ error: 'Could not update message.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase not configured.' }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const parsedId = uuidSchema.safeParse(searchParams.get('id') || '');
  if (!parsedId.success) {
    return NextResponse.json({ error: 'Invalid message ID.' }, { status: 400 });
  }

  const { error } = await supabase
    .from('contact_messages')
    .delete()
    .eq('id', parsedId.data);

  if (error) {
    return NextResponse.json({ error: 'Could not delete message.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
