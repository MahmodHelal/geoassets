import geodesic from "geographiclib-geodesic";

/**
 * T-10 GIS test oracle (TECH_SPEC §11): expected positions and distances come from
 * GeographicLib on the WGS84 ellipsoid, never from the application or PostGIS.
 * Used only in tests.
 */
const { Geodesic } = geodesic as unknown as typeof import("geographiclib-geodesic");
const WGS84 = Geodesic.WGS84;

/** The point reached from (lat, lon) along `bearing` degrees (from north, clockwise) after `metres`. */
export function pointAtDistance(lat: number, lon: number, bearing: number, metres: number) {
  const r = WGS84.Direct(lat, lon, bearing, metres);
  return { lat: r.lat2!, lon: r.lon2! };
}

/** Geodesic distance in metres between two points (inverse problem). */
export function distanceBetween(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  return WGS84.Inverse(a.lat, a.lon, b.lat, b.lon).s12!;
}
