# PlanGo — Pakistan Travel Planner & Expense Estimator

PlanGo is a **frontend-only** React + Vite web application for planning domestic trips within Pakistan. It enables users to:

- **Select departure city & destination** from curated Pakistani locations
- **Calculate PKR trip expenses** across Economy, Mid-Range, and Luxury budget tiers
- **View live weather forecasts** (current conditions + 5-day outlook) for the selected destination
- **Browse destination details** with Wikipedia summaries and scenic imagery
- **Explore a gallery** of 13 Pakistani destinations with tag-based filtering
- **Experience location-aware theming** — each destination applies its own natural color palette

> **No custom backend or database.** Static reference data lives in `public/data/*.json` (loaded via `fetch()` at runtime). Live data comes directly from public third-party browser APIs with `sessionStorage` caching and graceful JSON fallbacks.

---

## Tech Stack & Dependencies

| Category | Technology |
|----------|------------|
| **Framework** | React 18.3 (functional components, hooks) |
| **Build Tool** | Vite 5 (ESM, HMR, static asset handling) |
| **Styling** | Tailwind CSS 3.4 + CSS Custom Properties (theming) |
| **Animation** | Framer Motion 11 (layout animations, transitions) |
| **Icons** | Lucide React 0.454 |
| **Language** | JavaScript (ESM), JSX |
| **Package Manager** | npm |

### Key Development Dependencies
- `@vitejs/plugin-react` — React fast refresh
- `autoprefixer`, `postcss` — Tailwind CSS processing
- `tailwindcss` — Utility-first CSS framework

---

## Project Structure

```
PlanGo/
├── public/
│   ├── data/
│   │   ├── destinations.json    # 13 Pakistani destinations + metadata
│   │   ├── cities.json          # 8 major departure cities + coordinates
│   │   ├── rates.json           # PKR rate tiers (economy/midRange/luxury)
│   │   └── distances.json       # Precomputed driving distances (km) fallback
│   └── images/                  # Local fallback JPEG imagery (13 files)
├── src/
│   ├── components/
│   │   ├── HeroSection.jsx      # Full-bleed hero with destination backdrop
│   │   ├── TripForm.jsx         # Departure city autocomplete, destination select, days/travelers/budget
│   │   ├── EstimatePanel.jsx    # PKR cost breakdown with animated bars
│   │   ├── WeatherPanel.jsx     # Current weather + 5-day forecast grid
│   │   ├── DestinationGallery.jsx # Filterable/searchable destination cards
│   │   └── DestinationCard.jsx  # Individual card with live image fetch
│   ├── hooks/
│   │   ├── useData.js           # Generic async data hook (loading/error/refetch)
│   │   ├── useDebounce.js       # Debounced input for city search
│   │   ├── useWeather.js        # Weather fetch + cache hook
│   │   └── useEstimate.js       # Distance resolution + PKR calculation hook
│   ├── services/
│   │   ├── cacheUtils.js        # sessionStorage cache + fetch-with-timeout
│   │   ├── dataService.js       # Runtime JSON loader with validation + in-memory cache
│   │   ├── geocodingService.js  # Open-Meteo Pakistan city geocoding
│   │   ├── routingService.js    # OSRM/ORS driving distance + fallback chain
│   │   ├── weatherService.js    # Open-Meteo 5-day forecast + current conditions
│   │   └── imageService.js      # Wikipedia REST page-summary + local fallback
│   ├── themes/
│   │   └── destinationThemes.js # 13 location-specific CSS variable themes
│   ├── App.jsx                  # Root component, state orchestration, layout
│   ├── main.jsx                 # React 18 entry point
│   └── index.css                # Tailwind + CSS custom properties + theme utilities
├── package.json
├── vite.config.js
├── tailwind.config.js
└── postcss.config.js
```

---

## Data Flow Architecture

### 1. Static JSON Data (Loaded at Runtime)

All static data is fetched via `fetch("/data/<file>.json")` from the `public/data/` directory. This happens **once at app boot** via `src/services/dataService.js`.

**Files & Validation:**
| File | Purpose | Validation |
|------|---------|------------|
| `destinations.json` | 13 destinations with id, name, region, description, coordinates, image path, wikiTitle, bestSeason, tags | Non-empty array; each entry requires string id/name, numeric lat/lng |
| `cities.json` | 8 major departure cities with name, lat, lng | Non-empty array; each requires string name, numeric lat/lng |
| `rates.json` | PKR rate tiers: economy/midRange/luxury with transportPerKm, stayPerNight, foodPerDay | Object with 3 required tiers; each field non-negative number |
| `distances.json` | Precomputed one-way driving distances (km) keyed by city name → destination id | Plain object mapping |

