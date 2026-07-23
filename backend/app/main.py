"""
LodeStar FastAPI Backend
Production-grade maritime intelligence API server.

Endpoints:
  GET  /health              — Health check
  GET  /api/vessels         — All vessels from DB
  GET  /api/vessels/{mmsi}  — Single vessel
  POST /api/vessels         — Upsert vessel (internal)
  GET  /api/alerts          — Recent geopolitical alerts
  POST /api/alerts          — Create alert (internal)
  GET  /api/prices          — Latest energy prices
  GET  /api/indicators      — Macro economic indicators
  POST /api/chat            — LangGraph AI intelligence query
  GET  /api/ml/congestion   — ML congestion prediction
  GET  /api/ml/risk         — ML risk escalation prediction
  WS   /ws/vessels          — WebSocket AIS stream proxy
"""

import asyncio
import json
import os
import pickle
import numpy as np
from datetime import datetime
from typing import Optional
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from .database import SessionLocal, engine
from . import models, schemas, crud
from .config import settings
from .agents.graph import run_intelligence_query
from .agents.specialized.geopolitical_risk import GeopoliticalRiskService, train_risk_model
from .agents.specialized.disruption_scenario import DisruptionScenarioService, train_congestion_model
from .agents.specialized.adaptive_procurement import ProcurementOrchestratorService
from .agents.specialized.strategic_reserve import StrategicReserveService
from .agents.specialized.digital_twin import SupplyChainDigitalTwinService, train_anomaly_model
from .services.data_sources import OpenRouteServiceClient, CopernicusMarineClient, HORMUZ_PORTS


# ---------------------------------------------------------------------------
# Database Initialization
# ---------------------------------------------------------------------------

models.Base.metadata.create_all(bind=engine)

# ---------------------------------------------------------------------------
# Lifespan: Load ML Models & Seed DB
# ---------------------------------------------------------------------------

ML_MODELS: dict = {}

