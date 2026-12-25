import { useLayoutEffect, useRef } from "react";

export function useMobileChatLayout(view, tab, appearance, ready) {
  const shell = useRef(null);
  const positions = useRef({});

  useLayoutEffect(() => {
    if (!ready || !window.matchMedia) return;
    const mobile = window.matchMedia("(max-width: 767px)");
    const items = shell.current?.querySelector(".chat-sidebar-items");
    const listScroller = () => document.documentElement.hasAttribute("data-standalone") && items ? items : window;
    const remember = () => {
      if (mobile.matches && view === "list") {
        positions.current[tab] = Math.max(0, listScroller() === window ? window.scrollY : items.scrollTop);
      }
    };
    const restore = () => {
      // Hiding the list already collapses the document to one screen. Avoid
      // asking Safari to scroll to the top again during its toolbar transition.
      if (!mobile.matches || view !== "list") return;
      const target = positions.current[tab] || 0;
      if (listScroller() === items) items.scrollTop = target;
      else if (Math.abs(window.scrollY - target) > 1) window.scrollTo(0, target);
    };
    restore();
    mobile.addEventListener("change", restore);
    window.addEventListener("scroll", remember, { passive: true });
    items?.addEventListener("scroll", remember, { passive: true });
    return () => {
      mobile.removeEventListener("change", restore);
      window.removeEventListener("scroll", remember);
      items?.removeEventListener("scroll", remember);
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
      const styles = getComputedStyle(element);
      // Extend the same resolved image and overlay into the iOS page canvas.
      if (navigator.standalone && element.dataset.appearanceKind === "theme") {
        root.style.setProperty("--ios-wallpaper", styles.backgroundImage);
      } else {
        root.style.removeProperty("--ios-wallpaper");
      }
      const token = name => styles.getPropertyValue("--appearance-" + name).trim();
      // Custom and Themes use rgb(... / alpha) or hsl(... / alpha).
      // Outside the workspace there is no image behind the glass.
      const surface = token(view === "chat" ? "workspace-header" : "workspace-panel");
      const top = surface.replace(/\s*\/\s*[\d.]+%?\s*\)$/, ")") ||
        (root.classList.contains("dark") ? "#09090b" : "#ffffff");
      // Chat header and composer share a surface. The list has a separate dock.
      const bottom = view === "chat" ? top :
        token("solid-navigation") || token("navigation") || "#18181b";
      root.style.setProperty("--mobile-page-color", top);
      root.style.setProperty("--mobile-bottom-color", bottom);
      meta.content = top;
    };
    sync();
    document.head.append(meta);
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => {
      observer.disconnect();
      meta.remove();
      root.style.removeProperty("--mobile-page-color");
      root.style.removeProperty("--mobile-bottom-color");
      root.style.removeProperty("--ios-wallpaper");
    };
  }, [ready, appearance, view]);

  return shell;
}