**Caching Strategy:**
- **In-memory cache** (`Map`) in `dataService.js` — prevents duplicate fetches during same session
- **In-flight deduplication** — concurrent calls for same file share a single Promise
- **Structural validation** — throws descriptive errors if JSON is malformed

### 2. Live External APIs (Browser-Direct)

All external API calls are made **directly from the browser** (no proxy/backend). Each service implements a **multi-layer fallback chain**:

```
sessionStorage cache (fresh) 
  → Live API call 
  → sessionStorage cache (stale/expired) 
  → Static JSON fallback 
  → User-facing "unavailable" message
```

#### API Endpoints Used

| Capability | Primary Endpoint | Auth Required | Fallback Source |
|------------|------------------|---------------|-----------------|
| **Weather & 5-day forecast** | `https://api.open-meteo.com/v1/forecast` | No | `sessionStorage` cache → `bestSeason` from `destinations.json` |
| **City geocoding (Pakistan)** | `https://geocoding-api.open-meteo.com/v1/search` | No | `cities.json` presets + "not found" message |
| **Driving distance** | `https://router.project-osrm.org/route/v1/driving` | No | `sessionStorage` cache → `distances.json` |
| **Driving distance (optional)** | `https://api.openrouteservice.org/v2/directions/driving-car` | **Yes** (`VITE_ORS_API_KEY`) | Same chain as OSRM |
| **Destination brief & photo** | `https://en.wikipedia.org/api/rest_v1/page/summary/<title>` | No | `description` + local `/images/<name>.jpg` from `destinations.json` |

#### Cache Implementation (`src/services/cacheUtils.js`)

```javascript
// sessionStorage key format: "plango:v1:<custom-key>"
// TTL per service:
//   - Weather: 30 minutes
//   - Routing: 24 hours
//   - Wikipedia summary: 24 hours
//   - Geocoding: 1 hour
```

- **Fresh cache** → returned immediately (source: `"cache"`)
- **Stale cache** (expired) → used only when live API fails (source: `"cache"`)
- **Private browsing / quota errors** → silently ignored, falls back to live API

#### Request Timeout & Error Handling
- All `fetch` calls wrapped in `fetchJsonWithTimeout(url, options, 10000ms)`
- AbortController enforces 10-second timeout
- Rate limit (429) → user-friendly message
- Network/parse errors → caught, logged, fallback chain triggered

---

## How Data is Displayed (UI Components)

### HeroSection (`src/components/HeroSection.jsx`)
- **Full-bleed scenic background** from Wikipedia image (or local fallback)
- **Dynamic theming** — CSS variables from `destinationThemes.js` applied via inline styles
- **Stats strip**: destination count, origin cities, budget tiers, best season
- **Glassmorphic action bar** with destination info + "Estimate Trip" CTA (scrolls to planner)

### TripForm (`src/components/TripForm.jsx`)
- **Departure City Autocomplete**:
  - Local `cities.json` matches (instant)
  - Debounced (350ms) Open-Meteo geocoding for Pakistani cities not in preset list
  - Merged dropdown with source badges ("Preset" vs "Live")
  - Keyboard navigation (ArrowUp/Down, Enter, Escape)
- **Destination Select** — native `<select>` from `destinations.json`
- **Days / Travelers** — numeric inputs with validation (positive integers ≥ 1)
- **Budget Style** — 3 radio-style cards (Economy/Mid-Range/Luxury) with rate previews
- **Real-time validation** — route conflict (same city), required fields

### EstimatePanel (`src/components/EstimatePanel.jsx`)
- **Distance resolution** via `useEstimate` hook → `routingService.getDrivingDistance()`
- **PKR Calculation Formula**:
  ```
  Transport (round-trip) = distance_km × transportPerKm × 2 × travelers
  Accommodation = stayPerNight × days × ceil(travelers / 2)
  Food & Misc = foodPerDay × days × travelers
  Total = Transport + Accommodation + Food
  Per Traveler = Total / travelers
  ```
- **Animated breakdown** — Framer Motion staggered entry, progress bars for % share
- **Source badge** — "Live OSRM Route" / "Live OpenRouteService" / "Session Cache" / "Offline Distance Fallback"
- **Error state** with retry button

