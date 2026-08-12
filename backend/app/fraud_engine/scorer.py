from typing import Dict, Any, List
from datetime import datetime

from app.fraud_engine.validation import validate_invoice
from app.fraud_engine.duplicate_detector import check_duplicates
from app.fraud_engine.vendor_risk import evaluate_vendor_risk
from app.fraud_engine.anomaly_detector import detect_anomalies
from app.fraud_engine.pattern_detector import detect_suspicious_patterns
from app.fraud_engine.payment_verifier import verify_payment_details
from app.fraud_engine.manipulation_detector import analyze_document_manipulation
from app.config import settings

def calculate_fraud_risk(extracted_data: Dict[str, Any], current_invoice_id: str = None) -> Dict[str, Any]:
    """
    Centralized Explainable Fraud Risk Engine.
    Executes all detection rules, calculates total score (0-100), assigns risk tier,
    produces human-readable risk factors and recommended action.
    """
    risk_factors = []
    total_score = 0.0

    # 1. Duplicate Detection (Max 25)
    dup_res = check_duplicates(extracted_data, current_invoice_id)
    dup_score = dup_res.get("duplicate_score", 0.0)
    if dup_res.get("score_impact", 0) > 0:
        total_score += dup_res["score_impact"]
        risk_factors.append({
            "rule": "DUPLICATE_DETECTION",
            "title": f"Duplicate Invoice Detected ({dup_res.get('duplicate_type')} DUPLICATE)",
            "description": dup_res.get("reason"),
            "score_impact": round(dup_res["score_impact"], 1),
            "severity": "CRITICAL" if dup_score > 90 else "HIGH"
        })

    # 2. Anomaly Detection (Max 20)
    anom_res = detect_anomalies(extracted_data)
    anom_score = anom_res.get("anomaly_score", 0.0)
    if anom_res.get("score_impact", 0) > 0:
        total_score += anom_res["score_impact"]
        for r in anom_res.get("reasons", []):
            risk_factors.append({
                "rule": "AMOUNT_ANOMALY",
                "title": "ML Amount Anomaly Detected",
                "description": r,
                "score_impact": round(anom_res["score_impact"], 1),
                "severity": "HIGH" if anom_score > 70 else "MEDIUM"
            })

    # 3. Vendor Risk (Max 15)
    vend_res = evaluate_vendor_risk(extracted_data)
    vendor_risk_score = vend_res.get("vendor_risk_score", 0.0)
    if vend_res.get("score_impact", 0) > 0:
        total_score += vend_res["score_impact"]
        for r in vend_res.get("reasons", []):
            risk_factors.append({
                "rule": "VENDOR_RISK",
                "title": "High Vendor Risk Profile",
                "description": r,
                "score_impact": round(vend_res["score_impact"] / max(len(vend_res["reasons"]), 1), 1),
                "severity": "HIGH" if vendor_risk_score > 70 else "MEDIUM"
            })

    # 4. Payment Detail Verification (Max 15)
    pay_res = verify_payment_details(extracted_data)
    if pay_res.get("score_impact", 0) > 0:
        total_score += pay_res["score_impact"]
        for r in pay_res.get("reasons", []):
            risk_factors.append({
                "rule": "PAYMENT_MISMATCH",
                "title": "Payment Detail Mismatch",
                "description": r,
                "score_impact": round(pay_res["score_impact"], 1),
                "severity": "CRITICAL" if pay_res.get("mismatch_detected") else "MEDIUM"
            })

    # 5. Invoice Validation Engine (Max 10)
    val_res = validate_invoice(extracted_data)
    if val_res.get("score_impact", 0) > 0:
        total_score += val_res["score_impact"]
        for r in val_res.get("issues", []):
            risk_factors.append({
                "rule": "VALIDATION_FAILURE",
                "title": "Invoice Validation Failure",
                "description": r,
                "score_impact": round(val_res["score_impact"] / max(len(val_res["issues"]), 1), 1),
                "severity": "MEDIUM"
            })

    # 6. Suspicious Billing Pattern (Max 10)
    patt_res = detect_suspicious_patterns(extracted_data)
    if patt_res.get("score_impact", 0) > 0:
        total_score += patt_res["score_impact"]
        for p in patt_res.get("patterns", []):
            risk_factors.append({
                "rule": "SUSPICIOUS_PATTERN",
                "title": f"Suspicious Pattern: {p['type']}",
                "description": p["description"],
                "score_impact": round(patt_res["score_impact"] / max(len(patt_res["patterns"]), 1), 1),
                "severity": p["severity"]
            })

    # 7. Document Manipulation (Max 5)
    manip_res = analyze_document_manipulation(extracted_data)
    if manip_res.get("score_impact", 0) > 0:
        total_score += manip_res["score_impact"]
        for f in manip_res.get("findings", []):
            risk_factors.append({
                "rule": "DOCUMENT_MANIPULATION",
                "title": "Document Tampering Risk",
                "description": f,
                "score_impact": round(manip_res["score_impact"], 1),
                "severity": "MEDIUM"
            })

    # Final Risk Score Normalization (0-100)
    final_score = min(max(round(total_score, 1), 0.0), 100.0)

    # Risk Classification
    if final_score < 25.0:
        risk_level = "LOW"
        recommended_action = "Approve invoice for payment processing. No suspicious indicators detected."
    elif final_score < 50.0:
        risk_level = "MEDIUM"
        recommended_action = "Review invoice manually. Verify line items and date calculations before approving."
    elif final_score < 75.0:
        risk_level = "HIGH"
        recommended_action = "Contact vendor finance department to verify invoice details and bank account before authorizing payment."
    else:
        risk_level = "CRITICAL"
        recommended_action = "DO NOT PROCESS PAYMENT. High probability of duplicate or fraudulent invoice. Block payment and notify audit committee immediately."

    # Generate Human-Readable Explanation Summary
    if not risk_factors:
        explanation_summary = "All automated mathematical, duplicate, ML anomaly, vendor, and bank detail checks passed clean."
    else:
        explanation_summary = f"Flagged by {len(risk_factors)} risk factors contributing to a cumulative risk score of {final_score:.0f}/100."

    return {
        "risk_score": final_score,
        "risk_level": risk_level,
        "duplicate_score": dup_score,
        "anomaly_score": anom_score,
        "vendor_risk_score": vendor_risk_score,
        "risk_factors": risk_factors,
        "recommended_action": recommended_action,
        "explanation_summary": explanation_summary,
        "analysis_date": datetime.utcnow().isoformat()
    }
