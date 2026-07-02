# Output schema (Apify-aligned subset)

Phase 1 outputs Apify-shaped JSON in `places.jsonl`. Fields not available from Places API are omitted or null.

## Core place fields

| Apify field | Phase 1 source |
|---|---|
| `title` | `displayName` |
| `categoryName` | Primary type / first of `types` |
| `categories` | `types[]` |
| `address` | `formattedAddress` |
| `street`, `city`, `state`, `postalCode`, `countryCode` | Parsed from address components when available |
| `location.lat`, `location.lng` | `location` |
| `phone`, `phoneUnformatted` | `nationalPhoneNumber` |
| `website` | `websiteUri` |
| `placeId` | Place ID |
| `totalScore` | `rating` |
| `reviewsCount` | `userRatingCount` |
| `price` | Derived from `priceLevel` |
| `permanentlyClosed`, `temporarilyClosed` | `businessStatus` |
| `openingHours` | `regularOpeningHours.weekdayDescriptions` |
| `url` | Google Maps URI when available |
| `scrapedAt` | ISO timestamp at normalize time |
| `searchString` | Search term that found the place |
| `rank` | Order within search cell |

## Reviews (`reviews.jsonl`, when `maxReviews` > 0)

One row per review when detail fetch enabled:

| Field | Source |
|---|---|
| `placeId` | Parent place |
| `rating` | Review rating |
| `text` | Review text |
| `publishedAt` | `publishTime` |
| `authorName` | `authorAttribution.displayName` (no PII extras in Phase 1) |

## Phase 2 fields (not in Phase 1 output)

`popularTimesHistogram`, `peopleAlsoSearch`, `additionalInfo`, `reviewsDistribution`, `imageCategories`, `updatesFromCustomers`, `questionsAndAnswers`, `tableReservationLinks`, `orderOnline`, `leadsEnrichment`, `competitorAnalysis`.

## Normalization

See `src/scraper/output/normalize.ts` for the mapping implementation.
