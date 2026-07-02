# Phase 2 — Browser scraper (design)

Phase 1 uses **Places API (New)**. Phase 2 adds browser automation for Apify parity gaps.

## Targets

- Scroll past ~120 results per viewport
- Popular times histogram and live occupancy
- `peopleAlsoSearch`, `additionalInfo`, `reviewsDistribution`
- Indoor venue directories (`scrapeDirectories`)
- Web results section (`includeWebResults`)
- Deep review pagination beyond API cap
- Table reservation and order-online sections

## Engine options

1. **Oxylabs `ai_browser_agent`** — monorepo MCP at `user-oxylabs`; good for anti-bot Maps UI
2. **Playwright** — pattern in `agent-stagehand-browser-agent/packages/evals/tasks/bench/agent/google_maps.ts`

## Output contract

Same run folder layout as Phase 1:

```
runs/run-{ISO}-{slug}/
  manifest.json          # engine: "browser_oxylabs" | "browser_playwright"
  config.applied.json
  places.jsonl
  scraped-content/       # raw HTML per listing (Phase 2 only)
```

`manifest.phase` = 2. Compare runs across phases using shared `placeId` keys.

## Raw capture

HTML under monorepo `scraped-content/maps.google.com/{slug}/` per AGENTS.md three-layer pattern.

## Enrichment deferrals

Website contacts, leads, social profiles, and competitor AI remain optional Phase 2+ integrations (external APIs), not core browser scrape.
