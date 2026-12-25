import { useState } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import { themes } from "../src/appearance/themes.js";
import ChatPage from "../src/pages/ChatPage.jsx";
import { useChatHistory } from "../src/hooks/chat/useChatHistory.js";
import { useVisibleRead } from "../src/hooks/chat/useVisibleRead.js";
import { useChatBootstrap } from "../src/hooks/chat/useChatBootstrap.js";
import { useNotifications } from "../src/hooks/chat/useNotifications.js";
import { mapMessage, mergeMessages } from "../src/utils/chat/messageState.js";

const mocks = vi.hoisted(() => {
  const listeners = new Map();
  const socket = { connected: true,
    on: vi.fn((event, fn) => { if (!listeners.has(event)) listeners.set(event, new Set()); listeners.get(event).add(fn); }),
    off: vi.fn((event, fn) => listeners.get(event)?.delete(fn)),
    emit: vi.fn(), timeout: vi.fn(), connect: vi.fn(), disconnect: vi.fn(),
  };
  return { socket, listeners, get: vi.fn(), post: vi.fn(), patch: vi.fn(),
    dispatch: (event, payload) => { for (const fn of listeners.get(event) || []) fn(payload); } };
});
vi.mock("../src/socket/socket.js", () => ({ socket: mocks.socket }));
vi.mock("../src/api/axios.js", () => ({ api: { get: mocks.get, post: mocks.post, patch: mocks.patch } }));

const me = { id: "a".repeat(24), name: "Alpha", email: "alpha@example.test" };
const friend = { id: "b".repeat(24), name: "Bravo" };
const cid = "c".repeat(24);
const message = (id, text = id) => ({ id, text, conversationId: cid, sender: friend,
  createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z", attachments: [] });
const page = (messages, extra = {}) => ({ data: { messages, hasMore: false,
  nextBefore: messages[0]?.createdAt || null, nextBeforeId: messages[0]?.id || null, ...extra } });
const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };

beforeEach(() => {
  mocks.listeners.clear();
  mocks.socket.connected = true;
  mocks.socket.emit.mockReset();
  mocks.socket.timeout.mockImplementation(() => mocks.socket);
  mocks.get.mockReset();
  mocks.get.mockImplementation(async path => {
    if (path === "/auth/me") return { data: { user: me } };
    if (path === "/conversations") return { data: { conversations: [{ id: cid, type: "direct", members: [me, friend], unread: 0 }] } };
    if (path === "/messages") return page([message("d".repeat(24), "History message")]);
    if (path === "/friends") return { data: { friends: [] } };
    if (path === "/notifications") return { data: { notifications: [] } };
    if (path === "/friends/requests/incoming") return { data: { requests: [] } };
    throw new Error(`Unexpected request: ${path}`);
  });
  mocks.post.mockReset();
  mocks.patch.mockReset();
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false, addEventListener() {}, removeEventListener() {} })));
  Element.prototype.scrollTo = vi.fn();
  localStorage.clear();
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

function useHistoryHarness(activeChatId = cid) {
  const [messages, setMessages] = useState({});
  const history = useChatHistory({ meId: me.id, activeChatId, setMessagesByChatId: setMessages });
  return { messages, setMessages, ...history };
}

