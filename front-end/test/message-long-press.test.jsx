import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MessageBubble } from "../src/components/chat/MessageBubble.jsx";

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
function pointer(node, type, x = 20) {
  const event = new Event(type, { bubbles: true });
  Object.defineProperties(event, { pointerType: { value: "touch" }, pointerId: { value: 1 },
    clientX: { value: x }, clientY: { value: 20 }, isPrimary: { value: true } });
  fireEvent(node, event);
}
function setup(from = "me", extra = {}) {
  const handlers = { onReply: vi.fn(), onPin: vi.fn(), onEdit: vi.fn(), onRecall: vi.fn(), onReact: vi.fn() };
  const view = render(<div className="chat-app-shell"><div className="chat-workspace"><MessageBubble
    msg={{ id: "m1", from, text: "Hello", ...extra }} {...handlers} /></div></div>);
  const bubble = view.container.querySelector(".message-touch-target");
  const hold = () => { pointer(bubble, "pointerdown"); act(() => vi.advanceTimersByTime(500)); pointer(bubble, "pointerup"); };
  return { ...view, handlers, bubble, hold };
}
it("opens only after a hold, keeps a focused preview and shows own-message actions", () => {
  const { bubble, hold, container, handlers } = setup();
  pointer(bubble, "pointerdown"); act(() => vi.advanceTimersByTime(200)); pointer(bubble, "pointerup");
  expect(screen.queryByRole("dialog")).toBeNull();
  hold();
  const dialog = screen.getByRole("dialog");
  expect(container.querySelector(".chat-workspace").inert).toBe(true);
  expect(dialog.querySelector(".message-focus-preview").textContent).toContain("Hello");
  for (const name of ["Trả lời", "Ghim", "Chỉnh sửa", "Thu hồi"]) expect(within(dialog).getByRole("button", { name })).toBeTruthy();
  expect(within(dialog).getByRole("group", { name: "Thả cảm xúc" }).querySelectorAll("button")).toHaveLength(5);
  expect(screen.queryByRole("button", { name: "Message actions" })).toBeNull();
  fireEvent.click(within(dialog).getByRole("button", { name: "Trả lời" }));
  act(() => vi.runOnlyPendingTimers());
  expect(handlers.onReply).toHaveBeenCalledOnce();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(container.querySelector(".chat-workspace").inert).not.toBe(true);
});
it("limits received messages to reply and pin and sends the chosen reaction", () => {
  const { hold, handlers } = setup("other", { pinned: true }); hold();
  const dialog = screen.getByRole("dialog");
  expect(within(dialog).queryByRole("button", { name: "Chỉnh sửa" })).toBeNull();
  expect(within(dialog).queryByRole("button", { name: "Thu hồi" })).toBeNull();
  expect(within(dialog).getByRole("button", { name: "Bỏ ghim" })).toBeTruthy();
  fireEvent.click(within(dialog).getByRole("button", { name: "❤️" }));
  act(() => vi.runOnlyPendingTimers());
  expect(handlers.onReact).toHaveBeenCalledExactlyOnceWith("❤️");
});
it("cancels a scrolling gesture and ignores the opening finger release", () => {
  const { bubble, hold } = setup();
  pointer(bubble, "pointerdown"); pointer(bubble, "pointermove", 40);
  act(() => vi.advanceTimersByTime(500)); expect(screen.queryByRole("dialog")).toBeNull();
  hold();
  const backdrop = document.querySelector(".message-focus-backdrop");
  fireEvent.click(backdrop, { detail: 1 });
  expect(screen.getByRole("dialog")).toBeTruthy();
  fireEvent.pointerDown(backdrop); fireEvent.click(backdrop, { detail: 1 });
  act(() => vi.runOnlyPendingTimers()); expect(screen.queryByRole("dialog")).toBeNull();
});
it.each(["me", "other"])("dismisses on the empty side of a %s menu but not its preview", from => {
  const { hold, handlers } = setup(from);
  hold();
  const panel = screen.getByRole("dialog").querySelector(".message-focus-content");
  const tap = target => {
    fireEvent.pointerDown(target);
    fireEvent.click(target, { detail: 1 });
    act(() => vi.runOnlyPendingTimers());
  };
  tap(panel.querySelector(".message-focus-preview"));
  expect(screen.getByRole("dialog")).toBeTruthy();
  tap(panel);
  expect(screen.queryByRole("dialog")).toBeNull();
  for (const handler of Object.values(handlers)) expect(handler).not.toHaveBeenCalled();
});
it("supports keyboard dismissal and keeps desktop click actions working", () => {
  const { hold, handlers } = setup(); hold();
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  act(() => vi.runOnlyPendingTimers()); expect(screen.queryByRole("dialog")).toBeNull();
  window.matchMedia.mockReturnValue({ matches: false });
  fireEvent.click(screen.getByTitle("Reply"));
  expect(handlers.onReply).toHaveBeenCalledOnce();
});
