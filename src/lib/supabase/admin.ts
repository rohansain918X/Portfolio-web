import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseConfig } from '@/lib/env';
import type { ChatMode, PublicChatMessage } from '@/lib/supabase/types';

let cachedAdmin: SupabaseClient | null = null;

/**
 * Server-only Supabase client authenticated with `SUPABASE_SERVICE_ROLE_KEY`.
 * All tables enforce RLS with zero public policies, so API routes mediate
 * every read and write.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;

  if (!cachedAdmin) {
    cachedAdmin = createClient(cfg.url, cfg.serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return cachedAdmin;
}

/**
 * Publish a live event directly to a visitor's unguessable Realtime Broadcast
 * channel (`chat:<session_id>:<random>`). Never exposes database tables to anon.
 */
export async function broadcastChatEvent(
  channelName: string,
  event: 'new_message' | 'session_mode',
  payload:
    | { message: PublicChatMessage; mode?: ChatMode }
    | { mode: ChatMode; notice?: string }
): Promise<void> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return;

  try {
    const channel = supabase.channel(channelName);
    await channel.httpSend(event, payload);
    await supabase.removeChannel(channel);
  } catch (err) {
    // Secondary fallback using standard subscribe+send if httpSend isn't supported
    try {
      const channel = supabase.channel(channelName);
      await new Promise<void>((resolve) => {
        const timeout = setTimeout(resolve, 2500);
        channel.subscribe(async (status) => {
          if (status === 'SUBSCRIBED') {
            await channel.send({
              type: 'broadcast',
              event,
              payload,
            });
            clearTimeout(timeout);
            resolve();
          }
        });
      });
      await supabase.removeChannel(channel);
    } catch (innerErr) {
      console.error('[supabase] realtime broadcast error:', err, innerErr);
    }
  }
}
