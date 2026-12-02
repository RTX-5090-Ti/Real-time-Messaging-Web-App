import cosmicBackground from "../assets/themes/cosmic.webp";

export const DEFAULT_THEME_SETTINGS = Object.freeze({ themeId: "cosmic", opacity: 48, backdropBlur: 12, borderVisibility: 30 });
export const themes = Object.freeze([{
  id: "cosmic", name: "Cosmic", description: "Beyond the Stars", image: cosmicBackground,
  fallback: "#0B1026", overlay: "rgba(5, 8, 25, 0.55)",
  palette: ["#0B1026", "#24203F", "#8054D8", "#B7A6E9"],
  colors: {
    navigation: "19 19 45", sidebar: "36 32 63", chat: "19 19 45", header: "36 32 63",
    composer: "36 32 63", sent: "#6740B5", received: "#30284A", text: "#F1EEFF",
    muted: "#D1C8EC", accent: "#6740B5", highlight: "#D5C6FF", border: "188 177 239",
    input: "#211D38", selection: "#393052",
  },
}]);
const clamp = (value, min, max, fallback) => Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

// Local preview only; no global appearance boundary or persistence.
export function createThemedPreview(settings) {
  const theme = themes.find(item => item.id === settings.themeId) ?? themes[0];
  const c = theme.colors;
  const alpha = clamp(settings.opacity, 20, 100, 48) / 100;
  const border = clamp(settings.borderVisibility, 0, 100, 30) / 100;
  const surface = rgb => `rgb(${rgb} / ${alpha})`;
  return {
    "--preview-app-background": theme.fallback,
    "--preview-background-image": `url("${theme.image}")`,
    "--preview-background-overlay": theme.overlay,
    "--preview-navigation-bg": surface(c.navigation), "--preview-sidebar-bg": surface(c.sidebar),
    "--preview-chat-bg": surface(c.chat), "--preview-header-bg": surface(c.header),
    "--preview-composer-bg": surface(c.composer),
    "--preview-sent-message-bg": c.sent, "--preview-sent-message-text": "#FFFFFF",
    "--preview-received-message-bg": c.received, "--preview-text-primary": c.text,
    "--preview-text-secondary": c.muted, "--preview-accent-color": c.accent,
    "--preview-accent-text": c.highlight, "--preview-selection": c.selection,
    "--preview-input-bg": c.input, "--preview-border-color": `rgb(${c.border} / ${border})`,
    "--preview-border-radius": "16px",
    "--preview-backdrop-blur": `${clamp(settings.backdropBlur, 0, 35, 12)}px`,
  };
}
