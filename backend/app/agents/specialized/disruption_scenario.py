"""
Disruption Scenario Modeller
Simulates chokepoint closures and forecasts maritime congestion delays.
Trains and deploys a Random Forest Regressor to forecast delay metrics.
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
from ... import models, schemas, crud

CONGESTION_MODEL_PATH = "models/congestion_model.pkl"

# ---------------------------------------------------------------------------
# Schemas & State
# ---------------------------------------------------------------------------

class ScenarioState(Dict[str, Any]):
    """State for Scenario Modeller Workflow."""
    disruption_pct: float
    spr_drawdown_days: float
    substitution_rate: float
    predicted_delay_days: float
    cpi_delta: float
    gdp_drag: float
    cad_increase: float
    risk_score: float
    comparison_summary: str
    explanation: str

# ---------------------------------------------------------------------------
# Training Pipeline
# ---------------------------------------------------------------------------

def train_congestion_model(wind_speed: float = 18.0, visibility: float = 8.0,
                           num_ships: int = 35, wave_height: float = 1.8,
                           conflict_level: float = 3.0) -> Dict[str, Any]:
    """Retrains the Random Forest Regressor for congestion forecasting."""
    from sklearn.ensemble import RandomForestRegressor
    
    np.random.seed(42)
    n_samples = 800
    
    # wind_speed, visibility, num_ships, wave_height, conflict_level
    X = np.zeros((n_samples, 5))
    X[:, 0] = np.random.uniform(5, 45, n_samples)
    X[:, 1] = np.random.uniform(1, 15, n_samples)
    X[:, 2] = np.random.randint(10, 80, n_samples)
    X[:, 3] = X[:, 0] * 0.08 + np.random.normal(0, 0.2, n_samples)
    X[:, 4] = np.random.uniform(0, 10, n_samples)
    
    y = (X[:, 0] * 0.04) + ((15 - X[:, 1]) * 0.06) + (X[:, 2] * 0.035) + (X[:, 3] * 0.18) + (X[:, 4] * 0.22) + np.random.normal(0, 0.1, n_samples)
    y = np.clip(y, 0.1, 15.0)
    
    # Combined with feedback data
    X_feed = np.array([[wind_speed, visibility, num_ships, wave_height, conflict_level]])
    y_feed = np.array([2.5]) # Custom benchmark anchor
    
    X_combined = np.vstack([X, X_feed])
    y_combined = np.hstack([y, y_feed])
    
    model = RandomForestRegressor(n_estimators=50, random_state=42)
    model.fit(X_combined, y_combined)
    
    os.makedirs("models", exist_ok=True)
    with open(CONGESTION_MODEL_PATH, "wb") as f:
        pickle.dump(model, f)
        
    return {
        "status": "success",
        "message": f"Congestion model trained with {len(y_combined)} records.",
        "r2_score": float(model.score(X_combined, y_combined))
    }

# ---------------------------------------------------------------------------
# LLM & Workflow Helpers
# ---------------------------------------------------------------------------

def _get_llm_client() -> Optional[OpenAI]:
    if settings.OPENAI_API_KEY:
        return OpenAI(api_key=settings.OPENAI_API_KEY)
    return None

def _load_congestion_model() -> Optional[Any]:
    if os.path.exists(CONGESTION_MODEL_PATH):
        with open(CONGESTION_MODEL_PATH, "rb") as f:
            return pickle.load(f)
    return None

# LangGraph Node Functions
def calculate_model_predictions(state: ScenarioState) -> ScenarioState:
    """Invokes Random Forest for congestion predictions."""
    model = _load_congestion_model()
    # Features: wind_speed, visibility, num_ships, wave_height, conflict_level
    wind = 18.0
    vis = 8.0
    ships = int(35 + (state["disruption_pct"] / 100) * 45) # correlation ships with disruption
    waves = 2.0
    conflict = float(state["disruption_pct"] / 10.0)
    
    if model:
        X = np.array([[wind, vis, ships, waves, conflict]])
        state["predicted_delay_days"] = round(float(model.predict(X)[0]), 2)
    else:
        # Fallback simulation math
        state["predicted_delay_days"] = round(1.5 + (state["disruption_pct"] / 10.0) * 1.2, 2)
        
    # Calculate economic dependencies
    crude_spike_pct = (state["disruption_pct"] / 100) * 45
    state["cpi_delta"] = round((crude_spike_pct / 10) * 0.35, 2)
    state["gdp_drag"] = round((crude_spike_pct / 10) * 0.15, 2)
    state["cad_increase"] = round((state["disruption_pct"] / 100) * 18.5, 2)
    state["risk_score"] = round(34.2 + (state["disruption_pct"] / 100) * 45.0, 1)
    
    return state

def generate_comparisons(state: ScenarioState) -> ScenarioState:
    """Generate comparative summary comparing current scenario with baseline (0% disruption)."""
    delay = state["predicted_delay_days"]
    cad = state["cad_increase"]
    gdp = state["gdp_drag"]
    
    state["comparison_summary"] = (
        f"Compared to Baseline: Delay increases by +{delay - 1.5:.1f} days. "
        f"Macro Account Deficit (CAD) worsens by +${cad:.1f}B. GDP growth drag stands at -{gdp:.2f}%."
    )
    return state

def llm_synthesis(state: ScenarioState) -> ScenarioState:
    """Invokes LLM to interpret macro cascading effects."""
    client = _get_llm_client()
    sys_prompt = "You are a senior energy economist and supply chain risk modeller. Synthesize the scenario in 3 sentences."
    user_prompt = f"""
    Disruption Modeller Results:
    - Disruption Level: {state['disruption_pct']}%
    - Predicted Congestion Delay: {state['predicted_delay_days']} days
    - India GDP Drag: -{state['gdp_drag']}%
    - India CAD Increase: +${state['cad_increase']}B
    - Comparison: {state['comparison_summary']}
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
            state["explanation"] = f"A {state['disruption_pct']}% Strait disruption causes substantial tanker queuing delays of {state['predicted_delay_days']} days. Escalating freight rates translate into a -{state['gdp_drag']}% growth penalty for the Indian economy."
    else:
        state["explanation"] = f"[Offline analysis] Scenario estimates significant delays and CAD escalation of ${state['cad_increase']}B."
        
    return state

