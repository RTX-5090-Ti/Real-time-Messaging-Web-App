import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./MessageFocusMenu.css";

const reactions = ["❤️", "😆", "😮", "😭", "👍"];

export default function MessageFocusMenu({ anchorRef, mine, pinned, onClose, onReact, onReply, onPin, onEdit, onRecall }) {
  const panelRef = useRef(null);
  const previewRef = useRef(null);
  const freshTouch = useRef(false);
  const closingRef = useRef(false);
  const exitTimer = useRef(null);
  const [closing, setClosing] = useState(false);
  const host = anchorRef.current?.closest(".chat-app-shell") || document.body;

  function dismiss(action) {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    exitTimer.current = setTimeout(() => {
      onClose();
      action?.();
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 160);
  }

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (!anchor || !panel) return;
    const viewport = window.visualViewport;

    // Snapshot the rendered bubble, including attachments and the active theme.
    // The clone is inert: a held image must not open its lightbox on release.
    const clone = anchor.cloneNode(true);
    clone.inert = true;
    clone.removeAttribute("tabindex");
    for (const node of [clone, ...clone.querySelectorAll("[id]")]) node.removeAttribute("id");
    for (const media of clone.querySelectorAll("video, audio")) media.removeAttribute("autoplay");
    previewRef.current.replaceChildren(clone);
    const place = () => {
      const width = viewport?.width || window.innerWidth;
      const height = viewport?.height || window.innerHeight;
      const left = viewport?.offsetLeft || 0;
      const top = viewport?.offsetTop || 0;
      const rect = anchor.getBoundingClientRect();
      const panelWidth = Math.min(340, width - 24);
      panel.style.width = `${panelWidth}px`;
      panel.style.maxHeight = `${height - 24}px`;
      panel.style.left = `${Math.max(left + 12, Math.min(mine ? rect.right - panelWidth : rect.left, left + width - panelWidth - 12))}px`;
      clone.style.width = `${Math.min(rect.width || panelWidth, panelWidth)}px`;
      previewRef.current.style.maxHeight = `${Math.max(48, height - (mine ? 320 : 224))}px`;
      panel.style.top = `${Math.max(top + 12, Math.min(rect.top - 64, top + height - panel.offsetHeight - 12))}px`;
    };
    place();

    const previousFocus = document.activeElement;
    const workspace = anchor.closest(".chat-workspace");
    const wasInert = workspace?.inert;
    // Making the editor inert or focusing a menu button dismisses the iOS keyboard.
    const editing = workspace?.contains(previousFocus) && previousFocus.matches(".chat-composer textarea");
    const overflow = document.body.style.overflow;
    const editorKey = event => {
      if (event.key === "Escape" || event.key === "Tab") {
        event.preventDefault();
        event.stopPropagation();
        if (event.key === "Escape") dismiss();
        else panel.querySelector("button")?.focus({ preventScroll: true });
      }
    };
    if (editing) {
      previousFocus.addEventListener("keydown", editorKey);
    } else {
      if (workspace) workspace.inert = true;
      document.body.style.overflow = "hidden";
      panel.querySelector("button")?.focus({ preventScroll: true });
    }
    window.addEventListener("resize", place);
    viewport?.addEventListener("resize", place);
    viewport?.addEventListener("scroll", place);
    return () => {
      clearTimeout(exitTimer.current);
      window.removeEventListener("resize", place);
      viewport?.removeEventListener("resize", place);
      viewport?.removeEventListener("scroll", place);
      if (editing) previousFocus.removeEventListener("keydown", editorKey);
      else {
        if (workspace) workspace.inert = wasInert;
        document.body.style.overflow = overflow;
      }
      if (previousFocus?.isConnected && (!editing || panel.contains(document.activeElement)))
        previousFocus.focus({ preventScroll: true });
    };
    // Keep the original bubble snapshot and focus for the menu's lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchorRef]);

  const actions = [
    ["Trả lời", "reply", onReply],
    [pinned ? "Bỏ ghim" : "Ghim", "pin", onPin],
    ...(mine ? [["Chỉnh sửa", "edit", onEdit], ["Thu hồi", "recall", onRecall]] : []),
  ];
  const paths = { reply: "M9 10V5l-7 7 7 7v-5c6 0 9 2 13 6-1-7-5-10-13-10Z",
    pin: "m16 3 5 5-4 1-4 4v4l-2 2-3-3-5 5 5-5-3-3 2-2h4l4-4 1-4Z",
    edit: "m16 3 5 5M4 20l4-1L21 6l-4-4L4 15l-1 6 5-2",
    recall: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" };

  return createPortal(<div className={`message-focus-overlay${closing ? " is-closing" : ""}`} role="dialog" aria-modal="true" aria-label="Tùy chọn tin nhắn"
    onPointerDown={event => { freshTouch.current = true; event.stopPropagation(); }}
    onMouseDown={event => {
      if (document.activeElement?.matches(".chat-composer textarea")) event.preventDefault();
    }}
    onPointerUp={event => event.stopPropagation()}
    onClickCapture={event => {
      if (closingRef.current || (!freshTouch.current && event.detail !== 0)) { event.preventDefault(); event.stopPropagation(); }
    }}
    onClick={event => {
      event.stopPropagation();
      const panel = panelRef.current;
      // The panel itself also covers the empty space beside narrower children.
      if (event.target === panel || !panel?.contains(event.target)) dismiss();
    }}
    onContextMenu={event => event.preventDefault()}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.key === "Escape") { event.preventDefault(); dismiss(); }
      if (event.key === "Tab") {
        const buttons = [...panelRef.current.querySelectorAll("button")];
        const index = buttons.indexOf(document.activeElement);
        event.preventDefault();
        buttons[(index + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length]?.focus();
      }
    }}>
    <div className="message-focus-backdrop" />
    <div ref={panelRef} className={`message-focus-content ${mine ? "is-mine" : ""}`}>
      <div className="message-focus-reactions" role="group" aria-label="Thả cảm xúc">
        {reactions.map(emoji => <button key={emoji} type="button" aria-label={emoji} onClick={() => dismiss(() => onReact?.(emoji))}>{emoji}</button>)}
      </div>
      <div ref={previewRef} className="message-focus-preview" aria-hidden="true" />
      <div className="message-focus-actions" role="group" aria-label="Thao tác tin nhắn">
        {actions.map(([label, icon, action]) => <button key={icon} type="button" className={icon === "recall" ? "is-destructive" : ""} onClick={() => dismiss(action)}>
          <span>{label}</span><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[icon]} /></svg>
        </button>)}
      </div>
    </div>
  </div>, host);
}
