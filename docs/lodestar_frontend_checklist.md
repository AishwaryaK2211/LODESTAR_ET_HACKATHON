# Lodestar — Frontend Build Checklist & Resource Reference

Scope: **frontend only** (no backend/AI/DB/auth/deployment). Arranged in build order.

> ⚠️ Market note before you start: the ship-tracking data market consolidated heavily in 2023–2025. **Kpler** now owns **MarineTraffic, FleetMon, and Spire Maritime** (which also absorbed exactEarth). **S&P Global** acquired **ORBCOMM's** maritime AIS business. MarineTraffic dropped its self-serve credit pricing in favor of enterprise-only sales. This is reflected in Phase 4 below.

---

## PHASE 1 — Core Frontend Framework

| Technology | Purpose | Official Website | Documentation | Installation | GitHub | NPM | Free/Paid |
|---|---|---|---|---|---|---|---|
| Next.js | React framework (routing, SSR/SSG) | https://nextjs.org | https://nextjs.org/docs | `npx create-next-app@latest` | https://github.com/vercel/next.js | https://www.npmjs.com/package/next | Free (open source) |
| React | UI library | https://react.dev | https://react.dev/learn | `npm install react react-dom` | https://github.com/facebook/react | https://www.npmjs.com/package/react | Free (open source) |
| TypeScript | Typed JS superset | https://www.typescriptlang.org | https://www.typescriptlang.org/docs | `npm install -D typescript` | https://github.com/microsoft/TypeScript | https://www.npmjs.com/package/typescript | Free (open source) |
| Tailwind CSS | Utility-first CSS | https://tailwindcss.com | https://tailwindcss.com/docs | `npm install tailwindcss @tailwindcss/postcss postcss` | https://github.com/tailwindlabs/tailwindcss | https://www.npmjs.com/package/tailwindcss | Free (open source) |
| Framer Motion (Motion) | Animation library | https://motion.dev | https://motion.dev/docs/react | `npm install motion` | https://github.com/motiondivision/motion | https://www.npmjs.com/package/motion | Free (open source) |
| GSAP | Animation engine | https://gsap.com | https://gsap.com/docs/v3/ | `npm install gsap` | https://github.com/greensock/GSAP | https://www.npmjs.com/package/gsap | Free (all features free as of 2025) |
| Zustand | State management | https://zustand.docs.pmnd.rs | https://zustand.docs.pmnd.rs/getting-started/introduction | `npm install zustand` | https://github.com/pmndrs/zustand | https://www.npmjs.com/package/zustand | Free (open source) |
| TanStack Query | Async/server state | https://tanstack.com/query | https://tanstack.com/query/latest/docs/framework/react/overview | `npm install @tanstack/react-query` | https://github.com/TanStack/query | https://www.npmjs.com/package/@tanstack/react-query | Free (open source) |
| Lucide Icons | Icon set | https://lucide.dev | https://lucide.dev/guide/packages/lucide-react | `npm install lucide-react` | https://github.com/lucide-icons/lucide | https://www.npmjs.com/package/lucide-react | Free (ISC license) |
| React Icons | Icon aggregator | https://react-icons.github.io/react-icons | https://react-icons.github.io/react-icons | `npm install react-icons` | https://github.com/react-icons/react-icons | https://www.npmjs.com/package/react-icons | Free (MIT) |
| clsx | Conditional classNames | https://github.com/lukeed/clsx | https://github.com/lukeed/clsx#readme | `npm install clsx` | https://github.com/lukeed/clsx | https://www.npmjs.com/package/clsx | Free (MIT) |
| tailwind-merge | Merge Tailwind classes safely | https://github.com/dcastil/tailwind-merge | https://github.com/dcastil/tailwind-merge/blob/main/docs | `npm install tailwind-merge` | https://github.com/dcastil/tailwind-merge | https://www.npmjs.com/package/tailwind-merge | Free (MIT) |

---

## PHASE 2 — 3D Rendering Engine

