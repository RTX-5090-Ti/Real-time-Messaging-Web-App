import { themeBackgrounds, getTheme } from "./themes.js";

// One palette contract for presets, future custom palettes and themed palettes.
// Keep semantic status colors (error, success, online) out of this contract.
export const ocean = Object.freeze({
  id: "ocean", kind: "preset",
  light: Object.freeze({
    "workspace-panel": "#f8fcff",
    "workspace-canvas": "#eff8ff",
    "workspace-header": "#f8fcff",
    "panel": "#f8fcff",
    "inset": "#eff8ff",
    "soft": "#e0f2fe",
    "hover": "#bae6fd",
    "border": "#cbe5f4",
    "text": "#0c2940",
    "muted": "#4b6b80",
    "accent-text": "#0369a1",
    "accent": "#0369a1",
    "accent-hover": "#075985",
    "on-accent": "#fff",
    "focus": "#0284c7",
    "focus-ring": "#38bdf840",
    "focus-shadow": "#0284c71a",
    "strong-border": "#7dd3fc",
    "navigation": "#0c4a6e",
    "canvas": "#eff8ff",
    "input": "#fff",
    "incoming": "#fff",
    "incoming-text": "#0c2940",
    "outgoing": "#0369a1",
    "outgoing-text": "#fff",
    "outgoing-ring": "#7dd3fc",
    "outgoing-detail": "#bae6fd",
    "preview-soft": "rgb(56 189 248 / 30%)",
    "preview-medium": "rgb(56 189 248 / 50%)",
    "preview-accent": "#0284c7",
    "app-background": "linear-gradient(120deg, #7dd3fc, #0369a1)",
    "avatar-filter": "hue-rotate(-55deg)"
}),
  dark: Object.freeze({
    "workspace-panel": "#0d2132",
    "workspace-canvas": "#0a1929",
    "workspace-header": "#0d2132",
    "panel": "#0d2132",
    "inset": "#142c40",
    "soft": "#153c55",
    "hover": "#204e6b",
    "border": "#204258",
    "text": "#e0f2fe",
    "muted": "#a0bccd",
    "accent-text": "#7dd3fc",
    "accent": "#0369a1",
    "accent-hover": "#075985",
    "on-accent": "#fff",
    "focus": "#38bdf8",
    "focus-ring": "#38bdf840",
    "focus-shadow": "#0284c71a",
    "strong-border": "#256084",
    "navigation": "#082f49",
    "canvas": "#0a1929",
    "input": "#142c40",
    "incoming": "#142c40",
    "incoming-text": "#e0f2fe",
    "outgoing": "#0369a1",
    "outgoing-text": "#fff",
    "outgoing-ring": "#256084",
    "outgoing-detail": "#bae6fd",
    "preview-soft": "rgb(56 189 248 / 30%)",
    "preview-medium": "rgb(56 189 248 / 50%)",
    "preview-accent": "#0284c7",
    "app-background": "linear-gradient(120deg, #0c4a6e, #082f49)",
    "avatar-filter": "hue-rotate(-55deg)"
}),
});

export const appearanceTokenNames = Object.freeze(Object.keys(ocean.light));

export const mint = createAppearance({
  "id": "mint",
  "kind": "preset",
  "light": {
    "panel": "#f6fdf9",
    "inset": "#ecfdf5",
    "soft": "#d1fae5",
    "hover": "#6ee7b7",
    "border": "#bce8d5",
    "text": "#103c30",
    "muted": "#426b5b",
    "accent-text": "#047857",
    "accent": "#047857",
    "accent-hover": "#065f46",
    "on-accent": "#ffffff",
    "focus": "#10b981",
    "focus-ring": "#10b98140",
    "focus-shadow": "#10b9811a",
    "strong-border": "#6ee7b7",
    "navigation": "#064e3b",
    "canvas": "#ecfdf5",
    "input": "#ffffff",
    "incoming": "#ffffff",
    "outgoing": "#047857",
    "outgoing-text": "#ffffff",
    "outgoing-ring": "#6ee7b7",
    "outgoing-detail": "#d1fae5",
    "preview-soft": "#10b9814d",
    "preview-medium": "#10b98180",
    "preview-accent": "#10b981",
    "app-background": "linear-gradient(120deg, #6ee7b7, #047857)",
    "avatar-filter": "hue-rotate(-125deg)"
  },
  "dark": {
    "panel": "#102820",
    "inset": "#19382d",
    "soft": "#204b3b",
    "hover": "#2b604c",
    "border": "#305846",
    "text": "#e0f8ec",
    "muted": "#a1c5b3",
    "accent-text": "#6ee7b7",
    "accent": "#047857",
    "accent-hover": "#065f46",
    "on-accent": "#ffffff",
    "focus": "#6ee7b7",
    "focus-ring": "#10b98140",
    "focus-shadow": "#10b9811a",
    "strong-border": "#305846",
    "navigation": "#082f25",
    "canvas": "#0b1d17",
    "input": "#19382d",
    "incoming": "#19382d",
    "outgoing": "#047857",
    "outgoing-text": "#ffffff",
    "outgoing-ring": "#305846",
    "outgoing-detail": "#d1fae5",
    "preview-soft": "#10b9814d",
    "preview-medium": "#10b98180",
    "preview-accent": "#10b981",
    "app-background": "linear-gradient(120deg, #064e3b, #082f25)",
    "avatar-filter": "hue-rotate(-125deg)"
  }
});

