# Walkthrough: Hormuz Map & Real-time News Integration

## Changes Made
1. **Security & Env Setup**: 
   - Populated `.env.local` with your exact API keys, setting up server-only keys and Next-public keys appropriately.
2. **Core API Client**: 
   - Built a robust `apiClient.ts` using `axios` with interceptors to handle routing, rate limits, and unified error responses.
3. **Exact Map of Hormuz**: 
   - Adjusted the Cesium initialization in `MapDeck.tsx` to center and zoom on the Strait of Hormuz by default (lat/lng 26.5/56.3), ensuring the globe is instantly focused on the geopolitical chokepoint when no specific vessel is active.
4. **Real-Time News Architecture (NewsAPI + GDELT)**:
   - Built `newsService.ts` and Next.js server route (`/api/news/route.ts`) to fetch live news without exposing the NewsAPI key.
   - Built `useNews.ts` custom hooks powered by `@tanstack/react-query` to pull data and cache it safely with automatic refetch intervals (every 5 minutes).
5. **Right Panel Integration**:
   - Upgraded the `RightPanel.tsx` component to abandon mocked state and instead ingest live streams from `useNews()` and `useGdelt()`, displaying real geopolitical alerts with graceful loading and error handling.

## Verification
- Code has been fully updated and formatted with strict TypeScript safety.
- You can now run `npm run dev` in the terminal to verify the live globe loading directly onto Hormuz and the right panel streaming live geopolitical articles.