| Technology | Purpose | Official Website | Documentation | Installation | GitHub | NPM | Free/Paid |
|---|---|---|---|---|---|---|---|
| CesiumJS | Open-source 3D globe/WebGL engine | https://cesium.com/platform/cesiumjs/ | https://cesium.com/learn/cesiumjs-learn/ | `npm install cesium` | https://github.com/CesiumGS/cesium | https://www.npmjs.com/package/cesium | Free (Apache 2.0) |
| Cesium ion | Cloud tiling/hosting/terrain/imagery for Cesium | https://cesium.com/platform/cesium-ion/ | https://cesium.com/learn/ion/ | Sign up at https://ion.cesium.com | https://github.com/CesiumGS | — | Free Community tier (limited quota); Commercial from $149/mo; Enterprise custom — see https://cesium.com/platform/cesium-ion/pricing/ |
| Resium | React bindings for CesiumJS | https://resium.reearth.io | https://resium.reearth.io/docs | `npm install resium` | https://github.com/reearth/resium | https://www.npmjs.com/package/resium | Free (MIT) |
| Three.js | WebGL 3D engine | https://threejs.org | https://threejs.org/docs | `npm install three` | https://github.com/mrdoob/three.js | https://www.npmjs.com/package/three | Free (MIT) |
| React Three Fiber | React renderer for Three.js | https://r3f.docs.pmnd.rs | https://r3f.docs.pmnd.rs/getting-started/introduction | `npm install @react-three/fiber` | https://github.com/pmndrs/react-three-fiber | https://www.npmjs.com/package/@react-three/fiber | Free (MIT) |
| drei | Helper library for R3F | https://github.com/pmndrs/drei | https://github.com/pmndrs/drei#readme | `npm install @react-three/drei` | https://github.com/pmndrs/drei | https://www.npmjs.com/package/@react-three/drei | Free (MIT) |
| Three Post Processing (postprocessing) | Post-processing effects for Three.js | https://github.com/pmndrs/postprocessing | https://github.com/pmndrs/postprocessing/wiki | `npm install postprocessing @react-three/postprocessing` | https://github.com/pmndrs/postprocessing | https://www.npmjs.com/package/postprocessing | Free (Zlib) |
| React Spring | Physics-based animation | https://www.react-spring.dev | https://www.react-spring.dev/docs | `npm install @react-spring/three @react-spring/web` | https://github.com/pmndrs/react-spring | https://www.npmjs.com/package/@react-spring/web | Free (MIT) |
| Leva | GUI controls for R3F/Three.js | https://github.com/pmndrs/leva | https://github.com/pmndrs/leva/blob/main/docs/README.md | `npm install leva` | https://github.com/pmndrs/leva | https://www.npmjs.com/package/leva | Free (MIT) |
| lil-gui | Lightweight GUI controls | https://lil-gui.georgealways.com | https://lil-gui.georgealways.com | `npm install lil-gui` | https://github.com/georgealways/lil-gui | https://www.npmjs.com/package/lil-gui | Free (MIT) |

---

## PHASE 3 — Map Rendering

