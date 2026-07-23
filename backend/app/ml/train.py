import os
import pickle
import numpy as np
from sklearn.ensemble import RandomForestRegressor, IsolationForest
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score, accuracy_score, classification_report

# Ensure models directory exists
os.makedirs("models", exist_ok=True)

def generate_synthetic_data(num_samples=1000):
    print(f"[ML Pipeline] Generating {num_samples} historical records for training...")
    np.random.seed(42)

    # 1. Features for Shipping Congestion (Target: Delay in days)
    # Features: wind_speed (kts), visibility (km), total_ships_in_box, wave_height (m), conflict_level (0-10)
    wind_speed = np.random.uniform(5, 45, num_samples)
    visibility = np.random.uniform(1, 15, num_samples)
    num_ships = np.random.randint(10, 80, num_samples)
    wave_height = wind_speed * 0.1 + np.random.normal(0, 0.2, num_samples)
    wave_height = np.clip(wave_height, 0.2, 8.0)
    conflict_level = np.random.randint(0, 10, num_samples)

    # Delay target formula (with some noise)
    congestion_delay = (
        (wind_speed * 0.05) + 
        ((15 - visibility) * 0.08) + 
        (num_ships * 0.03) + 
        (wave_height * 0.2) + 
        (conflict_level * 0.15) + 
        np.random.normal(0, 0.2, num_samples)
    )
    congestion_delay = np.clip(congestion_delay, 0.1, 10.0)

    X_congestion = np.column_stack((wind_speed, visibility, num_ships, wave_height, conflict_level))
    y_congestion = congestion_delay

    # 2. Features for Conflict Escalation (Target: Risk Escalation class: 0=Stable, 1=Escalating)
    # Features: news_volume_anomaly (z-score), news_sentiment_score (-10 to +10),
    # price_spike_percent (%), sanctions_index (0-100), incident_severity (0-10)
    news_volume = np.random.uniform(-1, 4, num_samples)
    news_sentiment = np.random.uniform(-8, 6, num_samples)
    price_spike = (news_volume * 5) - (news_sentiment * 3) + np.random.normal(0, 2, num_samples)
    price_spike = np.clip(price_spike, -5, 50)
    sanctions_idx = np.random.uniform(10, 95, num_samples)
    incident_severity = np.random.choice([0, 1, 2, 3, 5, 8], num_samples, p=[0.5, 0.2, 0.15, 0.08, 0.05, 0.02])

    # Probability logit
    logit = (
        (news_volume * 0.8) - 
        (news_sentiment * 0.6) + 
        (price_spike * 0.05) + 
        (sanctions_idx * 0.02) + 
        (incident_severity * 1.2) - 3.5
    )
    prob = 1 / (1 + np.exp(-logit))
    risk_class = (prob > 0.5).astype(int)

    X_risk = np.column_stack((news_volume, news_sentiment, price_spike, sanctions_idx, incident_severity))
    y_risk = risk_class

    # 3. Features for Anomaly Detection (Isolation Forest)
    # Features: speed_deviation, heading_deviation, distance_from_shipping_lane
    speed_dev = np.random.normal(0, 1.5, num_samples)
    heading_dev = np.random.normal(0, 10, num_samples)
    lane_dist = np.random.exponential(0.01, num_samples)
    
    # Introduce 3% anomalies (extreme values)
    anomaly_mask = np.random.choice([False, True], num_samples, p=[0.97, 0.03])
    speed_dev[anomaly_mask] += np.random.uniform(5, 12, anomaly_mask.sum())
    heading_dev[anomaly_mask] += np.random.uniform(90, 180, anomaly_mask.sum())
    lane_dist[anomaly_mask] += np.random.uniform(0.1, 0.5, anomaly_mask.sum())

    X_anomaly = np.column_stack((speed_dev, heading_dev, lane_dist))

    return (X_congestion, y_congestion), (X_risk, y_risk), X_anomaly

def train_and_evaluate():
    (X_c, y_c), (X_r, y_r), X_a = generate_synthetic_data()

    # --- 1. Congestion Forecast (Random Forest Regressor) ---
    print("\n[ML Pipeline] Training Shipping Congestion Model...")
    X_train_c, X_test_c, y_train_c, y_test_c = train_test_split(X_c, y_c, test_size=0.2, random_state=42)
    congestion_model = RandomForestRegressor(n_estimators=100, random_state=42)
    congestion_model.fit(X_train_c, y_train_c)
    
    y_pred_c = congestion_model.predict(X_test_c)
    rmse_c = np.sqrt(mean_squared_error(y_test_c, y_pred_c))
    r2_c = r2_score(y_test_c, y_pred_c)
    print(f"  -> Congestion Model Evaluation:")
    print(f"     RMSE (Lower is better): {rmse_c:.4f}")
    print(f"     R^2 Score (Goal > 0.80): {r2_c:.4f}")

    # --- 2. Risk Escalation Classifier (Logistic Regression) ---
    print("\n[ML Pipeline] Training Geopolitical Risk Escalation Classifier...")
    X_train_r, X_test_r, y_train_r, y_test_r = train_test_split(X_r, y_r, test_size=0.2, random_state=42)
    risk_model = LogisticRegression(random_state=42)
    risk_model.fit(X_train_r, y_train_r)

    y_pred_r = risk_model.predict(X_test_r)
    acc_r = accuracy_score(y_test_r, y_pred_r)
    print(f"  -> Risk Model Evaluation:")
    print(f"     Accuracy: {acc_r:.4f}")
    print("     Classification Report:")
    print(classification_report(y_test_r, y_pred_r))

    # --- 3. Vessel Anomaly Detector (Isolation Forest) ---
    print("\n[ML Pipeline] Fitting Vessel Anomaly Detection Model...")
    anomaly_model = IsolationForest(contamination=0.03, random_state=42)
    anomaly_model.fit(X_a)
    print(f"  -> Anomaly Detection fitted on {X_a.shape[0]} vessel paths.")

    # --- Serialize Models ---
    print("\n[ML Pipeline] Serializing models to /models directory...")
    with open("models/congestion_model.pkl", "wb") as f:
        pickle.dump(congestion_model, f)
    with open("models/risk_model.pkl", "wb") as f:
        pickle.dump(risk_model, f)
    with open("models/anomaly_model.pkl", "wb") as f:
        pickle.dump(anomaly_model, f)
    print("[ML Pipeline] Model versioning and serialization completed successfully.")

if __name__ == "__main__":
    train_and_evaluate()
