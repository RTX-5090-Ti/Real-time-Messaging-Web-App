import { useEffect, useRef } from "react";

export function useLongPress(onLongPress, delay = 500) {
  const gesture = useRef(null);
  const timer = useRef(null);
  const suppressClick = useRef(false);
  const cancel = () => {
    clearTimeout(timer.current);
    timer.current = null;
    gesture.current = null;
  };
  useEffect(() => {
    const interrupt = () => {
      if (gesture.current) suppressClick.current = true;
      cancel();
    };
    document.addEventListener("scroll", interrupt, true);
    window.addEventListener("blur", interrupt);
    return () => {
      cancel();
      document.removeEventListener("scroll", interrupt, true);
      window.removeEventListener("blur", interrupt);
    };
  }, []);
  return {
    onPointerDown(event) {
      cancel();
      if (event.isPrimary === false) { suppressClick.current = true; return; }
      suppressClick.current = false;
      if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
      if (event.target.closest('[role="menu"], .chat-menu-trigger')) return;
      gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      timer.current = setTimeout(() => {
        timer.current = null;
        suppressClick.current = true;
        onLongPress();
      }, delay);
    },
    onPointerMove(event) {
      const start = gesture.current;
      if (start && start.id === event.pointerId && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) {
        suppressClick.current = true;
        cancel();
      }
    },
    onPointerUp: cancel,
    onPointerCancel() { suppressClick.current = true; cancel(); },
    onContextMenu(event) {
      if (gesture.current || suppressClick.current) event.preventDefault();
    },
    consumeClick(event) {
      if (!suppressClick.current) return false;
      event.preventDefault();
      event.stopPropagation();
      return true;
    },
  };
}