| Technology | Purpose | Official Website | Documentation | Access | Free/Paid |
|---|---|---|---|---|---|
| Cesium World Terrain | Global 3D terrain dataset | https://cesium.com/platform/cesium-ion/content/cesium-world-terrain/ | https://cesium.com/learn/cesiumjs-learn/cesiumjs-terrain/ | Streamed via Cesium ion asset ID `1` | Included in Cesium ion free tier quota |
| Cesium OSM Buildings | Global 3D buildings dataset | https://cesium.com/platform/cesium-ion/content/cesium-osm-buildings/ | https://cesium.com/learn/cesiumjs-learn/cesiumjs-3d-tiles-osm-buildings/ | Streamed via Cesium ion asset ID `96188` | Included in Cesium ion free tier quota |
| MapLibre GL JS | Open-source vector map rendering | https://maplibre.org | https://maplibre.org/maplibre-gl-js/docs/ | `npm install maplibre-gl` | Free (BSD-3, open source) |
| deck.gl | WebGL data-visualization overlays for maps | https://deck.gl | https://deck.gl/docs | `npm install deck.gl` | Free (MIT, OpenJS Foundation) |
| Mapbox Vector Tiles / Mapbox GL JS | Vector tile map platform | https://www.mapbox.com | https://docs.mapbox.com/mapbox-gl-js/guides/ | `npm install mapbox-gl` | Free tier (usage-based); paid beyond quota — see https://www.mapbox.com/pricing |
| OpenStreetMap | Open map/geodata source | https://www.openstreetmap.org | https://wiki.openstreetmap.org | Tile/data usage per https://operations.osmfoundation.org/policies/tiles/ | Free (ODbL license), donation-supported |
| OpenSeaMap | Nautical charts layer over OSM | https://www.openseamap.org | https://wiki.openstreetmap.org/wiki/OpenSeaMap | Tile layer overlay | Free (ODbL) |
| Natural Earth | Free vector/raster basemap data | https://www.naturalearthdata.com | https://www.naturalearthdata.com/downloads/ | Direct download | Free (public domain) |
| Marine Regions | Maritime boundaries/EEZ dataset | https://www.marineregions.org | https://www.marineregions.org/webservices.php | REST/WFS/WMS services | Free (CC BY 4.0), attribution required |
| GeoJSON (spec) | Geospatial data format | https://geojson.org | https://datatracker.ietf.org/doc/html/rfc7946 | N/A (data format, not a service) | Free/open standard |

---

## PHASE 4 — Live Ship Tracking

