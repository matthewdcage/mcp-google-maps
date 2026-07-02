import fs from "node:fs";
import path from "node:path";
import type { ScrapeConfig } from "./schema.js";
import type { ApifyPlaceRecord, ApifyReviewRecord } from "./output/normalize.js";
import {
  PACKAGE_VERSION,
  RUNS_DIR,
  RUNS_INDEX_PATH,
  SCHEMA_VERSION,
  SCRAPE_ENGINE,
  SCRAPE_PHASE,
} from "./constants.js";

export interface RunManifest {
  schema_version: number;
  run_id: string;
  phase: number;
  engine: string;
  package_version: string;
  created_at: string;
  completed_at: string | null;
  status: "running" | "completed" | "failed" | "dry_run";
  settings: ScrapeConfig;
  stats: {
    search_terms: number;
    cells: number;
    places_unique: number;
    reviews_written: number;
    api_calls: number;
    errors: number;
  };
  outputs: Record<string, string>;
}

export interface RunIndexEntry {
  run_id: string;
  slug: string;
  created_at: string;
  status: string;
  place_count: number;
  run_dir: string;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

export function makeRunId(slug: string): string {
  const now = new Date();
  const iso = now.toISOString().replace(/[:.]/g, "-").slice(0, 19);
  return `run-${iso}-${slugify(slug) || "scrape"}`;
}

export class RunWriter {
  readonly runId: string;
  readonly runDir: string;
  private placesPath: string;
  private reviewsPath: string;
  private errorsPath: string;
  private stats = {
    search_terms: 0,
    cells: 0,
    places_unique: 0,
    reviews_written: 0,
    api_calls: 0,
    errors: 0,
  };

  constructor(
    runId: string,
    private config: ScrapeConfig,
    private requestedConfig?: unknown
  ) {
    this.runId = runId;
    this.runDir = path.join(RUNS_DIR, runId);
    fs.mkdirSync(this.runDir, { recursive: true });
    this.placesPath = path.join(this.runDir, "places.jsonl");
    this.reviewsPath = path.join(this.runDir, "reviews.jsonl");
    this.errorsPath = path.join(this.runDir, "errors.jsonl");

    fs.writeFileSync(path.join(this.runDir, "config.applied.json"), JSON.stringify(config, null, 2));
    if (requestedConfig !== undefined) {
      fs.writeFileSync(
        path.join(this.runDir, "config.requested.json"),
        JSON.stringify(requestedConfig, null, 2)
      );
    }
  }

  setStats(partial: Partial<RunManifest["stats"]>): void {
    Object.assign(this.stats, partial);
  }

  appendPlace(record: ApifyPlaceRecord): void {
    fs.appendFileSync(this.placesPath, `${JSON.stringify(record)}\n`);
    this.stats.places_unique += 1;
  }

  appendReview(record: ApifyReviewRecord): void {
    fs.appendFileSync(this.reviewsPath, `${JSON.stringify(record)}\n`);
    this.stats.reviews_written += 1;
  }

  appendError(error: Record<string, unknown>): void {
    fs.appendFileSync(this.errorsPath, `${JSON.stringify(error)}\n`);
    this.stats.errors += 1;
  }

  incrementApiCalls(n = 1): void {
    this.stats.api_calls += n;
  }

