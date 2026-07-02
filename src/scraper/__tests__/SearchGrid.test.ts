import { describe, expect, it } from "vitest";
import { buildSearchGrid } from "../SearchGrid.js";
import type { ScrapeConfig } from "../schema.js";

const baseConfig: ScrapeConfig = {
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
};

describe("buildSearchGrid", () => {
  it("creates cells for point area", () => {
    const cells = buildSearchGrid(
      {
        kind: "point",
        center: { lat: -27.47, lng: 153.02 },
        radiusKm: 3,
        label: "Brisbane",
      },
      baseConfig
    );
    expect(cells.length).toBeGreaterThan(0);
    expect(cells[0].center.lat).toBeCloseTo(-27.47, 0);
  });

  it("uses lon lat from polygon bbox", () => {
    const cells = buildSearchGrid(
      {
        kind: "polygon",
        coordinates: [
          [153.0, -27.5],
          [153.1, -27.5],
          [153.1, -27.4],
          [153.0, -27.4],
        ],
        label: "box",
      },
      baseConfig
    );
    expect(cells.length).toBeGreaterThan(0);
  });
});
