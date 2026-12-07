export const themeIds = Object.freeze(["cosmic", "winter", "cyberpunk", "sakura", "deep-ocean", "rainy-night"]);
export const presetIds = Object.freeze(["violet", "ocean", "mint", "rose", "sunset", "slate"]);
export const defaultAppearance = () => ({ type: "preset", presetId: "violet" });
export function validCustom(value) {
  return value && Number.isInteger(value.hue) && value.hue >= 0 && value.hue <= 359
    && Number.isInteger(value.opacity) && value.opacity >= 20 && value.opacity <= 100
    && ["light", "dark"].includes(value.mode);
}
export function validTheme(value) {
  return value && themeIds.includes(value.themeId)
    && Number.isInteger(value.opacity) && value.opacity >= 20 && value.opacity <= 100
    && Number.isInteger(value.backdropBlur) && value.backdropBlur >= 0 && value.backdropBlur <= 35
    && Number.isInteger(value.borderVisibility) && value.borderVisibility >= 0 && value.borderVisibility <= 100;
}
export function validAppearanceInput(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const keys = value.type === "preset" ? ["type", "presetId"] : value.type === "theme"
    ? ["type", "themeId", "opacity", "backdropBlur", "borderVisibility"] : ["type", "hue", "opacity", "mode"];
  if (Object.keys(value).some(key => !keys.includes(key))) return false;
  return value.type === "preset" ? presetIds.includes(value.presetId)
    : value.type === "theme" ? validTheme(value) : value.type === "custom" && validCustom(value);
}
export function safeAppearance(value) {
  if (value?.type === "theme" && validTheme(value))
    return { type: "theme", themeId: value.themeId, opacity: value.opacity, backdropBlur: value.backdropBlur, borderVisibility: value.borderVisibility };
  if (value?.type === "custom" && validCustom(value))
    return { type: "custom", hue: value.hue, opacity: value.opacity, mode: value.mode };
  return value?.type === "preset" && presetIds.includes(value.presetId)
    ? { type: "preset", presetId: value.presetId } : defaultAppearance();
}
