import { create } from "zustand";
import axios from "axios";
import { 
  Vessel, WeatherData, GeopoliticalEvent, MarketPrices, EconomicIndicators, 
  ScenarioState, RiskBreakdown, RerouteOption,
  GeopoliticalRiskAgentData, ScenarioModellerAgentData, 
  ProcurementOrchestratorAgentData, StrategicReserveAgentData, DigitalTwinAgentData
} from "../types";
import { 
  FALLBACK_SHIPS, FALLBACK_WEATHER, FALLBACK_NEWS, 
  FALLBACK_PRICES, FALLBACK_ECONOMIC_DATA, FALLBACK_REROUTE_OPTIONS 
} from "../constants";

const BACKEND_URL = typeof window !== "undefined" 
  ? `${window.location.protocol}//${window.location.hostname}:8000` 
  : "http://localhost:8000";

interface LodestarStore {
  // Connection & Telemetry
  isOnline: boolean;
  setOnline: (status: boolean) => void;
  isWebSocketConnected: boolean;
  setWebSocketConnected: (status: boolean) => void;
  latencyMs: number;
  setLatencyMs: (ms: number) => void;

  // Global Feeds
  vessels: Record<string, Vessel>;
  weather: WeatherData;
  news: GeopoliticalEvent[];
  prices: MarketPrices;
  economicData: EconomicIndicators;

  // Active UI Overlay States
  activeLayers: {
    ais: boolean;
    corridors: boolean;
    weather: boolean;
    military: boolean;
    refineries: boolean;
    spr: boolean;
    riskZones: boolean;
    heatmaps: boolean;
    oceanCurrents: boolean;
  };
  toggleLayer: (layerKey: keyof LodestarStore["activeLayers"]) => void;
  selectedVesselMmsi: string | null;
  setSelectedVesselMmsi: (mmsi: string | null) => void;

  // Cinematic Visual Toggles
  dayNightTime: number; // 0 to 24 hours
  setDayNightTime: (t: number) => void;
  historicalPlaybackActive: boolean;
  setHistoricalPlaybackActive: (active: boolean) => void;
  historicalPlaybackTime: number;
  setHistoricalPlaybackTime: (time: number) => void;
  trafficSimulationActive: boolean;
  setTrafficSimulationActive: (active: boolean) => void;
  routeOptimizationActive: boolean;
  setRouteOptimizationActive: (active: boolean) => void;

  // Optimized Route Data
  optimizedRouteCoords: [number, number][]; // list of [lng, lat]
  optimizedRouteMetrics: {
    distance_km: number;
    estimated_transit_hours: number;
    overall_safety_score: number;
    geopolitical_threat_rating: string;
  } | null;

  // Simulation Sliders State
  scenario: ScenarioState;
  setScenario: (updates: Partial<ScenarioState>) => void;

  // Simulated Outputs (Computed in store)
  riskScore: number;
  riskBreakdown: RiskBreakdown;
  remainingSprDays: number;
  macroImpacts: {
    cpiDelta: number; // percentage points
    gdpDrag: number;   // percentage points
    cadIncrease: number; // in Billion USD
  };
  rerouteOptions: RerouteOption[];

  // ---------------------------------------------------------------------------
  // Specialized Agent State Objects
  // ---------------------------------------------------------------------------
  geopoliticalRiskAgent: GeopoliticalRiskAgentData | null;
  scenarioModellerAgent: ScenarioModellerAgentData | null;
  procurementOrchestratorAgent: ProcurementOrchestratorAgentData | null;
  strategicReserveAgent: StrategicReserveAgentData | null;
  digitalTwinAgent: DigitalTwinAgentData | null;

  // Feed Setters
  setVessels: (vessels: Vessel[]) => void;
  updateVessel: (vessel: Vessel) => void;
  setWeather: (weather: WeatherData) => void;
  setNews: (news: GeopoliticalEvent[]) => void;
  setPrices: (prices: MarketPrices) => void;
  setEconomicData: (data: EconomicIndicators) => void;

