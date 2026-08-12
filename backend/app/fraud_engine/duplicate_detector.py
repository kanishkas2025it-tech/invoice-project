from typing import Dict, Any, List
from rapidfuzz import fuzz
from app.database import get_db

def check_duplicates(extracted_data: Dict[str, Any], current_invoice_id: str = None) -> Dict[str, Any]:
    """
    Checks for Exact and Near Duplicate invoices against historical database records.
    Returns duplicate_score (0-100), type, matched_invoice, and score_impact (max 25.0).
    """
    db = get_db()
    vendor_id = extracted_data.get("vendor", {}).get("vendor_id")
    vendor_name = extracted_data.get("vendor", {}).get("vendor_name")
    invoice_number = extracted_data.get("invoice_number")
    total_amount = extracted_data.get("total_amount", 0.0)
    raw_text = extracted_data.get("raw_ocr_text", "")

    # Query historical invoices from DB (excluding current invoice if re-analyzing)
    query = {}
    if current_invoice_id:
        query["_id"] = {"$ne": current_invoice_id}
    
    historical_invoices = list(db.invoices.find(query))

    duplicate_score = 0.0
    duplicate_type = "NONE"
    matched_invoice_number = None
    matched_reason = ""
    score_impact = 0.0

    for inv in historical_invoices:
        h_inv_num = inv.get("invoice_number", "")
        h_vendor_id = inv.get("vendor_id", "")
        h_vendor_name = inv.get("vendor_name", "")
        h_amount = inv.get("total_amount", 0.0)
        h_text = inv.get("extracted_data", {}).get("raw_ocr_text", "")

        # 1. Exact Duplicate Check (Same Vendor + Same Invoice Number)
        if invoice_number and h_inv_num and invoice_number.strip().upper() == h_inv_num.strip().upper():
            if vendor_id == h_vendor_id or fuzz.ratio(vendor_name.lower(), h_vendor_name.lower()) > 80:
                duplicate_score = 100.0
                duplicate_type = "EXACT"
                matched_invoice_number = h_inv_num
                matched_reason = f"Exact duplicate found! Same vendor and invoice number '{h_inv_num}' already exists in system."
                score_impact = 25.0
                break

        # 2. Near Duplicate Check
        # High vendor similarity + amount match within 2% + high text/item similarity
        vendor_sim = fuzz.ratio(vendor_name.lower(), h_vendor_name.lower()) if vendor_name and h_vendor_name else 0
        amount_diff_pct = abs(total_amount - h_amount) / max(h_amount, 1.0) * 100.0

        if vendor_sim > 75 and amount_diff_pct < 2.0 and total_amount > 0:
            text_sim = fuzz.token_set_ratio(raw_text, h_text) if raw_text and h_text else 50.0
            
            near_score = round(0.5 * vendor_sim + 0.5 * text_sim, 1)
            if near_score > 75.0 and near_score > duplicate_score:
                duplicate_score = min(near_score, 98.0)
                duplicate_type = "NEAR"
                matched_invoice_number = h_inv_num
                matched_reason = f"{int(duplicate_score)}% near-duplicate similarity with invoice '{h_inv_num}' from same vendor ({h_vendor_name})."
                score_impact = 22.0

    return {
        "duplicate_score": round(duplicate_score, 1),
        "duplicate_type": duplicate_type,
        "matched_invoice_number": matched_invoice_number,
        "reason": matched_reason,
        "score_impact": min(score_impact, 25.0)
    }