### WeatherPanel (`src/components/WeatherPanel.jsx`)
- **Current conditions**: temperature, feels-like, humidity, wind, weather code → icon
- **5-day forecast grid**: date, min/max temp, precipitation %, condition icon
- **WMO weather code mapping** → semantic icons (sun, cloud-sun, rain, snow, storm, fog)
- **Source indicator** — "Open-Meteo Live" or "Cached"
- **Fallback UI** — shows `bestSeason` from static data when API unavailable

### DestinationGallery + DestinationCard
- **Gallery**: search input, tag filter pills (derived from destination tags), responsive grid
- **Card**: lazy-loaded image (local → Wikipedia), region badge, selection ring with theme color, description, best season, theme palette swatches
- **Image upgrade** — `DestinationCard` fetches Wikipedia summary on mount to replace local image with higher-quality scenic photo

---

## Theming System (`src/themes/destinationThemes.js`)

Each of the 13 destinations has a **custom color palette** derived from its real landscape/ecology/culture:

| Destination | Theme Name | Primary Color | Palette Label |
|-------------|------------|---------------|---------------|
| Hunza Valley | Glacier & Karakoram | `#0F5E8C` | Glacier Blue · Turquoise · Snow White · Mountain Grey |
| Skardu | Karakoram & Cold Desert | `#1B436B` | Deep Mountain Blue · Sandy Beige · Stone Grey · Glacial Turquoise |
| Swat Valley | Emerald River & Cedar | `#195E3C` | Forest Green · Emerald · Mountain Blue · Natural White |
| Kumrat Valley | Deodar Forest & River | `#1E4D36` | Pine Green · Dark Forest · River Blue · Earthy Brown |
| Murree | Misty Pine & Ridge | `#255440` | Pine Green · Misty Grey · Sky Blue · Warm Cream |
| Naran Kaghan | Alpine Lake & Peaks | `#0E737D` | Lake Turquoise · Alpine Green · Snow White · Mountain Blue |
| Lahore | Mughal Sandstone & Heritage | `#9A3B26` | Red Sandstone · Royal Amber · Warm Cream · Charcoal |
| Gwadar | Makran Coast & Arabian Sea | `#0F4F73` | Deep Sea Navy · Coastal Teal · Makran Sandstone · Horizon Mist |
| Islamabad | Margalla Green & Civic Slate | `#175943` | Margalla Pine · Civic Slate · Botanical Teal · Limestone |
| Karachi | Harbor & Coastal Sandstone | `#174A68` | Harbor Blue · Seafoam Teal · Gizri Sandstone · Mist White |
| Fairy Meadows | Nanga Parbat Alpine Pasture | `#1F5C42` | Alpine Meadow · Snow White · Glacial Slate · Cedar Bark |
| Neelum Valley | Neelum River & Himalayan Cedar | `#0E6B64` | Neelum Turquoise · Himalayan Pine · Mist White · River Slate |
| Chitral & Kalash | Hindu Kush & Kalash Heritage | `#2C3E6E` | Hindu Kush Indigo · Kalash Terracotta · Glacier Blue · Snow |

**Implementation:**
- `getDestinationTheme(destinationId)` returns theme object
- `getThemeCssVars(theme)` converts to CSS custom properties (`--theme-primary`, `--theme-surface`, `--theme-hero-gradient`, etc.)
- Applied in `App.jsx` via inline styles on root `<div>` → cascades to all components
- Tailwind utilities reference these vars (e.g., `bg-[var(--theme-primary)]`)

---

## Expense Estimation Details

### Rates (`public/data/rates.json`)
```json
{
  "economy":    { "transportPerKm": 15,   "stayPerNight": 2500,  "foodPerDay": 1500 },
  "midRange":   { "transportPerKm": 35,   "stayPerNight": 8000,  "foodPerDay": 4000 },
  "luxury":     { "transportPerKm": 90,   "stayPerNight": 25000, "foodPerDay": 10000 }
}
```

### Calculation Logic (`src/hooks/useEstimate.js`)
```javascript
const roomsNeeded = Math.ceil(travelers / 2);
const transport = Math.round(distanceKm * tier.transportPerKm * 2 * travelers);
const accommodation = Math.round(tier.stayPerNight * days * roomsNeeded);
const food = Math.round(tier.foodPerDay * days * travelers);
const total = transport + accommodation + food;
const perTraveler = Math.round(total / travelers);
```

