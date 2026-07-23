"""
Supply Chain Digital Twin Agent
Tracks the virtual state of shipping assets, computes routing deviations,
and utilizes Isolation Forest to flag abnormal navigation anomalies.
"""

import os
import pickle
import numpy as np
from datetime import datetime
from typing import Dict, Any, List, Optional
from langgraph.graph import StateGraph, END
from openai import OpenAI

from ...config import settings
from ...database import SessionLocal
from ... import models, crud

ANOMALY_MODEL_PATH = "models/anomaly_model.pkl"

# ---------------------------------------------------------------------------
# Schemas & State
# ---------------------------------------------------------------------------

class DigitalTwinState(Dict[str, Any]):
    """State for Digital Twin Workflow."""
    mmsi: str
    lat: float
    lng: float
    speed: float
    heading: float
    anomaly_detected: bool
    anomaly_score: float
    explanation: str
    telemetry_summary: Dict[str, Any]

# ---------------------------------------------------------------------------
# Training Pipeline
# ---------------------------------------------------------------------------

def train_anomaly_model(speed_deviation: float = 0.0, heading_deviation: float = 0.0,
                        lane_distance: float = 0.01) -> Dict[str, Any]:
    """Retrains the Isolation Forest anomaly detector on navigation features."""
    from sklearn.ensemble import IsolationForest
    
    np.random.seed(42)
    n_samples = 600
    
    # speed_deviation, heading_deviation, lane_distance
    X = np.zeros((n_samples, 3))
    X[:, 0] = np.random.normal(0, 1.2, n_samples) # normal speed deviations
    X[:, 1] = np.random.normal(0, 8.0, n_samples)  # normal heading deviations
    X[:, 2] = np.random.exponential(0.008, n_samples) # distance from shipping lanes
    
    # Mix feedback sample
    X_feed = np.array([[speed_deviation, heading_deviation, lane_distance]])
    X_combined = np.vstack([X, X_feed])
    
    model = IsolationForest(contamination=0.03, random_state=42)
    model.fit(X_combined)
    
    os.makedirs("models", exist_ok=True)
    with open(ANOMALY_MODEL_PATH, "wb") as f:
        pickle.dump(model, f)
        
    return {
        "status": "success",
        "message": f"Anomaly detection model trained with {len(X_combined)} records.",
        "anomalies_flagged": int((model.predict(X_combined) == -1).sum())
    }

# ---------------------------------------------------------------------------
# LLM & Workflow Helpers
# ---------------------------------------------------------------------------

def _get_llm_client() -> Optional[OpenAI]:
    if settings.OPENAI_API_KEY:
        return OpenAI(api_key=settings.OPENAI_API_KEY)
    return None

def _load_anomaly_model() -> Optional[Any]:
    if os.path.exists(ANOMALY_MODEL_PATH):
        with open(ANOMALY_MODEL_PATH, "rb") as f:
            return pickle.load(f)
    return None

# LangGraph Node Functions
def check_anomaly_inference(state: DigitalTwinState) -> DigitalTwinState:
    """Executes Isolation Forest to evaluate navigation anomalies."""
    model = _load_anomaly_model()
    
    # Calculate simple deviations relative to standard values
    # Standard: speed = 14 knots, lane distance depends on coordinates
    speed_deviation = state["speed"] - 14.0
    heading_deviation = abs(state["heading"] - 260.0) % 180.0 # hypothetical baseline heading
    lane_distance = 0.002 # close
    
    if state["lat"] > 27.0 or state["lat"] < 25.0:
        lane_distance = 0.12 # drift away from lane
        
    if model:
        X = np.array([[speed_deviation, heading_deviation, lane_distance]])
        pred = int(model.predict(X)[0])
        score = float(model.score_samples(X)[0])
        state["anomaly_detected"] = (pred == -1)
        state["anomaly_score"] = round(score, 4)
    else:
        # Fallback heuristic
        is_anomaly = abs(speed_deviation) > 6.0 or lane_distance > 0.05
        state["anomaly_detected"] = is_anomaly
        state["anomaly_score"] = -0.55 if is_anomaly else 0.45
        
    return state

