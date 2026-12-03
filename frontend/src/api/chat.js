// All communication with the backend lives here (easy to change later).
const CHAT_URL = '/api/chat';          // Vite proxy -> n8n webhook
const TIMEOUT_MS = 45000;              // agent + tools can take a few seconds

export class ChatError extends Error {}

export async function sendMessage(sessionId, message) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(CHAT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, message }),
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));           // body may not be JSON
    if (res.ok && typeof data.reply === 'string') {
      return { reply: data.reply, handover: Boolean(data.handover) };
    }
    if (res.status === 400) throw new ChatError(data.error || 'Your message could not be sent.');
    if (res.status === 404) throw new ChatError('The assistant is offline. Please make sure the chat workflow is published in n8n.');
    throw new ChatError(data.error || 'The assistant is temporarily unavailable. Please try again.');
  } catch (err) {
    if (err instanceof ChatError) throw err;
    if (err.name === 'AbortError') throw new ChatError('The assistant took too long to reply. Please try again.');
    throw new ChatError('Cannot reach the assistant. Please check your connection and try again.');
  } finally {
    clearTimeout(timer);
  }
}
