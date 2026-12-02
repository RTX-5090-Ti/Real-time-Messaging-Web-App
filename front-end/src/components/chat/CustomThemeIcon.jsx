export default function CustomThemeIcon({ name }) {
  const icons = {
    sparkles: <path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3ZM20 2v4m-2-2h4" />,
    check: <path d="m5 12 4 4L19 6" />,
    back: <path d="m14 6-6 6 6 6M8 12h13" />,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>,
    moon: <path d="M20 14a8 8 0 0 1-10-10 8.5 8.5 0 1 0 10 10Z" />,
    reset: <path d="M3 10a9 9 0 1 1 1 7M3 4v6h6" />,
    chat: <path d="M4 4h16v12H9l-5 4V4Z" />,
    people: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-2a6 6 0 0 1 12 0v2m2-15a3 3 0 0 1 0 6m2 9v-2a6 6 0 0 0-2-4" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m9 3-1 3-3 1-2 5 2 5 3 1 1 3h6l1-3 3-1 2-5-2-5-3-1-1-3H9Z" /></>,
    search: <><circle cx="10" cy="10" r="6" /><path d="m15 15 6 6" /></>,
    plus: <path d="M12 4v16M4 12h16" />,
    bell: <path d="M5 17h14l-2-4V9a5 5 0 0 0-10 0v4l-2 4Zm5 3h4" />,
    send: <path d="m3 3 18 9-18 9 4-9-4-9Zm4 9h14" />,
    smile: <><circle cx="12" cy="12" r="9" /><path d="M8 9h.01M16 9h.01M8 14q4 5 8 0" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 7h.01M12 11v6" /></>,
    lock: <><rect x="5" y="10" width="14" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2" /></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>;
}
