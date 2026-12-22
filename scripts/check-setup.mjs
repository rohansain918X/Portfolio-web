/**
 * Safe connectivity check for local `.env.local` setup.
 * NEVER prints any secret, key, token, or URL value.
 *
 * Usage: node scripts/check-setup.mjs
 */

import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';

if (!fs.existsSync('.env.local')) {
  console.log('ERR: .env.local not found in project root.');
  process.exit(1);
}

const env = {};
for (const raw of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
  const line = raw.trim();
  if (!line || line.startsWith('#')) continue;
  const idx = line.indexOf('=');
  if (idx <= 0) continue;
  const key = line.slice(0, idx).trim();
  const val = line.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
  env[key] = val;
}

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey || url.includes('your-project-ref')) {
  console.log('SUPABASE: NOT_CONFIGURED');
  process.exit(1);
}

const sb = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const chatRes = await sb.from('chat_sessions').select('id').limit(1);
if (chatRes.error) {
  console.log(
    `SUPABASE chat_sessions: ERR | code=${chatRes.error.code} | msg=${chatRes.error.message} | hint=${chatRes.error.hint || ''}`
  );
} else {
  console.log('SUPABASE chat_sessions: OK');
}

const leadRes = await sb
  .from('contact_messages')
  .select('id, phone, project_type, timeline, budget_range')
  .limit(1);
if (leadRes.error) {
  console.log(
    `SUPABASE contact_messages: ERR | code=${leadRes.error.code} | msg=${leadRes.error.message}`
  );
} else {
  console.log('SUPABASE contact_messages (with lead columns): OK');
}

const testId = crypto.randomUUID();
const testCode = 'CHK' + Math.floor(100 + Math.random() * 899);
const insertRes = await sb
  .from('chat_sessions')
  .insert({
    id: testId,
    short_code: testCode,
    token_hash: 'check-only',
    realtime_channel: `chat:${testId}:check`,
    mode: 'ai',
  })
  .select('id')
  .single();

if (insertRes.error) {
  console.log(
    `SUPABASE insert test: ERR | code=${insertRes.error.code} | msg=${insertRes.error.message}`
  );
} else {
  await sb.from('chat_sessions').delete().eq('id', testId);
  console.log('SUPABASE insert test: OK (row created & cleaned up)');
}

if (env.TELEGRAM_BOT_TOKEN && !env.TELEGRAM_BOT_TOKEN.includes('your_')) {
  try {
    const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/getMe`);
    const j = await r.json();
    console.log(
      j.ok ? 'TELEGRAM getMe: OK' : `TELEGRAM getMe: ERR | ${j.description || r.status}`
    );
  } catch (err) {
    console.log(`TELEGRAM getMe: FETCH_ERR | ${err?.message || err}`);
  }
}

if (env.GEMINI_API_KEY && !env.GEMINI_API_KEY.includes('your_')) {
  const model = env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  try {
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
    const res = await ai.models.generateContent({
      model,
      contents: 'Say OK in one word.',
    });
    console.log(`GEMINI (${model}): OK | reply=${JSON.stringify((res.text || '').trim().slice(0, 40))}`);
  } catch (err) {
    console.log(
      `GEMINI (${model}): ERR | status=${err?.status || ''} | msg=${String(err?.message || err).slice(0, 300)}`
    );
  }
} else {
  console.log('GEMINI: NOT_CONFIGURED');
}
