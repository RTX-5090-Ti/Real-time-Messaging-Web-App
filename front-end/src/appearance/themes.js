import cosmicBackground from "../assets/themes/cosmic.webp";

import winterBackground from "../assets/themes/winter.webp";
import cyberpunkBackground from "../assets/themes/cyberpunk.webp";
import sakuraBackground from "../assets/themes/sakura.webp";
import oceanBackground from "../assets/themes/deep-ocean.webp";
import rainyBackground from "../assets/themes/rainy-night.webp";

export const DEFAULT_THEME_SETTINGS = Object.freeze({ themeId: "cosmic", opacity: 48, backdropBlur: 12, borderVisibility: 30 });
export const themes = Object.freeze([
  {
    id: "cosmic", name: "Cosmic", description: "Beyond the Stars", mode: "dark", image: cosmicBackground,
    fallback: "#0B1026", overlay: "rgba(5, 8, 25, 0.55)",
    palette: ["#0B1026", "#24203F", "#8054D8", "#B7A6E9"],
    colors: {
      navigation: "19 19 45", sidebar: "36 32 63", chat: "19 19 45", header: "36 32 63", composer: "36 32 63",
      panel: "#24203F", canvas: "#13132D", sent: "#6740B5", received: "#30284A", text: "#F1EEFF",
      muted: "#EEE8FC", accent: "#6740B5", accentHover: "#57329D", highlight: "#D5C6FF", border: "188 177 239",
      input: "#211D38", selection: "#393052", hover: "#493A68", outgoingDetail: "#E2D8FA", avatarFilter: "none",
    },
  },
  {
    id: "winter", name: "Winter", description: "Frozen Paradise", mode: "light", image: winterBackground,
    fallback: "#DCEAF4", overlay: "rgba(237, 246, 252, 0.62)",
    palette: ["#DCEAF4", "#EDF6FC", "#377CA9", "#9AC3DD"],
    colors: {
      navigation: "211 231 245", sidebar: "237 246 252", chat: "224 239 249", header: "244 250 255", composer: "244 250 255",
      panel: "#EDF6FC", canvas: "#E0EFF9", sent: "#27648C", received: "#F5FAFE", text: "#17354D",
      muted: "#24394D", accent: "#27648C", accentHover: "#1D5073", highlight: "#245273", border: "76 121 151",
      input: "#F5FAFE", selection: "#CCE1F0", hover: "#B6D4E8", outgoingDetail: "#E2F2FF", avatarFilter: "hue-rotate(-55deg)",
    },
  },
  {
    id: "cyberpunk", name: "Cyberpunk", description: "Neon Metropolis", mode: "dark", image: cyberpunkBackground,
    fallback: "#100D20", overlay: "rgba(12, 8, 25, 0.58)",
    palette: ["#100D20", "#281733", "#C92C98", "#00DCE8"],
    colors: {
      navigation: "20 13 34", sidebar: "40 23 51", chat: "20 15 34", header: "42 25 53", composer: "42 25 53",
      panel: "#281733", canvas: "#140F22", sent: "#A5287F", received: "#33243F", text: "#FCEEFF",
      muted: "#EADFF0", accent: "#A5287F", accentHover: "#8B206B", highlight: "#8BE5EC", border: "112 207 220",
      input: "#24192F", selection: "#422B50", hover: "#56365F", outgoingDetail: "#FFE1F5", avatarFilter: "hue-rotate(55deg)",
    },
  },
  {
    id: "sakura", name: "Sakura", description: "Spring Memories", mode: "light", image: sakuraBackground,
    fallback: "#E8ADBF", overlay: "rgba(255, 240, 244, 0.65)",
    palette: ["#E8ADBF", "#FFF0F4", "#AB4D7B", "#E8C4D1"],
    colors: {
      navigation: "245 214 226", sidebar: "255 240 244", chat: "250 228 237", header: "255 247 249", composer: "255 247 249",
      panel: "#FFF0F4", canvas: "#FAE4ED", sent: "#95416B", received: "#FFF7FA", text: "#482239",
      muted: "#5A2B41", accent: "#95416B", accentHover: "#793455", highlight: "#71304F", border: "153 90 118",
      input: "#FFF7FA", selection: "#F0D0DE", hover: "#E8BDCF", outgoingDetail: "#FFE6F0", avatarFilter: "hue-rotate(65deg)",
    },
  },
  {
    id: "deep-ocean", name: "Deep Ocean", description: "Beneath the Waves", mode: "dark", image: oceanBackground,
    fallback: "#041D35", overlay: "rgba(3, 22, 40, 0.60)",
    palette: ["#041D35", "#123B51", "#168A9F", "#77CFD9"],
    colors: {
      navigation: "5 28 43", sidebar: "18 59 81", chat: "5 31 47", header: "16 48 67", composer: "16 48 67",
      panel: "#123B51", canvas: "#051F2F", sent: "#086477", received: "#163D50", text: "#E4FAFF",
      muted: "#D8F0F5", accent: "#086477", accentHover: "#075163", highlight: "#A2E4EB", border: "119 207 217",
      input: "#0B2B3E", selection: "#204D60", hover: "#2B6173", outgoingDetail: "#DBF9FF", avatarFilter: "hue-rotate(-75deg)",
    },
  },
  {
    id: "rainy-night", name: "Rainy Night", description: "Midnight Serenity", mode: "dark", image: rainyBackground,
    fallback: "#101827", overlay: "rgba(9, 17, 28, 0.60)",
    palette: ["#101827", "#202C3C", "#547BA7", "#8EAFCB"],
    colors: {
      navigation: "15 24 37", sidebar: "32 44 60", chat: "18 28 42", header: "36 48 65", composer: "36 48 65",
      panel: "#202C3C", canvas: "#121C2A", sent: "#375E88", received: "#29394C", text: "#E5EDF5",
      muted: "#DFE8F2", accent: "#375E88", accentHover: "#2B4C70", highlight: "#C3D9EB", border: "142 175 203",
      input: "#1A2839", selection: "#344A61", hover: "#425D76", outgoingDetail: "#E1EFFF", avatarFilter: "grayscale(.65)",
    },
  },
]);
export const getTheme = id => themes.find(theme => theme.id === id);
export const themeBackgrounds = Object.freeze(Object.fromEntries(themes.map(theme => [theme.id, theme.image])));
const clamp = (value, min, max, fallback) => Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

// Shared by the editor preview and temporary applied theme; no persistence.
export function createThemedPreview(settings) {
  const theme = getTheme(settings.themeId) ?? themes[0];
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
