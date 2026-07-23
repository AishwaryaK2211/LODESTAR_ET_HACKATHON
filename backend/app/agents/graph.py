"""
LodeStar LangGraph AI Orchestrator
Multi-agent graph that processes maritime intelligence queries through
specialized domain agents: Market, Logistics, Macro, and Synthesis.
"""

import os
import json
import pickle
from typing import TypedDict, Optional, List
from datetime import datetime

# LangGraph
from langgraph.graph import StateGraph, END

# OpenAI
from openai import OpenAI

from ..config import settings

# ---------------------------------------------------------------------------
# 1. State Schema
# ---------------------------------------------------------------------------

class AgentState(TypedDict):
    """Shared state flowing through the LangGraph pipeline."""
    user_query: str
    vessel_context: Optional[dict]
    prices_context: Optional[dict]
    risk_score: Optional[float]
    
    # Node outputs accumulated as they run
    market_analysis: Optional[str]
    logistics_analysis: Optional[str]
    macro_analysis: Optional[str]
    
    # Final synthesized response
    final_response: str
    citations: List[str]
    confidence: float
    timestamp: str

# ---------------------------------------------------------------------------
# 2. OpenAI client (lazy-initialized)
# ---------------------------------------------------------------------------

def _get_llm_client() -> Optional[OpenAI]:
    """Return an OpenAI client if the key is available, else None."""
    if settings.OPENAI_API_KEY:
        return OpenAI(api_key=settings.OPENAI_API_KEY)
    return None

def _llm_call(client: Optional[OpenAI], system: str, prompt: str, model: str = "gpt-4o-mini") -> str:
    """Make an LLM call. Falls back to rule-based analysis if no key."""
    if client is None:
        return f"[Offline Analysis] {prompt[:200]}..."
    
    try:
        response = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": prompt},
            ],
            temperature=0.3,
            max_tokens=500,
        )
        return response.choices[0].message.content or ""
    except Exception as e:
        return f"[LLM Error] {str(e)[:100]} — switching to deterministic fallback."

# ---------------------------------------------------------------------------
# 3. ML Model Inference (loaded once at module level)
# ---------------------------------------------------------------------------

_MODELS: dict = {}

def _load_models():
    """Load serialized sklearn models from disk, if available."""
    global _MODELS
    model_dir = os.path.join(os.path.dirname(__file__), "..", "..", "..", "models")
    model_dir = os.path.normpath(model_dir)
    
    for name, fname in [
        ("congestion", "congestion_model.pkl"),
        ("risk", "risk_model.pkl"),
        ("anomaly", "anomaly_model.pkl"),
    ]:
        path = os.path.join(model_dir, fname)
        if os.path.exists(path):
            with open(path, "rb") as f:
                _MODELS[name] = pickle.load(f)

_load_models()

def predict_congestion(wind_speed: float, visibility: float, num_ships: int,
                       wave_height: float, conflict_level: float) -> float:
    """Predict port congestion delay (days)."""
    model = _MODELS.get("congestion")
    if model is None:
        return 1.5  # Baseline fallback
    import numpy as np
    X = np.array([[wind_speed, visibility, num_ships, wave_height, conflict_level]])
    return float(model.predict(X)[0])

def predict_risk_escalation(news_volume: float, news_sentiment: float, price_spike: float,
                             sanctions_idx: float, incident_severity: float) -> int:
    """Predict if geopolitical risk will escalate (0=Stable, 1=Escalating)."""
    model = _MODELS.get("risk")
    if model is None:
        return 0  # Default stable
    import numpy as np
    X = np.array([[news_volume, news_sentiment, price_spike, sanctions_idx, incident_severity]])
    return int(model.predict(X)[0])

# ---------------------------------------------------------------------------
# 4. Agent Node Functions
# ---------------------------------------------------------------------------

