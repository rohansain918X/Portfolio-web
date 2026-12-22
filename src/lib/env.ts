/**
 * Server-only environment variable helpers.
 *
 * Notice we read `process.env` lazily inside functions so importing modules
 * during Next.js build or local preview never crashes when secrets haven't
 * been added to `.env.local` yet.
 */

export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !anonKey || !serviceRoleKey) return null;
  if (url.includes('your-project-ref')) return null;

  return { url, anonKey, serviceRoleKey };
}

export function getGeminiConfig() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';

  if (!apiKey || apiKey === 'your_gemini_api_key_here') return null;

  return { apiKey, model };
}

export function getTelegramConfig() {
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim() || '';
  const mode = process.env.TELEGRAM_MODE?.trim() || 'polling';

  if (
    !botToken ||
    !chatId ||
    botToken === 'your_telegram_bot_token_here' ||
    chatId === 'your_numeric_telegram_chat_id_here'
  ) {
    return null;
  }

  return { botToken, chatId, webhookSecret, mode };
}

export function getAdminConfig() {
  const password = process.env.ADMIN_PASSWORD || '';
  const sessionSecret = process.env.ADMIN_SESSION_SECRET || '';

  if (
    !password ||
    !sessionSecret ||
    password === 'change_me_to_a_strong_password' ||
    sessionSecret === 'change_me_to_a_long_random_secret_string'
  ) {
    return null;
  }

  return { password, sessionSecret };
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return headers.get('x-real-ip')?.trim() || 'unknown';
}
