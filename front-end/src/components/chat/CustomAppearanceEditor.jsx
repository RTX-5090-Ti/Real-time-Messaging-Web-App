import { useRef, useState } from "react";
import { DEFAULT_CUSTOM_THEME, createCustomPreview } from "../../appearance/customPreview.js";
import AppearanceSlider from "./AppearanceSlider.jsx";
import ThemeLivePreview from "./ThemeLivePreview.jsx";
import CustomThemeIcon from "./CustomThemeIcon.jsx";
import "./CustomAppearanceEditor.css";


export default function CustomAppearanceEditor({ currentCustom = null, currentMode, onApply }) {
  const [theme, setTheme] = useState(() => ({ ...DEFAULT_CUSTOM_THEME, ...currentCustom }));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState(false);
  const pending = useRef(false);
  const unchanged = currentCustom && (!currentMode || currentMode === theme.mode) && ["hue", "opacity", "mode"].every(key => theme[key] === currentCustom[key]);
  async function applyCustom() {
    if (pending.current || !onApply) return;
    pending.current = true;
    setSaving(true); setSaveError(""); setSaved(false);
    try {
      await onApply({ type: "custom", hue: theme.hue, opacity: theme.opacity, mode: theme.mode });
      setSaved(true);
    } catch {
      setSaveError("Không thể lưu giao diện. Kiểm tra kết nối và thử lại.");
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }
  const swatchBackground = createCustomPreview(theme)["--preview-app-background"];
  const update = (key, value) => {
    setTheme(previous => ({ ...previous, [key]: value }));
    setSaved(false); setSaveError("");
  };
  return <div className="custom-theme-editor">
    <header className="cte-editor-header">
      <p>Create a chat experience that feels uniquely yours.</p>
    </header>
    <div className="theme-editor-layout">
      <div className="theme-preview-pane"><ThemeLivePreview theme={theme} /></div>
      <div className="theme-editor-controls">
    <fieldset className="cte-controls" disabled={saving}>
      <AppearanceSlider name="hue" label="Color Style" description="Find your color. The whole preview follows your hue." value={theme.hue} min={0} max={359} unit="°" hue swatchBackground={swatchBackground} onChange={value => update("hue", value)} />
      <AppearanceSlider name="opacity" label="Background Opacity" description="Adjust the transparency of your chat workspace." value={theme.opacity} min={20} max={100} unit="%" onChange={value => update("opacity", value)} />
      <fieldset className="cte-control cte-mode"><legend>Appearance Mode</legend><div>
        {[{ id: "light", label: "Light Mode", icon: "sun" }, { id: "dark", label: "Dark Mode", icon: "moon" }].map(mode => <button key={mode.id} type="button" aria-pressed={theme.mode === mode.id} onClick={() => update("mode", mode.id)}><CustomThemeIcon name={mode.icon} />{mode.label}</button>)}
      </div></fieldset>
    </fieldset>
    <div className="cte-footer flex flex-wrap items-center justify-between gap-3" aria-busy={saving}>
      <button type="button" disabled={saving} className="cte-reset disabled:cursor-not-allowed disabled:opacity-50" onClick={() => { setTheme({ ...DEFAULT_CUSTOM_THEME }); setSaved(false); setSaveError(""); }}><CustomThemeIcon name="reset" />Reset customization</button>
      <button type="button" disabled={saving || unchanged || !onApply} onClick={applyCustom} className="cursor-pointer rounded-xl bg-violet-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:focus-visible:ring-offset-zinc-900">{saving ? "Đang lưu…" : "Áp dụng"}</button>
      {saveError && <p role="alert" className="w-full text-sm text-red-600 dark:text-red-400">{saveError}</p>}
      {saved && <p role="status" className="w-full text-sm text-emerald-600 dark:text-emerald-400">Đã lưu giao diện.</p>}
    </div>
      </div>
    </div>
  </div>;
}
