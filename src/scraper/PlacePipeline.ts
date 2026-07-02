import { NewPlacesService } from "../services/NewPlacesService.js";
import type { ScrapeConfig } from "./schema.js";
import { GeolocationResolver } from "./GeolocationResolver.js";
import { buildSearchGrid } from "./SearchGrid.js";
import { TextSearchService } from "./TextSearchService.js";
import { RunWriter, makeRunId, defaultRunSlug, type RunManifest } from "./RunWriter.js";
import {
  extractReviews,
  mergeDetailIntoPlace,
  normalizeFromSearch,
  parsePlaceIdFromUrl,
  passesFilters,
  type ApifyPlaceRecord,
} from "./output/normalize.js";
import { API_MAX_REVIEWS_PER_PLACE } from "./constants.js";

export interface ExecuteOptions {
  apiKey?: string;
  runId?: string;
  dryRun?: boolean;
  requestedConfig?: unknown;
}

export interface ExecuteResult {
  manifest: RunManifest;
  runDir: string;
}

export async function executeScrapePlan(
  config: ScrapeConfig,
  options: ExecuteOptions = {}
): Promise<ExecuteResult> {
  const runId = options.runId ?? makeRunId(defaultRunSlug(config));
  const writer = new RunWriter(runId, config, options.requestedConfig);

  if (options.dryRun) {
    let cellCount = 1;
    if (config.searchStringsArray.length > 0) {
      if (options.apiKey || process.env.GOOGLE_MAPS_API_KEY) {
        try {
          const resolver = new GeolocationResolver(options.apiKey);
          const area = await resolver.resolve(config);
          cellCount = buildSearchGrid(area, config).length;
        } catch {
          cellCount = 0;
        }
      } else if (config.locationQuery || config.customGeolocation) {
        cellCount = 4; // ponytail: estimate when geocode skipped (no API key)
      }
    }
    writer.setStats({
      search_terms: config.searchStringsArray.length || 1,
      cells: cellCount,
    });
    const manifest = writer.finalize("dry_run");
    return { manifest, runDir: writer.runDir };
  }

  const seen = new Set<string>();
  const textSearch = new TextSearchService(options.apiKey, config.language);
  const detailsService = new NewPlacesService(options.apiKey);
  const resolver = new GeolocationResolver(options.apiKey);

  const maxPerSearch = config.maxCrawledPlacesPerSearch ?? 50;
  const maxReviews = Math.min(config.maxReviews, API_MAX_REVIEWS_PER_PLACE);

  // Direct place IDs
  for (const placeId of config.placeIds) {
    await ingestPlaceId(
      placeId,
      `place_id:${placeId}`,
      null,
      config,
      seen,
      writer,
      detailsService,
      maxReviews
    );
  }

  // Direct URLs
  for (const { url } of config.startUrls) {
    const placeId = parsePlaceIdFromUrl(url);
    if (!placeId) {
      writer.appendError({ url, error: "Could not parse place ID from URL" });
      continue;
    }
    await ingestPlaceId(
      placeId,
      `Direct URL: ${url}`,
      null,
      config,
      seen,
      writer,
      detailsService,
      maxReviews
    );
  }

  // Search terms + grid
  if (config.searchStringsArray.length > 0) {
    const area = await resolver.resolve(config);
    const cells = buildSearchGrid(area, config);
    writer.setStats({ search_terms: config.searchStringsArray.length, cells: cells.length });

    for (const searchTerm of config.searchStringsArray) {
      let countForTerm = 0;

      for (const cell of cells) {
        if (countForTerm >= maxPerSearch) break;

        try {
          writer.incrementApiCalls();
          const batch = await textSearch.searchInCell(
            searchTerm,
            cell,
            config,
            maxPerSearch - countForTerm
          );

          for (let i = 0; i < batch.length; i++) {
            const place = batch[i];
            if (seen.has(place.placeId)) continue;
            seen.add(place.placeId);

            let record = normalizeFromSearch(place, searchTerm, i + 1, config);

            if (config.scrapePlaceDetailPage) {
              writer.incrementApiCalls();
              try {
                const details = await detailsService.getPlaceDetails(place.placeId);
                record = mergeDetailIntoPlace(record, details);
                if (maxReviews > 0 && details.reviews?.length) {
                  for (const rev of extractReviews(place.placeId, details.reviews, maxReviews)) {
                    writer.appendReview(rev);
                  }
                }
              } catch (err) {
                writer.appendError({
                  placeId: place.placeId,
                  error: err instanceof Error ? err.message : String(err),
                });
              }
            }

            if (!passesFilters(record, config)) continue;

            writer.appendPlace(record);
            countForTerm += 1;
            if (countForTerm >= maxPerSearch) break;
          }
        } catch (err) {
          writer.appendError({
            searchTerm,
            cell: cell.id,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }
    }
  }

  const manifest = writer.finalize("completed");
  return { manifest, runDir: writer.runDir };
}

async function ingestPlaceId(
  placeId: string,
  searchString: string,
  rank: number | null,
  config: ScrapeConfig,
  seen: Set<string>,
  writer: RunWriter,
  detailsService: NewPlacesService,
  maxReviews: number
): Promise<void> {
  if (seen.has(placeId)) return;
  seen.add(placeId);

  writer.incrementApiCalls();
  try {
    const details = await detailsService.getPlaceDetails(placeId);
    let record: ApifyPlaceRecord = {
      searchString,
      rank,
      title: details.name,
      subTitle: null,
      categoryName: null,
      categories: [],
      address: details.formatted_address,
      street: null,
      city: null,
      state: null,
      postalCode: null,
      countryCode: config.countryCode ?? null,
      location: details.geometry.location,
      phone: details.formatted_phone_number ?? null,
      phoneUnformatted: details.formatted_phone_number ?? null,
      website: details.website ?? null,
      placeId: details.place_id,
      totalScore: details.rating ?? null,
      reviewsCount: details.user_ratings_total ?? null,
      price: null,
      permanentlyClosed: false,
      temporarilyClosed: false,
      url: null,
      openingHours: null,
      scrapedAt: new Date().toISOString(),
      isAdvertisement: false,
    };
    record = mergeDetailIntoPlace(record, details);

    if (maxReviews > 0 && details.reviews?.length) {
      for (const rev of extractReviews(placeId, details.reviews, maxReviews)) {
        writer.appendReview(rev);
      }
    }

    if (passesFilters(record, config)) {
      writer.appendPlace(record);
    }
  } catch (err) {
    writer.appendError({
      placeId,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
