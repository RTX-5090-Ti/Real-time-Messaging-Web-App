import { expect, it } from "vitest";
import { contextMenuPosition } from "../src/utils/chat/contextMenuPosition.js";

const viewport = { left: 0, top: 0, width: 390, height: 844 };
it("opens below an upper row at its left edge", () => {
  const result = contextMenuPosition({ left: 16, top: 100, width: 358, height: 72 }, viewport, 144);
  expect(result.placement).toBe("bottom");
  expect(result.menu.top).toBe(180);
  expect(result.menu.left).toBe(16);
  expect(result.menu.width).toBe(280);
});
it("flips above a lower row rather than covering the row or overflowing", () => {
  const result = contextMenuPosition({ left: 16, top: 740, width: 358, height: 72 }, viewport, 144);
  expect(result.placement).toBe("top");
  expect(result.menu.top).toBe(588);
  expect(result.menu.top + 144).toBeLessThan(result.row.top);
});
it("constrains a tall menu to the larger free area so it can scroll", () => {
  const result = contextMenuPosition({ left: 16, top: 130, width: 358, height: 72 }, { ...viewport, height: 300 }, 400);
  expect(result.placement).toBe("top");
  expect(result.menu.maxHeight).toBe(110);
  expect(result.menu.top).toBe(12);
});
it("keeps the preview and menu in a narrow, offset visual viewport", () => {
  const visible = { left: 20, top: 100, width: 280, height: 400 };
  const result = contextMenuPosition({ left: -10, top: 80, width: 390, height: 72 }, visible, 144);
  expect(result.row).toEqual({ left: 32, top: 112, width: 256, height: 72 });
  expect(result.menu.width).toBe(256);
  expect(result.menu.top + 144).toBeLessThanOrEqual(488);
});
