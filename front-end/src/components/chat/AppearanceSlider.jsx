export default function AppearanceSlider({ name, label, description, value, min, max, unit, onChange, hue = false, swatchBackground, idPrefix = "custom" }) {
  const id = `${idPrefix}-${name}`;
  return <div className="cte-control">
    <div className="cte-control-heading"><label htmlFor={id}>{label}</label><output htmlFor={id}>{value}{unit}</output></div>
    <p id={`${id}-help`}>{description}</p>
    <div className="cte-slider-row">
      <input id={id} type="range" min={min} max={max} step="1" value={value} onChange={event => onChange(Number(event.target.value))} aria-describedby={`${id}-help`} aria-valuetext={`${value}${unit}`} className={hue ? "cte-hue-slider" : ""} />
      {hue && <span className="cte-swatch" style={{ background: swatchBackground }} aria-hidden="true" />}
    </div>
    <div className="cte-range-labels" aria-hidden="true"><span>{min}{unit}</span><span>{max}{unit}</span></div>
  </div>;
}

