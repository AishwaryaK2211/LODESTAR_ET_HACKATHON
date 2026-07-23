from sqlalchemy import Column, String, Float, Integer, Boolean, DateTime
from datetime import datetime
from .database import Base

class DbVessel(Base):
    __tablename__ = "vessels"

    mmsi = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)
    heading = Column(Float, default=0.0)
    speed = Column(Float, default=0.0)
    grade = Column(String, default="Unknown")
    cargo_volume = Column(Integer, default=0)
    sanctioned = Column(Boolean, default=False)
    status = Column(String, default="In Transit")
    destination = Column(String, default="Unknown")
    last_updated = Column(String, default=lambda: datetime.utcnow().isoformat() + "Z")

class DbAlert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    title = Column(String, nullable=False)
    url = Column(String, nullable=True)
    source = Column(String, default="News Stream")
    published_at = Column(String, default=lambda: datetime.utcnow().isoformat() + "Z")
    tone = Column(Float, default=0.0)
    summary = Column(String, nullable=True)

class DbEnergyPrice(Base):
    __tablename__ = "energy_prices"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    brent = Column(Float, nullable=False)
    wti = Column(Float, nullable=False)
    brent_change = Column(Float, default=0.0)
    wti_change = Column(Float, default=0.0)
    last_updated = Column(String, default=lambda: datetime.utcnow().isoformat() + "Z")

class DbMacroSimulation(Base):
    __tablename__ = "macro_simulations"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    disruption_percentage = Column(Float, nullable=False)
    spr_drawdown_days = Column(Float, nullable=False)
    substitution_rate = Column(Float, nullable=False)
    risk_score = Column(Float, nullable=False)
    cpi_delta = Column(Float, nullable=False)
    gdp_drag = Column(Float, nullable=False)
    cad_increase = Column(Float, nullable=False)
    timestamp = Column(String, default=lambda: datetime.utcnow().isoformat() + "Z")
