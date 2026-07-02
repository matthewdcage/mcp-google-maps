# Changelog

## 0.1.0 — 2026-07-03

### Added

- Apify-aligned Google Maps scrape pipeline (Phase 1: Places API New)
- MCP tools: `plan_google_maps_scrape`, `approve_google_maps_scrape`, `run_google_maps_scrape`, `get_scrape_run`, `list_scrape_runs`
- CLI scripts: `scrape:plan`, `scrape:validate`, `scrape:preview`, `scrape:run`, `scrape:export`
- Durable outputs under `runs/run-{ISO}-{slug}/` with manifest, JSONL, CSV
- Localized Apify reference docs in `docs/reference/apify-crawler-google-places/`
- Vitest unit tests for schema, geogrid, and normalize
- Phase 2 browser scraper design doc

### Changed

- Package version bumped to 0.1.0; MCP server version metadata aligned
- Scrape CLI loads `.env` automatically via `scripts/scrape/load-env.ts`

### Upstream

- Forked from [cablate/mcp-google-map](https://github.com/cablate/mcp-google-map)
