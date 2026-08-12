from datetime import datetime
from typing import Dict, Any, List

def validate_invoice(extracted_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Validates mathematical calculations and required fields of an invoice.
    Returns validation status, list of issues, and score contribution (max 10.0).
    """
    issues = []
    score_impact = 0.0

    subtotal = extracted_data.get("subtotal", 0.0)
    tax = extracted_data.get("tax", 0.0)
    discount = extracted_data.get("discount", 0.0)
    total_amount = extracted_data.get("total_amount", 0.0)
    invoice_number = extracted_data.get("invoice_number", "")
    vendor = extracted_data.get("vendor", {})
    invoice_date_str = extracted_data.get("invoice_date", "")

    # 1. Missing Essential Info
    if not invoice_number or invoice_number == "INV-UNKNOWN":
        issues.append("Missing or unreadable invoice number")
        score_impact += 3.0

    if not vendor.get("vendor_name"):
        issues.append("Missing vendor name")
        score_impact += 3.0

    # 2. Negative Values Check
    if total_amount < 0 or subtotal < 0 or tax < 0:
        issues.append("Invoice contains negative monetary amounts")
        score_impact += 4.0

    # 3. Mathematical Consistency Check: Subtotal + Tax - Discount == Total Amount
    expected_total = round(subtotal + tax - discount, 2)
    diff = abs(expected_total - round(total_amount, 2))
    
    if diff > 1.0 and total_amount > 0:
        issues.append(f"Calculation Mismatch: Subtotal ({subtotal}) + Tax ({tax}) - Discount ({discount}) = {expected_total}, but invoice total is {total_amount}")
        score_impact += 6.0

    # 4. Date Validation
    if invoice_date_str:
        try:
            # Parse dates
            for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%m/%d/%Y", "%d-%m-%Y"):
                try:
                    inv_dt = datetime.strptime(invoice_date_str, fmt)
                    if inv_dt > datetime.now():
                        issues.append(f"Future invoice date detected ({invoice_date_str})")
                        score_impact += 4.0
                    break
                except ValueError:
                    continue
        except Exception:
            pass

    return {
        "is_valid": len(issues) == 0,
        "issues": issues,
        "score_impact": min(score_impact, 10.0)
    }
