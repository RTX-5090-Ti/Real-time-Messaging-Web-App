// src/components/chat/ChatWindow/useMessageListScroll.js
import { useEffect, useLayoutEffect, useRef, useState } from "react";

export function useMessageListScroll({
  chatId,
  messages,
  typingText,
  hasMore,
  loadingMore,
  onLoadMore,
}) {
  const listRef = useRef(null);
  const [newMsgCount, setNewMsgCount] = useState(0);

  const atBottomRef = useRef(true);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [showScrollToLatest, setShowScrollToLatest] = useState(false);

  const lastLenRef = useRef(0);
  const firstIdRef = useRef(null);
  const lastIdRef = useRef(null);
  const pendingPrependRef = useRef(null);

  const isAtBottomfn = () => {
    const el = listRef.current;
    if (!el) return true;
    const threshold = 20;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    return distance <= threshold;
  };

  const scrollToBottom = (smooth = false) => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: smooth && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto",
    });
  };

  const handleScroll = () => {
    const el = listRef.current;
    if (!el || el.clientHeight === 0) return;

    if (
      el.scrollTop <= 40 &&
      hasMore &&
      !loadingMore &&
      typeof onLoadMore === "function"
    ) {
      pendingPrependRef.current = { h: el.scrollHeight, t: el.scrollTop };
      onLoadMore();
    }

    requestAnimationFrame(() => {
      const atBottom = isAtBottomfn();
      atBottomRef.current = atBottom;
      setIsAtBottom(atBottom);
      const current = listRef.current;
      setShowScrollToLatest(!!current && current.scrollHeight - current.scrollTop - current.clientHeight >= 1000);
      if (atBottom) setNewMsgCount(0);
    });
  };

  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    let wasVisible = el.clientHeight > 0;
    let lastHeight = el.clientHeight;
    // Mobile keeps the selected chat mounted under display:none. Its history
    // can load while hidden, so chatId/message effects alone cannot position it.
    const observer = new ResizeObserver(() => {
      const visible = el.clientHeight > 0;
      // A reply preview or keyboard can shrink the pane without adding a message.
      // Keep the latest message visible only if the reader was already at the end.
      if (visible && wasVisible && el.clientHeight < lastHeight && atBottomRef.current) {
        el.scrollTop = el.scrollHeight;
      }
      lastHeight = el.clientHeight;
      if (visible && !wasVisible) {
        el.scrollTo({ top: el.scrollHeight, behavior: "auto" });
        atBottomRef.current = true;
        setIsAtBottom(true);
        setShowScrollToLatest(false);
        setNewMsgCount(0);
      }
      wasVisible = visible;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (typingText) {
      if (atBottomRef.current) scrollToBottom(false);
      return;
    }

    const curLen = messages.length;
    const prevLen = lastLenRef.current;

    const firstId = curLen ? messages[0]?.id : null;
    const lastId = curLen ? messages[curLen - 1]?.id : null;

    const wasFirst = firstIdRef.current;
    const wasLast = lastIdRef.current;
    const grew = curLen > prevLen;
    const isPrepend =
      grew && wasFirst && wasLast && firstId !== wasFirst && lastId === wasLast;

    lastLenRef.current = curLen;
    firstIdRef.current = firstId;
    lastIdRef.current = lastId;

    if (isPrepend) return;
    if (!grew) return;

    const last = messages[curLen - 1];
    const force = last?.from === "me";

    if (atBottomRef.current || force) {
      scrollToBottom(false);
      setNewMsgCount(0);
    } else {
      setNewMsgCount((n) => n + 1);
    }
  }, [messages, typingText]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      scrollToBottom(false);
      atBottomRef.current = true;
      setIsAtBottom(true);
      setShowScrollToLatest(false);
      setNewMsgCount(0);
      lastLenRef.current = messages.length;
    });

    firstIdRef.current = messages[0]?.id ?? null;
    lastIdRef.current = messages[messages.length - 1]?.id ?? null;
    pendingPrependRef.current = null;
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatId]);

  useLayoutEffect(() => {
    const el = listRef.current;
    const p = pendingPrependRef.current;
    if (!el || !p) return;
    const delta = el.scrollHeight - p.h;
    el.scrollTop = p.t + delta;
    pendingPrependRef.current = null;
  }, [messages?.length]);

  return {
    listRef,
    newMsgCount,
    setNewMsgCount,
    atBottomRef,
    isAtBottom,
    showScrollToLatest,
    handleScroll,
    scrollToBottom,
  };
}
