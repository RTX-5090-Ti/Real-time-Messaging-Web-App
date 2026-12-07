import { expect, it } from "vitest";
import { appearanceBoundary, appearanceTokenNames } from "../src/appearance/catalog.js";
import { themes, createThemedPreview, DEFAULT_THEME_SETTINGS } from "../src/appearance/themes.js";
import { createThemedAppearance } from "../src/appearance/themedAppearance.js";

const rgb = hex => hex.slice(1).match(/../g).map(value => parseInt(value, 16));
const blend = (front, back, alpha) => front.map((value, i) => value * alpha + back[i] * (1 - alpha));
function luminance(values) {
  const linear = values.map(v => { const x = v / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; });
  return linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722;
}
function contrast(a, b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
}
it.each(themes)("shares the $name image, palette and glass values across preview and applied UI", theme => {
  const settings = { ...DEFAULT_THEME_SETTINGS, themeId: theme.id, opacity: 20, backdropBlur: 7, borderVisibility: 0 };
  const preview = createThemedPreview(settings);
  const applied = createThemedAppearance(settings);
  const boundary = appearanceBoundary(applied);
  expect(boundary["data-appearance-mode"]).toBe(theme.mode);
  expect(boundary.style["--appearance-theme-image"]).toBe(preview["--preview-background-image"]);
  expect(boundary.style["--appearance-workspace-blur"]).toBe("7px");
  for (const mode of ["light", "dark"]) {
    expect(Object.keys(applied[mode]).sort()).toEqual([...appearanceTokenNames].sort());
    expect(applied[mode]["workspace-panel"]).toBe(preview["--preview-sidebar-bg"]);
    expect(applied[mode].navigation).toBe(preview["--preview-navigation-bg"]);
    expect(applied[mode].outgoing).toBe(preview["--preview-sent-message-bg"]);
    expect(applied[mode].panel).toBe(theme.colors.panel);
  }
});
it.each(themes)("keeps $name text readable on opaque and worst-case glass surfaces", theme => {
  const c = theme.colors;
  for (const [text, background] of [[c.text, c.panel], [c.muted, c.panel], [c.sentText ?? "#FFFFFF", c.sent], [c.onAccent ?? "#FFFFFF", c.accent], [c.receivedText ?? c.text, c.received], [c.highlight, c.selection]])
    expect(contrast(rgb(text), rgb(background))).toBeGreaterThanOrEqual(4.5);
  const overlay = theme.overlay.match(/[\d.]+/g).map(Number);
  for (const extreme of [[0, 0, 0], [255, 255, 255]]) {
    const image = blend(overlay.slice(0, 3), extreme, overlay[3]);
    for (const surface of [c.navigation, c.sidebar, c.chat, c.header, c.composer]) {
      for (const alpha of [.2, .48, 1]) {
        const background = blend(surface.split(" ").map(Number), image, alpha);
        for (const text of [c.text, c.muted]) expect(contrast(rgb(text), background)).toBeGreaterThanOrEqual(4.5);
      }
    }
  }
});
it("rejects unsupported themes instead of applying the wrong theme", () => {
  expect(() => createThemedAppearance({ ...DEFAULT_THEME_SETTINGS, themeId: "unknown" })).toThrow();
});
