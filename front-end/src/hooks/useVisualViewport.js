import { useLayoutEffect } from "react";

// iOS may resize only the visual viewport when the software keyboard opens.
export function useVisualViewport() {
  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    const mode = window.matchMedia?.("(display-mode: standalone)");
    const root = document.documentElement;
    const style = root.style;
    const update = () => {
      const standalone = mode?.matches || navigator.standalone === true;
      root.toggleAttribute("data-standalone", standalone);
      // Preserve browser pinch zoom rather than resizing the app beneath it.
      if (!viewport || viewport.scale !== 1) return;
      // On iOS the home inset can persist above an already visible keyboard.
      root.toggleAttribute("data-pwa-keyboard", standalone && window.innerHeight - viewport.height > 100);
      style.setProperty("--app-viewport-height", `${viewport.height}px`);
      style.setProperty("--app-viewport-top", `${viewport.offsetTop}px`);
    };
    update();
    viewport?.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);
    mode?.addEventListener?.("change", update);
    window.addEventListener("pageshow", update);
    window.addEventListener("resize", update);
    return () => {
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
