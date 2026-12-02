import { useState } from "react";
import { createThemedPreview, DEFAULT_THEME_SETTINGS, themes } from "../../appearance/themes.js";
import AppearanceSlider from "./AppearanceSlider.jsx";
import ThemeLivePreview from "./ThemeLivePreview.jsx";
import CustomThemeIcon from "./CustomThemeIcon.jsx";
import "./ThemeEditor.css";

export default function ThemeEditor() {
  const [settings, setSettings] = useState(() => ({ ...DEFAULT_THEME_SETTINGS }));
  const update = (key, value) => setSettings(previous => ({ ...previous, [key]: value }));
  return <div className="theme-editor">
    <header className="theme-editor-header">
      <h3><CustomThemeIcon name="sparkles" />Themes</h3>
      <p>Transform your chat into a world of your own.</p>
    </header>
    <ThemeLivePreview previewVariables={createThemedPreview(settings)} className="themed-preview appearance-static-preview" />
    <section className="theme-collection" aria-labelledby="explore-themes">
      <h4 id="explore-themes">Explore Themes</h4>
      <div className="theme-card-grid">
        {themes.map(theme => <button key={theme.id} type="button" className="theme-card" aria-label={`${theme.name} ? ${theme.description}`} aria-pressed={settings.themeId === theme.id} onClick={() => update("themeId", theme.id)}>
          <span className="theme-thumbnail" style={{ backgroundColor: theme.fallback }}>
            <img src={theme.image} alt="" width="1000" height="667" loading="lazy" onError={event => { event.currentTarget.style.visibility = "hidden"; }} />
            {settings.themeId === theme.id && <span className="theme-selected"><CustomThemeIcon name="check" /></span>}
          </span>
          <span className="theme-card-details"><strong>{theme.name}</strong><span>{theme.description}</span>
            <span className="theme-palette" aria-hidden="true">{theme.palette.map(color => <i key={color} style={{ background: color }} />)}</span>
          </span>
        </button>)}
      </div>
    </section>
    <section className="theme-fine-tune" aria-labelledby="fine-tune-theme">
      <h4 id="fine-tune-theme">Fine-tune your theme</h4>
      <div className="cte-controls">
        <AppearanceSlider idPrefix="theme" name="opacity" label="Glass Opacity" description="Adjust the transparency of your chat workspace." min={20} max={100} value={settings.opacity} unit="%" onChange={value => update("opacity", value)} />
        <AppearanceSlider idPrefix="theme" name="blur" label="Backdrop Blur" description="Adjust the softness of the background behind your chat." min={0} max={35} value={settings.backdropBlur} unit="px" onChange={value => update("backdropBlur", value)} />
        <AppearanceSlider idPrefix="theme" name="border" label="Border Visibility" description="Adjust the visibility of glass panel borders." min={0} max={100} value={settings.borderVisibility} unit="%" onChange={value => update("borderVisibility", value)} />
      </div>
    </section>
    <div className="theme-editor-footer"><button type="button" onClick={() => setSettings(previous => ({ ...DEFAULT_THEME_SETTINGS, themeId: previous.themeId }))}><CustomThemeIcon name="reset" />Reset appearance</button></div>
  </div>;
}