describe("chat page after login", () => {
  it("restores last seen and switches immediately between live online and offline status", async () => {
    const normal = mocks.get.getMockImplementation();
    const lastSeenAt = new Date(Date.now() - 15 * 60000).toISOString();
    mocks.get.mockImplementation(path => path === "/conversations"
      ? Promise.resolve({ data: { conversations: [{ id: cid, type: "direct", members: [me, { ...friend, lastSeenAt }], unread: 0 }] } })
      : normal(path));
    render(<MemoryRouter><ChatPage /></MemoryRouter>);
    expect(await screen.findByText("Hoạt động 15 phút trước")).toBeTruthy();
    await waitFor(() => expect(mocks.listeners.get("presence:update")?.size).toBe(1));
    await act(async () => mocks.dispatch("presence:update", { userId: friend.id, online: true }));
    expect(await screen.findByText("Online")).toBeTruthy();
    expect(screen.queryByText("Hoạt động 15 phút trước")).toBeNull();
    act(() => mocks.dispatch("presence:update", { userId: friend.id, online: false, lastSeenAt: new Date().toISOString() }));
    expect(screen.getByText("Hoạt động 1 phút trước")).toBeTruthy();
    expect(screen.queryByText("Offline")).toBeNull();
  });
  it("long-presses a conversation to open its menu without entering the chat", async () => {
    render(<MemoryRouter><ChatPage /></MemoryRouter>);
    const names = await screen.findAllByText("Bravo");
    const row = names.map(name => name.closest(".chat-conversation-row")).find(Boolean);
    const touch = type => {
      const event = new MouseEvent(type, { bubbles: true, clientX: 20, clientY: 20 });
      Object.defineProperties(event, { pointerType: { value: "touch" }, pointerId: { value: 1 }, isPrimary: { value: true } });
      fireEvent(row, event);
    };
    vi.useFakeTimers();
    touch("pointerdown");
    act(() => vi.advanceTimersByTime(500));
    touch("pointerup");
    fireEvent.click(row);
    expect(screen.getByRole("menu", { name: "Options for Bravo" })).toBeTruthy();
    expect(screen.getByRole("dialog", { name: "Conversation options" })).toBeTruthy();
    expect(document.querySelector(".conversation-focus-preview").textContent).toContain("Bravo");
    expect(screen.getByRole("menuitem", { name: "View profile" })).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "Delete chat" })).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "Report" })).toBeTruthy();
    expect(document.querySelector(".chat-sidebar").parentElement.classList.contains("hidden")).toBe(false);
    fireEvent.click(document.querySelector(".conversation-focus-backdrop"), { detail: 1 });
    fireEvent.scroll(document.querySelector(".conversation-focus-panel"));
    expect(screen.getByRole("dialog", { name: "Conversation options" })).toBeTruthy();
    fireEvent.pointerDown(document.querySelector(".conversation-focus-backdrop"));
    fireEvent.click(document.querySelector(".conversation-focus-backdrop"), { detail: 1 });
    expect(screen.queryByRole("menu", { name: "Options for Bravo" })).toBeNull();
  });
  it("persists all themes only on Apply and restores the saved theme after remount", async () => {
    localStorage.setItem("theme_mode", "dark");
    let saved = { type: "preset", presetId: "violet" };
    const normal = mocks.get.getMockImplementation();
    mocks.get.mockImplementation(path => path === "/auth/me"
      ? Promise.resolve({ data: { user: { ...me, appearance: saved } } }) : normal(path));
    mocks.patch.mockImplementation(async (path, body) => {
      expect(path).toBe("/users/me/appearance"); saved = body;
      return { data: { appearance: saved } };
    });
    const view = render(<MemoryRouter><ChatPage /></MemoryRouter>);
    await screen.findByText("History message");
    fireEvent.click(screen.getByTitle("Settings"));
    fireEvent.click(screen.getByRole("button", { name: "Tuỳ chỉnh trò chuyện" }));
    fireEvent.click(screen.getByRole("tab", { name: "Themes" }));
    fireEvent.change(screen.getByRole("slider", { name: "Glass Opacity" }), { target: { value: "65" } });
    fireEvent.change(screen.getByRole("slider", { name: "Backdrop Blur" }), { target: { value: "20" } });
    expect(document.querySelector(".chat-app-shell").dataset.appearance).not.toBe("cosmic");
    const storedMode = localStorage.getItem("theme_mode");
    fireEvent.click(screen.getByRole("button", { name: "Áp dụng" }));
    await waitFor(() => expect(document.querySelector(".chat-app-shell").dataset.appearance).toBe("cosmic"));
    const shell = document.querySelector(".chat-app-shell");
    expect(shell.dataset.appearance).toBe("cosmic");
    expect(shell.classList.contains("dark")).toBe(true);
    expect(shell.style.getPropertyValue("--appearance-theme-image")).toContain("cosmic.webp");
    expect(shell.style.getPropertyValue("--appearance-workspace-blur")).toBe("20px");
    expect(shell.style.getPropertyValue("--appearance-dark-workspace-panel")).toContain("/ 0.65)");
    expect(shell.style.getPropertyValue("--appearance-dark-panel")).toBe("#24203F");
    expect(screen.getByRole("dialog", { name: "Settings" }).parentElement.dataset.appearance).toBe("cosmic");
    expect(saved.type).toBe("theme");
    expect(localStorage.getItem("theme_mode")).toBe(storedMode);
    fireEvent.click(screen.getByRole("button", { name: "Close settings" }));
    expect(shell.dataset.appearance).toBe("cosmic");
    fireEvent.click(screen.getByTitle("Settings"));
    fireEvent.click(screen.getByRole("button", { name: "Tuỳ chỉnh trò chuyện" }));
    expect(shell.dataset.appearance).toBe("cosmic");
    fireEvent.click(screen.getByRole("tab", { name: "Themes" }));
    expect(screen.getByRole("slider", { name: "Glass Opacity" }).value).toBe("65");
    let previous = themes[0];
    for (const theme of themes.slice(1)) {
      fireEvent.click(screen.getByRole("button", { name: `Choose theme: ${previous.name}` }));
      fireEvent.click(screen.getByRole("button", { name: theme.name, exact: true }));
      expect(shell.dataset.appearance).toBe(previous.id);
      fireEvent.click(screen.getByRole("button", { name: /\u00c1p d\u1ee5ng/ }));
      await waitFor(() => expect(shell.dataset.appearance).toBe(theme.id));
      expect(shell.dataset.appearanceMode).toBe(theme.mode);
      expect(shell.classList.contains("dark")).toBe(theme.mode === "dark");
      expect(shell.style.getPropertyValue("--appearance-theme-image")).toContain(`${theme.id}.webp`);
      expect(shell.style.getPropertyValue("--appearance-light-panel")).toBe(theme.colors.panel);
      const portal = screen.getByRole("dialog", { name: "Settings" }).parentElement;
      expect(portal.dataset.appearanceMode).toBe(theme.mode);
      expect(portal.dataset.appearance).toBe(theme.id);
      expect(localStorage.getItem("theme_mode")).toBe(storedMode);
      expect(document.documentElement.classList.contains("dark")).toBe(true);
      expect(saved).toEqual({ type: "theme", themeId: theme.id, opacity: 65, backdropBlur: 20, borderVisibility: 30 });
      previous = theme;
    }
    view.unmount();
    render(<MemoryRouter><ChatPage /></MemoryRouter>);
    await screen.findByText("History message");
    expect(document.querySelector(".chat-app-shell").dataset.appearance).toBe("rainy-night");
    expect(mocks.patch).toHaveBeenCalledTimes(6);
  });
  it("applies Custom to chat and settings, syncs mode and restores after reload", async () => {
    let saved = { type: "preset", presetId: "mint" };
    const normal = mocks.get.getMockImplementation();
    mocks.get.mockImplementation(path => path === "/auth/me"
      ? Promise.resolve({ data: { user: { ...me, appearance: saved } } }) : normal(path));
    mocks.patch.mockImplementation(async (path, body) => {
      expect(path).toBe("/users/me/appearance");
      saved = body;
      return { data: { appearance: saved } };
    });
    const view = render(<MemoryRouter><ChatPage /></MemoryRouter>);
    await screen.findByText("History message");
    fireEvent.click(screen.getByTitle("Settings"));
    fireEvent.click(screen.getByRole("button", { name: "Tuỳ chỉnh trò chuyện" }));
    fireEvent.click(screen.getByRole("tab", { name: "Custom" }));
    fireEvent.change(screen.getByRole("slider", { name: "Color Style" }), { target: { value: "130" } });
    fireEvent.change(screen.getByRole("slider", { name: "Background Opacity" }), { target: { value: "70" } });
    fireEvent.click(screen.getByRole("button", { name: "Dark Mode" }));
    expect(mocks.patch).not.toHaveBeenCalled();
    expect(document.querySelector(".chat-app-shell").dataset.appearance).toBe("mint");
    fireEvent.click(screen.getByRole("button", { name: "Áp dụng" }));
    await screen.findByText("Đã lưu giao diện.");
    expect(saved).toEqual({ type: "custom", hue: 130, opacity: 70, mode: "dark" });
    const shell = document.querySelector(".chat-app-shell");
    expect(shell.dataset.appearance).toBe("custom");
    const portal = screen.getByRole("dialog", { name: "Settings" }).parentElement;
    expect(portal.dataset.appearance).toBe("custom");
    expect(portal.style.getPropertyValue("--appearance-dark-panel")).toBe(shell.style.getPropertyValue("--appearance-dark-panel"));
    await waitFor(() => expect(localStorage.getItem("theme_mode")).toBe("dark"));
    fireEvent.click(screen.getByRole("button", { name: "Giao diện" }));
    expect(screen.getByRole("radio", { name: /Dark/ }).checked).toBe(true);
    view.unmount();
    localStorage.clear();
    render(<MemoryRouter><ChatPage /></MemoryRouter>);
    await screen.findByText("History message");
    expect(document.querySelector(".chat-app-shell").dataset.appearance).toBe("custom");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    fireEvent.click(screen.getByTitle("Settings"));
    fireEvent.click(screen.getByRole("button", { name: "Tuỳ chỉnh trò chuyện" }));
    expect(document.querySelector(".chat-app-shell").dataset.appearance).toBe("custom");
    fireEvent.click(screen.getByRole("tab", { name: "Custom" }));
    expect(screen.getByRole("slider", { name: "Color Style" }).value).toBe("130");
    expect(screen.getByRole("slider", { name: "Background Opacity" }).value).toBe("70");
    fireEvent.click(screen.getByRole("tab", { name: "Presets" }));
    fireEvent.click(screen.getByRole("button", { name: "Chọn Ocean" }));
    fireEvent.click(screen.getByRole("button", { name: "Áp dụng" }));
    await screen.findByText("Đã lưu giao diện.");
    expect(saved).toEqual({ type: "preset", presetId: "ocean" });
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });
  it("restores saved appearance and persists only Apply before loading it again", async () => {
    let saved = { type: "preset", presetId: "mint" };
    const normal = mocks.get.getMockImplementation();
    mocks.get.mockImplementation(path => path === "/auth/me"
      ? Promise.resolve({ data: { user: { ...me, appearance: saved } } }) : normal(path));
    mocks.patch.mockImplementation(async (path, body) => {
      expect(path).toBe("/users/me/appearance");
      saved = body;
      return { data: { appearance: saved } };
    });
    const view = render(<MemoryRouter><ChatPage /></MemoryRouter>);
    await screen.findByText("History message");
    expect(document.querySelector(".chat-app-shell").dataset.appearance).toBe("mint");
    fireEvent.click(screen.getByTitle("Settings"));
    fireEvent.click(screen.getByRole("button", { name: "Tuỳ chỉnh trò chuyện" }));
    fireEvent.click(screen.getByRole("button", { name: "Chọn Rose" }));
    expect(mocks.patch).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Áp dụng" }));
    await screen.findByText("Đã lưu giao diện.");
    expect(mocks.patch).toHaveBeenCalledWith("/users/me/appearance", { type: "preset", presetId: "rose" });
    view.unmount();
    render(<MemoryRouter><ChatPage /></MemoryRouter>);
    await screen.findByText("History message");
    expect(document.querySelector(".chat-app-shell").dataset.appearance).toBe("rose");
  });
  it("opens settings with theme choices and an embedded editable profile", async () => {
    render(<MemoryRouter><ChatPage /></MemoryRouter>);
    await screen.findByText("History message");
    fireEvent.click(screen.getByTitle("Settings"));
    expect(screen.getByRole("dialog", { name: "Settings" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Đăng nhập và bảo mật" }).getAttribute("aria-current")).toBe("page");
    fireEvent.click(screen.getByRole("button", { name: "Giao diện" }));
    fireEvent.click(screen.getByRole("radio", { name: /Dark/ }));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("theme_mode")).toBe("dark");
    fireEvent.click(screen.getByRole("radio", { name: /Light/ }));
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    fireEvent.click(within(screen.getByRole("navigation", { name: "Settings sections" })).getByRole("button", { name: "Profile" }));
    expect(screen.getByText("Account information")).toBeTruthy();
    fireEvent.click(screen.getByTitle("Edit"));
    expect(screen.getByText("Update personal information")).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Settings" })).toBeNull();
  });
  it("keeps live presence when delayed friend loads overwrite profile data", async () => {
    const pending = deferred();
    const normal = mocks.get.getMockImplementation();
    mocks.get.mockImplementation(path => path === "/friends" ? pending.promise : normal(path));
    const { result } = renderHook(() => {
      const state = useChatBootstrap({ navigate: vi.fn() });
      useNotifications({ me: state.me, onlineSet: state.onlineSet, setFriends: state.setFriends });
      return state;
    });
    await waitFor(() => expect(mocks.get.mock.calls.filter(([path]) => path === "/friends").length).toBeGreaterThanOrEqual(2));
    act(() => result.current.setOnlineIds([friend.id]));
    await act(async () => pending.resolve({ data: { friends: [friend] } }));
    expect(result.current.friends[0].status).toBe("online");
    // An HTTP refresh cannot resurrect an offline friend either.
    act(() => result.current.setOnlineIds([]));
    act(() => result.current.setFriends([{ ...friend, status: "online" }]));
    expect(result.current.friends[0].status).toBe("offline");
    act(() => result.current.setOnlineIds([friend.id]));
    expect(result.current.friends[0].status).toBe("online");
  });

  it("requests an online snapshot on every socket reconnect", async () => {
    render(<MemoryRouter><ChatPage /></MemoryRouter>);
    await screen.findByText("History message");
    mocks.socket.emit.mockClear();
    act(() => { mocks.dispatch("connect"); mocks.dispatch("connect"); });
    expect(mocks.socket.emit.mock.calls.filter(([event]) => event === "presence:sync")).toHaveLength(2);
  });
  it.each(["/auth/me", "/friends"])("keeps network/server failure at %s out of login and allows retry", async path => {
    const normal = mocks.get.getMockImplementation();
    let fail = true;
    mocks.get.mockImplementation(url => url === path && fail ? Promise.reject({ response: { status: 500 } }) : normal(url));
    const navigate = vi.fn();
    const { result } = renderHook(() => useChatBootstrap({ navigate }));
    await waitFor(() => expect(result.current.bootstrapError).toBe(true));
    expect(navigate).not.toHaveBeenCalled();
    fail = false;
    act(() => result.current.retryBootstrap());
    await waitFor(() => expect(result.current.bootstrapLoading).toBe(false));
    expect(result.current.bootstrapError).toBe(false);
    expect(result.current.me.id).toBe(me.id);
  });
  it("renders history using the actual page/hook wiring and cleans socket listeners on unmount", async () => {
    const view = render(<MemoryRouter><ChatPage /></MemoryRouter>);
    expect(await screen.findByText("History message")).toBeTruthy();
    expect(screen.getByPlaceholderText("Write a message...")).toBeTruthy();
    expect(mocks.listeners.get("connect")?.size).toBeGreaterThan(0);
    view.unmount();
    expect([...mocks.listeners.values()].every(set => set.size === 0)).toBe(true);
  });

  it("replaces an optimistic message using ACK even when message:new never arrives", async () => {
    mocks.socket.emit.mockImplementation((event, payload, callback) => {
      if (event === "message:send") callback(null, { ok: true, message: {
        ...message("e".repeat(24), payload.text), clientId: payload.clientId, sender: me,
      } });
    });
    const view = render(<MemoryRouter><ChatPage /></MemoryRouter>);
    await screen.findByText("History message");
    fireEvent.change(screen.getByPlaceholderText("Write a message..."), { target: { value: "ACK-only send" } });
    fireEvent.click(screen.getByTitle("Send"));
    await waitFor(() => expect(view.container.querySelector('[data-msg-id="eeeeeeeeeeeeeeeeeeeeeeee"]')).toBeTruthy());
    expect(view.container.querySelectorAll('[data-msg-id^="tmp:"]').length).toBe(0);
    expect(view.container.querySelectorAll('[data-msg-id="eeeeeeeeeeeeeeeeeeeeeeee"]').length).toBe(1);
  });
});

