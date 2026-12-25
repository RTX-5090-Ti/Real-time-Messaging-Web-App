import { useLayoutEffect } from "react";

// iOS may resize only the visual viewport when the software keyboard opens.
export function useVisualViewport() {
  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    const mode = window.matchMedia?.("(display-mode: standalone)");
    const root = document.documentElement;
    const style = root.style;
    let settleTimer;
    const update = () => {
      const standalone = mode?.matches || navigator.standalone === true;
      root.toggleAttribute("data-standalone", standalone);
      // Preserve browser pinch zoom rather than resizing the app beneath it.
      if (!viewport || viewport.scale !== 1) return;
      // On iOS the home inset can persist above an already visible keyboard.
      const layoutHeight = Math.max(root.clientHeight, window.innerHeight);
      const keyboard = standalone && layoutHeight - viewport.height > 100;
      root.toggleAttribute("data-pwa-keyboard", keyboard);
      const fullScreen = standalone && !keyboard;
      // A full-width iPhone Home Screen window can lose one status bar in
      // both its layout and visual measurements. Never add an inset twice.
      const screen = window.screen;
      const phoneWindow = fullScreen && navigator.standalone === true &&
        window.innerWidth < 768 && screen.width === window.innerWidth &&
        screen.height >= layoutHeight && screen.height - layoutHeight <= 100;
      const height = phoneWindow ? `${screen.height}px` : "100dvh";
      style.setProperty("--app-viewport-height", fullScreen ? height : `${viewport.height}px`);
      style.setProperty("--app-viewport-top", fullScreen ? "0px" : `${viewport.offsetTop}px`);
    };
    // The final keyboard animation frame may arrive without a resize event.
    const settle = () => {
      if (!root.hasAttribute("data-standalone")) return;
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        update();
        if (viewport?.scale !== 1 || !root.hasAttribute("data-standalone") ||
            document.activeElement?.matches("input, textarea, [contenteditable]")) return;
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
    document.addEventListener("focusout", settle);
    return () => {
      clearTimeout(settleTimer);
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
