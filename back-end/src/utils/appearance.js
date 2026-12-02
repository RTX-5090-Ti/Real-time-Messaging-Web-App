export const presetIds = Object.freeze(["violet", "ocean", "mint", "rose", "sunset", "slate"]);
export const defaultAppearance = () => ({ type: "preset", presetId: "violet" });
export function validCustom(value) {
  return value && Number.isInteger(value.hue) && value.hue >= 0 && value.hue <= 359
    && Number.isInteger(value.opacity) && value.opacity >= 20 && value.opacity <= 100
    && ["light", "dark"].includes(value.mode);
}
export function validAppearanceInput(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const keys = value.type === "preset" ? ["type", "presetId"] : ["type", "hue", "opacity", "mode"];
  if (Object.keys(value).some(key => !keys.includes(key))) return false;
  return value.type === "preset" ? presetIds.includes(value.presetId)
    : value.type === "custom" && validCustom(value);
}
export function safeAppearance(value) {
  if (value?.type === "custom" && validCustom(value))
    return { type: "custom", hue: value.hue, opacity: value.opacity, mode: value.mode };
  return value?.type === "preset" && presetIds.includes(value.presetId)
    ? { type: "preset", presetId: value.presetId } : defaultAppearance();
}
