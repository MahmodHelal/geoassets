import { MarkerClusterGroup } from "leaflet.markercluster";
import { latLngBounds, Map as LeafletMap, marker, type Layer, type Marker } from "leaflet";
import type { Point } from "./assetForm.ts";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { roundPoint } from "./assetForm.ts";
import type { AssetItem } from "./data.ts";
import { labelMarker, markerIcon, pinIcon } from "./markerIcon.ts";

// PS §13 names (MAP_TILE_URL, MAP_TILE_ATTRIBUTION), read at build time (vite envPrefix).
// Leaflet 1.9: the zoom-animation end runs from a timer that is not cleared when the map is
// removed, so leaving the page during a zoom threw "_leaflet_pos" of the removed map pane.
// The handler now does nothing once the map is gone.
const leafletProto = LeafletMap.prototype as unknown as {
  _onZoomTransitionEnd: (this: { _mapPane?: HTMLElement }) => void;
};
const onZoomTransitionEnd = leafletProto._onZoomTransitionEnd;
leafletProto._onZoomTransitionEnd = function () {
  if (this._mapPane) onZoomTransitionEnd.call(this);
};

const TILE_URL = import.meta.env.MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const KINGDOM: [[number, number], [number, number]] = [
  [16.3, 34.5],
  [32.2, 55.7],
];

/**
 * Leaflet ignores a move asked for during its zoom animation, so the map stayed on the previous
 * results (B-29). The move waits for the end of that zoom. Returns the effect's clean-up.
 */
function moveWhenStill(map: LeafletMap, move: () => void): (() => void) | undefined {
  // B-55: the phone's list hides the map. Without a size nothing can be fitted, so the move waits
  // until the map is shown again (AutoResize → "resize").
  if (!map.getContainer().clientWidth) {
    let stop: (() => void) | undefined;
    const shown = () => {
      if (!map.getContainer().clientWidth) return;
      map.off("resize", shown);
      stop = moveWhenStill(map, move);
    };
    map.on("resize", shown);
    return () => {
      map.off("resize", shown);
      stop?.();
    };
  }
  if (!(map as unknown as { _animatingZoom?: boolean })._animatingZoom) {
    move();
    return undefined;
  }
  // Asked again when the zoom ends: the map can have been hidden meanwhile.
  let stop: (() => void) | undefined;
  const still = () => void (stop = moveWhenStill(map, move));
  map.once("zoomend", still);
  return () => {
    map.off("zoomend", still);
    stop?.();
  };
}

