import csv
import io
from fastapi import APIRouter, Depends, Query, Response
from app.database import get_db
from app.services.auth import get_current_user

router = APIRouter(prefix="/reports", tags=["Reports"])

@router.get("/fraud")
def export_fraud_report(current_user: dict = Depends(get_current_user)):
    db = get_db()
    invoices = list(db.invoices.find().sort("risk_score", -1))

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Invoice Number", "Vendor Name", "Invoice Date", "Amount",
        "Risk Score", "Risk Level", "Status", "Duplicate Score",
        "Anomaly Score", "Vendor Risk Score", "Explanation Summary", "Upload Date"
    ])

    for inv in invoices:
        fa = inv.get("fraud_analysis", {})
        writer.writerow([
            inv.get("invoice_number"),
            inv.get("vendor_name"),
            inv.get("invoice_date"),
            inv.get("total_amount"),
            inv.get("risk_score"),
            inv.get("risk_level"),
            inv.get("status"),
            fa.get("duplicate_score", 0),
            fa.get("anomaly_score", 0),
            fa.get("vendor_risk_score", 0),
            fa.get("explanation_summary", ""),
            inv.get("upload_date")
        ])

    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=fraud_detection_report.csv"}
    )

@router.get("/vendors")
def export_vendor_report(current_user: dict = Depends(get_current_user)):
    db = get_db()
    vendors = list(db.vendors.find().sort("risk_score", -1))

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Vendor ID", "Vendor Name", "Total Invoices", "Total Billed ($)",
        "Average Amount ($)", "Risk Score", "Rejected Invoices", "Fraud Alerts", "Bank Account"
    ])

    for v in vendors:
        masked_acc = "X" * (len(v.get("bank_account_number", "")) - 4) + v.get("bank_account_number", "")[-4:] if v.get("bank_account_number") else "N/A"
        writer.writerow([
            v.get("vendor_id"),
            v.get("vendor_name"),
            v.get("invoice_count", 0),
            v.get("total_billed", 0.0),
            v.get("average_amount", 0.0),
            v.get("risk_score", 0.0),
            v.get("rejected_invoices_count", 0),
            v.get("fraud_alerts_count", 0),
            masked_acc
        ])

    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=vendor_risk_report.csv"}
    )
