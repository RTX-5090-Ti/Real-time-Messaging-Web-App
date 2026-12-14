import { createRef } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { useVisualViewport } from "../src/hooks/useVisualViewport.js";
import Composer from "../src/components/chat/Composer.jsx";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("tracks keyboard viewport changes, preserves pinch zoom and removes listeners on unmount", () => {
  const viewport = new EventTarget();
  Object.assign(viewport, { height: 800, offsetTop: 0, scale: 1 });
  vi.stubGlobal("visualViewport", viewport);
  const { unmount } = renderHook(useVisualViewport);
  const style = document.documentElement.style;
  expect(style.getPropertyValue("--app-viewport-height")).toBe("800px");
  Object.assign(viewport, { height: 390, offsetTop: 24 });
  viewport.dispatchEvent(new Event("resize"));
  expect(style.getPropertyValue("--app-viewport-height")).toBe("390px");
  expect(style.getPropertyValue("--app-viewport-top")).toBe("24px");
  Object.assign(viewport, { height: 200, scale: 2 });
  viewport.dispatchEvent(new Event("resize"));
  expect(style.getPropertyValue("--app-viewport-height")).toBe("390px");
  unmount();
  viewport.scale = 1;
  viewport.dispatchEvent(new Event("scroll"));
  expect(style.getPropertyValue("--app-viewport-height")).toBe("");
});

it("stops composer drags at the draft edges while preserving scrolling, selection and zoom", () => {
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
  render(<Composer chat={{ id: "chat" }} attachWrapRef={createRef()} fileInputRef={createRef()}
    text="Draft" pending={[]} gifItems={[]} gifQuery="" />);
  const input = screen.getByPlaceholderText("Write a message...");
  const swipe = (target, dy) => {
    fireEvent.touchStart(target, { touches: [{ clientX: 10, clientY: 100 }] });
    return fireEvent.touchMove(target, { touches: [{ clientX: 10, clientY: 100 + dy }] });
  };
  expect(swipe(input, -30)).toBe(false);
  expect(swipe(input.closest(".chat-composer"), 30)).toBe(false);
  Object.defineProperties(input, { scrollHeight: { value: 260 }, clientHeight: { value: 120 } });
  expect(swipe(input, -30)).toBe(true);
  expect(swipe(input, 30)).toBe(false);
  input.scrollTop = 140;
  expect(swipe(input, -30)).toBe(false);
  expect(swipe(input, 30)).toBe(true);
  input.setSelectionRange(0, 3);
  expect(swipe(input, -30)).toBe(true);
  input.setSelectionRange(0, 0);
  vi.stubGlobal("visualViewport", { scale: 2 });
  expect(swipe(input, -30)).toBe(true);
});

it("keeps Enter for new lines on touch devices and sends using the Send button", () => {
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
  const handleSend = vi.fn();
  render(<Composer chat={{ id: "chat" }} attachWrapRef={createRef()} fileInputRef={createRef()}
    text="Hello" setText={vi.fn()} pending={[]} gifItems={[]} gifQuery="" canSend handleSend={handleSend}
    startTyping={vi.fn()} stopTyping={vi.fn()} />);
  const input = screen.getByPlaceholderText("Write a message...");
  fireEvent.keyDown(input, { key: "Enter" });
  expect(handleSend).not.toHaveBeenCalled();
  fireEvent.click(screen.getByTitle("Send"));
  expect(handleSend).toHaveBeenCalledOnce();
  window.matchMedia.mockReturnValue({ matches: false });
  fireEvent.keyDown(input, { key: "Enter", isComposing: true });
  expect(handleSend).toHaveBeenCalledTimes(1);
  fireEvent.keyDown(input, { key: "Enter" });
  expect(handleSend).toHaveBeenCalledTimes(2);
});
