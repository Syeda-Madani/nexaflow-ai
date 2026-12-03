import { useRef, useState } from 'react';

const MAX = 1000;   // same limit as the n8n validation

export default function ChatInput({ onSend, disabled }) {
  const [text, setText] = useState('');
  const ref = useRef(null);
  const clean = text.trim();
  const tooLong = text.length > MAX;

  function submit(e) {
    e?.preventDefault();
    if (!clean || tooLong || disabled) return;
    onSend(clean);
    setText('');
    if (ref.current) ref.current.style.height = '';        // shrink back after sending
  }

  function onKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) submit(e);       // Enter = send, Shift+Enter = new line
  }

  function onChange(e) {
    setText(e.target.value);
    e.target.style.height = 'auto';                         // grow with content, up to CSS max-height
    e.target.style.height = `${e.target.scrollHeight}px`;
  }

  return (
    <form className="composer" onSubmit={submit}>
      <label htmlFor="chat-input" className="sr-only">Type your message</label>
      <textarea
        id="chat-input"
        ref={ref}
        rows={1}
        dir="auto"
        value={text}
        onChange={onChange}
        onKeyDown={onKeyDown}
        placeholder="Ask in English or اردو…"
        aria-invalid={tooLong}
      />
      <button type="submit" className="send" disabled={!clean || tooLong || disabled} aria-label="Send message">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z" fill="currentColor" />
        </svg>
      </button>
      {text.length > MAX - 100 && (
        <span className={`counter ${tooLong ? 'over' : ''}`}>{text.length}/{MAX}</span>
      )}
    </form>
  );
}
