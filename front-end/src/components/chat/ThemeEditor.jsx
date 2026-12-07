import { useRef, useState } from "react";
import { createThemedPreview, DEFAULT_THEME_SETTINGS, getTheme } from "../../appearance/themes.js";
import ThemePicker from "./ThemePicker.jsx";
import AppearanceSlider from "./AppearanceSlider.jsx";
import ThemeLivePreview from "./ThemeLivePreview.jsx";
import CustomThemeIcon from "./CustomThemeIcon.jsx";
import "./ThemeEditor.css";

export default function ThemeEditor({ onApply, currentTheme }) {
  const [settings, setSettings] = useState(() => ({ ...DEFAULT_THEME_SETTINGS, ...currentTheme }));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState(false);
  const pending = useRef(false);
  const unchanged = currentTheme && ["themeId", "opacity", "backdropBlur", "borderVisibility"].every(key => currentTheme[key] === settings[key]);
  const update = (key, value) => { setSettings(previous => ({ ...previous, [key]: value })); setSaved(false); setSaveError(""); };
  async function apply() {
    if (pending.current || !onApply) return;
    pending.current = true;
    setSaving(true); setSaveError(""); setSaved(false);
    try {
      const { themeId, opacity, backdropBlur, borderVisibility } = settings;
      await onApply({ themeId, opacity, backdropBlur, borderVisibility });
      setSaved(true);
    } catch {
      setSaveError("Kh\u00f4ng th\u1ec3 l\u01b0u giao di\u1ec7n. Ki\u1ec3m tra k\u1ebft n\u1ed1i v\u00e0 th\u1eed l\u1ea1i.");
    } finally { pending.current = false; setSaving(false); }
  }
  return <div className="theme-editor">
    <header className="theme-editor-header">
      <p>Transform your chat into a world of your own.</p>
    </header>
    <div className="theme-editor-layout">
      <div className="theme-preview-pane">
        <ThemeLivePreview previewVariables={createThemedPreview(settings)} className="themed-preview appearance-static-preview" />
      </div>
      <fieldset className="theme-editor-controls" disabled={saving} aria-busy={saving}>
    <section className="theme-collection" aria-labelledby="explore-themes">
      <h4 id="explore-themes">Explore Themes</h4>
      <ThemePicker selectedId={settings.themeId} onSelect={id => update("themeId", id)} />
    </section>
    <section className="theme-fine-tune" aria-labelledby="fine-tune-theme">
      <h4 id="fine-tune-theme">Fine-tune your theme</h4>
      <div className="cte-controls">
        <AppearanceSlider idPrefix="theme" name="opacity" label="Glass Opacity" description="Adjust the transparency of your chat workspace." min={20} max={100} value={settings.opacity} unit="%" onChange={value => update("opacity", value)} />
        <AppearanceSlider idPrefix="theme" name="blur" label="Backdrop Blur" description="Adjust the softness of the background behind your chat." min={0} max={35} value={settings.backdropBlur} unit="px" onChange={value => update("backdropBlur", value)} />
        <AppearanceSlider idPrefix="theme" name="border" label="Border Visibility" description="Adjust the visibility of glass panel borders." min={0} max={100} value={settings.borderVisibility} unit="%" onChange={value => update("borderVisibility", value)} />
      </div>
    </section>
    <div className="theme-editor-footer">
      <button type="button" onClick={() => { setSettings(previous => ({ ...DEFAULT_THEME_SETTINGS, themeId: previous.themeId })); setSaved(false); setSaveError(""); }}><CustomThemeIcon name="reset" />Reset appearance</button>
      <button type="button" className="theme-apply" disabled={saving || unchanged || !getTheme(settings.themeId) || !onApply} onClick={apply}>{saving ? "\u0110ang l\u01b0u\u2026" : "\u00c1p d\u1ee5ng"}</button>
    </div>
      {saveError && <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">{saveError}</p>}
      {saved && <p role="status" className="mt-3 text-sm text-emerald-600 dark:text-emerald-400">{"\u0110\u00e3 l\u01b0u giao di\u1ec7n."}</p>}
      </fieldset>
    </div>
  </div>;
}
