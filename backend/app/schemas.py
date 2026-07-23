from pydantic import BaseModel
from typing import Optional, List

class VesselBase(BaseModel):
    mmsi: str
    name: str
    lat: float
    lng: float
    heading: float
    speed: float
    grade: str
    cargo_volume: int
    sanctioned: bool
    status: str
    destination: str
    last_updated: str

class VesselCreate(VesselBase):
    pass

class VesselResponse(VesselBase):
    class Config:
        from_attributes = True

class AlertBase(BaseModel):
    title: str
    url: Optional[str] = None
    source: str
    published_at: str
    tone: float
    summary: Optional[str] = None

class AlertCreate(AlertBase):
    pass

class AlertResponse(AlertBase):
    id: int
    class Config:
        from_attributes = True

class EnergyPriceBase(BaseModel):
    brent: float
    wti: float
    brent_change: float
    wti_change: float
    last_updated: str

class EnergyPriceCreate(EnergyPriceBase):
    pass

class EnergyPriceResponse(EnergyPriceBase):
    id: int
    class Config:
        from_attributes = True

class MacroSimulationBase(BaseModel):
    disruption_percentage: float
    spr_drawdown_days: float
    substitution_rate: float
    risk_score: float
    cpi_delta: float
    gdp_drag: float
    cad_increase: float

class MacroSimulationCreate(MacroSimulationBase):
    pass

class MacroSimulationResponse(MacroSimulationBase):
    id: int
    timestamp: str
    class Config:
        from_attributes = True

class ChatRequest(BaseModel):
    message: str
    history: Optional[List[str]] = None

class ChatResponse(BaseModel):
    response: str
    analysis: Optional[str] = None
