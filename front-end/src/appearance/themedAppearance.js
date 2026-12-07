import { createAppearance } from "./catalog.js";
import { createThemedPreview, getTheme } from "./themes.js";

export function createThemedAppearance(settings) {
  const theme = getTheme(settings.themeId);
  if (!theme) throw new Error("Unsupported theme");
  const p = createThemedPreview(settings);
  const c = theme.colors;
  const palette = {
    "workspace-panel": p["--preview-sidebar-bg"], "workspace-canvas": p["--preview-chat-bg"],
    "workspace-header": p["--preview-header-bg"], panel: c.panel, inset: c.input,
    canvas: c.canvas, navigation: p["--preview-navigation-bg"],
    soft: c.selection, hover: c.hover, border: p["--preview-border-color"],
    text: c.text, muted: c.muted, "accent-text": c.highlight,
    accent: c.accent, "accent-hover": c.accentHover, "on-accent": c.onAccent ?? "#FFFFFF",
    focus: c.highlight, "focus-ring": `${c.accent}40`, "focus-shadow": `${c.accent}1A`,
    "strong-border": p["--preview-border-color"], input: c.input, incoming: c.received, "incoming-text": c.receivedText ?? c.text,
    outgoing: c.sent, "outgoing-text": c.sentText ?? "#FFFFFF", "outgoing-ring": c.highlight,
    "outgoing-detail": c.outgoingDetail, "preview-soft": `${c.accent}4D`, "preview-medium": `${c.accent}80`,
    "preview-accent": c.accent,
    "app-background": `linear-gradient(${theme.overlay}, ${theme.overlay})`,
    "avatar-filter": c.avatarFilter,
  };
  return { ...createAppearance({ id: theme.id, kind: "theme", light: palette, dark: palette }),
    mode: theme.mode, backdropBlur: Math.min(35, Math.max(0, Number(settings.backdropBlur) || 0)) };
}