/** Keeps Leaflet's size in step with its box (the phone form sheet changes the map's height). */
function AutoResize() {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

function Markers({
  items,
  selectedId,
  onSelect,
  onReady,
}: {
  items: AssetItem[];
  selectedId?: string;
  onSelect: (id: string) => void;
  onReady?: (items: AssetItem[]) => void;
}) {
  const map = useMap();
  const { t } = useTranslation();
  const group = useRef<MarkerClusterGroup | null>(null);
  const select = useRef(onSelect);
  const ready = useRef(onReady);
  const pending = useRef<AssetItem[]>([]);
  useEffect(() => {
    select.current = onSelect;
    ready.current = onReady;
  });

  useEffect(() => {
    const g = new MarkerClusterGroup({
      chunkedLoading: true,
      showCoverageOnHover: false,
      // PS §11 "usable": every marker of the current result set is on the map.
      chunkProgress: (processed: number, total: number) => {
        if (processed === total) ready.current?.(pending.current);
      },
    });
    group.current = g;
    // markercluster 2.0 ships types written for Leaflet 2; at run time it supports 1.9 (peer range).
    const layer = g as unknown as Layer;
    map.addLayer(layer);
    return () => {
      map.removeLayer(layer);
      group.current = null;
    };
  }, [map]);

  // Rebuild markers when the result set, the selection or the language changes.
  useEffect(() => {
    const g = group.current;
    if (!g) return;
    g.clearLayers();
    let selectedMarker: Marker | undefined;
    const markers: Marker[] = items.map((a) => {
      const selected = a.id === selectedId;
      const label = t("assets.markerLabel", {
        number: a.number,
        name: a.name,
        status: t(`status.${a.status}`),
      });
      const m = marker([a.latitude, a.longitude], {
        icon: markerIcon(a.status, selected),
        keyboard: true,
        zIndexOffset: selected ? 1000 : 0,
      });
      m.on("add", () => labelMarker(m.getElement(), a.id, label, selected));
      m.on("click keypress", () => select.current(a.id));
      if (selected) selectedMarker = m;
      return m;
    });
    pending.current = items;
    if (markers.length) g.addLayers(markers);
    else ready.current?.(items);
    // A selected asset inside a cluster: open the cluster so its marker is visible.
    if (!selectedMarker) return;
    const target = selectedMarker;
    if (map.getContainer().clientWidth) g.zoomToShowLayer(target as never, () => {});
    else return moveWhenStill(map, () => g.zoomToShowLayer(target as never, () => {}));
  }, [map, items, selectedId, t]);

  // Fit to the results when the result set changes (FD F-08).
  const ids = items.map((a) => a.id).join(",");
  useEffect(() => {
    if (!items.length) return;
    const bounds = latLngBounds(items.map((a) => [a.latitude, a.longitude]));
    return moveWhenStill(map, () => map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refit only when the set of ids changes
  }, [map, ids]);

  return null;
}

export type Pick = { point: Point | null; error: boolean; onPick: (p: Point) => void };

/**
 * D-06 point-first picking (DS §7): click or tap places the point, the pin can be dragged, Enter on
 * the focused map places it at the centre, and then the arrow keys move it (the map follows).
 */
function PickLayer({ point, error, onPick }: Pick) {
  const map = useMap();
  const pick = useRef(onPick);
  const current = useRef(point);
  useEffect(() => {
    pick.current = onPick;
    current.current = point;
  });
  useMapEvents({
    click: (e) => pick.current(roundPoint(e.latlng.lat, e.latlng.lng)),
  });

  // Keyboard: listened to on the wrapper in the capture phase, before Leaflet pans the map.
  useEffect(() => {
    const container = map.getContainer();
    const wrapper = container.parentElement!;
    const step: Record<string, [number, number]> = {
      ArrowUp: [0, -20],
      ArrowDown: [0, 20],
      ArrowLeft: [-20, 0],
      ArrowRight: [20, 0],
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.target !== container || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "Enter") {
        e.preventDefault();
        const c = map.getCenter();
        pick.current(roundPoint(c.lat, c.lng));
        return;
      }
      const d = step[e.key];
      const p = current.current;
      if (!d || !p) return; // no point yet: the arrows pan the map as usual
      e.preventDefault();
      e.stopPropagation();
      const px = map.latLngToContainerPoint([p.latitude, p.longitude]);
      const next = map.containerPointToLatLng([px.x + d[0], px.y + d[1]]);
      pick.current(roundPoint(next.lat, next.lng));
      map.panTo(next, { animate: false });
    };
    wrapper.addEventListener("keydown", onKey, true);
    return () => wrapper.removeEventListener("keydown", onKey, true);
  }, [map]);

  // While picking, existing markers leave the Tab order: the keyboard path is map → controls →
  // form (selecting assets is off while the form is open).
  useEffect(() => {
    const container = map.getContainer();
    const icons = () =>
      container.querySelectorAll<HTMLElement>(".leaflet-marker-icon:not(.ga-pin)");
    const hide = () => icons().forEach((el) => el.setAttribute("tabindex", "-1"));
    hide();
    map.on("layeradd zoomend moveend", hide);
    return () => {
      map.off("layeradd zoomend moveend", hide);
      icons().forEach((el) => el.setAttribute("tabindex", "0"));
    };
  }, [map]);

  // A point placed outside the view (device location, F-14) is brought into view.
  const lat = point?.latitude;
  const lon = point?.longitude;
  useEffect(() => {
    if (lat === undefined || lon === undefined) return;
    return moveWhenStill(map, () => {
      if (!map.getBounds().pad(-0.1).contains([lat, lon])) {
        map.setView([lat, lon], Math.max(map.getZoom(), 16), { animate: false });
      }
    });
  }, [map, lat, lon]);

  const pin = useRef<Marker | null>(null);
  useEffect(() => {
    if (!point) return;
    const m = marker([point.latitude, point.longitude], {
      icon: pinIcon(error),
      draggable: true,
      keyboard: false,
      zIndexOffset: 2000,
    });
    m.on("dragend", () => {
      const ll = m.getLatLng();
      pick.current(roundPoint(ll.lat, ll.lng));
    });
    m.addTo(map);
    pin.current = m;
    return () => {
      m.remove();
      pin.current = null;
    };
  }, [map, point, error]);
  return null;
}

/** D-03 map (ADR-007): Leaflet + markercluster, OSM tiles, never mirrored (dir="ltr" container). */
export function AssetMap({
  pick,
  ...props
}: {
  items: AssetItem[];
  selectedId?: string;
  onSelect: (id: string) => void;
  onReady?: (items: AssetItem[]) => void;
  pick?: Pick;
}) {
  const { t } = useTranslation();
  return (
    <div
      dir="ltr"
      style={{ blockSize: "100%", inlineSize: "100%" }}
      role="region"
      aria-label={t("assets.mapLabel")}
      data-picking={pick ? "true" : undefined}
    >
      <MapContainer
        bounds={KINGDOM}
        style={{ blockSize: "100%", inlineSize: "100%" }}
        attributionControl
      >
        <TileLayer
          url={TILE_URL}
          attribution={import.meta.env.MAP_TILE_ATTRIBUTION || t("assets.attribution")}
        />
        <AutoResize />
        <Markers {...props} />
        {pick && <PickLayer {...pick} />}
      </MapContainer>
    </div>
  );
}
