export const presetIds = Object.freeze(["violet", "ocean", "mint", "rose", "sunset", "slate"]);
export const defaultAppearance = () => ({ type: "preset", presetId: "violet" });
export function safeAppearance(value) {
  return value?.type === "preset" && presetIds.includes(value.presetId)
    ? { type: "preset", presetId: value.presetId } : defaultAppearance();
}
