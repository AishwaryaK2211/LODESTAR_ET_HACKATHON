import { Vessel, WeatherData, GeopoliticalEvent, MarketPrices, EconomicIndicators, RerouteOption } from "../types";

// Geographic boundary of the Strait of Hormuz (Bounding box for AISStream subscription)
export const HORMUZ_BBOX = {
  minLat: 25.5,
  maxLat: 27.5,
  minLng: 55.0,
  maxLng: 57.5,
};

export const DEFAULT_MAP_VIEW = {
  latitude: 26.54,
  longitude: 56.25,
  zoom: 8.5,
  pitch: 45,
  bearing: -15,
};

// Fallback / Baseline Data
export const FALLBACK_SHIPS: Vessel[] = [
  {
    mmsi: "311000789",
    name: "STENA IMPERO",
    lat: 26.42,
    lng: 56.33,
    heading: 135,
    speed: 14.5,
    grade: "Heavy Sour (Urals)",
    cargoVolume: 1200000,
    sanctioned: false,
    status: "Underway Using Engine",
    lastUpdated: new Date().toISOString(),
    destination: "JAMNAGAR (RIL)",
  },
  {
    mmsi: "538008123",
    name: "FRONT EMPIRE",
    lat: 26.58,
    lng: 56.21,
    heading: 315,
    speed: 12.1,
    grade: "Light Sweet (WTI)",
    cargoVolume: 2000000,
    sanctioned: false,
    status: "Underway Using Engine",
    lastUpdated: new Date().toISOString(),
    destination: "MUMBAI (BPCL)",
  },
  {
    mmsi: "477995600",
    name: "ADRIATIC ENERGY",
    lat: 26.22,
    lng: 55.85,
    heading: 90,
    speed: 15.0,
    grade: "Heavy Sour (Basra Medium)",
    cargoVolume: 1500000,
    sanctioned: true, // Marked for Demonstration Purposes
    status: "Underway Using Engine",
    lastUpdated: new Date().toISOString(),
    destination: "KOCHI (BPCL)",
  },
  {
    mmsi: "256881000",
    name: "OCEAN VANGUARD",
    lat: 26.85,
    lng: 56.55,
    heading: 220,
    speed: 10.8,
    grade: "Medium Sour (Arab Light)",
    cargoVolume: 1800000,
    sanctioned: false,
    status: "Underway Using Engine",
    lastUpdated: new Date().toISOString(),
    destination: "PARADIP (IOCL)",
  }
];

export const FALLBACK_WEATHER: WeatherData = {
  temperature: 32.5,
  windSpeed: 12.4, // knots
  windDirection: 210, // SSW
  pressure: 1008, // hPa
  visibility: 10, // km
  clouds: 25, // %
  rain: 0, // mm
  stormAlerts: null,
  lastUpdated: new Date().toISOString(),
};

export const FALLBACK_NEWS: GeopoliticalEvent[] = [
  {
    id: "news-1",
    title: "Tensions Rise in Hormuz Strait: Iranian Navy Conducts Maritime Drills",
    url: "https://newsapi.org",
    source: "Maritime Security Journal",
    publishedAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    tone: -4.5,
    locations: ["Strait of Hormuz", "Iran"],
    summary: "The Iranian navy has deployed surface assets and UAVs for drills in the eastern sector of the Strait of Hormuz, causing transit speeds to lower.",
  },
  {
    id: "news-2",
    title: "Crude Stocks Draw Down Amid Shipping Corridor Congestion in UAE Ports",
    url: "https://newsapi.org",
    source: "Energy Dispatch",
    publishedAt: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
    tone: -2.1,
    locations: ["Fujairah", "UAE"],
    summary: "Fujairah bunker operations report a 1.2-day turnaround lag due to wave height anomalies and dense tanker formations near choke points.",
  }
];

export const FALLBACK_PRICES: MarketPrices = {
  brent: 84.20,
  wti: 79.80,
  brentChange: 1.45,
  wtiChange: 1.12,
  lastUpdated: new Date().toISOString(),
};

export const FALLBACK_ECONOMIC_DATA: EconomicIndicators = {
  inflationRate: 5.4,
  interestRate: 6.5,
  dollarIndex: 104.2,
  petroleumInventory: 352.4, // Million barrels
  crudeProduction: 13.1, // Million barrels per day
  lastUpdated: new Date().toISOString(),
};

export const FALLBACK_REROUTE_OPTIONS: RerouteOption[] = [
  {
    id: "opt-1",
    rank: 1,
    route: "Cape of Good Hope (Alternative Urals/Siberian Light)",
    gradeMatch: 95,
    landedCost: 89.45,
    transitTime: 34,
    destinationPort: "Jamnagar (RIL)",
    metallurgicalNotes: "High compatibility with desulfurization units. Low vanadium impact.",
  },
  {
    id: "opt-2",
    rank: 2,
    route: "Red Sea / Suez Canal Transit (Basra Light)",
    gradeMatch: 80,
    landedCost: 91.20,
    transitTime: 18,
    destinationPort: "Mumbai (BPCL)",
    metallurgicalNotes: "Requires blending to match sweet crude refinery configurations.",
  },
  {
    id: "opt-3",
    rank: 3,
    route: "Venezuela Trans-Shipment (Merey 16)",
    gradeMatch: 40,
    landedCost: 78.50,
    transitTime: 42,
    destinationPort: "Kochi (BPCL)",
    metallurgicalNotes: "High heavy metal content (Nickel/Vanadium). Severe refinery corrosion risk. Basic configuration refiners excluded.",
  }
];