**Market context:** Kpler acquired MarineTraffic, FleetMon, and Spire Maritime (2023–2025) and now runs them under a unified "Kpler Maritime" umbrella; exactEarth is part of that (it was Spire's satellite-AIS business, previously acquired from exactEarth in 2021). ORBCOMM's maritime AIS division was separately acquired by S&P Global. Practically: MarineTraffic, FleetMon, and Spire are no longer independent self-serve products with transparent pricing — expect "contact sales."

| Service | Official Website | API Docs | Registration | Pricing | Free Tier | Status |
|---|---|---|---|---|---|---|
| AISStream | https://aisstream.io | https://aisstream.io/documentation | https://aisstream.io (sign in via GitHub) | Free | Yes — free WebSocket AIS stream (beta/unstable API) | Independent |
| MarineTraffic | https://www.marinetraffic.com | https://servicedocs.marinetraffic.com | Via MarineTraffic account | Enterprise/contact-sales only (self-serve credits discontinued ~Jan 2025) | No public self-serve free tier | Owned by Kpler |
| FleetMon | https://www.fleetmon.com | https://www.fleetmon.com/services/api/ | Via FleetMon account | Contact sales | Limited trial historically; verify current terms on site | Owned by Kpler |
| Spire Maritime | https://spire.com/maritime/ *(product now under Kpler)* | Contact Kpler for current API docs | Via Kpler sales | Enterprise | No | Owned by Kpler (formerly Spire Global) |
| exactEarth | Folded into Kpler Maritime / Kpler GWS | Contact Kpler for current API docs | Via Kpler sales | Enterprise | No | Owned by Kpler (via Spire) |
| Orbcomm (maritime AIS) | https://www.orbcomm.com *(maritime AIS division now S&P Global)* | Contact S&P Global Market Intelligence | Via S&P Global sales | Enterprise | No | Maritime AIS division owned by S&P Global |

**Practical recommendation for a solo/small-team frontend build:** start with **AISStream** — it's the only option here with a genuinely free, self-serve, real-time WebSocket feed. Budget for a paid provider (or an independent alternative like Datalastic/VesselFinder API) if you need historical data, satellite coverage, or SLAs.

---

## PHASE 5 — Weather Layers

| Service | Official Website | API Docs | Registration | Pricing | Free Tier |
|---|---|---|---|---|---|
| Open-Meteo | https://open-meteo.com | https://open-meteo.com/en/docs | Not required for non-commercial use | Free (non-commercial); paid plans for commercial/high-volume | Yes — no API key, ~10,000 calls/day, CC BY 4.0 |
| OpenWeather | https://openweathermap.org | https://openweathermap.org/api | https://home.openweathermap.org/users/sign_up | Free + paid tiers (One Call API 3.0/4.0, etc.) | Yes — limited free tier with API key |
| NOAA (National Weather Service API) | https://www.weather.gov | https://www.weather.gov/documentation/services-web-api | Not required | Free | Yes — full free access, US coverage only, GeoJSON |
| ECMWF | https://www.ecmwf.int | https://www.ecmwf.int/en/forecasts/datasets | https://www.ecmwf.int/en/forecasts/access-forecasts | Mostly institutional/commercial licensing; some open data free | Open Data program available for some datasets | 
| Windy API | https://www.windy.com | https://api.windy.com | https://api.windy.com (Point Forecast / Map Forecast API signup) | Free tier + paid plans | Yes — limited free tier |
| Marine Weather (NOAA/NWS marine forecasts) | https://www.weather.gov/marine/ | https://www.weather.gov/documentation/services-web-api | Not required | Free | Yes |

---

## PHASE 6 — News APIs

| Service | Official Website | API Docs | Registration | Pricing | Free Tier |
|---|---|---|---|---|---|
| GDELT Project | https://www.gdeltproject.org | https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/ (DOC 2.0), https://blog.gdeltproject.org/gdelt-geo-2-0-api-debuts/ (GEO 2.0) | Not required for the DOC/GEO/TV APIs | Free | Yes — entire raw dataset and live APIs are free/open |
| NewsAPI.org | https://newsapi.org | https://newsapi.org/docs | https://newsapi.org/register | Free (dev-only, localhost) → Business $449/mo for production use | Yes, but restricted to development/testing — **not usable in production on the free tier** |
| Event Registry / NewsAPI.ai | https://newsapi.ai | https://newsapi.ai/documentation | https://newsapi.ai (create free account) | Token-based paid plans; academic discounts available | Yes — 2,000 free tokens on signup |

---

## PHASE 7 — Visualization

| Technology | Purpose | Official Website | Documentation | Installation | GitHub | NPM | Free/Paid |
|---|---|---|---|---|---|---|---|
| Apache ECharts | Charting library | https://echarts.apache.org | https://echarts.apache.org/en/index.html | `npm install echarts` | https://github.com/apache/echarts | https://www.npmjs.com/package/echarts | Free (Apache 2.0) |
| D3.js | Data-driven document manipulation | https://d3js.org | https://d3js.org/getting-started | `npm install d3` | https://github.com/d3/d3 | https://www.npmjs.com/package/d3 | Free (ISC) |
| Victory | React charting components | https://commerce.nearform.com/open-source/victory/ | https://commerce.nearform.com/open-source/victory/docs/ | `npm install victory` | https://github.com/FormidableLabs/victory | https://www.npmjs.com/package/victory | Free (MIT) |
| Recharts | React charting library | https://recharts.org | https://recharts.org/en-US/api | `npm install recharts` | https://github.com/recharts/recharts | https://www.npmjs.com/package/recharts | Free (MIT) |

---

## PHASE 8 — Fonts

| Font/Service | Official Website | Free/Paid |
|---|---|---|
| Google Fonts | https://fonts.google.com | Free (open license fonts) |
| Space Grotesk | https://fonts.google.com/specimen/Space+Grotesk | Free (OFL) |
| Inter | https://fonts.google.com/specimen/Inter (also https://rsms.me/inter/) | Free (OFL) |
| IBM Plex Sans | https://fonts.google.com/specimen/IBM+Plex+Sans (also https://www.ibm.com/plex/) | Free (OFL) |
| JetBrains Mono | https://www.jetbrains.com/lp/mono/ | Free (OFL) |

---

## PHASE 9 — Icons

| Icon Set | Official Website | Installation | Free/Paid |
|---|---|---|---|
| Lucide | https://lucide.dev | `npm install lucide-react` | Free (ISC) |
| Tabler Icons | https://tabler.io/icons | `npm install @tabler/icons-react` | Free (MIT) |
| Heroicons | https://heroicons.com | `npm install @heroicons/react` | Free (MIT) |

---

## PHASE 10 — Free Assets

| Category | Official/Reputable Source | Notes |
|---|---|---|
| GLB Ship Models | https://sketchfab.com (filter: downloadable + CC license), https://poly.pizza | Verify individual model license before commercial use |
| HDR Skyboxes / Environment Maps | https://polyhaven.com/hdris | Free, CC0, official production-grade source |
| Ocean/Water Textures & PBR Materials | https://polyhaven.com/textures | Free, CC0 |
| Free 3D Assets (general) | https://polyhaven.com, https://sketchfab.com/features/free-3d-models | Poly Haven = fully CC0; Sketchfab = mixed licenses, check each asset |

---

## PHASE 11 — Animations / VFX Techniques

These are **techniques implemented with the libraries already listed above**, not separate products:

| Effect | Implemented via |
|---|---|
| Particles | Three.js `Points`/custom shaders, or `@react-three/drei`'s particle helpers |
| Ocean Effects / Water Simulation | Three.js `Water` example module (https://threejs.org/examples/?q=ocean), custom GLSL shaders |
| Bloom / Glow | `postprocessing` (`BloomEffect`) via `@react-three/postprocessing` |
| Lens Flare | Three.js `Lensflare` addon (https://threejs.org/docs/#examples/en/objects/Lensflare) |
| Motion Blur | `postprocessing`'s motion blur pass, or GSAP/Framer Motion for UI-level blur |
| Depth of Field | `postprocessing`'s `DepthOfFieldEffect` |
| Atmospheric Effects | Cesium's built-in atmosphere/fog rendering, or Three.js `Sky` addon |

No separate "official SDKs" exist for these — they're rendering techniques built on Three.js/postprocessing/Cesium above.

---

## PHASE 12 — Accounts You Must Create

Only services that actually require registration:

| Service | Account Required | API Key Required | Direct Registration Link | Dashboard | Environment Variable |
|---|---|---|---|---|---|
| Cesium ion | Yes | Yes | https://ion.cesium.com/signup | https://ion.cesium.com | `NEXT_PUBLIC_CESIUM_ION_TOKEN` |
| AISStream | Yes | Yes | https://aisstream.io (sign in via GitHub) | https://aisstream.io/customer.html | `NEXT_PUBLIC_AISSTREAM_API_KEY` |
| OpenWeather | Yes | Yes | https://home.openweathermap.org/users/sign_up | https://home.openweathermap.org | `NEXT_PUBLIC_OPENWEATHER_API_KEY` |
| Windy API | Yes | Yes | https://api.windy.com | Windy API dashboard | `NEXT_PUBLIC_WINDY_API_KEY` |
| NewsAPI.org | Yes | Yes | https://newsapi.org/register | https://newsapi.org/account | `NEXT_PUBLIC_NEWSAPI_KEY` (dev/testing only) |
| Event Registry / NewsAPI.ai | Yes | Yes | https://newsapi.ai | Event Registry dashboard | `NEXT_PUBLIC_EVENTREGISTRY_API_KEY` |
| Mapbox (if used instead of/with MapLibre) | Yes | Yes | https://account.mapbox.com/auth/signup | https://account.mapbox.com | `NEXT_PUBLIC_MAPBOX_TOKEN` |
| MarineTraffic / Kpler | Yes (sales-mediated) | Yes | https://www.marinetraffic.com/en/ais-api-services | Via Kpler account rep | `MARINETRAFFIC_API_KEY` |

Not required: Open-Meteo, NOAA/NWS, GDELT, OpenStreetMap, OpenSeaMap, Natural Earth, Marine Regions, Google Fonts, Polyhaven — all keyless.

---

## PHASE 13 — NPM Install Command

```bash
npm install next react react-dom typescript tailwindcss @tailwindcss/postcss postcss motion gsap zustand @tanstack/react-query lucide-react react-icons clsx tailwind-merge cesium resium three @react-three/fiber @react-three/drei postprocessing @react-three/postprocessing @react-spring/three @react-spring/web leva lil-gui maplibre-gl deck.gl mapbox-gl echarts d3 victory recharts @tabler/icons-react @heroicons/react
```

> Note: `cesium` needs its static assets copied into your build output — Resium's docs and the CesiumJS Next.js guidance cover the required webpack/Vite config (`copy-webpack-plugin` or `vite-plugin-cesium`).

---

## PHASE 14 — API Keys Reference

| Service | API Key | Registration Link | Documentation | Environment Variable |
|---|---|---|---|---|
| Cesium ion | Required | https://ion.cesium.com/signup | https://cesium.com/learn/ion/ | `NEXT_PUBLIC_CESIUM_ION_TOKEN` |
| AISStream | Required | https://aisstream.io | https://aisstream.io/documentation | `NEXT_PUBLIC_AISSTREAM_API_KEY` |
| OpenWeather | Required | https://home.openweathermap.org/users/sign_up | https://openweathermap.org/api | `NEXT_PUBLIC_OPENWEATHER_API_KEY` |
| Windy API | Required | https://api.windy.com | https://api.windy.com | `NEXT_PUBLIC_WINDY_API_KEY` |
| NewsAPI.org | Required (dev only) | https://newsapi.org/register | https://newsapi.org/docs | `NEXT_PUBLIC_NEWSAPI_KEY` |
| Event Registry (NewsAPI.ai) | Required | https://newsapi.ai | https://newsapi.ai/documentation | `NEXT_PUBLIC_EVENTREGISTRY_API_KEY` |
| Mapbox (optional) | Required | https://account.mapbox.com/auth/signup | https://docs.mapbox.com/mapbox-gl-js/guides/ | `NEXT_PUBLIC_MAPBOX_TOKEN` |
| Open-Meteo | Not required | — | https://open-meteo.com/en/docs | — |
| NOAA/NWS | Not required | — | https://www.weather.gov/documentation/services-web-api | — |
| GDELT | Not required | — | https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/ | — |

---

## PHASE 15 — Development Order

1. **Next.js** — scaffold app, routing
2. **TypeScript config** — strict mode
3. **Tailwind CSS** — design tokens, base styling
4. **Fonts** — load Space Grotesk / Inter / IBM Plex Sans / JetBrains Mono
5. **Icons** — Lucide + Tabler as primary set
6. **Zustand** — global state shape (selected vessel, active layers, time controls)
7. **TanStack Query** — data-fetching layer scaffolding
8. **Three.js + React Three Fiber** — base 3D canvas, camera rig
9. **drei / postprocessing** — helpers, bloom/DOF pipeline
10. **CesiumJS + Resium** — swap in (or layer alongside) the globe renderer
11. **Cesium ion** — connect token, stream World Terrain + OSM Buildings
12. **MapLibre GL JS / deck.gl** — 2D fallback view and data-viz overlays
13. **Static geodata layers** — Natural Earth, Marine Regions, OpenSeaMap, GeoJSON overlays
14. **AISStream** — live ship tracking, vessel markers/trails on the globe
15. **Weather layer** — Open-Meteo (default, keyless) with OpenWeather/Windy as optional overlays
16. **News layer** — GDELT (default, keyless) with NewsAPI.ai as optional enrichment
17. **Apache ECharts / D3 / Recharts** — side-panel data visualizations, telemetry graphs
18. **GSAP / Framer Motion** — cinematic transitions, camera flythroughs, panel animations
19. **Final UI polish** — glow/lens-flare/atmosphere pass, responsive layout, dark theme pass

---

### Sourcing notes
- Every link above was checked against the vendor's own site or GitHub org during this session (July 2026).
- Ship-tracking and news-API pricing/ownership shift frequently — re-verify before signing a contract, especially for MarineTraffic/Kpler and NewsAPI.org's production terms.
- CesiumJS itself is fully free/open source; only **Cesium ion's cloud hosting/streaming quota** is metered.