def load_ml_models():
    """Load trained sklearn models from disk."""
    model_dir = os.path.join(os.path.dirname(__file__), "..", "..", "models")
    model_dir = os.path.normpath(model_dir)
    
    for name, fname in [
        ("congestion", "congestion_model.pkl"),
        ("risk", "risk_model.pkl"),
        ("anomaly", "anomaly_model.pkl"),
    ]:
        path = os.path.join(model_dir, fname)
        if os.path.exists(path):
            with open(path, "rb") as f:
                ML_MODELS[name] = pickle.load(f)
            print(f"[ML] Loaded {name} model from {path}")
        else:
            print(f"[ML] WARNING: {name} model not found at {path}. Run train.py first.")

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown lifecycle handler."""
    print("[LodeStar] Starting up backend services...")
    load_ml_models()
    
    # Seed initial price data if DB is empty
    db = SessionLocal()
    try:
        existing = crud.get_latest_price(db)
        if not existing:
            initial_price = schemas.EnergyPriceCreate(
                brent=85.10,
                wti=81.25,
                brent_change=1.20,
                wti_change=0.90,
                last_updated=datetime.utcnow().isoformat(),
            )
            crud.create_price_record(db, initial_price)
            print("[DB] Seeded initial price data.")
    finally:
        db.close()
    
    print("[LodeStar] Backend ready.")
    yield
    print("[LodeStar] Shutting down...")

# ---------------------------------------------------------------------------
# FastAPI App
# ---------------------------------------------------------------------------

app = FastAPI(
    title="LodeStar Maritime Intelligence API",
    description="Production-grade AI-powered Geospatial Maritime Decision Intelligence Platform",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — allow Next.js dev server and production domain
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "https://lodestar.vercel.app",
        "*",  # Allow all for development
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Dependency
# ---------------------------------------------------------------------------

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------

@app.get("/health", tags=["System"])
async def health_check():
    """Returns server health and loaded ML model status."""
    return {
        "status": "operational",
        "timestamp": datetime.utcnow().isoformat(),
        "ml_models": {
            "congestion": "congestion" in ML_MODELS,
            "risk": "risk" in ML_MODELS,
            "anomaly": "anomaly" in ML_MODELS,
        },
        "openai_configured": bool(settings.OPENAI_API_KEY),
        "aisstream_configured": bool(settings.AISSTREAM_API_KEY),
    }

# ---------------------------------------------------------------------------
# Vessel Endpoints
# ---------------------------------------------------------------------------

@app.get("/api/vessels", response_model=list[schemas.VesselResponse], tags=["Vessels"])
def get_vessels(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    """Get all tracked vessels from database."""
    return crud.get_vessels(db, skip=skip, limit=limit)

@app.get("/api/vessels/{mmsi}", response_model=schemas.VesselResponse, tags=["Vessels"])
def get_vessel(mmsi: str, db: Session = Depends(get_db)):
    """Get a specific vessel by MMSI."""
    vessel = crud.get_vessel(db, mmsi=mmsi)
    if not vessel:
        raise HTTPException(status_code=404, detail=f"Vessel {mmsi} not found")
    return vessel

@app.post("/api/vessels", response_model=schemas.VesselResponse, tags=["Vessels"])
def upsert_vessel(vessel: schemas.VesselCreate, db: Session = Depends(get_db)):
    """Create or update a vessel record."""
    return crud.create_or_update_vessel(db, vessel=vessel)

# ---------------------------------------------------------------------------
# Alert Endpoints
# ---------------------------------------------------------------------------

@app.get("/api/alerts", response_model=list[schemas.AlertResponse], tags=["Alerts"])
def get_alerts(limit: int = 20, db: Session = Depends(get_db)):
    """Get recent geopolitical alerts, newest first."""
    return crud.get_alerts(db, limit=limit)

@app.post("/api/alerts", response_model=schemas.AlertResponse, tags=["Alerts"])
def create_alert(alert: schemas.AlertCreate, db: Session = Depends(get_db)):
    """Store a new geopolitical alert."""
    return crud.create_alert(db, alert=alert)

# ---------------------------------------------------------------------------
# Energy Prices
# ---------------------------------------------------------------------------

@app.get("/api/prices", tags=["Market"])
def get_prices(db: Session = Depends(get_db)):
    """Returns latest energy prices from DB or live fallback."""
    price = crud.get_latest_price(db)
    if price:
        return {
            "brent": price.brent,
            "wti": price.wti,
            "brentChange": price.brent_change,
            "wtiChange": price.wti_change,
            "lastUpdated": price.last_updated,
        }
    
    # Fallback to static values
    return {
        "brent": 85.10,
        "wti": 81.25,
        "brentChange": 1.20,
        "wtiChange": 0.90,
        "lastUpdated": datetime.utcnow().isoformat(),
    }

# ---------------------------------------------------------------------------
# Economic Indicators
# ---------------------------------------------------------------------------
import aiohttp

# ---------------------------------------------------------------------------
# Economic Indicators (FRED + EIA live data)
# ---------------------------------------------------------------------------

_indicators_cache: dict = {}
_indicators_cache_ts: float = 0.0
INDICATORS_CACHE_TTL = 3600  # 1 hour

@app.get("/api/indicators", tags=["Market"])
async def get_indicators():
    """Returns macro-economic indicators from FRED and EIA APIs with 1-hour cache."""
    import time
    global _indicators_cache, _indicators_cache_ts

    now = time.time()
    if _indicators_cache and (now - _indicators_cache_ts) < INDICATORS_CACHE_TTL:
        return _indicators_cache

    # Defaults in case APIs fail
    result = {
        "inflationRate": 5.1,
        "interestRate": 6.5,
        "dollarIndex": 104.2,
        "petroleumInventory": 425.6,
        "crudeProduction": 12.1,
        "lastUpdated": datetime.utcnow().isoformat(),
        "sources": []
    }

    fred_key = settings.FRED_API_KEY
    eia_key = settings.EIA_API_KEY

    timeout = aiohttp.ClientTimeout(total=8)

    async with aiohttp.ClientSession(timeout=timeout) as session:
        # --- FRED: CPI (CPIAUCSL) ---
        if fred_key:
            try:
                fred_url = (
                    f"https://api.stlouisfed.org/fred/series/observations"
                    f"?series_id=CPIAUCSL&api_key={fred_key}&sort_order=desc&limit=2&file_type=json"
                )
                async with session.get(fred_url) as r:
                    if r.status == 200:
                        obs = (await r.json()).get("observations", [])
                        if len(obs) >= 2:
                            latest = float(obs[0]["value"])
                            prev   = float(obs[1]["value"])
                            result["inflationRate"] = round((latest - prev) / prev * 1200, 2)  # annualised %
                            result["sources"].append("FRED-CPI")
            except Exception as e:
                print(f"[FRED CPI] Error: {e}")

            try:
                # FRED: Federal Funds Rate (FEDFUNDS)
                ff_url = (
                    f"https://api.stlouisfed.org/fred/series/observations"
                    f"?series_id=FEDFUNDS&api_key={fred_key}&sort_order=desc&limit=1&file_type=json"
                )
                async with session.get(ff_url) as r:
                    if r.status == 200:
                        obs = (await r.json()).get("observations", [])
                        if obs:
                            result["interestRate"] = round(float(obs[0]["value"]), 2)
                            result["sources"].append("FRED-FEDFUNDS")
            except Exception as e:
                print(f"[FRED FEDFUNDS] Error: {e}")

            try:
                # FRED: US Dollar Index proxy (DTWEXBGS)
                dx_url = (
                    f"https://api.stlouisfed.org/fred/series/observations"
                    f"?series_id=DTWEXBGS&api_key={fred_key}&sort_order=desc&limit=1&file_type=json"
                )
                async with session.get(dx_url) as r:
                    if r.status == 200:
                        obs = (await r.json()).get("observations", [])
                        if obs:
                            result["dollarIndex"] = round(float(obs[0]["value"]), 2)
                            result["sources"].append("FRED-DXY")
            except Exception as e:
                print(f"[FRED DXY] Error: {e}")

        # --- EIA: Crude Oil Stocks + Production ---
        if eia_key:
            try:
                eia_url = (
                    f"https://api.eia.gov/v2/petroleum/stoc/wstk/data/"
                    f"?api_key={eia_key}&frequency=weekly&data[0]=value"
                    f"&facets[duoarea][]=NUS&facets[product][]=EPC0"
                    f"&sort[0][column]=period&sort[0][direction]=desc&length=1"
                )
                async with session.get(eia_url) as r:
                    if r.status == 200:
                        records = (await r.json()).get("response", {}).get("data", [])
                        if records:
                            raw = float(records[0]["value"])
                            result["petroleumInventory"] = round(raw / 1000, 1)
                            result["sources"].append("EIA-Stocks")
            except Exception as e:
                print(f"[EIA Stocks] Error: {e}")

            try:
                prod_url = (
                    f"https://api.eia.gov/v2/petroleum/prod/wdprd/data/"
                    f"?api_key={eia_key}&frequency=weekly&data[0]=value"
                    f"&facets[duoarea][]=NUS&facets[product][]=EPC0"
                    f"&sort[0][column]=period&sort[0][direction]=desc&length=1"
                )
                async with session.get(prod_url) as r:
                    if r.status == 200:
                        records = (await r.json()).get("response", {}).get("data", [])
                        if records:
                            raw = float(records[0]["value"])
                            result["crudeProduction"] = round(raw / 1000, 2)
                            result["sources"].append("EIA-Production")
            except Exception as e:
                print(f"[EIA Prod] Error: {e}")

    result["lastUpdated"] = datetime.utcnow().isoformat()
    _indicators_cache = result
    _indicators_cache_ts = now
    return result


# ---------------------------------------------------------------------------
# ML Prediction Endpoints
# ---------------------------------------------------------------------------

@app.get("/api/ml/congestion", tags=["ML Intelligence"])
async def predict_congestion(
    wind_speed: float = Query(18.0, description="Wind speed in knots"),
    visibility: float = Query(8.0, description="Visibility in km"),
    num_ships: int = Query(35, description="Number of ships in Hormuz box"),
    wave_height: float = Query(1.8, description="Wave height in meters"),
    conflict_level: float = Query(3.0, description="Conflict level 0-10"),
):
    """
    Predict port congestion delay using trained Random Forest model.
    Returns estimated delay in days.
    """
    model = ML_MODELS.get("congestion")
    if model is None:
        return {
            "predicted_delay_days": 1.5,
            "model_status": "not_loaded",
            "message": "Run backend/app/ml/train.py to train models",
        }
    
    X = np.array([[wind_speed, visibility, num_ships, wave_height, conflict_level]])
    delay = float(model.predict(X)[0])
    
    return {
        "predicted_delay_days": round(delay, 2),
        "model_status": "loaded",
        "inputs": {
            "wind_speed": wind_speed,
            "visibility": visibility,
            "num_ships": num_ships,
            "wave_height": wave_height,
            "conflict_level": conflict_level,
        },
    }

@app.get("/api/ml/risk", tags=["ML Intelligence"])
async def predict_risk(
    news_volume: float = Query(1.5, description="News volume anomaly z-score"),
    news_sentiment: float = Query(-3.0, description="News sentiment -10 to +10"),
    price_spike: float = Query(10.0, description="Oil price spike %"),
    sanctions_idx: float = Query(50.0, description="Sanctions index 0-100"),
    incident_severity: float = Query(2.0, description="Incident severity 0-10"),
):
    """
    Predict geopolitical risk escalation using trained Logistic Regression.
    Returns 0=Stable, 1=Escalating with probability.
    """
    model = ML_MODELS.get("risk")
    if model is None:
        return {
            "escalation_class": 0,
            "label": "STABLE",
            "model_status": "not_loaded",
            "message": "Run backend/app/ml/train.py to train models",
        }
    
    X = np.array([[news_volume, news_sentiment, price_spike, sanctions_idx, incident_severity]])
    escalation = int(model.predict(X)[0])
    proba = model.predict_proba(X)[0]
    
    return {
        "escalation_class": escalation,
        "label": "ESCALATING" if escalation == 1 else "STABLE",
        "probability_stable": round(float(proba[0]), 3),
        "probability_escalating": round(float(proba[1]), 3),
        "model_status": "loaded",
    }

@app.post("/api/ml/anomaly", tags=["ML Intelligence"])
async def detect_anomaly(
    speed_deviation: float = Query(0.0),
    heading_deviation: float = Query(0.0),
    lane_distance: float = Query(0.001),
):
    """
    Detect vessel navigation anomaly using Isolation Forest.
    Returns -1=Anomaly, 1=Normal.
    """
    model = ML_MODELS.get("anomaly")
    if model is None:
        return {"anomaly": False, "score": 0.0, "model_status": "not_loaded"}
    
    X = np.array([[speed_deviation, heading_deviation, lane_distance]])
    result = int(model.predict(X)[0])
    score = float(model.score_samples(X)[0])
    
    return {
        "anomaly": result == -1,
        "label": "ANOMALY DETECTED" if result == -1 else "Normal Navigation",
        "anomaly_score": round(score, 4),
        "model_status": "loaded",
    }

# ---------------------------------------------------------------------------
# Macro Simulation Save
# ---------------------------------------------------------------------------

@app.post("/api/simulation", response_model=schemas.MacroSimulationResponse, tags=["Simulation"])
def save_simulation(sim: schemas.MacroSimulationCreate, db: Session = Depends(get_db)):
    """Save a what-if scenario simulation result to database."""
    return crud.save_simulation(db, sim=sim)

@app.get("/api/simulation", tags=["Simulation"])
def get_simulations(db: Session = Depends(get_db)):
    """Retrieve recent simulation history."""
    sims = crud.get_simulations(db)
    return sims

# ---------------------------------------------------------------------------
# AI Intelligence Chat (LangGraph)
# ---------------------------------------------------------------------------

@app.post("/api/chat", response_model=schemas.ChatResponse, tags=["AI Intelligence"])
async def ai_chat(request: schemas.ChatRequest, db: Session = Depends(get_db)):
    """
    Process a maritime intelligence query through the LangGraph multi-agent pipeline.
    Supports market analysis, logistics assessment, and macroeconomic impact analysis.
    """
    # Fetch current context from DB
    latest_price = crud.get_latest_price(db)
    prices_ctx = None
    if latest_price:
        prices_ctx = {
            "brent": latest_price.brent,
            "wti": latest_price.wti,
        }
    
    vessel_count = len(crud.get_vessels(db, limit=500))
    vessel_ctx = {"total_ships": vessel_count}
    
    try:
        result = await run_intelligence_query(
            query=request.message,
            vessel_context=vessel_ctx,
            prices_context=prices_ctx,
            risk_score=34.0,  # Default; could be passed from frontend
        )
        return schemas.ChatResponse(
            response=result["response"],
            analysis=json.dumps({
                "market": result.get("market_analysis"),
                "logistics": result.get("logistics_analysis"),
                "macro": result.get("macro_analysis"),
                "citations": result.get("citations"),
                "confidence": result.get("confidence"),
                "timestamp": result.get("timestamp"),
            })
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI pipeline error: {str(e)}")

# ---------------------------------------------------------------------------
# Intelligent Agents & Advanced Sourcing/Routing APIs
# ---------------------------------------------------------------------------

@app.post("/api/agents/geopolitical-risk/analyze", tags=["Intelligent Agents"])
async def analyze_geopolitical_risk(query: str = Query("Analyze recent risk escalation signals in Hormuz Strait")):
    """Run Geopolitical Risk Intelligence Agent LangGraph workflow."""
    return await GeopoliticalRiskService.analyze_risk(query)

@app.post("/api/agents/geopolitical-risk/train", tags=["Intelligent Agents"])
async def train_geopolitical_risk_agent(news_volume_z: float = 1.5, news_sentiment: float = -3.0, 
                                       price_spike_pct: float = 10.0, sanctions_idx: float = 50.0, 
                                       incident_severity: float = 2.0):
    """Trigger the Geopolitical Risk Agent's Logistic Regression model retraining."""
    return train_risk_model(news_volume_z, news_sentiment, price_spike_pct, sanctions_idx, incident_severity)

