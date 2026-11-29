import type { ChatMessage, Conversation } from '../types';

/**
 * Parses exported ChatGPT (`conversations.json`) or Claude conversation archives
 * locally in browser RAM and converts them into encrypted Kavcy threads.
 */
export function importExternalConversationsJson(rawJson: string): Conversation[] {
  const parsed = JSON.parse(rawJson);
  const items = Array.isArray(parsed) ? parsed : [parsed];
  const out: Conversation[] = [];

  for (const item of items.slice(0, 30)) {
    const title = String(item?.title || item?.name || 'Imported Conversation').slice(0, 60);
    const messages: ChatMessage[] = [];

    // ChatGPT export format (mapping tree)
    if (item?.mapping && typeof item.mapping === 'object') {
      for (const node of Object.values(item.mapping) as Array<Record<string, any>>) {
        const msg = node?.message;
        const role = msg?.author?.role;
        const parts = msg?.content?.parts;
        if ((role === 'user' || role === 'assistant') && Array.isArray(parts)) {
          const text = parts.filter((p: unknown) => typeof p === 'string').join('\n').trim();
          if (text) {
            messages.push({
              id: crypto.randomUUID(),
              role,
              content: text,
              timestamp: new Date().toISOString(),
            });
          }
        }
      }
    }
    // Claude / generic array format
    else if (Array.isArray(item?.chat_messages || item?.messages)) {
      const list = item.chat_messages || item.messages;
      for (const m of list) {
        const role = m?.sender === 'human' || m?.role === 'user' ? 'user' : 'assistant';
        const content = String(m?.text || m?.content || '').trim();
        if (content) {
          messages.push({
            id: crypto.randomUUID(),
            role,
            content,
            timestamp: new Date().toISOString(),
          });
        }
      }
    }

    if (messages.length > 0) {
      const now = new Date().toISOString();
      out.push({
        id: crypto.randomUUID(),
        title,
        tag: 'Research',
        createdAt: now,
        updatedAt: now,
        messages: messages.slice(0, 80),
      });
    }
  }

  return out;
}
