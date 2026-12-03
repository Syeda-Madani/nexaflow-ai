// Keep the chat after a page refresh. localStorage can fail (private mode), so always try/catch.
const KEY = 'nexaflow-chat-v1';

export function loadChat() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.sessionId && Array.isArray(saved.messages)) return saved;
  } catch { /* ignore broken or blocked storage */ }
  return null;
}

export function saveChat(sessionId, messages) {
  try {
    // never store temporary error bubbles
    localStorage.setItem(KEY, JSON.stringify({ sessionId, messages: messages.filter((m) => !m.error) }));
  } catch { /* storage full or blocked: chat still works, just not saved */ }
}

export function clearChat() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
