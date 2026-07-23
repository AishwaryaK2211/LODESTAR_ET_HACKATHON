# API Integration Implementation Plan

This plan details the comprehensive integration of multiple APIs (Cesium Ion, AISStream, OpenWeather, Windy, NewsAPI, GDELT, Alpha Vantage, FRED, EIA) into the LodeStar Next.js application, following production-grade architecture standards.

## User Review Required

> [!IMPORTANT]
> Please review the architecture below.
> 
> We will be heavily utilizing `axios` and `@tanstack/react-query`. Are these packages already installed, or should I install them during execution?

## Open Questions

> [!WARNING]
> - Do you want the external API calls (especially those using secret keys like Alpha Vantage, FRED, EIA, etc.) to be routed through Next.js backend API routes (`/api/...`) to prevent the keys from leaking to the frontend? I strongly recommend this.
> - For AISStream (WebSocket), this usually runs on the client to receive real-time streams. Do you want this connected directly from the browser? (The key will be visible in the network tab).

## Proposed Changes

---

### 1. Environment Variables & Constants

#### [NEW] `d:/LodeStar/.env.local`
Will create a secure template utilizing the keys you provided. (Keys will be correctly placed but not committed to git).

#### [MODIFY] `d:/LodeStar/src/constants/index.ts`
Add centralized endpoints and configuration variables.

---

### 2. Core API Architecture (lib/utils)

#### [NEW] `d:/LodeStar/src/lib/apiClient.ts`
A centralized Axios instance featuring:
- Request/Response interceptors
- Timeout and retry logic
- Standardized error handling and logging.
- Rate limit handling via interceptors.

#### [NEW] `d:/LodeStar/src/lib/queryClient.ts`
Configuration for TanStack Query (`QueryClient`) to manage caching, stale times, and refetch intervals for different types of data.

---

### 3. Service Layer

#### [MODIFY] `d:/LodeStar/src/services/cesium/cesiumService.ts`
Ensure robust initialization using the environment token.

#### [NEW] `d:/LodeStar/src/services/ais/aisService.ts`
WebSocket client to connect to AISStream, parse messages, and update the global store or query cache. Will include exponential backoff for reconnections.

#### [NEW] `d:/LodeStar/src/services/weather/weatherService.ts`
Fetch functions for OpenWeather and Windy integrations.

#### [NEW] `d:/LodeStar/src/services/news/newsService.ts`
Fetch functions for NewsAPI with proper query formatting (Hormuz, Iran, UAE, etc.).

#### [NEW] `d:/LodeStar/src/services/finance/alphaVantageService.ts`
Fetch functions for Brent/WTI crude.

#### [NEW] `d:/LodeStar/src/services/finance/fredService.ts`
Fetch functions for Inflation, Interest Rate, Dollar Index.

#### [NEW] `d:/LodeStar/src/services/finance/eiaService.ts`
Fetch functions for Petroleum inventory and Crude production.

#### [NEW] `d:/LodeStar/src/services/geopolitical/gdeltService.ts`
Fetch and parse GDELT live events.

---

### 4. Custom React Hooks

#### [NEW] `d:/LodeStar/src/hooks/useShips.ts`
Manages the AISStream WebSocket connection and returns live ship data.

#### [NEW] `d:/LodeStar/src/hooks/useWeather.ts`
React Query wrapper for weather fetching.

#### [NEW] `d:/LodeStar/src/hooks/useNews.ts`
React Query wrapper for NewsAPI and GDELT with periodic refetching.

#### [NEW] `d:/LodeStar/src/hooks/useOilPrices.ts`
React Query wrapper for Alpha Vantage crude prices.

#### [NEW] `d:/LodeStar/src/hooks/useEconomicData.ts`
React Query wrapper for FRED and EIA data.

---

### 5. UI Components & Dashboards

#### [MODIFY] `d:/LodeStar/src/components/Providers.tsx`
Wrap the app in `QueryClientProvider` and React Query Devtools.

#### [NEW] `d:/LodeStar/src/components/ui/LoadingSkeleton.tsx`
Generic loading skeletons for dashboard panels.

#### [NEW] `d:/LodeStar/src/components/ui/ErrorState.tsx`
Graceful error components with retry capabilities.

#### [MODIFY] Dashboard Panels (`MapDeck.tsx`, `LeftPanel.tsx`, `RightPanel.tsx`)
Integrate the hooks to seamlessly display live data. MapDeck will be updated to handle the new AIS data structure and weather/news overlays.

---

### 6. Deliverables Generation

At the end of the execution, I will generate an artifact (stored in the D drive) containing:
1. Folder Structure
2. Environment Variables reference
3. API Integration Architecture
4. Data Flow Diagram
5. WebSocket Flow
6. React Query Flow
7. State Management Diagram
8. Development Order
9. Testing Checklist
10. Security Checklist

## Verification Plan

### Automated/Code Checks
- Verify TypeScript compilation (`tsc --noEmit`).
- Ensure no hardcoded keys exist via a strict search.

### Manual Verification
- Start the dev server (`npm run dev`) and visually confirm that:
  - The Cesium globe loads with the provided token.
  - Live ships appear via AISStream WebSocket.
  - News, Weather, and Economic panels populate correctly.
  - Disconnecting internet triggers error states/offline detection.
