import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { contextMenuPosition } from "../../utils/chat/contextMenuPosition.js";

export default function ConversationFocusMenu({ anchorRef, onClose, children }) {
  const overlayRef = useRef(null);
  const previewRef = useRef(null);
  const panelRef = useRef(null);
  const touchedOverlay = useRef(false);
  const host = anchorRef.current?.closest(".chat-app-shell") || document.body;

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (!anchor || !panel) return;
    const viewport = window.visualViewport;
    const bounds = { left: viewport?.offsetLeft || 0, top: viewport?.offsetTop || 0,
      width: viewport?.width || window.innerWidth, height: viewport?.height || window.innerHeight };
    const rect = anchor.getBoundingClientRect();
    panel.style.width = `${Math.min(280, rect.width, bounds.width - 24)}px`;
    const position = contextMenuPosition(rect, bounds, panel.scrollHeight);
    for (const [key, value] of Object.entries(position.row)) previewRef.current.style[key] = `${value}px`;
    for (const [key, value] of Object.entries(position.menu)) panel.style[key] = `${value}px`;
    panel.dataset.placement = position.placement;

    const previousFocus = document.activeElement;
    const workspace = anchor.closest(".chat-workspace");
    const previousInert = workspace?.inert;
    if (workspace) workspace.inert = true;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.querySelector('[role="menuitem"]')?.focus({ preventScroll: true });
    const dismiss = () => onClose();
    window.addEventListener("resize", dismiss);
    viewport?.addEventListener("resize", dismiss);
    return () => {
      if (workspace) workspace.inert = previousInert;
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("resize", dismiss);
      viewport?.removeEventListener("resize", dismiss);
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  // Position is a snapshot of the held row. Resizing/scrolling dismisses the menu.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchorRef]);

  function onKeyDown(event) {
    if (event.key === "Escape") { event.stopPropagation(); onClose(); return; }
    if (!["Tab", "ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const items = [...panelRef.current.querySelectorAll('[role="menuitem"]')];
    if (!items.length) return;
    event.preventDefault();
    const index = items.indexOf(document.activeElement);
    const step = event.key === "ArrowUp" || (event.key === "Tab" && event.shiftKey) ? -1 : 1;
    const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : (index + step + items.length) % items.length;
    items[next].focus({ preventScroll: true });
  }

  return createPortal(<div ref={overlayRef} className="conversation-focus-overlay" role="dialog" aria-modal="true" aria-label="Conversation options"
    onKeyDown={onKeyDown} onMouseDown={event => event.stopPropagation()} onTouchStart={event => event.stopPropagation()}
    onPointerDown={() => { touchedOverlay.current = true; }}
    onClick={event => {
      event.stopPropagation();
      // Ignore a synthesized click from lifting the finger that opened the overlay.
      if (!touchedOverlay.current && event.detail !== 0) return;
      if (!panelRef.current?.contains(event.target)) onClose();
    }}
    onContextMenu={event => event.preventDefault()}>
    <div className="conversation-focus-backdrop" />
    <div ref={previewRef} className="conversation-focus-preview" aria-hidden="true">{children[0]}</div>
    <div ref={panelRef} className="conversation-focus-panel">{children[1]}</div>
  </div>, host);
}