export const rose = createAppearance({
  "id": "rose",
  "kind": "preset",
  "light": {
    "panel": "#fff8f9",
    "inset": "#fff1f2",
    "soft": "#ffe4e6",
    "hover": "#fda4af",
    "border": "#f3cdd5",
    "text": "#4a2030",
    "muted": "#805467",
    "accent-text": "#be123c",
    "accent": "#be123c",
    "accent-hover": "#9f1239",
    "on-accent": "#ffffff",
    "focus": "#e11d48",
    "focus-ring": "#e11d4840",
    "focus-shadow": "#e11d481a",
    "strong-border": "#fda4af",
    "navigation": "#881337",
    "canvas": "#fff1f2",
    "input": "#ffffff",
    "incoming": "#ffffff",
    "outgoing": "#be123c",
    "outgoing-text": "#ffffff",
    "outgoing-ring": "#fda4af",
    "outgoing-detail": "#ffe4e6",
    "preview-soft": "#e11d484d",
    "preview-medium": "#e11d4880",
    "preview-accent": "#e11d48",
    "app-background": "linear-gradient(120deg, #fda4af, #be123c)",
    "avatar-filter": "hue-rotate(65deg)"
  },
  "dark": {
    "panel": "#2c1821",
    "inset": "#3d2430",
    "soft": "#512d3d",
    "hover": "#693a4f",
    "border": "#653746",
    "text": "#ffe5ec",
    "muted": "#d2a8b8",
    "accent-text": "#fda4af",
    "accent": "#be123c",
    "accent-hover": "#9f1239",
    "on-accent": "#ffffff",
    "focus": "#fda4af",
    "focus-ring": "#e11d4840",
    "focus-shadow": "#e11d481a",
    "strong-border": "#653746",
    "navigation": "#3b1020",
    "canvas": "#211119",
    "input": "#3d2430",
    "incoming": "#3d2430",
    "outgoing": "#be123c",
    "outgoing-text": "#ffffff",
    "outgoing-ring": "#653746",
    "outgoing-detail": "#ffe4e6",
    "preview-soft": "#e11d484d",
    "preview-medium": "#e11d4880",
    "preview-accent": "#e11d48",
    "app-background": "linear-gradient(120deg, #881337, #3b1020)",
    "avatar-filter": "hue-rotate(65deg)"
  }
});

export const sunset = createAppearance({
  "id": "sunset",
  "kind": "preset",
  "light": {
    "panel": "#fffbf5",
    "inset": "#fff7ed",
    "soft": "#ffedd5",
    "hover": "#fdba74",
    "border": "#f3d7b8",
    "text": "#492a1a",
    "muted": "#7b5942",
    "accent-text": "#c2410c",
    "accent": "#c2410c",
    "accent-hover": "#9a3412",
    "on-accent": "#ffffff",
    "focus": "#ea580c",
    "focus-ring": "#ea580c40",
    "focus-shadow": "#ea580c1a",
    "strong-border": "#fdba74",
    "navigation": "#7c2d12",
    "canvas": "#fff7ed",
    "input": "#ffffff",
    "incoming": "#ffffff",
    "outgoing": "#c2410c",
    "outgoing-text": "#ffffff",
    "outgoing-ring": "#fdba74",
    "outgoing-detail": "#ffedd5",
    "preview-soft": "#ea580c4d",
    "preview-medium": "#ea580c80",
    "preview-accent": "#ea580c",
    "app-background": "linear-gradient(120deg, #fdba74, #c2410c)",
    "avatar-filter": "hue-rotate(115deg)"
  },
  "dark": {
    "panel": "#2b2018",
    "inset": "#3d2c20",
    "soft": "#503725",
    "hover": "#67472f",
    "border": "#60442d",
    "text": "#ffecd8",
    "muted": "#d0b394",
    "accent-text": "#fdba74",
    "accent": "#c2410c",
    "accent-hover": "#9a3412",
    "on-accent": "#ffffff",
    "focus": "#fdba74",
    "focus-ring": "#ea580c40",
    "focus-shadow": "#ea580c1a",
    "strong-border": "#60442d",
    "navigation": "#3c1d0f",
    "canvas": "#20170f",
    "input": "#3d2c20",
    "incoming": "#3d2c20",
    "outgoing": "#c2410c",
    "outgoing-text": "#ffffff",
    "outgoing-ring": "#60442d",
    "outgoing-detail": "#ffedd5",
    "preview-soft": "#ea580c4d",
    "preview-medium": "#ea580c80",
    "preview-accent": "#ea580c",
    "app-background": "linear-gradient(120deg, #7c2d12, #3c1d0f)",
    "avatar-filter": "hue-rotate(115deg)"
  }
});

