import { NextResponse } from 'next/server';
import { PROFILE } from '@/config/profile';
import { sha256Hex } from '@/lib/auth';
import { getClientIp } from '@/lib/env';
import { enforceRateLimit } from '@/lib/rate-limit';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { sendTelegramMessage } from '@/lib/telegram/client';
import { contactRequestSchema } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const ipHash = sha256Hex(`contact:${ip}`);

  // Rate limit: max 5 quote/contact submissions per hour per IP
  const allowed = await enforceRateLimit(`contact:ip:${ipHash}`, 3600, 5);
  if (!allowed) {
    return NextResponse.json(
      {
        error: `Too many submissions from this network. Please try again later or email ${PROFILE.email}.`,
      },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = contactRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Please check your input.' },
      { status: 400 }
    );
  }

  const { name, email, phone, projectType, timeline, budgetRange, message, website } =
    parsed.data;

  // Silent honeypot success for automated spam bots
  if (website && website.trim().length > 0) {
    return NextResponse.json({ ok: true });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      {
        error: `The quote form database isn't configured yet. Please email ${PROFILE.email} directly.`,
      },
      { status: 503 }
    );
  }

  // Insert structured lead fields (run `supabase/leads_migration.sql` to enable columns).
  let { error: insertError } = await supabase.from('contact_messages').insert({
    name,
    email,
    phone: phone || null,
    project_type: projectType || null,
    timeline: timeline || null,
    budget_range: budgetRange || null,
    message,
    ip_hash: ipHash,
  });

  // Graceful fallback if optional migration columns haven't been added in Supabase yet
  if (insertError?.code === '42703') {
    const metaLines = [
      phone ? `Phone: ${phone}` : '',
      projectType ? `Project type: ${projectType}` : '',
      timeline ? `Timeline: ${timeline}` : '',
      budgetRange ? `Budget range: ${budgetRange}` : '',
    ].filter(Boolean);

    const combinedMessage =
      metaLines.length > 0 ? `${metaLines.join('\n')}\n\n${message}` : message;

    const retry = await supabase.from('contact_messages').insert({
      name,
      email,
      message: combinedMessage.slice(0, 3000),
      ip_hash: ipHash,
    });
    insertError = retry.error;
  }

  if (insertError) {
    console.error('[api/contact] insert failed:', insertError);
    return NextResponse.json(
      { error: `Could not save your request. Please email ${PROFILE.email}.` },
      { status: 500 }
    );
  }

  // Forward "New lead" summary to Rohan's Telegram (no-op if Telegram isn't configured)
  const tgLines = [
    'New lead',
    `Name: ${name}`,
    `Email: ${email}`,
    phone ? `Phone: ${phone}` : '',
    projectType ? `Project type: ${projectType}` : '',
    timeline ? `Timeline: ${timeline}` : '',
    budgetRange ? `Budget range: ${budgetRange}` : '',
    '',
    message,
  ].filter((line, i, arr) => line !== '' || (i > 0 && arr[i - 1] !== ''));

  void sendTelegramMessage(tgLines.join('\n'));

  return NextResponse.json({ ok: true });
}