@app.post("/api/agents/scenario-modeller/simulate", tags=["Intelligent Agents"])
async def simulate_disruption_scenario(disruption_percentage: float = 30.0, spr_days: float = 9.5, substitution_rate: float = 70.0):
    """Run Disruption Scenario Modeller simulation and forecast delays."""
    return await DisruptionScenarioService.simulate_scenario(disruption_percentage, spr_days, substitution_rate)

@app.post("/api/agents/scenario-modeller/train", tags=["Intelligent Agents"])
async def train_scenario_modeller_agent(wind_speed: float = 18.0, visibility: float = 8.0, 
                                       num_ships: int = 35, wave_height: float = 1.8, 
                                       conflict_level: float = 3.0):
    """Trigger the Disruption Scenario Agent's Random Forest regressor retraining."""
    return train_congestion_model(wind_speed, visibility, num_ships, wave_height, conflict_level)

@app.post("/api/agents/procurement-orchestrator/optimize", tags=["Intelligent Agents"])
async def optimize_procurement(risk_score: float = 34.2):
    """Optimize sourcing split and estimate dynamic costs under risk."""
    return await ProcurementOrchestratorService.optimize(risk_score)

@app.post("/api/agents/strategic-reserve/optimize", tags=["Intelligent Agents"])
async def optimize_strategic_reserve(risk_score: float = 34.2, substitution: float = 70.0, disruption: float = 30.0):
    """Determine optimal SPR drawdown release rates and projected cover days."""
    return await StrategicReserveService.optimize_reserves(risk_score, substitution, disruption)

