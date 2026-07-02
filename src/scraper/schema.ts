import { z } from "zod";

export const PHASE2_ONLY_FIELDS = [
  "scrapeContacts",
  "scrapeSocialMediaProfiles",
  "maximumLeadsEnrichmentRecords",
  "leadsEnrichmentDepartments",
  "verifyLeadsEnrichmentEmails",
  "enableCompetitorAnalysis",
  "maxCompetitorsToAnalyze",
  "scrapeDirectories",
  "includeWebResults",
  "scrapeTableReservationProvider",
  "scrapeOrderOnline",
  "scrapeReviewsPersonalData",
  "scrapeImageAuthors",
  "maxQuestions",
  "allPlacesNoSearchAction",
] as const;

const customGeolocationSchema = z
  .object({
    type: z.enum(["Point", "Polygon", "MultiPolygon"]),
    coordinates: z.union([z.array(z.number()), z.array(z.array(z.array(z.number())))]),
    radiusKm: z.number().positive().optional(),
  })
  .passthrough();

const startUrlSchema = z.object({
  url: z.string().url(),
});

export const scrapeConfigSchema = z.object({
  searchStringsArray: z.array(z.string().min(1)).default([]),
  locationQuery: z.string().optional(),
  maxCrawledPlacesPerSearch: z.number().int().positive().optional(),
  language: z.string().default("en-AU"),
  categoryFilterWords: z.array(z.string()).default([]),
  searchMatching: z.enum(["all", "exact"]).default("all"),
  placeMinimumStars: z.string().optional(),
  website: z.enum(["allPlaces", "withWebsite", "withoutWebsite"]).default("allPlaces"),
  skipClosedPlaces: z.boolean().default(false),
  scrapePlaceDetailPage: z.boolean().default(true),
  scrapeTableReservationProvider: z.boolean().default(false),
  scrapeOrderOnline: z.boolean().default(false),
  includeWebResults: z.boolean().default(false),
  scrapeDirectories: z.boolean().default(false),
  maxQuestions: z.number().int().min(0).default(0),
  scrapeContacts: z.boolean().default(false),
  scrapeSocialMediaProfiles: z
    .object({
      facebooks: z.boolean().optional(),
      instagrams: z.boolean().optional(),
      youtubes: z.boolean().optional(),
      tiktoks: z.boolean().optional(),
      twitters: z.boolean().optional(),
    })
    .optional(),
  maximumLeadsEnrichmentRecords: z.number().int().min(0).default(0),
  leadsEnrichmentDepartments: z.array(z.string()).default([]),
  verifyLeadsEnrichmentEmails: z.boolean().default(false),
  maxReviews: z.number().int().min(0).default(0),
  reviewsStartDate: z.string().optional(),
  reviewsSort: z.enum(["newest", "mostRelevant", "highestRanking", "lowestRanking"]).default("newest"),
  reviewsFilterString: z.string().optional(),
  reviewsOrigin: z.enum(["all", "google"]).default("all"),
  scrapeReviewsPersonalData: z.boolean().default(false),
  maxImages: z.number().int().min(0).default(0),
  scrapeImageAuthors: z.boolean().default(false),
  enableCompetitorAnalysis: z.boolean().default(false),
  maxCompetitorsToAnalyze: z.number().int().min(0).default(0),
  countryCode: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  county: z.string().optional(),
  postalCode: z.string().optional(),
  customGeolocation: customGeolocationSchema.nullable().optional(),
  startUrls: z.array(startUrlSchema).default([]),
  placeIds: z.array(z.string()).default([]),
  allPlacesNoSearchAction: z.string().optional(),
});

export type ScrapeConfig = z.infer<typeof scrapeConfigSchema>;

export interface Phase2Violation {
  field: string;
  message: string;
}

export function detectPhase2Fields(input: Record<string, unknown>): Phase2Violation[] {
  const violations: Phase2Violation[] = [];

  for (const field of PHASE2_ONLY_FIELDS) {
    const value = input[field];
    if (value === undefined || value === null || value === false || value === "" || value === 0) {
      continue;
    }
    if (field === "scrapeSocialMediaProfiles" && typeof value === "object") {
      const profiles = value as Record<string, boolean>;
      if (!Object.values(profiles).some(Boolean)) continue;
    }
    if (field === "leadsEnrichmentDepartments" && Array.isArray(value) && value.length === 0) {
      continue;
    }
    violations.push({
      field,
      message: `Field "${field}" requires Phase 2 (browser scraper). See docs/PHASE-2-BROWSER-SCRAPER.md`,
    });
  }

  if (input.scrapeContacts === true) {
    /* already in list */
  }

  return violations;
}

export function validateScrapeConfig(input: unknown): {
  config: ScrapeConfig;
  violations: Phase2Violation[];
  warnings: string[];
} {
  const raw = typeof input === "object" && input !== null ? (input as Record<string, unknown>) : {};
  const violations = detectPhase2Fields(raw);
  const config = scrapeConfigSchema.parse(input);
  const warnings: string[] = [];

  const hasDiscovery =
    config.searchStringsArray.length > 0 ||
    config.startUrls.length > 0 ||
    config.placeIds.length > 0;

  if (!hasDiscovery) {
    warnings.push("No searchStringsArray, startUrls, or placeIds — plan may produce zero results.");
  }

  const hasLocation =
    Boolean(config.locationQuery) ||
    Boolean(config.countryCode || config.city || config.state || config.postalCode) ||
    Boolean(config.customGeolocation);

  if (config.searchStringsArray.length > 0 && !hasLocation && config.startUrls.length === 0) {
    warnings.push("Search terms without location may return broad or limited results.");
  }

  if (config.locationQuery && (config.countryCode || config.city || config.customGeolocation)) {
    warnings.push("Prefer either locationQuery OR structured/custom geolocation, not both.");
  }

  return { config, violations, warnings };
}

export function estimateApiCalls(config: ScrapeConfig, cellCount: number): number {
  const terms = Math.max(config.searchStringsArray.length, 1);
  const directIds = config.placeIds.length + config.startUrls.length;
  const searchCalls = terms * cellCount * 3; // ~3 pages max per cell
  const detailCalls = config.scrapePlaceDetailPage
    ? (config.maxCrawledPlacesPerSearch ?? 50) * terms
    : 0;
  return searchCalls + directIds + detailCalls;
}