**Assumptions & Limitations** (displayed in UI):
- Round-trip distance (×2)
- 2 travelers per room (ceiling)
- Rates are **planning estimates only** — seasonal surges, 4×4 jeeps, tolls, permits not included

---

## Routing Service Fallback Chain (`src/services/routingService.js`)

```mermaid
graph TD
    A[Request Distance] --> B{sessionStorage cache fresh?}
    B -->|Yes| C[Return cached]
    B -->|No| D{VITE_ORS_API_KEY set?}
    D -->|Yes| E[Call OpenRouteService]
    D -->|No| F[Call OSRM]
    E --> G{Success?}
    F --> G
    G -->|Yes| H[Cache 24h, Return]
    G -->|No| I{sessionStorage cache stale?}
    I -->|Yes| J[Return stale cache]
    I -->|No| K[Lookup distances.json]
    K --> L{Found?}
    L -->|Yes| M[Return fallback]
    L -->|No| N[Throw "unavailable"]
```

- **OSRM** (default): Free, no key, global coverage
- **OpenRouteService** (optional): Higher accuracy, requires `VITE_ORS_API_KEY` in `.env`
- **distances.json**: Precomputed table for 8 cities × 13 destinations (one-way km)

---

## Wikipedia Image & Summary Service (`src/services/imageService.js`)

- Fetches `https://en.wikipedia.org/api/rest_v1/page/summary/<wikiTitle>`
- Extracts: `title`, `extract` (summary text), `originalimage.source` or `thumbnail.source`
- **Filters out** SVG/locator maps via `isScenicPhotoUrl()`
- **Secondary lookup** — if primary image unsuitable, tries `photoWikiTitle` from destination data
- **Caching**: 24h sessionStorage + in-memory Map + in-flight deduplication
- **Fallback**: local `destination.image` + `destination.description`

---

## Geocoding Service (`src/services/geocodingService.js`)

- Open-Meteo Geocoding API: `https://geocoding-api.open-meteo.com/v1/search`
- Parameters: `name=<query>`, `count=6`, `language=en`, `countryCode=PK`
- Returns Pakistani cities with `name`, `admin1` (province), `lat`, `lng`
- **Cache**: 1h sessionStorage
- **Integration**: TripForm autocomplete merges local + remote results

---

## Build & Deployment

### Local Development
```bash
npm install
npm run dev          # Starts Vite dev server at http://localhost:5173
```

### Production Build
```bash
npm run build        # Outputs to dist/
npm run preview      # Serves dist/ locally for verification
```

### Static Deployment (Vercel / Netlify / Cloudflare Pages / GitHub Pages)
- **Framework preset**: Vite
- **Build command**: `npm run build`
- **Output directory**: `dist`
- **Environment variable** (optional): `VITE_ORS_API_KEY` for OpenRouteService
- **No rewrite rules needed** — `public/data/` and `public/images/` copy to `dist/` root, so `fetch("/data/destinations.json")` works directly

---

## Key Design Decisions

1. **Frontend-only** — No server, no database, zero hosting cost for static deployments
2. **Browser-direct APIs** — Avoids CORS/proxy complexity; all APIs support CORS
3. **sessionStorage caching** — Balances freshness with offline resilience; survives tab refreshes
4. **Graceful degradation** — Every live feature has a static fallback; app never "breaks" completely
5. **Location-aware theming** — CSS variables swapped at root; single source of truth in `destinationThemes.js`
6. **Declarative data hooks** — `useData` abstracts loading/error/refetch; services are pure async functions
7. **Validation at load time** — `dataService.js` validates JSON structure immediately, fails fast with clear errors

---

## Extending the Project

### Add a New Destination
1. Add entry to `public/data/destinations.json` (with coordinates, wikiTitle, local image)
2. Add theme to `src/themes/destinationThemes.js`
3. Add distances row to `public/data/distances.json` for all 8 cities
4. Place JPEG in `public/images/`

### Add a New Departure City
1. Add to `public/data/cities.json`
2. Add distance row to `public/data/distances.json`

### Adjust Rate Tiers
Edit `public/data/rates.json` — changes reflect immediately (no rebuild needed for dev server).

### Switch Routing Provider
Set `VITE_ORS_API_KEY` in `.env` to use OpenRouteService instead of OSRM.

---

## License

MIT — Free to use, modify, and distribute.