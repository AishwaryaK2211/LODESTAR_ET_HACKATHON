#!/usr/bin/env python3
"""
LodeStar Backend Startup Script
Trains ML models (if needed) then launches FastAPI server.
"""

import os
import sys
import subprocess

def main():
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    root_dir = os.path.dirname(backend_dir)
    models_dir = os.path.join(root_dir, "models")
    
    # Check if models need training
    model_files = ["congestion_model.pkl", "risk_model.pkl", "anomaly_model.pkl"]
    needs_training = not all(
        os.path.exists(os.path.join(models_dir, f)) for f in model_files
    )
    
    if needs_training:
        print("[Startup] ML models not found. Running training pipeline...")
        train_script = os.path.join(backend_dir, "app", "ml", "train.py")
        
        result = subprocess.run(
            [sys.executable, train_script],
            cwd=root_dir,
            capture_output=False,
        )
        
        if result.returncode != 0:
            print("[Startup] WARNING: ML training failed. Server will start without ML models.")
        else:
            print("[Startup] ML training complete!")
    else:
        print("[Startup] ML models found. Skipping training.")
    
    # Start FastAPI with uvicorn
    print("[Startup] Starting LodeStar FastAPI server on http://0.0.0.0:8000")
    print("[Startup] API docs available at http://localhost:8000/docs")
    
    os.execvp(
        sys.executable,
        [
            sys.executable,
            "-m",
            "uvicorn",
            "app.main:app",
            "--host", "0.0.0.0",
            "--port", "8000",
            "--reload",
            "--reload-dir", os.path.join(backend_dir, "app"),
        ]
    )

if __name__ == "__main__":
    main()
