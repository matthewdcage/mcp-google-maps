import { GoogleMapsTools } from "../services/toolclass.js";
import type { ScrapeConfig } from "./schema.js";

export type ResolvedArea =
  | { kind: "point"; center: { lat: number; lng: number }; radiusKm?: number; label: string }
  | { kind: "bbox"; bbox: { minLat: number; maxLat: number; minLng: number; maxLng: number }; label: string }
  | { kind: "polygon"; coordinates: [number, number][]; label: string };

export class GeolocationResolver {
  private mapsTools: GoogleMapsTools;

  constructor(apiKey?: string) {
    this.mapsTools = new GoogleMapsTools(apiKey);
  }

  async resolve(config: ScrapeConfig): Promise<ResolvedArea> {
    if (config.customGeolocation) {
      return this.resolveCustomGeo(config.customGeolocation, config);
    }

    const query = this.buildGeocodeQuery(config);
    if (!query) {
      throw new Error("No location specified. Set locationQuery, structured geo fields, or customGeolocation.");
    }

    const result = await this.mapsTools.geocode(query);
    if (!result?.location) {
      throw new Error(`Geocoding failed for: ${query}`);
    }

    return {
      kind: "point",
      center: { lat: result.location.lat, lng: result.location.lng },
      radiusKm: 8,
      label: query,
    };
  }

  private buildGeocodeQuery(config: ScrapeConfig): string | null {
    if (config.locationQuery?.trim()) {
      return config.locationQuery.trim();
    }

    const parts: string[] = [];
    if (config.postalCode) parts.push(config.postalCode);
    if (config.city) parts.push(config.city);
    if (config.county) parts.push(config.county);
    if (config.state) parts.push(config.state);
    if (config.countryCode) parts.push(config.countryCode);

    return parts.length > 0 ? parts.join(", ") : null;
  }

  private resolveCustomGeo(
    geo: NonNullable<ScrapeConfig["customGeolocation"]>,
    config: ScrapeConfig
  ): ResolvedArea {
    const label = config.locationQuery || "customGeolocation";

    if (geo.type === "Point") {
      const coords = geo.coordinates as number[];
      const lng = Number(coords[0]);
      const lat = Number(coords[1]);
      return {
        kind: "point",
        center: { lat, lng },
        radiusKm: geo.radiusKm ?? 5,
        label,
      };
    }

    if (geo.type === "Polygon") {
      const rings = geo.coordinates as number[][][];
      const ring = rings[0] ?? [];
      const coordinates = ring.map((pair) => [Number(pair[0]), Number(pair[1])] as [number, number]);
      return { kind: "polygon", coordinates, label };
    }

    if (geo.type === "MultiPolygon") {
      const polys = geo.coordinates as number[][][][];
      const ring = polys[0]?.[0] ?? [];
      const coordinates = ring.map((pair) => [Number(pair[0]), Number(pair[1])] as [number, number]);
      return { kind: "polygon", coordinates, label };
    }

    throw new Error(`Unsupported customGeolocation type: ${geo.type}`);
  }
}
