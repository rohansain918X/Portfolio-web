export type ChatMode = 'ai' | 'human' | 'ended';
export type ChatSender = 'visitor' | 'ai' | 'rohan' | 'system';

export interface ChatSessionRow {
  id: string;
  short_code: string;
  token_hash: string;
  realtime_channel: string;
  mode: ChatMode;
  created_at: string;
  updated_at: string;
  last_message_at: string;
}

export interface ChatMessageRow {
  id: string;
  session_id: string;
  sender: ChatSender;
  content: string;
  telegram_message_id: number | null;
  created_at: string;
}

export interface ContactMessageRow {
  id: string;
  name: string;
  email: string;
  message: string;
  is_read: boolean;
  ip_hash: string | null;
  created_at: string;
}

export interface PublicChatMessage {
  id: string;
  sender: ChatSender;
  content: string;
  createdAt: string;
}
