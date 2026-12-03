import { useState } from "react";
import { createThemedPreview, DEFAULT_THEME_SETTINGS, getTheme } from "../../appearance/themes.js";
import ThemePicker from "./ThemePicker.jsx";
import AppearanceSlider from "./AppearanceSlider.jsx";
import ThemeLivePreview from "./ThemeLivePreview.jsx";
import CustomThemeIcon from "./CustomThemeIcon.jsx";
import "./ThemeEditor.css";

export default function ThemeEditor({ onApply, currentTheme }) {
  const [settings, setSettings] = useState(() => ({ ...DEFAULT_THEME_SETTINGS, ...currentTheme }));
  const update = (key, value) => setSettings(previous => ({ ...previous, [key]: value }));
  return <div className="theme-editor">
    <header className="theme-editor-header">
      <p>Transform your chat into a world of your own.</p>
    </header>
    <div className="theme-editor-layout">
      <div className="theme-preview-pane">
        <ThemeLivePreview previewVariables={createThemedPreview(settings)} className="themed-preview appearance-static-preview" />
      </div>
      <div className="theme-editor-controls">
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
      <button type="button" onClick={() => setSettings(previous => ({ ...DEFAULT_THEME_SETTINGS, themeId: previous.themeId }))}><CustomThemeIcon name="reset" />Reset appearance</button>
      <button type="button" className="theme-apply" disabled={!getTheme(settings.themeId) || !onApply} onClick={() => onApply({ ...settings })}>Áp dụng</button>
    </div>
      </div>
    </div>
  </div>;
}