@app.get("/api/agents/digital-twin/status", tags=["Intelligent Agents"])
async def get_digital_twin_status(mmsi: str = Query("419000123", description="Asset MMSI number")):
    """Check vessel telemetry and verify Isolation Forest navigational anomalies."""
    return await SupplyChainDigitalTwinService.get_twin_status(mmsi)

@app.post("/api/agents/digital-twin/train", tags=["Intelligent Agents"])
async def train_digital_twin_agent(speed_deviation: float = 0.0, heading_deviation: float = 0.0, lane_distance: float = 0.01):
    """Trigger the Digital Twin Agent's Isolation Forest model retraining."""
    return train_anomaly_model(speed_deviation, heading_deviation, lane_distance)

# ---------------------------------------------------------------------------
# Routing & Meteorological APIs
# ---------------------------------------------------------------------------

@app.get("/api/route/ports", tags=["Maritime Data"])
async def get_ports():
    """Retrieve regional oil ports from World Port Index."""
    return HORMUZ_PORTS

@app.post("/api/route/optimize", tags=["Maritime Routing"])
async def calculate_optimized_route(
    start_lat: float = Query(25.17),
    start_lng: float = Query(56.36),
    end_lat: float = Query(27.14),
    end_lng: float = Query(56.20),
    avoid_risk_zones: bool = Query(True)
):
    """Calculate safest shipping route using OpenRouteService with weather/geopolitical avoidance."""
    client = OpenRouteServiceClient()
    route = await client.get_route((start_lat, start_lng), (end_lat, end_lng), avoid_risk_zones)
    
    # Calculate route score metrics
    distance_km = len(route) * 8.5 # crude distance estimate
    current_penalty = 1.2 if avoid_risk_zones else 0.5
    weather_score = 9.0
    geopolitical_score = 10.0 - (5.0 if avoid_risk_zones else 9.5)
    
    overall_score = round((distance_km * 0.1) + (current_penalty * 2.0) + geopolitical_score, 1)
    
    return {
        "route_coordinates": route,
        "metrics": {
            "distance_km": round(distance_km, 1),
            "estimated_transit_hours": round(distance_km / 25.0, 1), # 13-14 knots average
            "overall_safety_score": overall_score,
            "geopolitical_threat_rating": "Low" if avoid_risk_zones else "Critical",
            "weather_delay_factor_hours": 0.5
        }
    }

