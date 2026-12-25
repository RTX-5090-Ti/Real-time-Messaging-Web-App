import { useLayoutEffect } from "react";

// iOS may resize only the visual viewport when the software keyboard opens.
export function useVisualViewport() {
  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    const mode = window.matchMedia?.("(display-mode: standalone)");
    const root = document.documentElement;
    const style = root.style;
    let settleTimer;
    let openingTimer;
    let frame;
    const editing = () => document.activeElement?.matches("input, textarea, [contenteditable]");
    const update = () => {
      const standalone = mode?.matches || navigator.standalone === true;
      root.toggleAttribute("data-standalone", standalone);
      // Preserve browser pinch zoom rather than resizing the app beneath it.
      if (!viewport || viewport.scale !== 1) return;
      // On iOS the home inset can persist above an already visible keyboard.
      const layoutHeight = window.innerHeight;
      const keyboard = standalone && layoutHeight - viewport.height > 100 &&
        (editing() || settleTimer !== undefined);
      root.toggleAttribute("data-pwa-keyboard", keyboard);
      const fullScreen = standalone && !keyboard;
      // A Home Screen window may be shorter than the physical display.
      // Keep controls inside the window even when iOS reserves a status bar.
      const height = fullScreen ? `min(100dvh, ${layoutHeight}px)` : `${viewport.height}px`;
      style.setProperty("--app-viewport-height", height);
      style.setProperty("--app-viewport-top", fullScreen ? "0px" : `${viewport.offsetTop}px`);
    };
    // iOS can pan the document after resizing the visual viewport for focus.
    // The fixed shell already tracks offsetTop. Only undo the outer scroll.
    const composing = () => root.hasAttribute("data-standalone") &&
      window.innerWidth < 768 && viewport?.scale === 1 &&
      document.activeElement?.closest('.chat-app-shell[data-mobile-view="chat"] .chat-composer');
    const alignComposer = () => {
      if (frame !== undefined || !composing()) return;
      frame = requestAnimationFrame(() => {
        frame = undefined;
        if (!composing()) return;
        if (window.scrollY !== 0) window.scrollTo(0, 0);
        update();
      });
    };
    const onFocus = () => {
      update();
      clearTimeout(openingTimer);
      if (!composing()) return;
      alignComposer();
      // Some keyboard animations finish without a final scroll/resize event.
      openingTimer = setTimeout(alignComposer, 400);
    };
    // The final keyboard animation frame may arrive without a resize event.
    const settle = () => {
      if (!root.hasAttribute("data-standalone")) return;
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        settleTimer = undefined;
        update();
        if (viewport?.scale !== 1 || !root.hasAttribute("data-standalone") || editing()) return;
        if (window.scrollY && document.querySelector('.chat-app-shell[data-mobile-view="chat"]')) {
          window.scrollTo(0, 0);
        }
      }, 400);
    };
    update();
    viewport?.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);
    mode?.addEventListener?.("change", update);
    window.addEventListener("pageshow", update);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", alignComposer, { passive: true });
    viewport?.addEventListener("resize", alignComposer);
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", settle);
    return () => {
      clearTimeout(settleTimer);
      clearTimeout(openingTimer);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", alignComposer);
      viewport?.removeEventListener("resize", alignComposer);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", settle);
      viewport?.removeEventListener("resize", update);
      viewport?.removeEventListener("scroll", update);
      mode?.removeEventListener?.("change", update);
      window.removeEventListener("pageshow", update);
      window.removeEventListener("resize", update);
      root.removeAttribute("data-standalone");
      root.removeAttribute("data-pwa-keyboard");
      style.removeProperty("--app-viewport-height");
      style.removeProperty("--app-viewport-top");
    };
  }, []);
}
