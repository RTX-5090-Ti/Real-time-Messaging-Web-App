import { createAppearance } from "./catalog.js";
import { createCustomPreview } from "./customPreview.js";

// Use the same generated colors for the editor and all existing preset surfaces.
export function createCustomAppearance(settings) {
  const modes = {};
  for (const mode of ["light", "dark"]) {
    const preview = createCustomPreview({ ...settings, mode });
    const solid = createCustomPreview({ ...settings, mode, opacity: 100 });
    const dark = mode === "dark";
    const hue = Math.min(359, Math.max(0, Number(settings.hue) || 0));
    const color = (s, l, a = 1) => `hsl(${hue} ${s}% ${l}% / ${a})`;
    modes[mode] = {
      panel: solid["--preview-sidebar-bg"], inset: solid["--preview-chat-bg"],
      "workspace-panel": preview["--preview-sidebar-bg"],
      "workspace-canvas": preview["--preview-chat-bg"],
      "workspace-header": preview["--preview-header-bg"],
      soft: preview["--preview-selection"], hover: color(35, dark ? 28 : 82),
      border: preview["--preview-border-color"], text: preview["--preview-text-primary"],
      muted: preview["--preview-text-secondary"], "accent-text": preview["--preview-accent-text"],
      accent: preview["--preview-accent-color"], "accent-hover": color(65, 20),
      "on-accent": "#ffffff", focus: color(65, dark ? 70 : 35),
      "focus-ring": color(65, 50, .25), "focus-shadow": color(65, 50, .1),
      "strong-border": color(35, dark ? 38 : 68),
      // Navigation icons use white text in the shared app layout.
      navigation: color(35, dark ? 9 : 20), canvas: solid["--preview-chat-bg"],
      input: preview["--preview-input-bg"], incoming: preview["--preview-received-message-bg"],
      outgoing: preview["--preview-sent-message-bg"], "outgoing-text": "#ffffff",
      "outgoing-ring": color(35, dark ? 38 : 68), "outgoing-detail": color(35, 90),
      "preview-soft": color(65, 50, .3), "preview-medium": color(65, 50, .5),
      "preview-accent": preview["--preview-accent-color"],
      "app-background": preview["--preview-app-background"],
      "avatar-filter": `hue-rotate(${hue - 265}deg)`,
    };
  }
  return createAppearance({ id: "custom", kind: "custom", ...modes });
}
