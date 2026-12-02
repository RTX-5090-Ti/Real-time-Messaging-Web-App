import { useEffect, useRef, useState } from "react";
import { isAppearanceAvailable } from "../../appearance/catalog.js";
import "./AppearanceStudio.css";
import CustomAppearanceEditor from "./CustomAppearanceEditor.jsx";

const options = [
  { id: "presets", title: "Presets", subtitle: "Choose your style.", description: "Explore beautifully crafted color combinations designed for a seamless chat experience." },
  { id: "custom", title: "Custom", subtitle: "Create your own.", description: "Make every detail yours with personalized colors, backgrounds and visual settings." },
  { id: "themes", title: "Themes", subtitle: "Transform your world.", description: "Immerse yourself in unique visual experiences inspired by space, winter, cyberpunk and more." },
];

const presets = [
  { id: "violet", name: "Violet", description: "Tím nhẹ nhàng", accent: "#8b5cf6", soft: "#ede9fe", background: "#f5f3ff" },
  { id: "ocean", name: "Ocean", description: "Xanh biển tươi mát", accent: "#0284c7", soft: "#dbeafe", background: "#eff6ff" },
  { id: "mint", name: "Mint", description: "Xanh bạc hà dịu mắt", accent: "#059669", soft: "#d1fae5", background: "#ecfdf5" },
  { id: "rose", name: "Rose", description: "Hồng ấm áp", accent: "#e11d48", soft: "#ffe4e6", background: "#fff1f2" },
  { id: "sunset", name: "Sunset", description: "Cam hoàng hôn", accent: "#ea580c", soft: "#ffedd5", background: "#fff7ed" },
  { id: "slate", name: "Slate", description: "Trung tính tối giản", accent: "#475569", soft: "#e2e8f0", background: "#f1f5f9" },
];