  // Recalculator & Async Agent Actions
  recalculateOutputs: () => void;
  fetchAgentData: () => Promise<void>;
  fetchRouteOptimization: (startLat: number, startLng: number, endLat: number, endLng: number, avoidRisk: boolean) => Promise<void>;
}

export const useLodestarStore = create<LodestarStore>((set, get) => ({
  // Telemetry Defaults
  isOnline: true,
  isWebSocketConnected: false,
  latencyMs: 120,

  // Feed Initial States
  vessels: FALLBACK_SHIPS.reduce((acc, ship) => ({ ...acc, [ship.mmsi]: ship }), {}),
  weather: FALLBACK_WEATHER,
  news: FALLBACK_NEWS,
  prices: FALLBACK_PRICES,
  economicData: FALLBACK_ECONOMIC_DATA,

  // UI Layer Defaults
  activeLayers: {
    ais: true,
    corridors: true,
    weather: false,
    military: true,
    refineries: true,
    spr: true,
    riskZones: true,
    heatmaps: false,
    oceanCurrents: true,
  },
  toggleLayer: (layerKey) => set((state) => {
    const updated = {
      activeLayers: {
        ...state.activeLayers,
        [layerKey]: !state.activeLayers[layerKey],
      },
    };
    return updated;
  }),
  selectedVesselMmsi: null,
  setSelectedVesselMmsi: (mmsi) => {
    set({ selectedVesselMmsi: mmsi });
    get().fetchAgentData(); // trigger digital twin checks immediately
  },

  // Visual Sliders & Controls
  dayNightTime: 12.0,
  setDayNightTime: (t) => set({ dayNightTime: t }),
  historicalPlaybackActive: false,
  setHistoricalPlaybackActive: (active) => set({ historicalPlaybackActive: active }),
  historicalPlaybackTime: 0,
  setHistoricalPlaybackTime: (time) => set({ historicalPlaybackTime: time }),
  trafficSimulationActive: false,
  setTrafficSimulationActive: (active) => set({ trafficSimulationActive: active }),
  routeOptimizationActive: false,
  setRouteOptimizationActive: (active) => {
    set({ routeOptimizationActive: active });
    if (active) {
      // Trigger default routing between Fujairah (start) and Bandar Abbas (end)
      get().fetchRouteOptimization(25.17, 56.36, 27.14, 56.20, get().activeLayers.riskZones);
    } else {
      set({ optimizedRouteCoords: [], optimizedRouteMetrics: null });
    }
  },

  // Route Data
  optimizedRouteCoords: [],
  optimizedRouteMetrics: null,

  // Slider Defaults
  scenario: {
    disruptionPercentage: 0,
    sprDrawdownDays: 9.5, // India SPR average cover
    substitutionRate: 70, // % of supply that can be replaced from other sources
  },
  setScenario: (updates) => {
    set((state) => ({
      scenario: { ...state.scenario, ...updates },
    }));
    get().recalculateOutputs();
    get().fetchAgentData(); // sync changes with specialized backend agents
  },

  // Computed Outputs Defaults
  riskScore: 34.2,
  riskBreakdown: { kinetic: 12.5, density: 10.2, sanctions: 5.5, weather: 6.0 },
  remainingSprDays: 9.5,
  macroImpacts: { cpiDelta: 0.0, gdpDrag: 0.0, cadIncrease: 0.0 },
  rerouteOptions: FALLBACK_REROUTE_OPTIONS,

  // Agent State Objects
  geopoliticalRiskAgent: null,
  scenarioModellerAgent: null,
  procurementOrchestratorAgent: null,
  strategicReserveAgent: null,
  digitalTwinAgent: null,

  // Feed Setters
  setOnline: (status) => set({ isOnline: status }),
  setWebSocketConnected: (status) => set({ isWebSocketConnected: status }),
  setLatencyMs: (ms) => set({ latencyMs: ms }),

  setVessels: (vesselsList) => {
    const records = vesselsList.reduce((acc, ship) => ({ ...acc, [ship.mmsi]: ship }), {});
    set({ vessels: records });
    get().recalculateOutputs();
  },
  updateVessel: (vessel) => {
    set((state) => ({
      vessels: { ...state.vessels, [vessel.mmsi]: vessel },
    }));
    get().recalculateOutputs();
  },
  setWeather: (weatherData) => {
    set({ weather: weatherData });
    get().recalculateOutputs();
  },
  setNews: (newsData) => {
    set({ news: newsData });
    get().recalculateOutputs();
  },
  setPrices: (pricesData) => {
    set({ prices: pricesData });
    get().recalculateOutputs();
  },
  setEconomicData: (econData) => {
    set({ economicData: econData });
    get().recalculateOutputs();
  },

  // Recalculator
  recalculateOutputs: () => {
    const { scenario, news, weather, vessels, prices } = get();

    // 1. Calculate Risk Score Breakdown
    let kineticRisk = 15;
    let densityRisk = 10;
    let sanctionsRisk = 5;
    let weatherRisk = 5;

    const negativeNewsCount = news.filter((n) => n.tone < -2).length;
    kineticRisk += negativeNewsCount * 4;

    if (weather.windSpeed > 25) weatherRisk += 8;
    if (weather.visibility < 5) weatherRisk += 5;

    const totalShips = Object.values(vessels).length;
    const sanctionedShips = Object.values(vessels).filter((s) => s.sanctioned).length;
    if (totalShips > 0) {
      sanctionsRisk += (sanctionedShips / totalShips) * 20;
    }

    densityRisk += (scenario.disruptionPercentage / 100) * 35;
    kineticRisk += (scenario.disruptionPercentage / 100) * 15;

    const totalSum = kineticRisk + densityRisk + sanctionsRisk + weatherRisk;
    const computedRisk = 100 / (1 + Math.exp(-0.06 * (totalSum - 38)));

    const breakdown: RiskBreakdown = {
      kinetic: parseFloat((kineticRisk * (computedRisk / totalSum)).toFixed(1)),
      density: parseFloat((densityRisk * (computedRisk / totalSum)).toFixed(1)),
      sanctions: parseFloat((sanctionsRisk * (computedRisk / totalSum)).toFixed(1)),
      weather: parseFloat((weatherRisk * (computedRisk / totalSum)).toFixed(1)),
    };

    // 2. Macroeconomic Cascade Calculations
    const crudePriceIncreasePercent = (scenario.disruptionPercentage / 100) * 45;
    const cpiDelta = (crudePriceIncreasePercent / 10) * 0.35;
    const gdpDrag = (crudePriceIncreasePercent / 10) * 0.15;
    const cadIncrease = (scenario.disruptionPercentage / 100) * 18.5;

    const effectiveDrawFactor = (scenario.disruptionPercentage / 100) * (1 - scenario.substitutionRate / 100);
    const remainingSprDays = effectiveDrawFactor > 0
      ? parseFloat((scenario.sprDrawdownDays / (1 + effectiveDrawFactor * 2)).toFixed(1))
      : scenario.sprDrawdownDays;

    // 3. MCDM Rerouting Calculations
    const riskFactor = computedRisk / 100;
    const baseReroute = FALLBACK_REROUTE_OPTIONS.map((opt) => {
      let penalty = 0;
      if (opt.route.includes("Suez") || opt.route.includes("Hormuz")) {
        penalty = riskFactor * 18;
      }
      let landedCost = opt.landedCost + penalty;
      if (opt.route.includes("Urals")) {
        landedCost = prices.brent + 5.25 + penalty;
      } else if (opt.route.includes("Basra")) {
        landedCost = prices.brent + 7.00 + penalty;
      }
      return {
        ...opt,
        landedCost: parseFloat(landedCost.toFixed(2)),
      };
    });

    const rankedReroute = baseReroute
      .map((opt) => {
        const costScore = (100 - opt.landedCost) * 0.6;
        const timeScore = (45 - opt.transitTime) * 0.2;
        const gradeScore = opt.gradeMatch * 0.2;
        const totalMcdmScore = costScore + timeScore + gradeScore;
        return { opt, totalMcdmScore };
      })
      .sort((a, b) => b.totalMcdmScore - a.totalMcdmScore)
      .map((item, idx) => ({
        ...item.opt,
        rank: idx + 1,
      }));

    set({
      riskScore: parseFloat(computedRisk.toFixed(1)),
      riskBreakdown: breakdown,
      remainingSprDays,
      macroImpacts: {
        cpiDelta: parseFloat(cpiDelta.toFixed(2)),
        gdpDrag: parseFloat(gdpDrag.toFixed(2)),
        cadIncrease: parseFloat(cadIncrease.toFixed(1)),
      },
      rerouteOptions: rankedReroute,
    });
  },

  // ---------------------------------------------------------------------------
  // Async Backend Agents Trigger Sync
  // ---------------------------------------------------------------------------
  fetchAgentData: async () => {
    const { scenario, riskScore, selectedVesselMmsi } = get();
    
    try {
      // 1. Geopolitical Risk Agent
      const geopolRes = await axios.post(`${BACKEND_URL}/api/agents/geopolitical-risk/analyze`, null, {
        params: { query: "Evaluate threat indicators and security profiles in Persian Gulf shipping lanes." }
      });
      set({ geopoliticalRiskAgent: geopolRes.data });

      // 2. Disruption Scenario Modeller
      const scenarioRes = await axios.post(`${BACKEND_URL}/api/agents/scenario-modeller/simulate`, null, {
        params: {
          disruption_percentage: scenario.disruptionPercentage,
          spr_days: scenario.sprDrawdownDays,
          substitution_rate: scenario.substitutionRate
        }
      });
      set({ scenarioModellerAgent: scenarioRes.data });

      // 3. Adaptive Procurement Orchestrator
      const procurementRes = await axios.post(`${BACKEND_URL}/api/agents/procurement-orchestrator/optimize`, null, {
        params: { risk_score: riskScore }
      });
      set({ procurementOrchestratorAgent: procurementRes.data });

      // 4. Strategic Reserve Agent
      const sprRes = await axios.post(`${BACKEND_URL}/api/agents/strategic-reserve/optimize`, null, {
        params: {
          risk_score: riskScore,
          substitution: scenario.substitutionRate,
          disruption: scenario.disruptionPercentage
        }
      });
      set({ strategicReserveAgent: sprRes.data });

      // 5. Digital Twin Agent (only if a vessel is active)
      if (selectedVesselMmsi) {
        const twinRes = await axios.get(`${BACKEND_URL}/api/agents/digital-twin/status`, {
          params: { mmsi: selectedVesselMmsi }
        });
        set({ digitalTwinAgent: twinRes.data });
      } else {
        set({ digitalTwinAgent: null });
      }
    } catch (error) {
      console.error("[Zustand Store] Failed to sync specialized agent data:", error);
    }
  },

  fetchRouteOptimization: async (startLat, startLng, endLat, endLng, avoidRisk) => {
    try {
      const res = await axios.post(`${BACKEND_URL}/api/route/optimize`, null, {
        params: {
          start_lat: startLat,
          start_lng: startLng,
          end_lat: endLat,
          end_lng: endLng,
          avoid_risk_zones: avoidRisk
        }
      });
      // Convert coords to format expected by Cesium [[lng, lat]]
      const formattedCoords = res.data.route_coordinates.map((pt: [number, number]) => [pt[1], pt[0]]);
      set({
        optimizedRouteCoords: formattedCoords,
        optimizedRouteMetrics: res.data.metrics
      });
    } catch (error) {
      console.error("[Zustand Store] Failed to calculate route optimization:", error);
    }
  }
}));
