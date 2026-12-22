import { GoogleGenAI } from '@google/genai';
import { getGeminiConfig } from '@/lib/env';
import { buildSystemPrompt } from '@/lib/ai/system-prompt';

export interface ConversationTurn {
  role: 'user' | 'model';
  text: string;
}

/**
 * Stream a grounded Gemini reply strictly on the server.
 * Yields plain UTF-8 text chunks suitable for a ReadableStream response.
 */
export async function* streamGeminiReply(
  history: ConversationTurn[],
  userMessage: string
): AsyncGenerator<string, void, unknown> {
  const cfg = getGeminiConfig();
  if (!cfg) {
    throw new Error('GEMINI_NOT_CONFIGURED');
  }

  const ai = new GoogleGenAI({ apiKey: cfg.apiKey });

  // Build valid multi-turn contents array ending with the current visitor message.
  const contents = [
    ...history.slice(-12).map((turn) => ({
      role: turn.role,
      parts: [{ text: turn.text }],
    })),
    {
      role: 'user' as const,
      parts: [{ text: userMessage }],
    },
  ];

  const responseStream = await ai.models.generateContentStream({
    model: cfg.model,
    contents,
    config: {
      systemInstruction: buildSystemPrompt(),
      temperature: 0.4,
      maxOutputTokens: 320,
    },
  });

  for await (const chunk of responseStream) {
    const delta = chunk.text;
    if (delta) {
      yield delta;
    }
  }
}
