import { PlacesClient } from "@googlemaps/places";
import type { ScrapeConfig } from "./schema.js";
import type { SearchCell } from "./SearchGrid.js";
import { SEARCH_PAGE_SIZE } from "./constants.js";

const SEARCH_FIELD_MASK = [
  "places.id",
  "places.name",
  "places.displayName",
  "places.formattedAddress",
  "places.location",
  "places.rating",
  "places.userRatingCount",
  "places.types",
  "places.businessStatus",
  "places.websiteUri",
  "places.googleMapsUri",
  "nextPageToken",
].join(",");

export interface TextSearchPlace {
  placeId: string;
  name: string;
  formattedAddress: string;
  location: { lat: number; lng: number };
  rating?: number;
  userRatingCount?: number;
  types?: string[];
  businessStatus?: string;
  websiteUri?: string;
  googleMapsUri?: string;
}

export class TextSearchService {
  private client: PlacesClient;
  private language: string;

  constructor(apiKey?: string, language = "en-AU") {
    this.client = new PlacesClient({
      apiKey: apiKey || process.env.GOOGLE_MAPS_API_KEY || "",
    });
    this.language = language;

    if (!apiKey && !process.env.GOOGLE_MAPS_API_KEY) {
      throw new Error("Google Maps API Key is required");
    }
  }

  async searchInCell(
    searchTerm: string,
    cell: SearchCell,
    config: ScrapeConfig,
    maxResults: number
  ): Promise<TextSearchPlace[]> {
    const results: TextSearchPlace[] = [];
    let pageToken: string | undefined;

    const minRating = config.placeMinimumStars
      ? parseFloat(config.placeMinimumStars)
      : undefined;

    while (results.length < maxResults) {
      const body: Record<string, unknown> = {
        textQuery: searchTerm,
        pageSize: Math.min(SEARCH_PAGE_SIZE, maxResults - results.length),
        languageCode: config.language || this.language,
        locationBias: {
          circle: {
            center: {
              latitude: cell.center.lat,
              longitude: cell.center.lng,
            },
            radius: cell.radiusM,
          },
        },
      };

      if (pageToken) {
        body.pageToken = pageToken;
      }

      if (minRating && !Number.isNaN(minRating)) {
        body.minRating = minRating;
      }

      if (config.skipClosedPlaces) {
        body.includedType = undefined;
      }

      const [response] = await this.client.searchText(
        body as Parameters<PlacesClient["searchText"]>[0],
        {
          otherArgs: {
            headers: {
              "X-Goog-FieldMask": SEARCH_FIELD_MASK,
            },
          },
        }
      );

      const places = (response.places ?? []).map((p) => this.mapPlace(p));
      results.push(...places);

      pageToken = response.nextPageToken ?? undefined;
      if (!pageToken || places.length === 0) {
        break;
      }
    }

    return results.slice(0, maxResults);
  }

  private mapPlace(place: Record<string, unknown>): TextSearchPlace {
    const resourceName = String(place.name ?? "");
    let placeId = String(place.id ?? "");
    if (!placeId && resourceName.startsWith("places/")) {
      placeId = resourceName.slice("places/".length);
    }

    const displayName = place.displayName as { text?: string } | undefined;

    return {
      placeId,
      name: displayName?.text ?? placeId,
      formattedAddress: String(place.formattedAddress ?? ""),
      location: {
        lat: (place.location as { latitude?: number })?.latitude ?? 0,
        lng: (place.location as { longitude?: number })?.longitude ?? 0,
      },
      rating: place.rating as number | undefined,
      userRatingCount: place.userRatingCount as number | undefined,
      types: place.types as string[] | undefined,
      businessStatus: place.businessStatus as string | undefined,
      websiteUri: place.websiteUri as string | undefined,
      googleMapsUri: place.googleMapsUri as string | undefined,
    };
  }
}
