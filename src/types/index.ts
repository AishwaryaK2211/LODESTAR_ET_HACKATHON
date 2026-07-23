export interface Vessel {
  mmsi: string;
  name: string;
  lat: number;
  lng: number;
  heading: number;
  speed: number;
  grade: string;
  cargoVolume: number;
  sanctioned: boolean;
  status: string;
  lastUpdated: string;
  destination: string;
}

export interface WeatherData {
  temperature: number;
  windSpeed: number;
  windDirection: number;
  pressure: number;
  visibility: number;
  clouds: number;
  rain: number;
  stormAlerts: string | null;
  lastUpdated: string;
}

export interface GeopoliticalEvent {
  id: string;
  title: string;
  url: string;
  source: string;
  publishedAt: string;
  tone: number; // positive/negative indicator
  locations: string[];
  summary?: string;
}

export interface MarketPrices {
  brent: number;
  wti: number;
  brentChange: number;
  wtiChange: number;
  lastUpdated: string;
}

export interface EconomicIndicators {
  inflationRate: number;
  interestRate: number;
  dollarIndex: number;
  petroleumInventory: number; // crude stocks in Million Barrels
  crudeProduction: number;    // production in Million Barrels/Day
  lastUpdated: string;
}

export interface ScenarioState {
  disruptionPercentage: number;
  sprDrawdownDays: number;
  substitutionRate: number;
}

export interface RiskBreakdown {
  kinetic: number;
  density: number;
  sanctions: number;
  weather: number;
}

export interface RerouteOption {
  id: string;
  rank: number;
  route: string;
  gradeMatch: number; // percentage grade compatibility
  landedCost: number; // in USD per barrel
  transitTime: number; // in days
  destinationPort: string;
  metallurgicalNotes: string;
}

// ---------------------------------------------------------------------------
// Specialized Intelligent Agent Outputs & UI Overlay types
// ---------------------------------------------------------------------------

export interface GeopoliticalRiskAgentData {
  riskScore: number;
  breakdown: RiskBreakdown;
  escalationPredicted: boolean;
  confidence: number;
  explanation: string;
  citations: string[];
}

export interface ScenarioModellerAgentData {
  predictedDelayDays: number;
  riskScore: number;
  cpiDelta: number;
  gdpDrag: number;
  cadIncrease: number;
  comparisonSummary: string;
  explanation: string;
}

export interface ProcurementSupplierMetric {
  name: string;
  region: string;
  base_cost: number;
  landed_cost: number;
  security_premium: number;
  transit_days: number;
  route_taken: string;
  allocated_share_pct: number;
}

export interface ProcurementOrchestratorAgentData {
  brentPrice: number;
  riskScore: number;
  optimizedMix: Record<string, number>;
  suppliers: ProcurementSupplierMetric[];
  explanation: string;
}

export interface StrategicReserveAgentData {
  riskScore: number;
  substitutionRate: number;
  disruptionPercentage: number;
  currentSprVolumeMbb: number;
  drawdownRateMbd: number;
  remainingDaysCover: number;
  recommendationStatus: string;
  explanation: string;
}

export interface DigitalTwinTelemetrySummary {
  total_active_assets: number;
  sanctioned_assets_flagged: number;
  average_speed_knots: number;
  timestamp: string;
}

export interface DigitalTwinAgentData {
  mmsi: string;
  name: string;
  lat: number;
  lng: number;
  speed: number;
  heading: number;
  anomalyDetected: boolean;
  anomalyScore: number;
  explanation: string;
  telemetrySummary: DigitalTwinTelemetrySummary;
}
