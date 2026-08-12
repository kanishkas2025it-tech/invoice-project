import numpy as np
import pandas as pd
from typing import Dict, Any, List
from sklearn.ensemble import IsolationForest
from app.database import get_db

def detect_anomalies(extracted_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Uses Scikit-Learn Isolation Forest & Statistical Z-Scores to detect monetary & line-item anomalies.
    Returns anomaly_score (0-100), is_anomaly, reason, and score_impact (max 20.0).
    """
    db = get_db()
    total_amount = float(extracted_data.get("total_amount", 0.0))
    subtotal = float(extracted_data.get("subtotal", 0.0))
    tax = float(extracted_data.get("tax", 0.0))
    line_items = extracted_data.get("line_items", [])
    vendor_name = extracted_data.get("vendor", {}).get("vendor_name", "")

    # Feature vector for current invoice
    tax_ratio = (tax / max(total_amount, 1.0)) * 100.0
    item_count = float(len(line_items))
    max_unit_price = max([float(item.get("unit_price", 0.0)) for item in line_items], default=total_amount)

    current_features = [total_amount, subtotal, tax_ratio, item_count, max_unit_price]

    # Fetch historical invoice amounts across database
    all_invoices = list(db.invoices.find({}, {"total_amount": 1, "subtotal": 1, "tax": 1, "line_items": 1}))
    
    historical_matrix = []
    for inv in all_invoices:
        h_tot = float(inv.get("total_amount", 0.0))
        h_sub = float(inv.get("subtotal", 0.0))
        h_tax = float(inv.get("tax", 0.0))
        h_items = inv.get("line_items", [])
        h_tax_ratio = (h_tax / max(h_tot, 1.0)) * 100.0
        h_item_cnt = float(len(h_items))
        h_max_p = max([float(it.get("unit_price", 0.0)) for it in h_items], default=h_tot)
        historical_matrix.append([h_tot, h_sub, h_tax_ratio, h_item_cnt, h_max_p])

    # If matrix is small, supplement with realistic enterprise invoice baseline distributions
    if len(historical_matrix) < 15:
        baseline_samples = [
            [500, 450, 10.0, 2, 250],
            [1200, 1100, 9.0, 3, 400],
            [3500, 3200, 9.4, 5, 700],
            [4800, 4400, 9.1, 4, 1100],
            [8500, 8000, 6.25, 6, 1500],
            [12000, 11000, 9.09, 8, 2000],
            [15000, 14000, 7.14, 10, 2500],
            [22000, 20000, 10.0, 7, 3000],
            [45000, 41000, 9.75, 12, 4000]
        ]
        historical_matrix.extend(baseline_samples)

    X = np.array(historical_matrix)
    
    # Train Isolation Forest on historical distribution
    iso_forest = IsolationForest(n_estimators=100, contamination=0.15, random_state=42)
    iso_forest.fit(X)

    # Predict anomaly (-1 = Anomaly, 1 = Normal)
    prediction = iso_forest.predict([current_features])[0]
    raw_decision = iso_forest.decision_function([current_features])[0]

    # Convert decision score to 0 - 100 Anomaly Score
    # Decision function ranges roughly from -0.3 (extreme anomaly) to +0.3 (very normal)
    normalized_anomaly = max(0.0, min(100.0, (0.25 - raw_decision) * 200.0))
    is_anomaly = bool(prediction == -1 or normalized_anomaly > 60.0)

    # Calculate Z-score for amount relative to historical mean
    amounts = X[:, 0]
    mean_amt = np.mean(amounts)
    std_amt = np.std(amounts) if np.std(amounts) > 0 else 1.0
    z_score = (total_amount - mean_amt) / std_amt

    reasons = []
    score_impact = 0.0

    if is_anomaly or z_score > 2.5:
        score_impact = min((normalized_anomaly / 100.0) * 20.0, 20.0)
        if z_score > 2.5:
            reasons.append(f"Invoice amount (${total_amount:,.2f}) is a statistical anomaly (Z-score: +{z_score:.1f} above enterprise mean)")
        else:
            reasons.append(f"Isolation Forest ML flagged invoice financial & line-item pattern as abnormal (Anomaly score: {normalized_anomaly:.0f}/100)")

    return {
        "anomaly_score": round(normalized_anomaly, 1),
        "is_anomaly": is_anomaly,
        "reasons": reasons,
        "z_score": round(float(z_score), 2),
        "score_impact": min(round(score_impact, 1), 20.0)
    }
