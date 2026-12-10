// src/components/chat/ChatWindow/NewMessagesToast.jsx
export default function NewMessagesToast({ visible, newMsgCount, onClick }) {
  if (!visible) return null;

  return (
    <div className="absolute inset-x-0 bottom-4 z-20 flex justify-center pointer-events-none">
      <button
        type="button"
        onClick={onClick}
        aria-label="Về tin nhắn mới nhất"
        title="Về tin nhắn mới nhất"
        className="chat-scroll-latest relative grid size-11 place-items-center pointer-events-auto rounded-full border border-zinc-200 bg-white text-violet-700 shadow-lg cursor-pointer dark:bg-zinc-800 dark:border-zinc-700 dark:text-violet-300 transition duration-200 hover:-translate-y-0.5 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none motion-reduce:transform-none"
      >
        <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 5v14m-6-6 6 6 6-6" />
        </svg>
        {newMsgCount > 0 && <span className="absolute -top-2 -right-2 rounded-full bg-violet-600 text-white text-[10px] font-semibold min-w-5 px-1 leading-5" aria-label={`${newMsgCount} tin nhắn mới`}>{newMsgCount > 99 ? "99+" : newMsgCount}</span>}
      </button>
    </div>
  );
}
