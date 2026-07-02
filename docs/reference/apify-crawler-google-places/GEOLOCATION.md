# Geolocation parameters

Apify supports three ways to define where to scrape. **Use either `locationQuery` OR structured geolocation — not both.**

## locationQuery (free text)

Simplest option: e.g. `Brisbane, Australia`, `New York, USA`. Verify ambiguous areas on [OpenStreetMap Nominatim](https://nominatim.openstreetmap.org/ui/search.html).

Always combine with search terms when looking for a specific business name.

## Structured geolocation

| Field | Example | Notes |
|---|---|---|
| `countryCode` | `AU` | ISO country |
| `city` | `Brisbane` | Do not include state/country here |
| `state` | `Queensland` | Mainly US/AU-style regions |
| `county` | — | Regional district / département |
| `postalCode` | `4000` | Combine with country only, not city |

## customGeolocation (GeoJSON)

GeoJSON uses **[longitude, latitude]** order (reversed vs Google Maps URLs).

### Point + radius (circle)

```json
{
  "type": "Point",
  "coordinates": [153.0260, -27.4705],
  "radiusKm": 8
}
```

### Polygon

First and last coordinate pairs must be identical (closed ring).

```json
{
  "type": "Polygon",
  "coordinates": [[
    [153.0, -27.5],
    [153.1, -27.5],
    [153.1, -27.4],
    [153.0, -27.4],
    [153.0, -27.5]
  ]]
}
```

### MultiPolygon

Array of polygon rings for non-contiguous areas.

## Phase 1 local behaviour

- `GeolocationResolver` geocodes text/structured input via Geocoding API.
- `SearchGrid` tiles bounding boxes / circles into ~1.5 km search cells to exceed single-query result limits.
- Results dedupe globally by `placeId`.
