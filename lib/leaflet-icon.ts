import L from "leaflet";
import { CATEGORIES } from "./aqi";

const NO_DATA_COLOR = "#E4E8EE";
// Good/Satisfactory/Moderate/Poor are light enough for dark ink text; Very Poor/Severe
// are dark/saturated enough that white text reads better (checked against WCAG contrast).
const WHITE_TEXT_FROM_INDEX = 4;

/** A small pill-shaped marker (AQI number + area name), anchored at its bottom-centre
 * like a pin. Never uses Leaflet's default icon images, which break under bundlers. */
export function pillDivIcon(options: {
  name: string;
  aqiLabel: string;
  categoryIndex: number | null;
  selected?: boolean;
}): L.DivIcon {
  const { name, aqiLabel, categoryIndex, selected } = options;
  const color = categoryIndex != null ? CATEGORIES[categoryIndex].color : NO_DATA_COLOR;
  const textColor = categoryIndex != null && categoryIndex >= WHITE_TEXT_FROM_INDEX ? "#FFFFFF" : "#14181F";
  return L.divIcon({
    className: "",
    html: `<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer">
      <div style="background:${color};border:2px solid ${selected ? "#14181F" : "#fff"};border-radius:999px;padding:4px 12px;font:700 13px 'IBM Plex Mono',ui-monospace,monospace;color:${textColor};box-shadow:0 4px 12px rgba(20,24,31,.32);white-space:nowrap">${aqiLabel}</div>
      <div style="font:600 11px 'Plus Jakarta Sans',system-ui,sans-serif;color:#2A303A;background:rgba(255,255,255,.88);padding:1px 6px;border-radius:5px;white-space:nowrap">${name}</div>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}
