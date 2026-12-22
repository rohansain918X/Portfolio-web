/**
 * Local development Telegram long-polling runner.
 * Usage: `npm run telegram:dev`
 *
 * Loads `.env.local` and routes every incoming Telegram update through the
 * exact same `handleTelegramUpdate()` function used by the production webhook
 * (`/api/telegram`).
 */

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getTelegramConfig } from '../src/lib/env';
import {
  deleteTelegramWebhook,
  getTelegramUpdates,
} from '../src/lib/telegram/client';
import { handleTelegramUpdate } from '../src/lib/telegram/handler';

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), '.env.local');
  if (!existsSync(envPath)) return;

  const lines = readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

async function main() {
  loadEnvLocal();

  const cfg = getTelegramConfig();
  if (!cfg) {
    console.error(
      'Telegram is not configured. Please fill TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in .env.local.'
    );
    process.exit(1);
  }

  console.log('Clearing any existing webhook so local long polling can run...');
  await deleteTelegramWebhook();
  console.log('Telegram long polling started. Listening for your replies & commands (/ai, /end, /sessions)...');

  let offset = 0;

  while (true) {
    try {
      const updates = await getTelegramUpdates(offset, 25);
      for (const update of updates) {
        offset = update.update_id + 1;
        const result = await handleTelegramUpdate(update);
        console.log(`[update ${update.update_id}] handled=${result.handled} reason=${result.reason ?? 'ok'}`);
      }
    } catch (err) {
      console.error('Polling loop error, retrying in 3s:', err);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

main().catch((err) => {
  console.error('Fatal telegram-poll error:', err);
  process.exit(1);
});
