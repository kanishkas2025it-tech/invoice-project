import re
from typing import Dict, Any, List

def analyze_document_manipulation(extracted_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Analyzes document text structure and OCR text layout patterns for possible manipulation.
    Uses precise phrasing: 'Possible document manipulation detected'.
    Returns score_impact (max 5.0) and findings list.
    """
    raw_text = extracted_data.get("raw_ocr_text", "")
    lines = [line.strip() for line in raw_text.splitlines() if line.strip()]

    findings = []
    score_impact = 0.0

    # 1. Check for suspicious total / subtotal spacing or font anomalies
    if raw_text:
        # Check if amount fields contain weird symbols or zero-width spacing
        if re.search(r'TOTAL\s*[:#-]?\s*[\d\s,]{12,}', raw_text, re.IGNORECASE):
            findings.append("Possible document manipulation detected: Abnormal character spacing in total amount region")
            score_impact += 2.5

    # 2. Check for missing standard invoice sections
    text_upper = raw_text.upper()
    standard_keywords = ["INVOICE", "DATE", "TOTAL"]
    missing_keywords = [kw for kw in standard_keywords if kw not in text_upper]

    if len(missing_keywords) > 0:
        findings.append(f"Possible document manipulation detected: Non-standard structure (missing: {', '.join(missing_keywords)})")
        score_impact += 2.5

    # 3. Check line total inconsistency vs subtotal
    line_items = extracted_data.get("line_items", [])
    if line_items:
        calc_line_sum = sum(item.get("line_total", 0.0) for item in line_items)
        subtotal = extracted_data.get("subtotal", 0.0)
        if subtotal > 0 and abs(calc_line_sum - subtotal) > 2.0:
            findings.append("Possible document manipulation detected: Line item total sum does not equal invoice subtotal")
            score_impact += 2.0

    return {
        "manipulation_flagged": len(findings) > 0,
        "findings": findings,
        "score_impact": min(score_impact, 5.0)
    }
