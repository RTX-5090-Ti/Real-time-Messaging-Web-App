import { visibleReadCandidate } from "../../utils/chat/readVisibility.js";
import { useEffect, useRef } from "react";
import { socket } from "../../socket/socket.js";

export function useVisibleRead({ conversationId, messages, listRef }) {
  const acknowledged = useRef(new Map());
  const checkNow = useRef(null);
  useEffect(() => {
    const root = listRef.current;
    if (!conversationId || !root) return;
    let disposed = false;
    let timer;
    let inFlight = null;
    const check = (latestOnly = false) => {
      if (disposed || !socket.connected) return;
      const rows = root.querySelectorAll("[data-msg-id]");
      const candidates = latestOnly && rows.length ? [rows[rows.length - 1]] : rows;
      const id = visibleReadCandidate(root.getBoundingClientRect(),
        [...candidates].map(el => ({ id: el.dataset.msgId, rect: el.getBoundingClientRect() })),
        document.visibilityState === "visible", document.hasFocus());
      if (!id || acknowledged.current.get(conversationId) === id || inFlight === id) return id;
      inFlight = id;
      socket.timeout(5000).emit("conversation:read", { conversationId, messageId: id }, (error, result) => {
        if (inFlight !== id) return;
        inFlight = null;
        if (!error && result?.ok) acknowledged.current.set(conversationId, id);
        if (!disposed) schedule();
      });
      return id;
    };
    checkNow.current = check;
    const schedule = () => { clearTimeout(timer); timer = setTimeout(check, 250); };
    const reconnect = () => { acknowledged.current.delete(conversationId); schedule(); };
    root.addEventListener("scroll", schedule);
    window.addEventListener("focus", schedule);
    window.addEventListener("resize", schedule);
    document.addEventListener("visibilitychange", schedule);
    socket.on("connect", reconnect);
    const observer = new ResizeObserver(schedule);
    observer.observe(root);
    // Check the newest row after auto-scroll, independently of the scroll debounce.
    const frame = requestAnimationFrame(() => check(true));
    schedule();
    return () => {
      disposed = true;
      checkNow.current = null;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      observer.disconnect();
      root.removeEventListener("scroll", schedule);
      window.removeEventListener("focus", schedule);
      window.removeEventListener("resize", schedule);
      document.removeEventListener("visibilitychange", schedule);
      socket.off("connect", reconnect);
    };
  }, [conversationId, messages, listRef]);
  // Back hides the pane before the normal scroll debounce can measure it.
  return () => checkNow.current?.();
}