describe("history race conditions and reconnect", () => {
  it("does not overwrite a socket message or pending send with a delayed history response", async () => {
    const pending = deferred();
    mocks.get.mockReturnValueOnce(pending.promise);
    const { result } = renderHook(() => useHistoryHarness());
    act(() => result.current.setMessages({ [cid]: [mapMessage(message("new"), me.id),
      { id: "tmp:send", from: "me", clientId: "send", status: "sending", createdAt: "2026-01-02" }] }));
    await act(async () => pending.resolve(page([message("old")])));
    expect(result.current.messages[cid].map(m => m.id).sort()).toEqual(["new", "old", "tmp:send"]);
  });

  it("ignores responses belonging to a chat that was switched away from", async () => {
    const oldRequest = deferred();
    mocks.get.mockReturnValueOnce(oldRequest.promise).mockResolvedValueOnce(page([message("current")]));
    const { result, rerender } = renderHook(({ id }) => useHistoryHarness(id), { initialProps: { id: cid } });
    rerender({ id: "second" });
    await waitFor(() => expect(result.current.messages.second?.[0].id).toBe("current"));
    await act(async () => oldRequest.resolve(page([message("obsolete")])));
    expect(result.current.messages[cid]).toBeUndefined();
  });

  it("reconnect re-fetches history and keeps a newer socket mutation over stale server data", async () => {
    mocks.get.mockResolvedValueOnce(page([message("one")])).mockResolvedValueOnce(page([message("one"), message("two")]));
    const { result } = renderHook(() => useHistoryHarness());
    await waitFor(() => expect(result.current.messages[cid]?.length).toBe(1));
    act(() => result.current.setMessages(prev => ({ ...prev, [cid]: mergeMessages(prev[cid], [{
      ...mapMessage(message("one"), me.id), text: "latest edit", revision: 2,
    }]) })));
    act(() => mocks.dispatch("connect"));
    await waitFor(() => expect(result.current.messages[cid]?.length).toBe(2));
    expect(result.current.messages[cid][0].text).toBe("latest edit");
  });
});

