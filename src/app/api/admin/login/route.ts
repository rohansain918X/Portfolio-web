import { NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  safeEqual,
  sha256Hex,
} from '@/lib/auth';
import { getAdminConfig, getClientIp } from '@/lib/env';
import { enforceRateLimit } from '@/lib/rate-limit';
import { adminLoginSchema } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const cfg = getAdminConfig();
  if (!cfg) {
    return NextResponse.json(
      {
        error:
          'Admin credentials are not configured. Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET in .env.local.',
      },
      { status: 503 }
    );
  }

  const ip = getClientIp(request.headers);
  const ipHash = sha256Hex(`admin-login:${ip}`);

  // Brute-force guard: 8 attempts per 15 minutes per IP
  const allowed = await enforceRateLimit(`admin:login:${ipHash}`, 900, 8);
  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many sign-in attempts. Please wait 15 minutes.' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Password is required.' }, { status: 400 });
  }

  if (!safeEqual(parsed.data.password, cfg.password)) {
    return NextResponse.json({ error: 'Incorrect password.' }, { status: 401 });
  }

  const token = createAdminSessionToken();
  if (!token) {
    return NextResponse.json({ error: 'Could not create session.' }, { status: 500 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 12,
  });

  return response;
}
