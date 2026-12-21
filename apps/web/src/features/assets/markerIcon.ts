import type { AssetStatus } from "@geoassets/shared";
import { divIcon, type DivIcon } from "leaflet";

const SVG_NS = "http://www.w3.org/2000/svg";
const fill: Record<AssetStatus, string> = {
  good: "#1f7a3e",
  needs_maintenance: "#a35a00",
  out_of_service: "#b3261e",
};

/**
 * ADR-007: the marker is a DOM element built here; asset data goes only through setAttribute and
 * never into an HTML string, because Leaflet does not escape HTML strings.
 */
export function markerIcon(status: AssetStatus, selected: boolean): DivIcon {
  const size = selected ? 26 : 18;
  const c = size / 2;
  const h = size / 2 - 1.5;
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
  svg.setAttribute("aria-hidden", "true");
  const shape = document.createElementNS(
    SVG_NS,
    status === "good" ? "circle" : status === "needs_maintenance" ? "path" : "rect",
  );
  if (status === "good") {
    shape.setAttribute("cx", String(c));
    shape.setAttribute("cy", String(c));
    shape.setAttribute("r", String(h));
  } else if (status === "needs_maintenance") {
    shape.setAttribute("d", `M${c} ${c - h}L${c + h} ${c + h * 0.8}L${c - h} ${c + h * 0.8}Z`);
  } else {
    shape.setAttribute("x", String(c - h * 0.85));
    shape.setAttribute("y", String(c - h * 0.85));
    shape.setAttribute("width", String(h * 1.7));
    shape.setAttribute("height", String(h * 1.7));
  }
  shape.setAttribute("fill", fill[status]);
  shape.setAttribute("stroke", selected ? "#0f6b74" : "#ffffff");
  shape.setAttribute("stroke-width", selected ? "3" : "1.5");
  svg.appendChild(shape);
  return divIcon({ html: svg, className: "ga-marker", iconSize: [size, size], iconAnchor: [c, c] });
}

/** Marker element attributes (set after Leaflet creates the element). */
export function labelMarker(
  el: HTMLElement | undefined,
  id: string,
  label: string,
  selected: boolean,
) {
  if (!el) return;
  el.setAttribute("aria-label", label);
  el.setAttribute("title", label);
  el.setAttribute("data-asset-id", id);
  el.setAttribute("data-selected", String(selected));
  el.setAttribute("role", "button");
}

/** D-06 pin for the point being placed: a teardrop whose tip is the point (built as DOM, ADR-007). */
export function pinIcon(error: boolean): DivIcon {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("width", "30");
  svg.setAttribute("height", "40");
  svg.setAttribute("viewBox", "0 0 30 40");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", "M15 39C15 39 2 24 2 14a13 13 0 0 1 26 0c0 10-13 25-13 25Z");
  path.setAttribute("fill", error ? "#b3261e" : "#0f6b74");
  path.setAttribute("stroke", "#ffffff");
  path.setAttribute("stroke-width", "2");
  const dot = document.createElementNS(SVG_NS, "circle");
  dot.setAttribute("cx", "15");
  dot.setAttribute("cy", "14");
  dot.setAttribute("r", "5");
  dot.setAttribute("fill", "#ffffff");
  svg.append(path, dot);
  return divIcon({ html: svg, className: "ga-pin", iconSize: [30, 40], iconAnchor: [15, 39] });
}
