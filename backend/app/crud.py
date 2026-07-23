from sqlalchemy.orm import Session
from . import models, schemas
from datetime import datetime

# Vessel operations
def get_vessel(db: Session, mmsi: str):
    return db.query(models.DbVessel).filter(models.DbVessel.mmsi == mmsi).first()

def get_vessels(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.DbVessel).offset(skip).limit(limit).all()

def create_or_update_vessel(db: Session, vessel: schemas.VesselCreate):
    db_vessel = db.query(models.DbVessel).filter(models.DbVessel.mmsi == vessel.mmsi).first()
    if db_vessel:
        # Update
        for key, value in vessel.model_dump().items():
            setattr(db_vessel, key, value)
    else:
        # Create
        db_vessel = models.DbVessel(**vessel.model_dump())
        db.add(db_vessel)
    db.commit()
    db.refresh(db_vessel)
    return db_vessel

# Alert operations
def get_alerts(db: Session, skip: int = 0, limit: int = 50):
    return db.query(models.DbAlert).order_by(models.DbAlert.published_at.desc()).offset(skip).limit(limit).all()

def create_alert(db: Session, alert: schemas.AlertCreate):
    db_alert = models.DbAlert(**alert.model_dump())
    db.add(db_alert)
    db.commit()
    db.refresh(db_alert)
    return db_alert

# Energy Price operations
def get_latest_price(db: Session):
    return db.query(models.DbEnergyPrice).order_by(models.DbEnergyPrice.id.desc()).first()

def create_price_record(db: Session, price: schemas.EnergyPriceCreate):
    db_price = models.DbEnergyPrice(**price.model_dump())
    db.add(db_price)
    db.commit()
    db.refresh(db_price)
    return db_price

# Macro Simulation operations
def get_simulations(db: Session, limit: int = 20):
    return db.query(models.DbMacroSimulation).order_by(models.DbMacroSimulation.id.desc()).limit(limit).all()

def save_simulation(db: Session, sim: schemas.MacroSimulationCreate):
    db_sim = models.DbMacroSimulation(**sim.model_dump())
    db.add(db_sim)
    db.commit()
    db.refresh(db_sim)
    return db_sim
