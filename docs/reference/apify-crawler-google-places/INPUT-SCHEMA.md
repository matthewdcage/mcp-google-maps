# Input schema (Apify-aligned)

Field names match Apify `compass/crawler-google-places` for `config.applied.json` compatibility.

**Phase column:** `1` = supported in local Phase 1; `2` = rejected at validate (Phase 2).

## Discovery

| Field | Type | Phase | Description |
|---|---|---|---|
| `searchStringsArray` | string[] | 1 | Search terms (e.g. `restaurant`, `cafe`). Use distinct terms; avoid near-duplicates. |
| `locationQuery` | string | 1 | Free-text location (City, Country). Mutually exclusive with structured geo + custom geo. |
| `countryCode` | string | 1 | Country code or name |
| `city` | string | 1 | City only (no state/country) |
| `state` | string | 1 | State/region |
| `county` | string | 1 | County / regional district |
| `postalCode` | string | 1 | Postal code (with country, not city) |
| `customGeolocation` | GeoJSON | 1 | Point/Polygon/MultiPolygon — see [GEOLOCATION.md](./GEOLOCATION.md) |
| `startUrls` | `{url}[]` | 1 | Direct Google Maps URLs (max ~300 per URL in Apify) |
| `placeIds` | string[] | 1 | Place IDs (`ChIJ...`) |
| `maxCrawledPlacesPerSearch` | integer | 1 | Cap per search term (default 50). Empty = no cap per term. |
| `language` | string | 1 | Result language (default `en-AU`) |
| `allPlacesNoSearchAction` | string | 2 | Scrape all pins on map — browser only |

## Filters

| Field | Type | Phase | Description |
|---|---|---|---|
| `categoryFilterWords` | string[] | 1 | Narrow by category (partial match on types) |
| `searchMatching` | `all` \| `exact` | 1 | Match place name to search term |
| `placeMinimumStars` | string | 1 | Min rating (`3`, `4`, etc.); skips no-review places |
| `website` | `allPlaces` \| `withWebsite` \| `withoutWebsite` | 1 | Website filter |
| `skipClosedPlaces` | boolean | 1 | Skip permanently/temporarily closed |

## Detail toggles

| Field | Type | Phase | Description |
|---|---|---|---|
| `scrapePlaceDetailPage` | boolean | 1 | Fetch full details (default true) |
| `maxReviews` | integer | 1 | Reviews per place (API caps ~5) |
| `maxImages` | integer | 1 | Photo metadata count |
| `scrapePlaceDetailPage` deps | — | — | Enables hours, review count, photos in Phase 1 |

## Phase 2 only (rejected in Phase 1 validate)

| Field | Description |
|---|---|
| `scrapeContacts` | Website contact enrichment |
| `scrapeSocialMediaProfiles` | Social profile enrichment |
| `maximumLeadsEnrichmentRecords` | Business leads enrichment |
| `leadsEnrichmentDepartments` | Lead department filter |
| `verifyLeadsEnrichmentEmails` | Email verification |
| `enableCompetitorAnalysis` | AI competitor report |
| `maxCompetitorsToAnalyze` | Competitor cap |
| `scrapeDirectories` | Indoor venue directories |
| `includeWebResults` | Web results section |
| `scrapeTableReservationProvider` | Table reservation providers |
| `scrapeOrderOnline` | Delivery/pickup providers |
| `scrapeReviewsPersonalData` | Reviewer PII |
| `scrapeImageAuthors` | Image author names |
| `maxQuestions` | Q&A scraping |

## Search term guidance

Good: `["restaurant", "bar", "cafe"]` — distinct categories.

Bad: `["restaurant", "restaurants", "chinese restaurant"]` — redundant, slower runs.