@app.get("/api/route/conditions", tags=["Meteorology & Ocean currents"])
async def get_copernicus_conditions(lat: float = Query(26.56), lng: float = Query(56.25)):
    """Fetch live waves and current vectors from Copernicus Marine."""
    client = CopernicusMarineClient()
    return await client.get_ocean_conditions(lat, lng)

# ---------------------------------------------------------------------------
# NASA FIRMS — Active Fire / Thermal Anomaly Data (regional hazard layer)
# ---------------------------------------------------------------------------

_firms_cache: dict = {}
_firms_cache_ts: float = 0.0
FIRMS_CACHE_TTL = 3600  # 1 hour

@app.get("/api/hazards/fire", tags=["Hazards"])
async def get_nasa_firms(
    lat: float = Query(26.56, description="Center latitude"),
    lng: float = Query(56.25, description="Center longitude"),
    radius_km: float = Query(500.0, description="Search radius in km"),
):
    """Fetch active fire / thermal anomaly events from NASA FIRMS in the maritime region."""
    import time
    global _firms_cache, _firms_cache_ts

    now = time.time()
    cache_key = f"{lat:.1f}_{lng:.1f}"
    if cache_key in _firms_cache and (now - _firms_cache_ts) < FIRMS_CACHE_TTL:
        return _firms_cache[cache_key]

    firms_key = settings.NASA_FIRMS_API_KEY
    # FIRMS MAP_KEY endpoint for VIIRS_SNPP_NRT (near-real-time)
    # Source: https://firms.modaps.eosdis.nasa.gov/api/area/csv/{MAP_KEY}/VIIRS_SNPP_NRT/{area}/{days}
    # Area format: west,south,east,north (lng_min,lat_min,lng_max,lat_max)
    deg_offset = radius_km / 111.0  # approx degrees
    area = f"{lng-deg_offset:.2f},{lat-deg_offset:.2f},{lng+deg_offset:.2f},{lat+deg_offset:.2f}"

    result = {
        "events": [],
        "source": "nasa_firms",
        "area": area,
        "lastUpdated": datetime.utcnow().isoformat(),
    }

    if not firms_key:
        return result

    try:
        url = f"https://firms.modaps.eosdis.nasa.gov/api/area/csv/{firms_key}/VIIRS_SNPP_NRT/{area}/1"
        timeout = aiohttp.ClientTimeout(total=10)
        async with aiohttp.ClientSession(timeout=timeout) as session:
            async with session.get(url) as resp:
                if resp.status == 200:
                    text = await resp.text()
                    lines = text.strip().split("\n")
                    if len(lines) > 1:
                        headers = [h.strip() for h in lines[0].split(",")]
                        events = []
                        for row in lines[1:]:
                            parts = row.split(",")
                            if len(parts) >= len(headers):
                                try:
                                    rec = dict(zip(headers, parts))
                                    events.append({
                                        "lat": float(rec.get("latitude", 0)),
                                        "lng": float(rec.get("longitude", 0)),
                                        "brightness": float(rec.get("bright_ti4", 0)),
                                        "frp": float(rec.get("frp", 0)),
                                        "confidence": rec.get("confidence", "n"),
                                        "acq_date": rec.get("acq_date", ""),
                                        "satellite": "VIIRS S-NPP",
                                    })
                                except ValueError:
                                    continue
                        result["events"] = events[:100]  # cap at 100 events
    except Exception as e:
        print(f"[NASA FIRMS] Error: {e}")

    _firms_cache[cache_key] = result
    _firms_cache_ts = now
    return result

