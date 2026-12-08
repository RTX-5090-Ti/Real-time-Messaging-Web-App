import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { useLongPress } from "../src/hooks/useLongPress.js";

afterEach(() => { cleanup(); vi.useRealTimers(); });
const pointer = (extra = {}) => ({ pointerType: "touch", pointerId: 1, isPrimary: true,
  clientX: 20, clientY: 20, target: document.createElement("div"), ...extra });

it("opens once after holding, consumes the release click and allows the next tap", () => {
  vi.useFakeTimers();
  const open = vi.fn();
  const { result } = renderHook(() => useLongPress(open));
  result.current.onPointerDown(pointer());
  act(() => vi.advanceTimersByTime(499));
  expect(open).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(1));
  result.current.onPointerUp();
  expect(open).toHaveBeenCalledOnce();
  const click = { preventDefault: vi.fn(), stopPropagation: vi.fn() };
  expect(result.current.consumeClick(click)).toBe(true);
  result.current.onPointerDown(pointer());
  result.current.onPointerUp();
  expect(result.current.consumeClick(click)).toBe(false);
});

it.each(["move", "cancel", "scroll", "multitouch", "unmount"])("cancels on %s", action => {
  vi.useFakeTimers();
  const open = vi.fn();
  const { result, unmount } = renderHook(() => useLongPress(open));
  result.current.onPointerDown(pointer());
  if (action === "move") result.current.onPointerMove(pointer({ clientY: 40 }));
  if (action === "cancel") result.current.onPointerCancel();
  if (action === "scroll") document.dispatchEvent(new Event("scroll"));
  if (action === "multitouch") result.current.onPointerDown(pointer({ pointerId: 2, isPrimary: false }));
  if (action === "unmount") unmount();
  act(() => vi.advanceTimersByTime(600));
  expect(open).not.toHaveBeenCalled();
});

it("does not long-press with a mouse or interfere with menu actions", () => {
  vi.useFakeTimers();
  const open = vi.fn();
  const { result } = renderHook(() => useLongPress(open));
  result.current.onPointerDown(pointer({ pointerType: "mouse" }));
  act(() => vi.advanceTimersByTime(600));
  const menu = document.createElement("div");
  menu.setAttribute("role", "menu");
  result.current.onPointerDown(pointer({ target: menu }));
  act(() => vi.advanceTimersByTime(600));
  expect(open).not.toHaveBeenCalled();
});
