from datetime import datetime
from typing import Dict, Any, List
from app.database import get_db

def detect_suspicious_patterns(extracted_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Detects behavioral and billing pattern anomalies like split invoices, weekend dates, threshold avoidance.
    Returns list of pattern detections and score impact (max 10.0).
    """
    db = get_db()
    total_amount = float(extracted_data.get("total_amount", 0.0))
    vendor_id = extracted_data.get("vendor", {}).get("vendor_id", "")
    invoice_date_str = extracted_data.get("invoice_date", "")

    detected_patterns = []
    score_impact = 0.0

    # 1. Invoice Splitting Threshold Avoidance ($10,000 / $50,000 approval limits)
    # Check if amount is within 5% below $10,000 or $50,000 or ₹50,000
    approval_limits = [10000.0, 50000.0, 100000.0]
    for limit in approval_limits:
        if (limit * 0.93) <= total_amount < limit:
            detected_patterns.append({
                "type": "THRESHOLD_AVOIDANCE",
                "description": f"Invoice amount (${total_amount:,.2f}) is right below executive approval limit of ${limit:,.0f} (possible invoice splitting)",
                "severity": "HIGH"
            })
            score_impact += 4.5
            break

    # 2. Weekend Billing Date Detection
    if invoice_date_str:
        for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%m/%d/%Y", "%d-%m-%Y"):
            try:
                dt = datetime.strptime(invoice_date_str, fmt)
                if dt.weekday() in (5, 6): # Saturday = 5, Sunday = 6
                    detected_patterns.append({
                        "type": "WEEKEND_INVOICE",
                        "description": f"Invoice dated on a weekend ({dt.strftime('%A, %B %d, %Y')}) when finance offices are closed",
                        "severity": "MEDIUM"
                    })
                    score_impact += 3.0
                break
            except ValueError:
                continue

    # 3. Multiple Invoices on Same Day from Same Vendor
    if vendor_id and invoice_date_str:
        same_day_count = db.invoices.count_documents({
            "vendor_id": vendor_id,
            "invoice_date": invoice_date_str
        })
        if same_day_count >= 2:
            detected_patterns.append({
                "type": "HIGH_FREQUENCY_SAME_DAY",
                "description": f"Vendor submitted {same_day_count + 1} invoices on the exact same date ({invoice_date_str})",
                "severity": "HIGH"
            })
            score_impact += 4.0

    # 4. Round Number Invoice Amount (e.g. $25,000.00 vs $24,817.43)
    if total_amount > 1000.0 and total_amount % 1000 == 0:
        detected_patterns.append({
            "type": "ROUND_AMOUNT",
            "description": f"Suspiciously clean round invoice amount (${total_amount:,.0f}.00) with no cents or fractional tax breakdown",
            "severity": "LOW"
        })
        score_impact += 2.0

    return {
        "patterns": detected_patterns,
        "score_impact": min(score_impact, 10.0)
    }