# ---------------------------------------------------------------------------
# Live News (NewsAPI.org — server side, no key exposure to browser)
# ---------------------------------------------------------------------------

_news_cache: dict = {"articles": [], "ts": 0.0}
NEWS_CACHE_TTL = 300  # 5 minutes

@app.get("/api/news", tags=["Intelligence"])
async def get_live_news(
    q: str = Query("Strait of Hormuz OR Iran OR UAE shipping OR maritime security OR oil tanker"),
    page_size: int = Query(20),
):
    """Fetch live geopolitical/maritime news via NewsAPI.org with 5-minute server-side cache."""
    import time

    now = time.time()
    if _news_cache["articles"] and (now - _news_cache["ts"]) < NEWS_CACHE_TTL:
        return {"status": "ok", "articles": _news_cache["articles"], "source": "cache"}

    news_key = settings.NEWS_API_KEY
    if not news_key:
        return {"status": "ok", "articles": [], "source": "no_key"}

    url = (
        f"https://newsapi.org/v2/everything"
        f"?q={q}&sortBy=publishedAt&language=en&pageSize={page_size}&apiKey={news_key}"
    )

    try:
        timeout = aiohttp.ClientTimeout(total=8)
        async with aiohttp.ClientSession(timeout=timeout) as session:
            async with session.get(url) as resp:
                if resp.status == 200:
                    data = await resp.json()
                    articles = [
                        {
                            "title": a.get("title"),
                            "description": a.get("description"),
                            "publishedAt": a.get("publishedAt"),
                            "source": a.get("source", {}).get("name"),
                            "url": a.get("url", "#"),
                            "urlToImage": a.get("urlToImage"),
                        }
                        for a in data.get("articles", [])
                    ]
                    _news_cache["articles"] = articles
                    _news_cache["ts"] = now
                    return {"status": "ok", "articles": articles, "source": "newsapi"}
                else:
                    return {"status": "ok", "articles": _news_cache.get("articles", []), "source": "fallback"}
    except Exception as e:
        print(f"[NewsAPI] Error: {e}")
        return {"status": "ok", "articles": _news_cache.get("articles", []), "source": "error"}

