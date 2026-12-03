const timeFmt = new Intl.DateTimeFormat([], { hour: 'numeric', minute: '2-digit' });

export default function MessageBubble({ message, onRetry }) {
  const { role, text, time, handover, error } = message;

  return (
    <div className={`row ${role}`}>
      <div className={`bubble ${error ? 'error' : ''}`}>
        {/* dir="auto": Urdu text automatically shows right-to-left */}
        <p className="text" dir="auto">{text}</p>

        {handover && (
          <p className="handover">Needs our support team</p>
        )}
        {error && (
          <button className="retry" onClick={() => onRetry(message)}>Try again</button>
        )}
        <time className="time">{timeFmt.format(time)}</time>
      </div>
    </div>
  );
}