  writeCsv(): string {
    const csvPath = path.join(this.runDir, "places.csv");
    if (!fs.existsSync(this.placesPath)) {
      fs.writeFileSync(csvPath, "");
      return csvPath;
    }

    const lines = fs.readFileSync(this.placesPath, "utf8").trim().split("\n").filter(Boolean);
    if (lines.length === 0) {
      fs.writeFileSync(csvPath, "");
      return csvPath;
    }

    const records = lines.map((l) => JSON.parse(l) as ApifyPlaceRecord);
    const headers = [
      "placeId",
      "title",
      "categoryName",
      "address",
      "city",
      "state",
      "postalCode",
      "countryCode",
      "lat",
      "lng",
      "phone",
      "website",
      "totalScore",
      "reviewsCount",
      "searchString",
      "scrapedAt",
    ];

    const rows = records.map((r) =>
      [
        r.placeId,
        r.title,
        r.categoryName ?? "",
        r.address,
        r.city ?? "",
        r.state ?? "",
        r.postalCode ?? "",
        r.countryCode ?? "",
        r.location.lat,
        r.location.lng,
        r.phone ?? "",
        r.website ?? "",
        r.totalScore ?? "",
        r.reviewsCount ?? "",
        r.searchString,
        r.scrapedAt,
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    );

    fs.writeFileSync(csvPath, [headers.join(","), ...rows].join("\n"));
    return csvPath;
  }

  finalize(status: RunManifest["status"]): RunManifest {
    const csvPath = this.writeCsv();
    const summaryPath = path.join(this.runDir, "summary.md");
    fs.writeFileSync(
      summaryPath,
      [
        `# Scrape run ${this.runId}`,
        "",
        `- **Status:** ${status}`,
        `- **Places:** ${this.stats.places_unique}`,
        `- **Reviews:** ${this.stats.reviews_written}`,
        `- **API calls:** ${this.stats.api_calls}`,
        `- **Errors:** ${this.stats.errors}`,
        `- **Engine:** ${SCRAPE_ENGINE}`,
        "",
      ].join("\n")
    );

    const manifest: RunManifest = {
      schema_version: SCHEMA_VERSION,
      run_id: this.runId,
      phase: SCRAPE_PHASE,
      engine: SCRAPE_ENGINE,
      package_version: PACKAGE_VERSION,
      created_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
      status,
      settings: this.config,
      stats: { ...this.stats },
      outputs: {
        places_jsonl: this.placesPath,
        places_csv: csvPath,
        reviews_jsonl: this.reviewsPath,
        errors_jsonl: this.errorsPath,
        manifest: path.join(this.runDir, "manifest.json"),
        summary: summaryPath,
      },
    };

    fs.writeFileSync(path.join(this.runDir, "manifest.json"), JSON.stringify(manifest, null, 2));
    this.updateIndex(manifest);
    return manifest;
  }

  private updateIndex(manifest: RunManifest): void {
    let index: RunIndexEntry[] = [];
    if (fs.existsSync(RUNS_INDEX_PATH)) {
      try {
        index = JSON.parse(fs.readFileSync(RUNS_INDEX_PATH, "utf8")) as RunIndexEntry[];
      } catch {
        index = [];
      }
    }

    const slug = this.runId.replace(/^run-[^-]+-[^-]+-[^-]+-/, "");
    const entry: RunIndexEntry = {
      run_id: manifest.run_id,
      slug,
      created_at: manifest.created_at,
      status: manifest.status,
      place_count: manifest.stats.places_unique,
      run_dir: this.runDir,
    };

    const existing = index.findIndex((e) => e.run_id === manifest.run_id);
    if (existing >= 0) {
      index[existing] = entry;
    } else {
      index.unshift(entry);
    }

    fs.writeFileSync(RUNS_INDEX_PATH, JSON.stringify(index, null, 2));
  }
}

export function readManifest(runId: string): RunManifest | null {
  const manifestPath = path.join(RUNS_DIR, runId, "manifest.json");
  if (!fs.existsSync(manifestPath)) return null;
  return JSON.parse(fs.readFileSync(manifestPath, "utf8")) as RunManifest;
}

export function listRuns(): RunIndexEntry[] {
  if (!fs.existsSync(RUNS_INDEX_PATH)) return [];
  try {
    return JSON.parse(fs.readFileSync(RUNS_INDEX_PATH, "utf8")) as RunIndexEntry[];
  } catch {
    return [];
  }
}

export function defaultRunSlug(config: ScrapeConfig): string {
  const term = config.searchStringsArray[0] ?? "places";
  const loc = config.locationQuery ?? config.city ?? config.countryCode ?? "area";
  return `${term}-${loc}`;
}
