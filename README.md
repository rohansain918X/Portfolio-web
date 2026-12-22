# Rohan Sain — Portfolio Website

A monochrome (`#000000` / `#FFFFFF` / greys only) personal portfolio built with **Next.js (App Router)**, **Tailwind CSS**, **Three.js / React Three Fiber**, **GSAP ScrollTrigger**, **Lenis**, **Supabase**, **Gemini AI**, and **Telegram live handoff**.

---

## Quick Start (Local Preview)

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Create your local environment file**
   ```bash
   cp .env.example .env.local
   ```
   *(On PowerShell: `Copy-Item .env.example .env.local`)*
   Fill in your real keys in `.env.local`. Never commit `.env.local` or share secrets in chat.
3. **Run the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

> The frontend portfolio renders cleanly even before you fill in `.env.local`. Backend routes (`/api/chat`, `/api/contact`, `/api/telegram`, `/admin`) automatically return clear setup messages until their environment variables are configured.

---

## 1. Editing Your Details (`src/config/profile.ts`)

All personal information, links, availability, suggestion chips, skills, and projects live in **one file**:

```
src/config/profile.ts
```

- Replace the three `SAMPLE` projects once you have real ones (set `isSample: false` and fill in `liveUrl` and `githubUrl`).
- The Gemini AI chatbot dynamically builds its system prompt straight from `src/config/profile.ts`, so edits update both the website and the chatbot automatically.

---

## 2. Gemini API Key Setup

1. Visit [Google AI Studio](https://aistudio.google.com/apikey) and create an API key.
2. Add it to `.env.local`:
   ```env
   GEMINI_API_KEY=your_key_here
   GEMINI_MODEL=gemini-2.5-flash
   ```
3. `GEMINI_API_KEY` is strictly server-only (never prefixed with `NEXT_PUBLIC_`).

---

## 3. Supabase Database & Realtime Setup

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query**, paste the entire contents of [`supabase/schema.sql`](./supabase/schema.sql), and click **Run**.
   This creates:
   - `chat_sessions`, `chat_messages`, `telegram_message_links`, `contact_messages`, `rate_limits`
   - The atomic `check_rate_limit()` RPC
   - Strict Row Level Security (`ENABLE ROW LEVEL SECURITY`) with **zero public `anon` policies**
3. Copy your project credentials from **Project Settings → API** into `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   ```
4. Live handoff uses **Supabase Realtime Broadcast** over an unguessable per-session channel (`chat:<session_id>:<random>`), so no visitor can query or subscribe to another visitor's messages.

---

## 4. Telegram Live Handoff Setup

### A. Create a Bot & Find Your Chat ID
1. Message **`@BotFather`** on Telegram → run `/newbot` → copy the token to `TELEGRAM_BOT_TOKEN`.
2. Start a chat with your new bot and send any message (e.g., `hi`).
3. Visit `https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getUpdates` in your browser and copy `message.chat.id` into `TELEGRAM_CHAT_ID`.
   *(For security, never leave bot tokens in shared chat logs or screenshots.)*
4. Generate a random string (`[A-Za-z0-9_-]`, e.g. 32+ chars) for `TELEGRAM_WEBHOOK_SECRET`.

### B. Local Development (Long Polling)
Keep `TELEGRAM_MODE=polling` in `.env.local`, then run in a **second terminal**:
```bash
npm run telegram:dev
```
This script automatically deletes any active webhook (if needed) and long-polls Telegram using the exact same update handler as production.

### C. Production (Webhook on Vercel)
1. Set `TELEGRAM_MODE=webhook` in Vercel environment variables.
2. Register your webhook (replace placeholders with your real URL, token, and secret):
   ```bash
   curl -X POST "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/setWebhook" \
     -H "Content-Type: application/json" \
     -d '{
       "url": "https://<YOUR-DOMAIN>.vercel.app/api/telegram",
       "secret_token": "<YOUR_TELEGRAM_WEBHOOK_SECRET>",
       "allowed_updates": ["message"]
     }'
   ```
3. Verify status with:
   ```bash
   curl "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getWebhookInfo"
   ```

### D. Commands Inside Telegram
Only messages from `TELEGRAM_CHAT_ID` (and matching `X-Telegram-Bot-Api-Secret-Token` on webhook) are accepted.

- **Reply to any mirrored visitor/AI message** (using Telegram's native Reply button): sends your message live into that visitor's browser as **"Rohan"** and **pauses the AI** for that session.
- **`/ai`** (reply to a message, or `/ai <SESSION_CODE>`): hands the session back to Gemini AI.
- **`/end`** (reply to a message, or `/end <SESSION_CODE>`): closes the chat session.
- **`/sessions`**: lists recent chat sessions with their short codes and current mode.

---

## 5. Password-Protected Admin Page (`/admin`)

1. Set a strong unique password and a long random signing secret in `.env.local`:
   ```env
   ADMIN_PASSWORD=your_strong_password
   ADMIN_SESSION_SECRET=your_random_32_plus_char_secret
   ```
2. Visit `/admin` to sign in, read contact form messages, mark messages as read/unread, or delete them.
3. Sessions use HMAC-SHA256 signed `HttpOnly`, `SameSite=Lax`, `Secure` (production) cookies with constant-time password verification and brute-force rate limiting.

---

## 6. Deploying to Vercel

1. Push this repository to GitHub (confirm `.env.local` is ignored by `.gitignore`).
2. Import the repository in [vercel.com/new](https://vercel.com/new).
3. Under **Settings → Environment Variables**, add every key from `.env.example` (set `NEXT_PUBLIC_SITE_URL` to your production URL and `TELEGRAM_MODE=webhook`).
4. Deploy.
5. Run the `setWebhook` command from **Section 4C** pointing to `https://<your-domain>.vercel.app/api/telegram`.

---

## Useful Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Next.js local dev server |
| `npm run build` | Production build |
| `npm run start` | Start production server locally |
| `npm run typecheck` | Run TypeScript checks |
| `npm run lint` | Run ESLint |
| `npm run telegram:dev` | Run local Telegram long-polling bot listener |