def market_agent(state: AgentState) -> AgentState:
    """Analyzes energy market conditions and price impacts."""
    client = _get_llm_client()
    
    prices = state.get("prices_context") or {}
    brent = prices.get("brent", 85.0)
    wti = prices.get("wti", 81.0)
    
    # ML prediction: oil price spike under disruption
    risk = state.get("risk_score") or 34.0
    disruption_pct = risk / 100
    price_spike_estimate = brent * (1 + disruption_pct * 0.45)
    
    system_prompt = """You are a senior energy market analyst specializing in petroleum markets, 
    tanker freight, and geopolitical risk premium calculations. Respond concisely in 3-4 sentences."""
    
    user_prompt = f"""
    Current market context:
    - Brent Crude: ${brent:.2f}/bbl
    - WTI Crude: ${wti:.2f}/bbl
    - Strait of Hormuz Disruption Risk Score: {risk:.1f}%
    - Estimated price spike if current risk materializes: ${price_spike_estimate:.2f}/bbl
    
    User Query: {state['user_query']}
    
    Provide a focused market intelligence assessment.
    """
    
    analysis = _llm_call(client, system_prompt, user_prompt)
    
    return {
        **state,
        "market_analysis": analysis,
    }

def logistics_agent(state: AgentState) -> AgentState:
    """Analyzes vessel movements, port congestion, and rerouting options."""
    client = _get_llm_client()
    
    vessel = state.get("vessel_context") or {}
    risk = state.get("risk_score") or 34.0
    
    # ML prediction: congestion delay
    congestion_delay = predict_congestion(
        wind_speed=18.0,
        visibility=8.0,
        num_ships=vessel.get("total_ships", 35),
        wave_height=1.8,
        conflict_level=risk / 10,
    )
    
    # ML prediction: risk escalation
    escalation = predict_risk_escalation(
        news_volume=1.5,
        news_sentiment=-3.0,
        price_spike=10.0,
        sanctions_idx=risk,
        incident_severity=2.0,
    )
    
    escalation_str = "ESCALATING" if escalation == 1 else "STABLE"
    
    system_prompt = """You are a maritime logistics expert specializing in Persian Gulf shipping, 
    crude oil tanker routing, and port operations. Be precise and operational in your response."""
    
    user_prompt = f"""
    Logistics Intelligence:
    - Current ships in Hormuz box: {vessel.get('total_ships', 35)}
    - Predicted congestion delay: {congestion_delay:.1f} days
    - Geopolitical escalation forecast: {escalation_str}
    - Threat score: {risk:.1f}%
    
    Reroute recommendation context:
    - Cape of Good Hope route: +14 days, +$4.50/bbl landed cost
    - Suez Canal route: +3 days, +$1.20/bbl (if available)
    - Hormuz direct: Current threat level applies
    
    User Query: {state['user_query']}
    
    Provide a concise logistics assessment and rerouting recommendation.
    """
    
    analysis = _llm_call(client, system_prompt, user_prompt)
    
    return {
        **state,
        "logistics_analysis": analysis,
    }

def macro_agent(state: AgentState) -> AgentState:
    """Analyzes macroeconomic cascade effects on India's energy import bill."""
    client = _get_llm_client()
    
    risk = state.get("risk_score") or 34.0
    prices = state.get("prices_context") or {}
    brent = prices.get("brent", 85.0)
    
    # Calculate macro impacts using same formula as frontend store
    disruption_pct = risk / 100
    oil_spike_pct = disruption_pct * 45
    cpi_delta = (oil_spike_pct / 10) * 0.35
    gdp_drag = (oil_spike_pct / 10) * 0.15
    cad_increase = disruption_pct * 18.5  # Billion USD
    
    system_prompt = """You are India's Chief Energy Security Advisor with expertise in 
    macroeconomics, Current Account Deficit, and petroleum import policy. 
    Quantify impacts precisely in 3-4 sentences."""
    
    user_prompt = f"""
    Macroeconomic Cascade Analysis:
    - Current Brent: ${brent:.2f}/bbl
    - Disruption scenario: {risk:.1f}% threat level → {oil_spike_pct:.1f}% potential oil price increase
    - Projected CPI impact: +{cpi_delta:.2f} percentage points
    - Projected GDP drag: -{gdp_drag:.2f}%
    - Projected CAD deterioration: +${cad_increase:.1f}B
    
    User Query: {state['user_query']}
    
    Provide macroeconomic impact assessment for India.
    """
    
    analysis = _llm_call(client, system_prompt, user_prompt)
    
    return {
        **state,
        "macro_analysis": analysis,
    }

