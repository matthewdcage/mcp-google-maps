# Apify Google Maps Scraper — Local Reference

Localized reference for [Apify `compass/crawler-google-places`](https://apify.com/compass/crawler-google-places). This folder documents the upstream Actor spec; the local implementation lives in `src/scraper/` (Phase 1: Places API New).

## Use cases

- Lead generation (business name, website, phone, address)
- Competitor mapping by region
- Market saturation analysis
- Repeatable, versioned local datasets

## Legal note

Scraping may include personal data (reviewer names, Q&A). GDPR and local privacy laws may apply. Only scrape personal data when you have a legitimate basis. Phase 1 defers reviewer personal-data enrichment; see `INPUT-SCHEMA.md` for `scrapeReviewsPersonalData`.

## Local pipeline

1. **Plan** — `npm run scrape:plan` or MCP `plan_google_maps_scrape`
2. **Validate** — `npm run scrape:validate`
3. **Approve** — MCP `approve_google_maps_scrape` (elicitation or confirmation token)
4. **Run** — `npm run scrape:run` or MCP `run_google_maps_scrape`
5. **Output** — `runs/run-{ISO}-{slug}/` with `manifest.json`, `places.jsonl`, `places.csv`

See [PARITY.md](./PARITY.md) for Phase 1 vs Apify browser parity.

## Related docs

- [INPUT-SCHEMA.md](./INPUT-SCHEMA.md)
- [OUTPUT-SCHEMA.md](./OUTPUT-SCHEMA.md)
- [GEOLOCATION.md](./GEOLOCATION.md)
- [PARITY.md](./PARITY.md)
- [apify-input.example.json](./apify-input.example.json)
