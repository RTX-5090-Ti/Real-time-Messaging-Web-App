export const DEFAULT_CUSTOM_THEME = Object.freeze({ hue: 265, opacity: 85, borderRadius: 16, mode: "light" });

// Isolated preview only: never used by appearanceBoundary or persistence.
export function createCustomPreview(theme) {
  const h = Math.min(359, Math.max(0, Number(theme.hue) || 0));
  const alpha = Math.min(100, Math.max(20, Number(theme.opacity) || 20)) / 100;
  const radius = Math.min(30, Math.max(0, Number(theme.borderRadius) || 0));
  const dark = theme.mode === "dark";
  const color = (s, l, a = 1, hue = h) => `hsl(${hue} ${s}% ${l}% / ${a})`;
  return {
    "--preview-app-background": `linear-gradient(125deg, ${color(55, dark ? 18 : 85)}, ${color(60, dark ? 26 : 72, 1, (h + 35) % 360)})`,
    "--preview-navigation-bg": color(35, dark ? 9 : 84, alpha),
    "--preview-sidebar-bg": color(30, dark ? 12 : 97, alpha),
    "--preview-chat-bg": color(25, dark ? 10 : 94, alpha),
    "--preview-header-bg": color(25, dark ? 14 : 99, alpha),
    "--preview-composer-bg": color(25, dark ? 14 : 99, alpha),
    "--preview-sent-message-bg": color(65, 25),
    "--preview-sent-message-text": "#ffffff",
    "--preview-received-message-bg": color(22, dark ? 17 : 99),
    "--preview-text-primary": color(30, dark ? 96 : 10),
    "--preview-text-secondary": color(22, dark ? 83 : 24),
    "--preview-border-color": color(28, dark ? 70 : 30, dark ? 0.22 : 0.18),
    "--preview-accent-color": color(65, 25),
    "--preview-accent-text": color(55, dark ? 84 : 22),
    "--preview-selection": color(35, dark ? 22 : 89),
    "--preview-input-bg": color(22, dark ? 17 : 99),
    "--preview-surface-opacity": alpha,
    "--preview-border-radius": `${radius}px`,
    "--preview-backdrop-blur": "10px",
  };
}
