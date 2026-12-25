import { useLayoutEffect } from "react";

// iOS may resize only the visual viewport when the software keyboard opens.
export function useVisualViewport() {
  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    const mode = window.matchMedia?.("(display-mode: standalone)");
    const root = document.documentElement;
    root.toggleAttribute("data-ios-standalone", navigator.standalone === true);
    const style = root.style;
    let settleTimer;
    let followUntil = 0;
    let frame;
    const setStyle = (key, value) => {
      if (style.getPropertyValue(key) !== value) style.setProperty(key, value);
    };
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
      setStyle("--app-viewport-height", height);
      setStyle("--app-viewport-top", fullScreen ? "0px" : `${viewport.offsetTop}px`);
    };
    // iOS can pan the document after resizing the visual viewport for focus.
    // The fixed shell already tracks offsetTop. Only undo the outer scroll.
    const composing = () => root.hasAttribute("data-standalone") &&
      window.innerWidth < 768 && viewport?.scale === 1 &&
      document.activeElement?.closest('.chat-app-shell[data-mobile-view="chat"] .chat-composer');
    const alignComposer = () => {
      if (frame !== undefined || !composing()) return;
      frame = requestAnimationFrame((now) => {
        frame = undefined;
        if (!composing()) return;
        if (window.scrollY !== 0) window.scrollTo({ top: 0, behavior: "instant" });
        update();
        // Sample while iOS animates, including frames with no viewport event.
        // The last frame also checks the final position without forcing a move.
        if (now < followUntil) alignComposer();
      });
    };
    const onViewportChange = () => {
      if (composing()) alignComposer();
      else update();
    };
    const onFocus = () => {
      if (!composing()) return update();
      followUntil = performance.now() + 400;
      alignComposer();
    };
    // The final keyboard animation frame may arrive without a resize event.
    const settle = () => {
      followUntil = 0;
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
    viewport?.addEventListener("resize", onViewportChange);
    viewport?.addEventListener("scroll", onViewportChange);
    mode?.addEventListener?.("change", update);
    window.addEventListener("pageshow", update);
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("scroll", alignComposer, { passive: true });
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", settle);
    return () => {
      clearTimeout(settleTimer);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", alignComposer);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", settle);
      viewport?.removeEventListener("resize", onViewportChange);
      viewport?.removeEventListener("scroll", onViewportChange);
      mode?.removeEventListener?.("change", update);
      window.removeEventListener("pageshow", update);
      window.removeEventListener("resize", onViewportChange);
      root.removeAttribute("data-standalone");
      root.removeAttribute("data-ios-standalone");
      root.removeAttribute("data-pwa-keyboard");
      style.removeProperty("--app-viewport-height");
      style.removeProperty("--app-viewport-top");
    };
  }, []);
}