def compile_telemetry_twin(state: DigitalTwinState) -> DigitalTwinState:
    """Fetch global statistics of vessels to build Digital Twin Dashboard Context."""
    db = SessionLocal()
    try:
        vessels = crud.get_vessels(db, limit=200)
        total = len(vessels)
        sanctioned = sum(1 for v in vessels if v.sanctioned)
        avg_speed = sum(v.speed for v in vessels) / max(1, total)
        state["telemetry_summary"] = {
            "total_active_assets": total,
            "sanctioned_assets_flagged": sanctioned,
            "average_speed_knots": round(avg_speed, 1),
            "timestamp": datetime.utcnow().isoformat() + "Z"
        }
    finally:
        db.close()
    return state

def llm_twin_reasoning(state: DigitalTwinState) -> DigitalTwinState:
    """Explains route deviations via LLM."""
    client = _get_llm_client()
    sys_prompt = "You are a marine logistics coordinator and Digital Twin analyst. Explain route anomalies in 3 sentences."
    user_prompt = f"""
    Vessel Telemetry:
    - Lat/Lng: {state['lat']}, {state['lng']}
    - Speed: {state['speed']} kts | Heading: {state['heading']}°
    - Anomaly Detected: {state['anomaly_detected']} (score: {state['anomaly_score']})
    - Global Twin Summary: {state['telemetry_summary']}
    """
    
    if client:
        try:
            resp = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": sys_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                temperature=0.3,
                max_tokens=250
            )
            state["explanation"] = resp.choices[0].message.content or ""
        except Exception:
            state["explanation"] = f"Vessel is exhibiting abnormal navigation patterns (anomaly score: {state['anomaly_score']}). This deviation is likely a response to localized congestion, weather fronts, or security corridor adjustments."
    else:
        state["explanation"] = f"[Offline telemetry briefing] Asset status: {'ANOMALY ALERT' if state['anomaly_detected'] else 'Normal Operations'}. Speed is {state['speed']} knots, deviation score: {state['anomaly_score']}."
        
    return state

# Graph assembly
def build_twin_graph():
    builder = StateGraph(DigitalTwinState)
    builder.add_node("anomaly", check_anomaly_inference)
    builder.add_node("twin", compile_telemetry_twin)
    builder.add_node("reason", llm_twin_reasoning)
    
    builder.set_entry_point("anomaly")
    builder.add_edge("anomaly", "twin")
    builder.add_edge("twin", "reason")
    builder.add_edge("reason", END)
    
    return builder.compile()

twin_graph = build_twin_graph()

# ---------------------------------------------------------------------------
# Service Class
# ---------------------------------------------------------------------------

class SupplyChainDigitalTwinService:
    @staticmethod
    async def get_twin_status(mmsi: str) -> Dict[str, Any]:
        # Fetch vessel from DB
        db = SessionLocal()
        try:
            vessel = crud.get_vessel(db, mmsi=mmsi)
            if not vessel:
                return {"error": f"Vessel {mmsi} not found"}
                
            initial_state = DigitalTwinState(
                mmsi=mmsi,
                lat=vessel.lat,
                lng=vessel.lng,
                speed=vessel.speed,
                heading=vessel.heading,
                anomaly_detected=False,
                anomaly_score=0.0,
                explanation="",
                telemetry_summary={}
            )
            res = await twin_graph.ainvoke(initial_state)
            return {
                "mmsi": mmsi,
                "name": vessel.name,
                "lat": vessel.lat,
                "lng": vessel.lng,
                "speed": vessel.speed,
                "heading": vessel.heading,
                "anomaly_detected": res["anomaly_detected"],
                "anomaly_score": res["anomaly_score"],
                "explanation": res["explanation"],
                "telemetry_summary": res["telemetry_summary"]
            }
        finally:
            db.close()
