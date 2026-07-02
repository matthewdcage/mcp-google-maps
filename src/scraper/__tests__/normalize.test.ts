import { describe, expect, it } from "vitest";
import { normalizeFromSearch, passesFilters, parsePlaceIdFromUrl } from "../output/normalize.js";
import type { ScrapeConfig } from "../schema.js";
import type { TextSearchPlace } from "../TextSearchService.js";

const config: ScrapeConfig = {
  searchStringsArray: ["cafe"],
  language: "en-AU",
  categoryFilterWords: [],
  searchMatching: "all",
  website: "allPlaces",
  skipClosedPlaces: false,
  scrapePlaceDetailPage: true,
  scrapeTableReservationProvider: false,
  scrapeOrderOnline: false,
  includeWebResults: false,
  scrapeDirectories: false,
  maxQuestions: 0,
  scrapeContacts: false,
  maximumLeadsEnrichmentRecords: 0,
  leadsEnrichmentDepartments: [],
  verifyLeadsEnrichmentEmails: false,
  maxReviews: 0,
  reviewsSort: "newest",
  reviewsOrigin: "all",
  scrapeReviewsPersonalData: false,
  maxImages: 0,
  scrapeImageAuthors: false,
  enableCompetitorAnalysis: false,
  maxCompetitorsToAnalyze: 0,
  startUrls: [],
  placeIds: [],
  placeMinimumStars: "4",
};

const place: TextSearchPlace = {
  placeId: "ChIJtest",
  name: "Test Cafe",
  formattedAddress: "1 Main St",
  location: { lat: -27.47, lng: 153.02 },
  rating: 4.5,
  userRatingCount: 10,
  types: ["cafe", "food"],
  businessStatus: "OPERATIONAL",
};

describe("normalize", () => {
  it("maps to Apify-shaped record", () => {
    const record = normalizeFromSearch(place, "cafe", 1, config);
    expect(record.title).toBe("Test Cafe");
    expect(record.placeId).toBe("ChIJtest");
    expect(record.totalScore).toBe(4.5);
  });

  it("filters by minimum stars", () => {
    const low = { ...place, rating: 3 };
    const record = normalizeFromSearch(low, "cafe", 1, config);
    expect(passesFilters(record, config)).toBe(false);
  });

  it("parses place id from maps url", () => {
    const id = parsePlaceIdFromUrl(
      "https://www.google.com/maps/place/foo/@-27.47,153.02,17z/data=!4m6!3m5!1s0xabc:0xdef!8m2!3d-27.47!4d153.02"
    );
    expect(id).toBeTruthy();
  });
});
