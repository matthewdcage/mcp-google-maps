# Phase parity matrix

| Capability | Apify (browser) | Phase 1 (Places API New) | Phase 2 (browser) |
|---|---|---|---|
| Search terms + location | Yes | Yes (`searchText` + geocode bias / grid) | — |
| Category / min-rating / open / closed filters | Yes | Partial (types, minRating, businessStatus) | Browser filters |
| Geolocation tiling (>60 results) | Yes (scroll + polygons) | Yes (grid cells + dedupe by `placeId`) | Full scroll parity |
| Place details (hours, phone, website, photos) | Yes | Yes (field masks) | — |
| Reviews | Unlimited w/ pagination | ~5 reviews/place via API | Browser pagination |
| Popular times, peopleAlsoSearch, additionalInfo | Yes | No | Browser |
| Direct `startUrls` / `placeIds` | Yes | Yes (parse ID/URL → details) | — |
| Contacts / leads / social / competitor AI | Paid add-ons | **Out of scope** | Optional integrations |
| `scrapeDirectories`, `includeWebResults` | Yes | Rejected at validate (Phase 2) | Browser |
| `scrapeTableReservationProvider`, `scrapeOrderOnline` | Yes | Rejected at validate (Phase 2) | Browser |

Phase 2 design: [../../PHASE-2-BROWSER-SCRAPER.md](../../PHASE-2-BROWSER-SCRAPER.md).
