// One palette contract for presets, future custom palettes and themed palettes.
// Keep semantic status colors (error, success, online) out of this contract.
export const ocean = Object.freeze({
  id: "ocean", kind: "preset",
  light: Object.freeze({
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

export const appearanceCatalog = Object.freeze({ ocean });
export const appearanceTokenNames = Object.freeze(Object.keys(ocean.light));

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
    modes[mode] = Object.freeze({ ...base[mode], ...overrides });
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
  return { "data-appearance": normalized.id, style };
}