# ---------------------------------------------------------------------------
# Windy Point Forecast API — wind/wave forecast for Hormuz region
# ---------------------------------------------------------------------------

@app.get("/api/weather/windy", tags=["Meteorology & Ocean currents"])
async def get_windy_forecast(
    lat: float = Query(26.56),
    lng: float = Query(56.25),
    model: str = Query("gfs"),
):
    """Fetch Windy Point Forecast API data (wind, waves, pressure) for a coordinate."""
    windy_key = settings.WINDY_API_KEY
    if not windy_key:
        return {"error": "Windy API key not configured", "lat": lat, "lng": lng}

    url = "https://api.windy.com/api/point-forecast/v2"
    payload = {
        "lat": lat,
        "lon": lng,
        "model": model,
        "parameters": ["wind", "windGust", "pressure", "temp", "waves", "swell1"],
        "levels": ["surface"],
        "key": windy_key,
    }

    try:
        timeout = aiohttp.ClientTimeout(total=10)
        async with aiohttp.ClientSession(timeout=timeout) as session:
            async with session.post(url, json=payload) as resp:
                if resp.status == 200:
                    data = await resp.json()
                    # Extract latest timestep values
                    ts_list = data.get("ts", [])
                    wind_u = data.get("wind_u-surface", [])
                    wind_v = data.get("wind_v-surface", [])
                    pressure = data.get("pressure-surface", [])
                    temp = data.get("temp-surface", [])
                    waves = data.get("waves-surface", [])

                    def safe_first(lst):
                        return lst[0] if lst else None

                    wind_speed_ms = None
                    if wind_u and wind_v:
                        import math as _math
                        u, v = wind_u[0], wind_v[0]
                        wind_speed_ms = round(_math.sqrt(u**2 + v**2), 2)

                    return {
                        "lat": lat,
                        "lng": lng,
                        "model": model,
                        "wind_speed_ms": wind_speed_ms,
                        "wind_speed_knots": round(wind_speed_ms * 1.94384, 1) if wind_speed_ms else None,
                        "pressure_hpa": safe_first(pressure),
                        "temp_kelvin": safe_first(temp),
                        "temp_celsius": round(safe_first(temp) - 273.15, 1) if safe_first(temp) else None,
                        "wave_height_m": safe_first(waves),
                        "timestamp": ts_list[0] if ts_list else None,
                        "source": "windy_api",
                        "lastUpdated": datetime.utcnow().isoformat(),
                    }
                else:
                    err = await resp.text()
                    return {"error": f"Windy API {resp.status}: {err[:200]}", "lat": lat, "lng": lng}
    except Exception as e:
        return {"error": str(e), "lat": lat, "lng": lng}

