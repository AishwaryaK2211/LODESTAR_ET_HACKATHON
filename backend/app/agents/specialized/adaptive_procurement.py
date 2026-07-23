"""
Adaptive Procurement Orchestrator
Optimizes supplier choices, routing, and purchasing contracts based on dynamic corridor threat levels.
"""

import os
import json
import math
from datetime import datetime
from typing import Dict, Any, List, Optional, Tuple
from langgraph.graph import StateGraph, END
from openai import OpenAI

from ...config import settings
from ...database import SessionLocal
from ... import models, crud

# ---------------------------------------------------------------------------
# Schemas & State
# ---------------------------------------------------------------------------

class ProcurementState(Dict[str, Any]):
    """State for Adaptive Procurement Workflow."""
    risk_score: float
    brent_price: float
    suppliers: List[Dict[str, Any]]
    recommendations: List[Dict[str, Any]]
    optimized_mix: Dict[str, float] # Supplier: Share %
    explanation: str

# ---------------------------------------------------------------------------
# Optimization Core
# ---------------------------------------------------------------------------

def optimize_procurement_mix(risk_score: float, brent: float) -> Tuple[Dict[str, float], List[Dict[str, Any]]]:
    """
    Optimizes cargo sourcing mix by balancing raw cost against risk security premiums.
    """
    # Suppliers metadata
    # Base Cost: premium over Brent, Risk multiplier, Base transit time (days)
    suppliers = [
        {"name": "Basra Light (Iraq)", "base_diff": -1.5, "risk_coef": 1.2, "transit": 12, "region": "Persian Gulf"},
        {"name": "Arab Light (Saudi Arabia)", "base_diff": 0.5, "risk_coef": 0.9, "transit": 14, "region": "Persian Gulf"},
        {"name": "Murban (Abu Dhabi)", "base_diff": 1.2, "risk_coef": 0.8, "transit": 13, "region": "Persian Gulf"},
        {"name": "Bonny Light (Nigeria)", "base_diff": 2.5, "risk_coef": 0.1, "transit": 26, "region": "West Africa"},
        {"name": "WTI Houston (US Gulf)", "base_diff": -2.0, "risk_coef": 0.05, "transit": 32, "region": "Americas"},
    ]
    
    # Calculate effective landed cost for each supplier under threat
    # Landed Cost = Brent + Diff + (Freight base) + (Risk penalty * risk_score) + (Transit pipeline inventory cost)
    results = []
    total_weights = {}
    
    risk_factor = risk_score / 100.0
    
    for s in suppliers:
        freight = 2.0 if s["region"] == "Persian Gulf" else (4.5 if s["region"] == "West Africa" else 6.0)
        # Risk penalty reflects security premiums, insurance, and threat levels
        security_premium = s["risk_coef"] * risk_factor * 8.0
        
        # Pipeline inventory hold cost (~0.05c/bbl/day)
        hold_cost = s["transit"] * 0.05
        
        landed = brent + s["base_diff"] + freight + security_premium + hold_cost
        
        results.append({
            "name": s["name"],
            "region": s["region"],
            "base_cost": round(brent + s["base_diff"], 2),
            "landed_cost": round(landed, 2),
            "security_premium": round(security_premium, 2),
            "transit_days": s["transit"],
            "route_taken": "Hormuz Direct" if s["region"] == "Persian Gulf" else "Cape of Good Hope / Open Sea"
        })
    
    # Simple Softmax-like minimization to allocate optimal supply share
    # Lower landed cost -> Higher allocation
    scores = [math.exp(-0.25 * r["landed_cost"]) for r in results]
    sum_scores = sum(scores)
    
    for r, score in zip(results, scores):
        share = (score / sum_scores) * 100.0
        total_weights[r["name"]] = round(share, 1)
        r["allocated_share_pct"] = round(share, 1)
        
    return total_weights, results

# ---------------------------------------------------------------------------
# LLM & Workflow Helpers
# ---------------------------------------------------------------------------

def _get_llm_client() -> Optional[OpenAI]:
    if settings.OPENAI_API_KEY:
        return OpenAI(api_key=settings.OPENAI_API_KEY)
    return None

def retrieve_market_context(state: ProcurementState) -> ProcurementState:
    """Retrieve crude prices from database."""
    db = SessionLocal()
    try:
        price = crud.get_latest_price(db)
        state["brent_price"] = price.brent if price else 85.10
    finally:
        db.close()
    return state

def run_procurement_optimizer(state: ProcurementState) -> ProcurementState:
    """Invokes math optimization engine."""
    mix, details = optimize_procurement_mix(state["risk_score"], state["brent_price"])
    state["optimized_mix"] = mix
    state["suppliers"] = details
    return state

def llm_procurement_briefing(state: ProcurementState) -> ProcurementState:
    """Synthesizes recommendations into a briefing."""
    client = _get_llm_client()
    sys_prompt = "You are India's Chief Petroleum Procurement Officer. Provide dynamic cargo routing recommendations in 3 sentences."
    user_prompt = f"""
    Procurement Optimizer Results (Risk: {state['risk_score']}%):
    - Brent Base: ${state['brent_price']:.2f}/bbl
    - Allocated Sourcing Mix: {state['optimized_mix']}
    - Supplier Pricing Metrics: {state['suppliers']}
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
            # Fallback
            highest_supplier = max(state["optimized_mix"], key=state["optimized_mix"].get)
            state["explanation"] = f"Under active threat ({state['risk_score']}% risk), we recommend shifting allocations to {highest_supplier} to dodge Hormuz insurance premiums. West African and Americas options should be scaled up to buffer shipping lines."
    else:
        highest_supplier = max(state["optimized_mix"], key=state["optimized_mix"].get)
        state["explanation"] = f"[Offline Advice] Strategic shift recommended towards West Africa & Americas. Primary recommended sourcing node: {highest_supplier}."
        
    return state

# Graph assembly
def build_procurement_graph():
    builder = StateGraph(ProcurementState)
    builder.add_node("market", retrieve_market_context)
    builder.add_node("optimize", run_procurement_optimizer)
    builder.add_node("brief", llm_procurement_briefing)
    
    builder.set_entry_point("market")
    builder.add_edge("market", "optimize")
    builder.add_edge("optimize", "brief")
    builder.add_edge("brief", END)
    
    return builder.compile()

procurement_graph = build_procurement_graph()

# ---------------------------------------------------------------------------
# Service Class
# ---------------------------------------------------------------------------

class ProcurementOrchestratorService:
    @staticmethod
    async def optimize(risk_score: float) -> Dict[str, Any]:
        initial_state = ProcurementState(
            risk_score=risk_score,
            brent_price=85.0,
            suppliers=[],
            recommendations=[],
            optimized_mix={},
            explanation=""
        )
        res = await procurement_graph.ainvoke(initial_state)
        return {
            "brent_price": res["brent_price"],
            "risk_score": res["risk_score"],
            "optimized_mix": res["optimized_mix"],
            "suppliers": res["suppliers"],
            "explanation": res["explanation"]
        }
