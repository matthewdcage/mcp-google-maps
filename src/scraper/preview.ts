import type { ScrapeConfig } from "./schema.js";
import { estimateApiCalls, validateScrapeConfig } from "./schema.js";
import { GeolocationResolver } from "./GeolocationResolver.js";
import { buildSearchGrid } from "./SearchGrid.js";
import type { PlanPreview } from "./plan-store.js";

export async function buildPlanPreview(
  config: ScrapeConfig,
  apiKey?: string
): Promise<{ preview: PlanPreview; violations: ReturnType<typeof validateScrapeConfig>["violations"]; warnings: string[] }> {
  const { violations, warnings } = validateScrapeConfig(config);

  let locationLabel = config.locationQuery ?? "unspecified";
  let estimatedCells = 1;

  if (config.searchStringsArray.length > 0) {
    const hasKey = Boolean(apiKey || process.env.GOOGLE_MAPS_API_KEY);
    if (hasKey) {
      try {
        const resolver = new GeolocationResolver(apiKey);
        const area = await resolver.resolve(config);
        locationLabel = area.label;
        estimatedCells = buildSearchGrid(area, config).length;
      } catch (err) {
        warnings.push(err instanceof Error ? err.message : String(err));
        estimatedCells = 0;
      }
    } else {
      warnings.push("GOOGLE_MAPS_API_KEY not set — cell estimate uses placeholder (4).");
      estimatedCells = config.locationQuery || config.customGeolocation ? 4 : 0;
    }
  }

  const preview: PlanPreview = {
    locationLabel,
    searchTerms: config.searchStringsArray,
    estimatedCells,
    estimatedApiCalls: estimateApiCalls(config, estimatedCells),
    maxPlacesPerSearch: config.maxCrawledPlacesPerSearch ?? 50,
    warnings,
  };

  return { preview, violations, warnings };
}

export function formatPreviewMarkdown(preview: PlanPreview, planId: string): string {
  return [
    `# Scrape plan ${planId}`,
    "",
    `- **Location:** ${preview.locationLabel}`,
    `- **Search terms:** ${preview.searchTerms.join(", ") || "(direct IDs/URLs only)"}`,
    `- **Max places per search:** ${preview.maxPlacesPerSearch}`,
    `- **Estimated grid cells:** ${preview.estimatedCells}`,
    `- **Estimated API calls:** ${preview.estimatedApiCalls}`,
    "",
    preview.warnings.length ? `**Warnings:**\n${preview.warnings.map((w) => `- ${w}`).join("\n")}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}
