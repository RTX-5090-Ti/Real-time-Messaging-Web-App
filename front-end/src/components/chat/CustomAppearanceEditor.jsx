import { useEffect, useRef, useState } from "react";
import { DEFAULT_CUSTOM_THEME } from "../../appearance/customPreview.js";
import ThemeLivePreview from "./ThemeLivePreview.jsx";
import CustomThemeIcon from "./CustomThemeIcon.jsx";
import "./CustomAppearanceEditor.css";

function SliderControl({ name, label, description, value, min, max, unit, onChange, hue = false }) {
  const id = `custom-${name}`;
  return <div className="cte-control">
    <div className="cte-control-heading"><label htmlFor={id}>{label}</label><output htmlFor={id}>{value}{unit}</output></div>
    <p id={`${id}-help`}>{description}</p>
    <div className="cte-slider-row">
      <input id={id} type="range" min={min} max={max} step="1" value={value} onChange={event => onChange(Number(event.target.value))} aria-describedby={`${id}-help`} aria-valuetext={`${value}${unit}`} className={hue ? "cte-hue-slider" : ""} />
      {hue && <span className="cte-swatch" style={{ backgroundColor: `hsl(${value} 65% 50%)` }} aria-hidden="true" />}
    </div>
    <div className="cte-range-labels" aria-hidden="true"><span>{min}{unit}</span><span>{max}{unit}</span></div>
  </div>;
}

export default function CustomAppearanceEditor({ onBack }) {
  const [theme, setTheme] = useState({ ...DEFAULT_CUSTOM_THEME });
  const backRef = useRef(null);
  useEffect(() => { backRef.current?.focus(); }, []);
  const update = (key, value) => setTheme(previous => ({ ...previous, [key]: value }));
  return <div className="custom-theme-editor">
    <header className="cte-editor-header">
      <button ref={backRef} type="button" className="cte-back" onClick={onBack}><CustomThemeIcon name="back" />Back</button>
      <h3>Custom Theme Editor</h3>
      <p>Create a chat experience that feels uniquely yours.</p>
    </header>
    <ThemeLivePreview theme={theme} />
    <div className="cte-controls">
      <SliderControl name="hue" label="Color Style" description="Find your color. The whole preview follows your hue." value={theme.hue} min={0} max={359} unit="°" hue onChange={value => update("hue", value)} />
      <SliderControl name="opacity" label="Background Opacity" description="Adjust the transparency of your chat workspace." value={theme.opacity} min={20} max={100} unit="%" onChange={value => update("opacity", value)} />
      <SliderControl name="radius" label="Border Radius" description="Adjust the roundness of your interface." value={theme.borderRadius} min={0} max={30} unit="px" onChange={value => update("borderRadius", value)} />
      <fieldset className="cte-control cte-mode"><legend>Appearance Mode</legend><div>
        {[{ id: "light", label: "Light Mode", icon: "sun" }, { id: "dark", label: "Dark Mode", icon: "moon" }].map(mode => <button key={mode.id} type="button" aria-pressed={theme.mode === mode.id} onClick={() => update("mode", mode.id)}><CustomThemeIcon name={mode.icon} />{mode.label}</button>)}
      </div></fieldset>
    </div>
    <div className="cte-footer"><button type="button" className="cte-reset" onClick={() => setTheme({ ...DEFAULT_CUSTOM_THEME })}><CustomThemeIcon name="reset" />Reset customization</button></div>
    <p className="cte-privacy"><CustomThemeIcon name="lock" />Your appearance settings are personal and only visible to you.</p>
  </div>;
}
