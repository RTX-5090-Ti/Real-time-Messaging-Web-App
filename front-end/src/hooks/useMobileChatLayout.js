import { useLayoutEffect, useRef } from "react";

export function useMobileChatLayout(view, tab, appearance, ready) {
  const shell = useRef(null);
  const positions = useRef({});

  useLayoutEffect(() => {
    if (!ready || !window.matchMedia) return;
    const mobile = window.matchMedia("(max-width: 767px)");
    const remember = () => {
      if (mobile.matches && view === "list") positions.current[tab] = Math.max(0, window.scrollY);
    };
    const restore = () => {
      // Hiding the list already collapses the document to one screen. Avoid
      // asking Safari to scroll to the top again during its toolbar transition.
      if (!mobile.matches || view !== "list") return;
      const target = positions.current[tab] || 0;
      if (Math.abs(window.scrollY - target) > 1) window.scrollTo(0, target);
    };
    restore();
    mobile.addEventListener("change", restore);
    window.addEventListener("scroll", remember, { passive: true });
    return () => {
      mobile.removeEventListener("change", restore);
      window.removeEventListener("scroll", remember);
    };
  }, [ready, view, tab]);

  useLayoutEffect(() => {
    const element = shell.current;
    if (!ready || !element) return;
    const root = document.documentElement;
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.media = "(max-width: 767px)";
    const sync = () => {
      // Use the opaque panel token even when the workspace is translucent.
      const panel = getComputedStyle(element).getPropertyValue("--appearance-panel").trim();
      const color = panel || (root.classList.contains("dark") ? "#09090b" : "#ffffff");
      root.style.setProperty("--mobile-page-color", color);
      meta.content = color;
    };
    sync();
    document.head.append(meta);
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => {
      observer.disconnect();
      meta.remove();
      root.style.removeProperty("--mobile-page-color");
    };
  }, [ready, appearance]);

  return shell;
}
