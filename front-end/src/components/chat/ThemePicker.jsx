import { useEffect, useRef, useState } from "react";
import CustomThemeIcon from "./CustomThemeIcon.jsx";
import { themes as choices } from "../../appearance/themes.js";

export default function ThemePicker({ selectedId = "cosmic", onSelect }) {
  const selected = choices.find(item => item.id === selectedId) ?? choices[0];
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const trigger = useRef(null);
  const selectedButton = useRef(null);
  useEffect(() => {
    if (!open) return;
    selectedButton.current?.focus();
    const dismiss = event => { if (!root.current?.contains(event.target)) setOpen(false); };
    document.addEventListener("pointerdown", dismiss);
    // Safari can blur the focused option with relatedTarget=null before a
    // different button's click. Close on actual outside focus instead, so the
    // option stays mounted long enough to receive that click/tap.
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open]);
  return <div className="theme-picker" ref={root} onKeyDown={event => {
    if (event.key === "Escape" && open) {
      event.preventDefault(); event.stopPropagation(); setOpen(false); trigger.current?.focus();
    }
  }}>
    <button ref={trigger} type="button" className="theme-picker-trigger" aria-label={`Choose theme: ${selected.name}`} aria-expanded={open} aria-controls="theme-picker-options" onClick={() => setOpen(previous => !previous)}>
      <img src={selected.image} alt="" width="64" height="44" />
      <span><strong>{selected.name}</strong><small>Explore themes</small></span>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true" className={open ? "is-open" : ""}><path d="m6 9 6 6 6-6" /></svg>
    </button>
    {open && <div id="theme-picker-options" role="group" aria-label="Theme choices" className="theme-picker-popover">
      <div className="theme-picker-grid">{choices.map(item => <button key={item.id} ref={selected.id === item.id ? selectedButton : undefined} type="button" aria-label={item.name} aria-pressed={selected.id === item.id} className="theme-picker-option" onMouseDown={event => {
        // WebKit may focus the surrounding tabpanel instead of the button.
        // Keep focus here until click selects the option; touch scrolling stays native.
        event.preventDefault();
      }} onClick={() => {
        onSelect?.(item.id); setOpen(false); trigger.current?.focus();
      }}>
        <span><img src={item.image} alt="" loading="lazy" width="160" height="90" />{selected.id === item.id && <i><CustomThemeIcon name="check" /></i>}</span>
        <strong>{item.name}</strong>
      </button>)}</div>
    </div>}
  </div>;
}
