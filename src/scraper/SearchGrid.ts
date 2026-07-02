import type { ScrapeConfig } from "./schema.js";
import type { ResolvedArea } from "./GeolocationResolver.js";
import { DEFAULT_CELL_RADIUS_M } from "./constants.js";

export interface SearchCell {
  id: string;
  center: { lat: number; lng: number };
  radiusM: number;
}

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = degToRad(b.lat - a.lat);
  const dLng = degToRad(b.lng - a.lng);
  const lat1 = degToRad(a.lat);
  const lat2 = degToRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function bboxFromCenterRadius(
  center: { lat: number; lng: number },
  radiusKm: number
): { minLat: number; maxLat: number; minLng: number; maxLng: number } {
  const latDelta = radiusKm / 111;
  const lngDelta = radiusKm / (111 * Math.cos(degToRad(center.lat)) || 1);
  return {
    minLat: center.lat - latDelta,
    maxLat: center.lat + latDelta,
    minLng: center.lng - lngDelta,
    maxLng: center.lng + lngDelta,
  };
}

function gridCellsForBbox(
  bbox: { minLat: number; maxLat: number; minLng: number; maxLng: number },
  radiusM: number
): SearchCell[] {
  const radiusKm = radiusM / 1000;
  const latStep = (radiusKm * 1.5) / 111;
  const cells: SearchCell[] = [];
  let idx = 0;

  for (let lat = bbox.minLat; lat <= bbox.maxLat; lat += latStep) {
    const lngStep = (radiusKm * 1.5) / (111 * Math.cos(degToRad(lat)) || 1);
    for (let lng = bbox.minLng; lng <= bbox.maxLng; lng += lngStep) {
      cells.push({
        id: `cell-${idx++}`,
        center: { lat, lng },
        radiusM,
      });
    }
  }

  return cells.length > 0 ? cells : [{ id: "cell-0", center: { lat: (bbox.minLat + bbox.maxLat) / 2, lng: (bbox.minLng + bbox.maxLng) / 2 }, radiusM }];
}

export function buildSearchGrid(area: ResolvedArea, _config: ScrapeConfig): SearchCell[] {
  const radiusM = DEFAULT_CELL_RADIUS_M;

  if (area.kind === "point") {
    const radiusKm = area.radiusKm ?? 5;
    const bbox = bboxFromCenterRadius(area.center, radiusKm);
    return gridCellsForBbox(bbox, radiusM);
  }

  if (area.kind === "bbox") {
    return gridCellsForBbox(area.bbox, radiusM);
  }

  // polygon: use bbox of vertices
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const [lng, lat] of area.coordinates) {
    minLat = Math.min(minLat, lat);
    maxLat = Math.max(maxLat, lat);
    minLng = Math.min(minLng, lng);
    maxLng = Math.max(maxLng, lng);
  }
  return gridCellsForBbox({ minLat, maxLat, minLng, maxLng }, radiusM);
}

export { haversineKm };