function StudioIcon({ name, className = "size-5" }) {
  const paths = {
    presets: <><path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.4-3.4 1.5 1.5 0 0 1 1.1-2.6H17a4 4 0 0 0 4-4 9 9 0 0 0-9-8Z" /><circle cx="7.5" cy="10" r=".75" /><circle cx="11" cy="7" r=".75" /><circle cx="15.5" cy="8.5" r=".75" /></>,
    custom: <><path d="M4 7h7m4 0h5M4 17h3m4 0h9" /><circle cx="13" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
    themes: <><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3ZM20 2v4m-2-2h4" /></>,
  };
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function ChatPreview({ glass = false, accent = "#8b5cf6", soft = "#ede9fe" }) {
  return <svg viewBox="0 0 180 116" className="w-full" fill="none" aria-hidden="true">
    {glass && <g fill="white" opacity=".65"><circle cx="15" cy="12" r="1" /><circle cx="151" cy="9" r="1" /><circle cx="164" cy="46" r="1.4" /><circle cx="30" cy="101" r="1" /><circle cx="136" cy="105" r="1" /></g>}
    <rect x="12" y="19" width="156" height="82" rx="8" fill={glass ? "#fff" : "#faf9ff"} fillOpacity={glass ? ".12" : "1"} stroke={glass ? "#ffffff55" : "#ddd6fe"} />
    <path d="M36 20v80m42-80v80m0-62h89" stroke={glass ? "#ffffff30" : "#e5e0f5"} />
    <rect x="17" y="26" width="14" height="14" rx="5" fill={glass ? "#c4b5fd" : accent} />
    {[48, 61, 74].map(y => <circle key={y} cx="24" cy={y} r="3" fill={glass ? "#ffffff66" : "#c4b5fd"} />)}
    {[33, 52, 71].map((y, i) => <g key={y} opacity={i ? ".5" : "1"}>
      <circle cx="46" cy={y} r="4" fill={glass ? "#a5b4fc" : "#c4b5fd"} />
      <path d={`M54 ${y - 2}h16m-16 5h11`} stroke={glass ? "#ffffff99" : "#a1a1aa"} strokeWidth="2" strokeLinecap="round" />
    </g>)}
    <rect x="86" y="27" width="32" height="3" rx="1.5" fill={glass ? "#ffffff99" : "#a78bfa"} />
    <rect x="86" y="45" width="45" height="13" rx="5" fill={glass ? "#ffffff33" : soft} />
    <rect x="111" y="64" width="48" height="14" rx="5" fill={glass ? "#a78bfa" : accent} />
    <path d="M92 51h25m1 20h27" stroke={glass ? "#ffffff99" : "#c4b5fd"} strokeWidth="2" strokeLinecap="round" />
    <rect x="86" y="85" width="73" height="9" rx="4.5" fill={glass ? "#ffffff26" : "#ede9fe"} />
  </svg>;
}

function OptionPreview() {
  return <span className="appearance-preview appearance-preview--themes" aria-hidden="true"><ChatPreview glass /></span>;
}

function PresetCard({ preset, selected, current, saving, onClick }) {
  return <button type="button" disabled={saving || !isAppearanceAvailable(preset.id)} onClick={onClick} aria-pressed={selected} aria-label={`Chọn ${preset.name}${current ? ", Hiện tại" : ""}`} className={`disabled:cursor-not-allowed disabled:opacity-45 flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-2xl border text-left transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none dark:focus-visible:ring-offset-zinc-900 ${selected ? "border-violet-500 ring-1 ring-violet-500" : "border-zinc-200 hover:border-violet-300 dark:border-zinc-700"}`}>
    <span className="appearance-preview" style={{ background: preset.background }}><ChatPreview accent={preset.accent} soft={preset.soft} /></span>
    <span className="flex w-full flex-1 flex-col gap-2 bg-white p-3 dark:bg-zinc-900">
      <span className="flex items-center justify-between gap-2"><span className="text-sm font-semibold">{preset.name}</span><span className="flex gap-1" aria-hidden="true">{[preset.accent, preset.soft, preset.background].map(color => <span key={color} className="size-3 rounded-full border border-black/5" style={{ background: color }} />)}</span></span>
      <span className="text-xs text-zinc-500 dark:text-zinc-400">{preset.description}</span>
      <span className="min-h-5">{current && <span className="inline-flex rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-medium text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">Hiện tại</span>}</span>
    </span>
  </button>;
}

export default function AppearanceStudio({ currentPreset = "violet", currentCustom = null, currentMode, onPreviewPreset, onApplyPreset, onApplyCustom }) {
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState(false);
  const savePending = useRef(false);
  async function applyPreset() {
    if (savePending.current) return;
    savePending.current = true;
    setSaving(true); setSaveError(""); setSaved(false);
    try {
      await onApplyPreset?.(selectedPreset);
      setSaved(true);
    } catch {
      setSaveError("Không thể lưu giao diện. Kiểm tra kết nối và thử lại.");
    } finally {
      savePending.current = false;
      setSaving(false);
    }
  }
  const [tab, setTab] = useState("presets");
  const [direction, setDirection] = useState(1);
  function changeTab(next) {
    if (next === tab) return;
    setDirection(options.findIndex(item => item.id === next) > options.findIndex(item => item.id === tab) ? 1 : -1);
    setTab(next);
  }
  const [selectedPreset, setSelectedPreset] = useState(currentPreset === "custom" ? null : currentPreset);
  useEffect(() => {
    onPreviewPreset?.(tab === "presets" ? selectedPreset : null);
    // Leaving the section or closing Settings discards any uncommitted preview.
    return () => onPreviewPreset?.(null);
  }, [selectedPreset, tab, onPreviewPreset]);
  const tabRefs = useRef([]);
  function navigateTabs(event, index) {
    let next;
    if (event.key === "ArrowRight") next = (index + 1) % options.length;
    else if (event.key === "ArrowLeft") next = (index + options.length - 1) % options.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = options.length - 1;
    else return;
    event.preventDefault();
    changeTab(options[next].id);
    tabRefs.current[next]?.focus();
  }


  return <div className="appearance-studio">
    <header className="mb-7">
      <h3 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Appearance Studio</h3>
      <p className="mt-2 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">Personalize your chat experience, your way.</p>
    </header>
    <div role="tablist" aria-label="Tuỳ chỉnh trò chuyện" className="mb-6 grid grid-cols-3 gap-1 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
      {options.map((option, index) => <button key={option.id} ref={node => { tabRefs.current[index] = node; }} type="button" role="tab" id={`studio-tab-${option.id}`} aria-controls={`studio-panel-${option.id}`} aria-selected={tab === option.id} tabIndex={tab === option.id ? 0 : -1} onClick={() => changeTab(option.id)} onKeyDown={event => navigateTabs(event, index)} className={`flex min-w-0 cursor-pointer items-center justify-center gap-2 rounded-lg px-1 py-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 sm:text-sm ${tab === option.id ? "bg-white text-violet-700 shadow-sm dark:bg-zinc-700 dark:text-violet-300" : "text-zinc-500 hover:text-violet-600 dark:text-zinc-400 dark:hover:text-violet-300"}`}><span className="hidden sm:inline-flex"><StudioIcon name={option.id} className="size-4" /></span>{option.title}</button>)}
    </div>
    <div className="appearance-panel-viewport" style={{ "--tab-slide-from": `${direction * 28}px` }}>
    {options.map(option => <div key={option.id} role="tabpanel" id={`studio-panel-${option.id}`} aria-labelledby={`studio-tab-${option.id}`} hidden={tab !== option.id} tabIndex={0} className="appearance-tab-panel rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500">
      {option.id === "presets" ? <>
        <p className="mb-4 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">Chọn bộ màu để xem thử. Nhấn Áp dụng để lưu vào tài khoản.</p>
        <div className="appearance-options">{presets.map(preset => <PresetCard key={preset.id} preset={preset} saving={saving} selected={selectedPreset === preset.id} current={currentPreset === preset.id} onClick={() => { setSelectedPreset(preset.id); setSaveError(""); setSaved(false); }} />)}</div>
    <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-700" aria-busy={saving}>
      {saveError && <p role="alert" className="mr-auto text-sm text-red-600 dark:text-red-400">{saveError}</p>}
      {saved && <p role="status" className="mr-auto text-sm text-emerald-600 dark:text-emerald-400">Đã lưu giao diện.</p>}
      <button type="button" disabled={saving || !selectedPreset || selectedPreset === currentPreset} onClick={applyPreset} className="cursor-pointer rounded-xl bg-violet-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:focus-visible:ring-offset-zinc-900">{saving ? "Đang lưu…" : "Áp dụng"}</button>
    </div>
      </> : option.id === "custom" ? <CustomAppearanceEditor currentMode={currentMode} currentCustom={currentCustom} onApply={onApplyCustom} /> : <div className="overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-700">
        <OptionPreview />
        <div className="p-5"><h4 className="font-semibold">{option.subtitle}</h4><p className="mt-2 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">{option.description}</p><p className="mt-4 text-xs text-violet-600 dark:text-violet-300">Tính năng này đang được phát triển.</p></div>
      </div>}
    </div>)}
    </div>

  </div>;
}
