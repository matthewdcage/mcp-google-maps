import { z } from "zod";
import { validateScrapeConfig } from "../../scraper/schema.js";
import { buildPlanPreview, formatPreviewMarkdown } from "../../scraper/preview.js";
import { planStore } from "../../scraper/plan-store.js";
import { getCurrentApiKey } from "../../utils/requestContext.js";

const NAME = "plan_google_maps_scrape";
const DESCRIPTION =
  "Build an Apify-aligned Google Maps scrape plan from search terms, location, and filters. Returns planId and preview for user approval before running.";

const SCHEMA = {
  searchStringsArray: z.array(z.string()).optional().describe("Search terms e.g. restaurant, cafe"),
  locationQuery: z.string().optional().describe("Free-text location e.g. Brisbane, Australia"),
  maxCrawledPlacesPerSearch: z.number().int().positive().optional().describe("Max places per search term"),
  language: z.string().optional().describe("Result language (default en-AU)"),
  categoryFilterWords: z.array(z.string()).optional().describe("Category filter words"),
  searchMatching: z.enum(["all", "exact"]).optional(),
  placeMinimumStars: z.string().optional().describe("Minimum star rating filter"),
  website: z.enum(["allPlaces", "withWebsite", "withoutWebsite"]).optional(),
  skipClosedPlaces: z.boolean().optional(),
  scrapePlaceDetailPage: z.boolean().optional(),
  maxReviews: z.number().int().min(0).optional(),
  maxImages: z.number().int().min(0).optional(),
  countryCode: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  county: z.string().optional(),
  postalCode: z.string().optional(),
  customGeolocation: z.record(z.unknown()).optional(),
  startUrls: z.array(z.object({ url: z.string() })).optional(),
  placeIds: z.array(z.string()).optional(),
  config: z.record(z.unknown()).optional().describe("Full Apify-shaped config object (merges with top-level fields)"),
};

export type PlanScrapeParams = {
  config?: Record<string, unknown>;
} & Record<string, unknown>;

async function ACTION(params: PlanScrapeParams): Promise<{ content: { type: string; text: string }[]; isError?: boolean }> {
  try {
    const merged = { ...(params.config ?? {}), ...params };
    delete merged.config;

    const { config, violations, warnings } = validateScrapeConfig(merged);

    if (violations.length > 0) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                success: false,
                error: "Phase 2 fields not supported",
                violations,
              },
              null,
              2
            ),
          },
        ],
      };
    }

    const apiKey = getCurrentApiKey();
    const { preview } = await buildPlanPreview(config, apiKey);
    const plan = planStore.create(config, merged, { ...preview, warnings: [...preview.warnings, ...warnings] });

    const payload = {
      success: true,
      planId: plan.planId,
      status: plan.status,
      config,
      preview: plan.preview,
      markdown: formatPreviewMarkdown(plan.preview!, plan.planId),
      nextStep: "Call approve_google_maps_scrape with planId to confirm, then run_google_maps_scrape.",
    };

    return { content: [{ type: "text", text: JSON.stringify(payload, null, 2) }] };
  } catch (error) {
    return {
      isError: true,
      content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }],
    };
  }
}

export const PlanScrape = { NAME, DESCRIPTION, SCHEMA, ACTION };