it("seen hook waits until the tab is visible and focused, then emits a message ID", async () => {
  vi.useFakeTimers();
  const rect = { width: 100, height: 100, top: 0, bottom: 100, left: 0, right: 100 };
  const root = document.createElement("div");
  const row = document.createElement("div");
  row.dataset.msgId = "f".repeat(24);
  root.appendChild(row);
  root.getBoundingClientRect = () => rect;
  row.getBoundingClientRect = () => ({ ...rect, height: 30, bottom: 30 });
  const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
  const focus = vi.spyOn(document, "hasFocus").mockReturnValue(false);
  mocks.socket.emit.mockImplementation((event, payload, callback) => {
    if (event === "conversation:read") callback(null, { ok: true });
  });
  const listRef = { current: root };
  const { rerender } = renderHook(messages => useVisibleRead({ conversationId: cid, messages, listRef }), { initialProps: [] });
  await act(async () => vi.advanceTimersByTimeAsync(300));
  expect(mocks.socket.emit).not.toHaveBeenCalled();
  visibility.mockReturnValue("visible");
  act(() => document.dispatchEvent(new Event("visibilitychange")));
  await act(async () => vi.advanceTimersByTimeAsync(300));
  expect(mocks.socket.emit).not.toHaveBeenCalled();
  focus.mockReturnValue(true);
  act(() => window.dispatchEvent(new Event("focus")));
  await act(async () => vi.advanceTimersByTimeAsync(300));
  expect(mocks.socket.emit).toHaveBeenCalledWith("conversation:read", { conversationId: cid, messageId: row.dataset.msgId }, expect.any(Function));

  // A new visible row should not wait for scroll events to settle.
  const next = document.createElement("div");
  next.dataset.msgId = "a".repeat(24);
  next.getBoundingClientRect = () => ({ ...rect, height: 30, top: 30, bottom: 60 });
  root.appendChild(next);
  rerender([{ id: row.dataset.msgId }, { id: next.dataset.msgId }]);
  act(() => root.dispatchEvent(new Event("scroll")));
  await act(async () => vi.advanceTimersByTimeAsync(32));
  expect(mocks.socket.emit).toHaveBeenLastCalledWith("conversation:read", { conversationId: cid, messageId: next.dataset.msgId }, expect.any(Function));
  await act(async () => vi.advanceTimersByTimeAsync(300));
  expect(mocks.socket.emit).toHaveBeenCalledTimes(2);
});