export const slate = createAppearance({
  "id": "slate",
  "kind": "preset",
  "light": {
    "panel": "#f8fafc",
    "inset": "#f1f5f9",
    "soft": "#e2e8f0",
    "hover": "#cbd5e1",
    "border": "#d4dce6",
    "text": "#1e293b",
    "muted": "#526176",
    "accent-text": "#475569",
    "accent": "#475569",
    "accent-hover": "#334155",
    "on-accent": "#ffffff",
    "focus": "#64748b",
    "focus-ring": "#64748b40",
    "focus-shadow": "#64748b1a",
    "strong-border": "#cbd5e1",
    "navigation": "#1e293b",
    "canvas": "#f1f5f9",
    "input": "#ffffff",
    "incoming": "#ffffff",
    "outgoing": "#475569",
    "outgoing-text": "#ffffff",
    "outgoing-ring": "#cbd5e1",
    "outgoing-detail": "#e2e8f0",
    "preview-soft": "#64748b4d",
    "preview-medium": "#64748b80",
    "preview-accent": "#64748b",
    "app-background": "linear-gradient(120deg, #cbd5e1, #475569)",
    "avatar-filter": "grayscale(1)"
  },
  "dark": {
    "panel": "#18212e",
    "inset": "#243143",
    "soft": "#2d3d52",
    "hover": "#3b4c63",
    "border": "#405168",
    "text": "#e8eef5",
    "muted": "#b0bdcf",
    "accent-text": "#cbd5e1",
    "accent": "#475569",
    "accent-hover": "#334155",
    "on-accent": "#ffffff",
    "focus": "#cbd5e1",
    "focus-ring": "#64748b40",
    "focus-shadow": "#64748b1a",
    "strong-border": "#405168",
    "navigation": "#0f172a",
    "canvas": "#111925",
    "input": "#243143",
    "incoming": "#243143",
    "outgoing": "#475569",
    "outgoing-text": "#ffffff",
    "outgoing-ring": "#405168",
    "outgoing-detail": "#e2e8f0",
    "preview-soft": "#64748b4d",
    "preview-medium": "#64748b80",
    "preview-accent": "#64748b",
    "app-background": "linear-gradient(120deg, #1e293b, #0f172a)",
    "avatar-filter": "grayscale(1)"
  }
});

export const appearanceCatalog = Object.freeze({ ocean, mint, rose, sunset, slate });

// Violet intentionally keeps the existing app styles during migration.
export function isAppearanceAvailable(id) {
  return id === "violet" || Object.hasOwn(appearanceCatalog, id);
}

// Future editors pass a definition here; they never inject arbitrary CSS property names.
export function createAppearance({ id, kind = "custom", light = {}, dark = {} }, base = ocean) {
  if (!/^[a-z][a-z0-9-]*$/.test(id) || !["preset", "custom", "theme"].includes(kind))
    throw new Error("Invalid appearance identity");
  const modes = {};
  for (const [mode, overrides] of Object.entries({ light, dark })) {
    for (const [key, value] of Object.entries(overrides)) {
      if (!appearanceTokenNames.includes(key) || typeof value !== "string" || !value.trim() || /[;{}]|url\s*\(/i.test(value))
        throw new Error(`Invalid appearance token: ${key}`);
    }
    const palette = { ...base[mode], ...overrides };
    // Presets retain their opaque surfaces; Custom can vary workspace alpha only.
    for (const [target, source] of Object.entries({ "incoming-text": "text", "workspace-panel": "panel", "workspace-canvas": "canvas", "workspace-header": "panel" }))
      palette[target] = overrides[target] ?? overrides[source] ?? base[mode][target];
    modes[mode] = Object.freeze(palette);
  }
  return Object.freeze({ id, kind, ...modes });
}

// Both the chat root and portal root must receive this same boundary contract.
export function appearanceBoundary(selection) {
  const definition = typeof selection === "string"
    ? (Object.hasOwn(appearanceCatalog, selection) ? appearanceCatalog[selection] : null)
    : selection;
  if (!definition) return {};
  const normalized = createAppearance(definition);
  const style = {};
  for (const mode of ["light", "dark"])
    for (const name of appearanceTokenNames)
      style[`--appearance-${mode}-${name}`] = normalized[mode][name];
  if (normalized.kind === "theme" && Object.hasOwn(themeBackgrounds, normalized.id)) {
    const theme = getTheme(normalized.id);
    style["--appearance-solid-navigation"] = `rgb(${theme.colors.navigation})`;
    style["--appearance-theme-image"] = `url("${themeBackgrounds[normalized.id]}")`;
    style["--appearance-workspace-blur"] = `${Math.min(35, Math.max(0, Number(definition.backdropBlur) || 0))}px`;
    return { "data-appearance": normalized.id, "data-appearance-kind": "theme", "data-appearance-mode": theme.mode, style };
  }
  return { "data-appearance": normalized.id, style };
}