# ---------------------------------------------------------------------------
# Alpha Vantage — Live Brent/WTI prices (server-side with 1h cache)
# ---------------------------------------------------------------------------

_av_cache: dict = {}
_av_cache_ts: float = 0.0
AV_CACHE_TTL = 3600

@app.get("/api/prices/live", tags=["Market"])
async def get_live_prices():
    """Fetch live Brent + WTI prices from Alpha Vantage with hourly server-side cache."""
    import time
    global _av_cache, _av_cache_ts

    now = time.time()
    if _av_cache and (now - _av_cache_ts) < AV_CACHE_TTL:
        return _av_cache

    av_key = settings.ALPHA_VANTAGE_API_KEY
    if not av_key:
        return {"brent": 85.10, "wti": 81.25, "source": "fallback"}

    base = "https://www.alphavantage.co/query"
    timeout = aiohttp.ClientTimeout(total=10)

    try:
        async with aiohttp.ClientSession(timeout=timeout) as session:
            async with session.get(f"{base}?function=BRENT&apikey={av_key}") as r_b:
                brent_data = (await r_b.json()).get("data", []) if r_b.status == 200 else []
            async with session.get(f"{base}?function=WTI&apikey={av_key}") as r_w:
                wti_data = (await r_w.json()).get("data", []) if r_w.status == 200 else []

        def safe_price(lst, idx=0):
            try:
                return round(float(lst[idx]["value"]), 2)
            except Exception:
                return None

        brent = safe_price(brent_data, 0)
        brent_prev = safe_price(brent_data, 1)
        wti = safe_price(wti_data, 0)
        wti_prev = safe_price(wti_data, 1)

        result = {
            "brent": brent or 85.10,
            "wti": wti or 81.25,
            "brentChange": round(brent - brent_prev, 2) if brent and brent_prev else 0.0,
            "wtiChange": round(wti - wti_prev, 2) if wti and wti_prev else 0.0,
            "source": "alpha_vantage",
            "lastUpdated": datetime.utcnow().isoformat(),
        }
        _av_cache = result
        _av_cache_ts = now
        return result
    except Exception as e:
        print(f"[Alpha Vantage] Error: {e}")
        return {"brent": 85.10, "wti": 81.25, "source": "fallback", "error": str(e)}

# ---------------------------------------------------------------------------
# WebSocket: Real-time AIS Vessel Streaming
# ---------------------------------------------------------------------------

class ConnectionManager:
    """Manages active WebSocket connections."""
    
    def __init__(self):
        self.active_connections: list[WebSocket] = []
    
    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
    
    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
    
    async def broadcast(self, data: dict):
        """Send vessel update to all connected clients."""
        disconnected = []
        for ws in self.active_connections:
            try:
                await ws.send_json(data)
            except Exception:
                disconnected.append(ws)
        for ws in disconnected:
            self.disconnect(ws)

manager = ConnectionManager()

@app.websocket("/ws/vessels")
async def vessels_websocket(websocket: WebSocket, db: Session = Depends(get_db)):
    """
    WebSocket endpoint for real-time vessel tracking.
    Streams vessel position updates to connected clients.
    """
    await manager.connect(websocket)
    
    try:
        # Send initial vessel snapshot from DB
        vessels = crud.get_vessels(db, limit=100)
        for vessel in vessels:
            await websocket.send_json({
                "type": "vessel_update",
                "data": {
                    "mmsi": vessel.mmsi,
                    "name": vessel.name,
                    "lat": vessel.lat,
                    "lng": vessel.lng,
                    "heading": vessel.heading,
                    "speed": vessel.speed,
                    "grade": vessel.grade,
                    "sanctioned": vessel.sanctioned,
                    "status": vessel.status,
                },
            })
        
        # Keep connection alive, listen for client messages
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            
            # Handle client-sent vessel updates (from AIS proxy)
            if message.get("type") == "vessel_update":
                vessel_data = message.get("data", {})
                try:
                    vessel_schema = schemas.VesselCreate(**vessel_data)
                    crud.create_or_update_vessel(db, vessel_schema)
                    # Broadcast to all other clients
                    await manager.broadcast({
                        "type": "vessel_update",
                        "data": vessel_data,
                    })
                except Exception:
                    pass  # Malformed data — ignore silently
    
    except WebSocketDisconnect:
        manager.disconnect(websocket)

# ---------------------------------------------------------------------------
# Entry Point for direct execution
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
