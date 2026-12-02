import css from "../src/components/chat/chatAppearance.css?raw";
import { expect, it } from "vitest";
import { appearanceBoundary, appearanceTokenNames, createAppearance, isAppearanceAvailable, ocean } from "../src/appearance/catalog.js";

it("supplies the same complete mode palettes to chat and portal boundaries", () => {
  const chat = appearanceBoundary("ocean");
  const portal = appearanceBoundary(ocean);
  expect(portal).toEqual(chat);
  expect(Object.keys(chat.style)).toHaveLength(appearanceTokenNames.length * 2);
  expect(chat.style["--appearance-light-panel"]).toBe("#f8fcff");
  expect(chat.style["--appearance-dark-panel"]).toBe("#0d2132");
  expect(appearanceBoundary("violet")).toEqual({});
  expect(appearanceBoundary("not-installed")).toEqual({});
  expect(isAppearanceAvailable("mint")).toBe(false);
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
