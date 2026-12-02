import css from "../src/components/chat/chatAppearance.css?raw";
import { expect, it } from "vitest";
import { appearanceBoundary, appearanceCatalog, appearanceTokenNames, createAppearance, isAppearanceAvailable, ocean } from "../src/appearance/catalog.js";

function luminance(hex) {
  const full = hex.length === 4 ? `#${[...hex.slice(1)].map(c => c + c).join("")}` : hex;
  const rgb = full.slice(1).match(/../g).map(c => {
    const value = parseInt(c, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}
it.each(["mint", "rose", "sunset", "slate"])("provides complete, readable Light/Dark palettes for %s", id => {
  const definition = appearanceCatalog[id];
  expect(appearanceBoundary(id)["data-appearance"]).toBe(id);
  for (const palette of [definition.light, definition.dark]) {
    expect(Object.keys(palette).sort()).toEqual([...appearanceTokenNames].sort());
    for (const [foreground, background] of [["text", "panel"], ["muted", "panel"], ["accent-text", "soft"], ["outgoing-text", "outgoing"], ["on-accent", "accent"]]) {
      const a = luminance(palette[foreground]), b = luminance(palette[background]);
      expect((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toBeGreaterThanOrEqual(4.5);
    }
  }
});

it("supplies the same complete mode palettes to chat and portal boundaries", () => {
  const chat = appearanceBoundary("ocean");
  const portal = appearanceBoundary(ocean);
  expect(portal).toEqual(chat);
  expect(Object.keys(chat.style)).toHaveLength(appearanceTokenNames.length * 2);
  expect(chat.style["--appearance-light-panel"]).toBe("#f8fcff");
  expect(chat.style["--appearance-dark-panel"]).toBe("#0d2132");
  expect(appearanceBoundary("violet")).toEqual({});
  expect(appearanceBoundary("not-installed")).toEqual({});
  expect(isAppearanceAvailable("mint")).toBe(true);
});

it("accepts custom and themed palettes without changing Ocean or component styles", () => {
  const custom = createAppearance({ id: "my-colors", light: { outgoing: "#112233", input: "#fafafa" }, dark: { outgoing: "#445566" } });
  const theme = createAppearance({ id: "sakura", kind: "theme", light: { "app-background": "linear-gradient(120deg, #fff, #fce7f3)", panel: "rgba(255,255,255,0.8)" } });
  expect(appearanceBoundary(custom).style["--appearance-light-outgoing"]).toBe("#112233");
  expect(custom.dark.outgoing).toBe("#445566");
  expect(custom.light.incoming).toBe(ocean.light.incoming);
  expect(ocean.light.outgoing).toBe("#0369a1");
  expect(appearanceBoundary(theme)["data-appearance"]).toBe("sakura");
});

it("rejects unsupported keys and CSS injection instead of exporting arbitrary properties", () => {
  for (const light of [{ unknown: "red" }, { panel: "red; display:none" }, { "app-background": "url(https://example.test/image)" }])
    expect(() => createAppearance({ id: "custom", light })).toThrow();
});

it("has no Ocean-only selectors or fixed palette colors in the shared stylesheet", () => {
  expect(css).not.toMatch(/data-chat-preset|chat-ocean|--ocean-|#[0-9a-f]{3,8}\b|hue-rotate\(/i);
  const names = [...css.matchAll(/var\(--appearance-([a-z-]+)\)/g)].map(match => match[1].replace(/^(light|dark)-/, ""));
  for (const name of names) expect(appearanceTokenNames).toContain(name);
});