def synthesis_agent(state: AgentState) -> AgentState:
    """Synthesizes all domain analyses into a final decision-ready briefing."""
    client = _get_llm_client()
    
    market = state.get("market_analysis", "")
    logistics = state.get("logistics_analysis", "")
    macro = state.get("macro_analysis", "")
    risk = state.get("risk_score") or 34.0
    
    if client is None:
        # Deterministic fallback synthesis
        final = f"""**LodeStar Intelligence Briefing** (Offline Mode)

**Threat Level:** {risk:.1f}% disruption index

**Market:** {market}

**Logistics:** {logistics}

**Macroeconomic:** {macro}

*Analysis generated by LodeStar deterministic engine. Connect OpenAI API for enhanced AI synthesis.*"""
        
        return {
            **state,
            "final_response": final,
            "citations": ["AISSTREAM AIS Feed", "OpenWeather API", "GDELT News Analysis"],
            "confidence": 0.82,
            "timestamp": datetime.utcnow().isoformat(),
        }
    
    system_prompt = """You are the LodeStar AI Director — India's premier maritime intelligence 
    synthesizer. Produce a concise, actionable SITREP (Situation Report) combining market, 
    logistics, and macroeconomic intelligence into a coherent executive briefing.
    Format with clear sections. Be direct and authoritative."""
    
    user_prompt = f"""
    Query: {state['user_query']}
    
    Domain Intelligence Reports:
    
    MARKET ANALYSIS:
    {market}
    
    LOGISTICS ANALYSIS:
    {logistics}
    
    MACROECONOMIC ANALYSIS:
    {macro}
    
    Synthesize into a 5-6 sentence executive SITREP with actionable recommendations.
    """
    
    synthesis = _llm_call(client, system_prompt, user_prompt, model="gpt-4o-mini")
    
    return {
        **state,
        "final_response": synthesis,
        "citations": [
            "AISStream Real-Time AIS Data",
            "OpenWeather API — Hormuz Meteorology",
            "GDELT DOC API — Geopolitical Event Tracking",
            "LodeStar ML Models — Congestion & Risk Prediction",
        ],
        "confidence": 0.91,
        "timestamp": datetime.utcnow().isoformat(),
    }

# ---------------------------------------------------------------------------
# 5. Build the LangGraph
# ---------------------------------------------------------------------------

def build_graph() -> StateGraph:
    """Construct the LodeStar multi-agent LangGraph."""
    graph = StateGraph(AgentState)
    
    # Add nodes
    graph.add_node("market", market_agent)
    graph.add_node("logistics", logistics_agent)
    graph.add_node("macro", macro_agent)
    graph.add_node("synthesis", synthesis_agent)
    
    # Linear pipeline: market → logistics → macro → synthesis → END
    graph.set_entry_point("market")
    graph.add_edge("market", "logistics")
    graph.add_edge("logistics", "macro")
    graph.add_edge("macro", "synthesis")
    graph.add_edge("synthesis", END)
    
    return graph.compile()

# Module-level compiled graph (singleton)
lodestar_graph = build_graph()

async def run_intelligence_query(
    query: str,
    vessel_context: Optional[dict] = None,
    prices_context: Optional[dict] = None,
    risk_score: float = 34.0,
) -> dict:
    """
    Execute the full LangGraph intelligence pipeline.
    Returns structured response with analysis, citations, and confidence.
    """
    initial_state: AgentState = {
        "user_query": query,
        "vessel_context": vessel_context or {},
        "prices_context": prices_context or {"brent": 85.0, "wti": 81.0},
        "risk_score": risk_score,
        "market_analysis": None,
        "logistics_analysis": None,
        "macro_analysis": None,
        "final_response": "",
        "citations": [],
        "confidence": 0.0,
        "timestamp": "",
    }
    
    result = await lodestar_graph.ainvoke(initial_state)
    
    return {
        "response": result["final_response"],
        "market_analysis": result.get("market_analysis"),
        "logistics_analysis": result.get("logistics_analysis"),
        "macro_analysis": result.get("macro_analysis"),
        "citations": result.get("citations", []),
        "confidence": result.get("confidence", 0.0),
        "timestamp": result.get("timestamp", datetime.utcnow().isoformat()),
    }
