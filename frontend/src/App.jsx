import { useEffect, useState } from 'react';
import { sendMessage } from './api/chat.js';
import { loadChat, saveChat, clearChat } from './storage.js';
import ChatHeader from './components/ChatHeader.jsx';
import MessageList from './components/MessageList.jsx';
import ChatInput from './components/ChatInput.jsx';

const WELCOME = {
  id: 'welcome',
  role: 'assistant',
  text: "Assalam o Alaikum! I'm Noor, the Noor & Thread assistant. Ask me about our products, prices, delivery, returns or payments — in English or Urdu.",
  time: Date.now(),
};

// Real messages that go to the bot (handy for first-time visitors and demos)
const SUGGESTIONS = ['Show me your kurtas', 'Delivery time to Lahore?', 'What is your return policy?', 'کیا کیش آن ڈیلیوری ہے؟'];

const newSession = () => crypto.randomUUID();
const msg = (role, text, extra = {}) => ({ id: crypto.randomUUID(), role, text, time: Date.now(), ...extra });

export default function App() {
  const [saved] = useState(loadChat);      // read storage once, on first render only
  const [sessionId, setSessionId] = useState(saved?.sessionId ?? newSession());
  const [messages, setMessages] = useState(saved?.messages ?? [WELCOME]);
  const [loading, setLoading] = useState(false);

  useEffect(() => saveChat(sessionId, messages), [sessionId, messages]);

  async function ask(text, { retryOf } = {}) {
    if (loading) return;
    setLoading(true);
    setMessages((prev) => {
      const withoutError = retryOf ? prev.filter((m) => m.id !== retryOf) : prev;   // retry removes the error bubble
      return retryOf ? withoutError : [...withoutError, msg('user', text)];
    });

    try {
      const { reply, handover } = await sendMessage(sessionId, text);
      setMessages((prev) => [...prev, msg('assistant', reply, { handover })]);
    } catch (err) {
      setMessages((prev) => [...prev, msg('assistant', err.message, { error: true, retryText: text })]);
    } finally {
      setLoading(false);
    }
  }

  function startNewChat() {
    clearChat();
    setSessionId(newSession());            // new session = server memory starts fresh too
    setMessages([{ ...WELCOME, time: Date.now() }]);
  }

  const showSuggestions = messages.length === 1 && !loading;

  return (
    <div className="page">
      <main className="chat" aria-label="Customer support chat">
        <ChatHeader onNewChat={startNewChat} canReset={messages.length > 1 && !loading} />
        <MessageList
          messages={messages}
          loading={loading}
          onRetry={(m) => ask(m.retryText, { retryOf: m.id })}
        />
        {showSuggestions && (
          <div className="suggestions" aria-label="Suggested questions">
            {SUGGESTIONS.map((s) => (
              <button key={s} className="chip" dir="auto" onClick={() => ask(s)}>{s}</button>
            ))}
          </div>
        )}
        <ChatInput onSend={ask} disabled={loading} />
      </main>
      <p className="credit">AI answers come from the store's own product data and policies · Powered by NexaFlow AI</p>
    </div>
  );
}
