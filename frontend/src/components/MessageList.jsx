import { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble.jsx';

export default function MessageList({ messages, loading, onRetry }) {
  const endRef = useRef(null);

  // Keep the newest message visible
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  return (
    <div className="messages" role="log" aria-live="polite">
      {messages.map((m) => <MessageBubble key={m.id} message={m} onRetry={onRetry} />)}
      {loading && (
        <div className="row assistant">
          <div className="bubble typing" aria-label="Noor is typing">
            <span /><span /><span />
          </div>
        </div>
      )}
      <div ref={endRef} />
    </div>
  );
}