# Graph assembly
def build_scenario_graph():
    builder = StateGraph(ScenarioState)
    builder.add_node("predict", calculate_model_predictions)
    builder.add_node("compare", generate_comparisons)
    builder.add_node("synthesis", llm_synthesis)
    
    builder.set_entry_point("predict")
    builder.add_edge("predict", "compare")
    builder.add_edge("compare", "synthesis")
    builder.add_edge("synthesis", END)
    
    return builder.compile()

scenario_graph = build_scenario_graph()

# ---------------------------------------------------------------------------
# Service Class
# ---------------------------------------------------------------------------

class DisruptionScenarioService:
    @staticmethod
    async def simulate_scenario(disruption_pct: float, spr_days: float, substitution_rate: float) -> Dict[str, Any]:
        initial_state = ScenarioState(
            disruption_pct=disruption_pct,
            spr_drawdown_days=spr_days,
            substitution_rate=substitution_rate,
            predicted_delay_days=0.0,
            cpi_delta=0.0,
            gdp_drag=0.0,
            cad_increase=0.0,
            risk_score=0.0,
            comparison_summary="",
            explanation=""
        )
        res = await scenario_graph.ainvoke(initial_state)
        
        # Save to SQLite DB using the correct Pydantic schema
        db = SessionLocal()
        try:
            sim_schema = schemas.MacroSimulationCreate(
                disruption_percentage=disruption_pct,
                spr_drawdown_days=spr_days,
                substitution_rate=substitution_rate,
                risk_score=res["risk_score"],
                cpi_delta=res["cpi_delta"],
                gdp_drag=res["gdp_drag"],
                cad_increase=res["cad_increase"]
            )
            crud.save_simulation(db, sim_schema)
        finally:
            db.close()
            
        return {
            "disruption_percentage": disruption_pct,
            "spr_drawdown_days": spr_days,
            "substitution_rate": substitution_rate,
            "predicted_delay_days": res["predicted_delay_days"],
            "risk_score": res["risk_score"],
            "cpi_delta": res["cpi_delta"],
            "gdp_drag": res["gdp_drag"],
            "cad_increase": res["cad_increase"],
            "comparison_summary": res["comparison_summary"],
            "explanation": res["explanation"]
        }
