import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Package root (mcp-google-maps/) */
export const PACKAGE_ROOT = path.resolve(__dirname, "../..");

export const RUNS_DIR = path.join(PACKAGE_ROOT, "runs");
export const RUNS_INDEX_PATH = path.join(PACKAGE_ROOT, "runs-index.json");
export const PLANS_DIR = path.join(PACKAGE_ROOT, "plans");

export const SCHEMA_VERSION = 1;
export const SCRAPE_PHASE = 1;
export const SCRAPE_ENGINE = "places_api_new";

/** Places API returns at most ~5 reviews per place detail call */
export const API_MAX_REVIEWS_PER_PLACE = 5;

/** Default search cell radius in metres */
export const DEFAULT_CELL_RADIUS_M = 1500;

/** Max page size for searchText */
export const SEARCH_PAGE_SIZE = 20;

export const PACKAGE_VERSION = "0.1.0";
