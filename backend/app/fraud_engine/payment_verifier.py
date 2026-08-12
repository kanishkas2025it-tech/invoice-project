from typing import Dict, Any
from app.database import get_db

def verify_payment_details(extracted_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Compares current payment/bank details against historical vendor records in database.
    Masks sensitive account numbers for security and returns payment verification status.
    """
    db = get_db()
    vendor_id = extracted_data.get("vendor", {}).get("vendor_id")
    vendor_name = extracted_data.get("vendor", {}).get("vendor_name")
    payment_details = extracted_data.get("payment_details", {})
    
    current_acc = payment_details.get("account_number", "").strip()
    current_bank = payment_details.get("bank_name", "").strip()
    current_ifsc = payment_details.get("ifsc_swift", "").strip()

    # Generate masked representation
    masked_acc = ""
    if current_acc:
        if len(current_acc) > 4:
            masked_acc = "X" * (len(current_acc) - 4) + current_acc[-4:]
        else:
            masked_acc = "XXXX" + current_acc
    else:
        masked_acc = "NOT_PROVIDED"

    payment_details["masked_account_number"] = masked_acc

    # Query vendor record in DB
    vendor_doc = None
    if vendor_id:
        vendor_doc = db.vendors.find_one({"vendor_id": vendor_id})
    if not vendor_doc and vendor_name:
        vendor_doc = db.vendors.find_one({"vendor_name": vendor_name})

    mismatch_detected = False
    reasons = []
    score_impact = 0.0

    if vendor_doc:
        hist_acc = vendor_doc.get("bank_account_number", "").strip()
        hist_bank = vendor_doc.get("bank_name", "").strip()

        if hist_acc and current_acc and hist_acc.lower() != current_acc.lower():
            mismatch_detected = True
            hist_masked = "X" * (len(hist_acc) - 4) + hist_acc[-4:] if len(hist_acc) > 4 else "****"
            reasons.append(f"CRITICAL: Bank account mismatch! Current: {masked_acc} differs from verified historical account ({hist_masked})")
            score_impact += 12.0

        if hist_bank and current_bank and hist_bank.lower() != current_bank.lower():
            mismatch_detected = True
            reasons.append(f"Bank Name changed from '{hist_bank}' to '{current_bank}'")
            score_impact += 3.0
    else:
        if current_acc:
            reasons.append("New vendor bank account details registered; requires initial verification")
            score_impact += 2.0

    return {
        "mismatch_detected": mismatch_detected,
        "reasons": reasons,
        "masked_account": masked_acc,
        "score_impact": min(score_impact, 15.0)
    }
