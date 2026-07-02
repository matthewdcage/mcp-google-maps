import type { ScrapeConfig } from "../schema.js";
import type { TextSearchPlace } from "../TextSearchService.js";

export interface ApifyPlaceRecord {
  searchString: string;
  rank: number | null;
  title: string;
  subTitle: string | null;
  categoryName: string | null;
  categories: string[];
  address: string;
  street: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  countryCode: string | null;
  location: { lat: number; lng: number };
  phone: string | null;
  phoneUnformatted: string | null;
  website: string | null;
  placeId: string;
  totalScore: number | null;
  reviewsCount: number | null;
  price: string | null;
  permanentlyClosed: boolean;
  temporarilyClosed: boolean;
  url: string | null;
  openingHours: Array<{ day: string; hours: string }> | null;
  scrapedAt: string;
  isAdvertisement: boolean;
}

export interface ApifyReviewRecord {
  placeId: string;
  rating: number;
  text: string;
  publishedAt: string | null;
  authorName: string | null;
}

const PRICE_LEVEL_LABELS: Record<number, string> = {
  0: "Free",
  1: "$",
  2: "$$",
  3: "$$$",
  4: "$$$$",
};

export function normalizeFromSearch(
  place: TextSearchPlace,
  searchString: string,
  rank: number,
  config: ScrapeConfig
): ApifyPlaceRecord {
  const closed = place.businessStatus === "CLOSED_PERMANENTLY";
  const tempClosed = place.businessStatus === "CLOSED_TEMPORARILY";

  return {
    searchString,
    rank,
    title: place.name,
    subTitle: null,
    categoryName: place.types?.[0] ?? null,
    categories: place.types ?? [],
    address: place.formattedAddress,
    street: null,
    city: null,
    state: null,
    postalCode: null,
    countryCode: config.countryCode ?? null,
    location: place.location,
    phone: null,
    phoneUnformatted: null,
    website: place.websiteUri ?? null,
    placeId: place.placeId,
    totalScore: place.rating ?? null,
    reviewsCount: place.userRatingCount ?? null,
    price: null,
    permanentlyClosed: closed,
    temporarilyClosed: tempClosed,
    url: place.googleMapsUri ?? null,
    openingHours: null,
    scrapedAt: new Date().toISOString(),
    isAdvertisement: false,
  };
}

export function mergeDetailIntoPlace(
  base: ApifyPlaceRecord,
  details: {
    formatted_phone_number?: string;
    website?: string;
    opening_hours?: { weekday_text?: string[] };
    price_level?: number;
    reviews?: Array<{ rating: number; text: string; time: number; author_name: string }>;
  }
): ApifyPlaceRecord {
  const hours =
    details.opening_hours?.weekday_text?.map((line) => {
      const colon = line.indexOf(":");
      if (colon === -1) return { day: line, hours: "" };
      return { day: line.slice(0, colon).trim(), hours: line.slice(colon + 1).trim() };
    }) ?? base.openingHours;

  return {
    ...base,
    phone: details.formatted_phone_number ?? base.phone,
    phoneUnformatted: details.formatted_phone_number ?? base.phoneUnformatted,
    website: details.website ?? base.website,
    openingHours: hours,
    price:
      details.price_level !== undefined
        ? PRICE_LEVEL_LABELS[details.price_level] ?? String(details.price_level)
        : base.price,
  };
}

export function extractReviews(
  placeId: string,
  reviews: Array<{ rating: number; text: string; time: number; author_name: string }>,
  maxReviews: number
): ApifyReviewRecord[] {
  return reviews.slice(0, maxReviews).map((r) => ({
    placeId,
    rating: r.rating,
    text: r.text,
    publishedAt: r.time ? new Date(r.time * 1000).toISOString() : null,
    authorName: r.author_name || null,
  }));
}

export function passesFilters(record: ApifyPlaceRecord, config: ScrapeConfig): boolean {
  if (config.skipClosedPlaces && (record.permanentlyClosed || record.temporarilyClosed)) {
    return false;
  }

  if (config.placeMinimumStars) {
    const min = parseFloat(config.placeMinimumStars);
    if (!Number.isNaN(min)) {
      if (record.totalScore === null || record.totalScore < min) return false;
      if (record.reviewsCount === null || record.reviewsCount === 0) return false;
    }
  }

  if (config.website === "withWebsite" && !record.website) return false;
  if (config.website === "withoutWebsite" && record.website) return false;

  if (config.categoryFilterWords.length > 0) {
    const cats = record.categories.map((c) => c.toLowerCase());
    const words = config.categoryFilterWords.map((w) => w.toLowerCase());
    const match = words.some((w) => cats.some((c) => c.includes(w)));
    if (!match) return false;
  }

  if (config.searchMatching === "exact" && config.searchStringsArray.length > 0) {
    const title = record.title.toLowerCase();
    const ok = config.searchStringsArray.some((term) => title === term.toLowerCase());
    if (!ok) return false;
  }

  return true;
}

export function parsePlaceIdFromUrl(url: string): string | null {
  const placeIdMatch = url.match(/place_id[=:]([A-Za-z0-9_-]+)/);
  if (placeIdMatch) return placeIdMatch[1];

  const cidMatch = url.match(/!1s(0x[a-f0-9]+:0x[a-f0-9]+)/i);
  if (cidMatch) return cidMatch[1];

  const chijMatch = url.match(/(ChIJ[A-Za-z0-9_-]+)/);
  if (chijMatch) return chijMatch[1];

  return null;
}
