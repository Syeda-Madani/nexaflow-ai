export default function ChatHeader({ onNewChat, canReset }) {
  return (
    <header className="chat-header">
      <div className="avatar" aria-hidden="true">N</div>
      <div className="header-text">
        <h1>Noor &amp; Thread</h1>
        <p>AI support assistant · English &amp; اردو</p>
      </div>
      <button className="new-chat" onClick={onNewChat} disabled={!canReset} title="Start a new conversation">
        New chat
      </button>
    </header>
  );
}
