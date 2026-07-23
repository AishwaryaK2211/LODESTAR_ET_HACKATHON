"""
Strategic Reserve Optimization Agent
Coordinates replenishment thresholds and drawdown rates for India's Strategic Petroleum Reserves (SPR).
"""

import os
import math
from typing import Dict, Any, List, Optional
from langgraph.graph import StateGraph, END
from openai import OpenAI

from ...config import settings
from ...database import SessionLocal
from ... import models, crud

# ---------------------------------------------------------------------------
# Schemas & State
# ---------------------------------------------------------------------------

class SPRState(Dict[str, Any]):
    """State for Strategic Reserve Workflow."""
    risk_score: float
    substitution_rate: float
    disruption_pct: float
    current_spr_volume_mbb: float # Million Barrels
    drawdown_rate_mbd: float # Million Barrels per Day
    remaining_days_cover: float
    recommendation: str
    explanation: str

# ---------------------------------------------------------------------------
# SPR Optimization Logic
# ---------------------------------------------------------------------------

def calculate_spr_metrics(risk: float, substitution: float, disruption: float) -> Dict[str, Any]:
    """
    Computes optimal drawdown policy parameters based on chokepoint shutdown levels.
    """
    # India SPR capacity ~39 Million Barrels (approx 9.5 days of net import cover)
    max_capacity = 39.0
    # Current fill level scales with price/historical risk
    current_fill = 37.4 # close to full
    
    # Net daily import demand of India passing through Hormuz: ~2.1 Million Barrels/Day
    daily_import_hormuz = 2.1
    
    # Disrupted volume per day
    disrupted_flow = daily_import_hormuz * (disruption / 100.0)
    # Effective shortage after substitution
    net_shortage = disrupted_flow * (1.0 - (substitution / 100.0))
    
    # Drawdown rate policy: We release SPR to cover the net shortage
    # But limit maximum release to 1.5 million barrels/day (technical pipeline limitations)
    drawdown_rate = min(1.5, net_shortage) if risk > 30.0 else 0.0
    
    # Remaining days of cover
    if drawdown_rate > 0:
        remaining_days = current_fill / drawdown_rate
    else:
        remaining_days = 9.5 if net_shortage == 0 else (current_fill / net_shortage)
        
    remaining_days = min(90.0, remaining_days) # Cap at 90 days visual scale
    
    return {
        "fill_level_mbb": current_fill,
        "drawdown_rate_mbd": round(drawdown_rate, 2),
        "net_shortage_mbd": round(net_shortage, 2),
        "remaining_days_cover": round(remaining_days, 1),
        "capacity_utilization": round((current_fill / max_capacity) * 100.0, 1)
    }

# ---------------------------------------------------------------------------
# LLM & Workflow Helpers
# ---------------------------------------------------------------------------

def _get_llm_client() -> Optional[OpenAI]:
    if settings.OPENAI_API_KEY:
        return OpenAI(api_key=settings.OPENAI_API_KEY)
    return None

def compute_reserve_policy(state: SPRState) -> SPRState:
    """Computes reserve policy metrics using mathematical simulation."""
    metrics = calculate_spr_metrics(state["risk_score"], state["substitution_rate"], state["disruption_pct"])
    state["current_spr_volume_mbb"] = metrics["fill_level_mbb"]
    state["drawdown_rate_mbd"] = metrics["drawdown_rate_mbd"]
    state["remaining_days_cover"] = metrics["remaining_days_cover"]
    
    if state["risk_score"] > 60.0:
        state["recommendation"] = "CRITICAL DRAWDOWN: Execute phase 2 release of 1.2+ Mbd immediately."
    elif state["risk_score"] > 35.0:
        state["recommendation"] = "TACTICAL DRAWDOWN: Release 0.5 Mbd to mitigate premium spot prices."
    else:
        state["recommendation"] = "REPLENISHMENT MODE: Opportunistic stocking since threat index is low."
        
    return state

def llm_spr_briefing(state: SPRState) -> SPRState:
    """Synthesizes recommendations using LLM."""
    client = _get_llm_client()
    sys_prompt = "You are India's Director of Strategic Petroleum Reserves. Give a reserve allocation advisory in 3 sentences."
    user_prompt = f"""
    SPR Analytics Advisory:
    - Current Threat Score: {state['risk_score']}%
    - Disruption Level: {state['disruption_pct']}%
    - Sourcing Substitution Rate: {state['substitution_rate']}%
    - Calculated Release Rate: {state['drawdown_rate_mbd']} million bbl/day
    - Remaining Cover Days: {state['remaining_days_cover']} days
    - Action Command: {state['recommendation']}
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
            state["explanation"] = f"Under active {state['risk_score']}% risk conditions, the recommended action is: {state['recommendation']}. Indian SPR reserves hold {state['remaining_days_cover']} days of cover at current release rates."
    else:
        state["explanation"] = f"[Offline Reserve Memo] Action plan: {state['recommendation']}. Coverage is projected at {state['remaining_days_cover']} days."
        
    return state

# Graph assembly
def build_spr_graph():
    builder = StateGraph(SPRState)
    builder.add_node("policy", compute_reserve_policy)
    builder.add_node("brief", llm_spr_briefing)
    
    builder.set_entry_point("policy")
    builder.add_edge("policy", "brief")
    builder.add_edge("brief", END)
    
    return builder.compile()

spr_graph = build_spr_graph()

# ---------------------------------------------------------------------------
# Service Class
# ---------------------------------------------------------------------------

class StrategicReserveService:
    @staticmethod
    async def optimize_reserves(risk_score: float, substitution: float, disruption: float) -> Dict[str, Any]:
        initial_state = SPRState(
            risk_score=risk_score,
            substitution_rate=substitution,
            disruption_pct=disruption,
            current_spr_volume_mbb=0.0,
            drawdown_rate_mbd=0.0,
            remaining_days_cover=0.0,
            recommendation="",
            explanation=""
        )
        res = await spr_graph.ainvoke(initial_state)
        return {
            "risk_score": risk_score,
            "substitution_rate": substitution,
            "disruption_percentage": disruption,
            "current_spr_volume_mbb": res["current_spr_volume_mbb"],
            "drawdown_rate_mbd": res["drawdown_rate_mbd"],
            "remaining_days_cover": res["remaining_days_cover"],
            "recommendation_status": res["recommendation"],
            "explanation": res["explanation"]
        }
