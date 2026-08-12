from typing import Dict, Any, List
from app.database import get_db

def evaluate_vendor_risk(extracted_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Evaluates vendor historical risk profile, rejection history, and transaction patterns.
    Returns vendor_risk_score (0-100), risk_reasons, and score_impact (max 15.0).
    """
    db = get_db()
    vendor_data = extracted_data.get("vendor", {})
    vendor_id = vendor_data.get("vendor_id")
    vendor_name = vendor_data.get("vendor_name")
    current_amount = extracted_data.get("total_amount", 0.0)

    reasons = []
    vendor_score = 10.0 # Base neutral vendor score
    score_impact = 0.0

    # Query vendor record in DB
    vendor_doc = None
    if vendor_id:
        vendor_doc = db.vendors.find_one({"vendor_id": vendor_id})
    if not vendor_doc and vendor_name:
        vendor_doc = db.vendors.find_one({"vendor_name": vendor_name})

    if not vendor_doc:
        reasons.append("New/Unregistered vendor with no prior transactional history")
        vendor_score += 25.0
        score_impact += 5.0
    else:
        avg_amount = vendor_doc.get("average_amount", 0.0)
        max_amount = vendor_doc.get("max_amount", 0.0)
        rejected_count = vendor_doc.get("rejected_invoices_count", 0)
        alerts_count = vendor_doc.get("fraud_alerts_count", 0)
        bank_changed = vendor_doc.get("bank_account_changed", False)

        # 1. Historical Rejection Record
        if rejected_count > 0:
            reasons.append(f"Vendor has {rejected_count} previously rejected invoice(s)")
            vendor_score += min(rejected_count * 20.0, 40.0)
            score_impact += 4.0

        # 2. Historical Alert History
        if alerts_count > 2:
            reasons.append(f"Vendor has {alerts_count} previous fraud security alert(s)")
            vendor_score += 20.0
            score_impact += 3.0

        # 3. High Spike vs Historical Average Amount
        if avg_amount > 0 and current_amount > (3.0 * avg_amount):
            multiplier = round(current_amount / avg_amount, 1)
            reasons.append(f"Invoice amount (${current_amount:,.2f}) is {multiplier}x historical vendor average (${avg_amount:,.2f})")
            vendor_score += 30.0
            score_impact += 6.0

        # 4. Bank Details Changed Flag
        if bank_changed:
            reasons.append("Vendor payment/bank details recently changed in master records")
            vendor_score += 25.0
            score_impact += 4.0

    vendor_risk_score = min(max(vendor_score, 0.0), 100.0)

    return {
        "vendor_risk_score": round(vendor_risk_score, 1),
        "reasons": reasons,
        "score_impact": min(score_impact, 15.0)
    }
