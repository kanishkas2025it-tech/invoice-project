from fastapi import APIRouter, Depends
from app.database import get_db
from app.services.auth import get_current_user
from datetime import datetime

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("/statistics")
def get_dashboard_statistics(current_user: dict = Depends(get_current_user)):
    db = get_db()

    # 1. Total & Metric Counts
    total_invoices = db.invoices.count_documents({})
    
    amount_agg = list(db.invoices.aggregate([
        {"$group": {"_id": None, "total": {"$sum": "$total_amount"}}}
    ]))
    total_amount = round(amount_agg[0]["total"], 2) if amount_agg else 0.0

    low_risk = db.invoices.count_documents({"risk_level": "LOW"})
    medium_risk = db.invoices.count_documents({"risk_level": "MEDIUM"})
    high_risk = db.invoices.count_documents({"risk_level": "HIGH"})
    critical_risk = db.invoices.count_documents({"risk_level": "CRITICAL"})

    duplicate_invoices = db.invoices.count_documents({"fraud_analysis.duplicate_score": {"$gt": 50.0}})
    fraud_alerts = db.alerts.count_documents({"status": {"$in": ["NEW", "UNDER_REVIEW"]}})
    pending_reviews = db.invoices.count_documents({"status": "PENDING"})

    # 2. Chart 1: Invoice Volume & Amount Over Time (Monthly)
    volume_agg = list(db.invoices.aggregate([
        {
            "$group": {
                "_id": {"$substr": ["$invoice_date", 0, 7]},
                "count": {"$sum": 1},
                "total_amount": {"$sum": "$total_amount"}
            }
        },
        {"$sort": {"_id": 1}}
    ]))
    
    volume_over_time = [
        {
            "month": item["_id"] if item["_id"] else "Unknown",
            "invoices": item["count"],
            "amount": round(item["total_amount"], 2)
        }
        for item in volume_agg
    ]

    # 3. Chart 2: Fraud Risk Distribution
    risk_distribution = [
        {"name": "Low Risk", "value": low_risk, "color": "#10b981"},
        {"name": "Medium Risk", "value": medium_risk, "color": "#f59e0b"},
        {"name": "High Risk", "value": high_risk, "color": "#f97316"},
        {"name": "Critical Risk", "value": critical_risk, "color": "#ef4444"}
    ]

    # 4. Chart 3: Fraud Alerts by Month
    alert_agg = list(db.alerts.aggregate([
        {
            "$group": {
                "_id": {"$dateToString": {"format": "%Y-%m", "date": "$created_at"}},
                "count": {"$sum": 1}
            }
        },
        {"$sort": {"_id": 1}}
    ]))
    alerts_by_month = [{"month": item["_id"], "alerts": item["count"]} for item in alert_agg]

    # 5. Chart 4: High Risk Invoices by Vendor
    vendor_high_risk_agg = list(db.invoices.aggregate([
        {"$match": {"risk_level": {"$in": ["HIGH", "CRITICAL"]}}},
        {"$group": {"_id": "$vendor_name", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 6}
    ]))
    high_risk_by_vendor = [{"vendor": item["_id"], "high_risk_count": item["count"]} for item in vendor_high_risk_agg]

    # 6. Chart 5: Amount Anomalies (Scatter plot dataset)
    anomaly_cursor = db.invoices.find({}, {"invoice_number": 1, "total_amount": 1, "risk_score": 1, "vendor_name": 1, "risk_level": 1}).limit(40)
    amount_anomalies = [
        {
            "invoice_number": inv.get("invoice_number"),
            "vendor": inv.get("vendor_name"),
            "amount": inv.get("total_amount"),
            "risk_score": inv.get("risk_score"),
            "is_anomaly": inv.get("risk_level") in ["HIGH", "CRITICAL"]
        }
        for inv in anomaly_cursor
    ]

    # 7. Chart 6: Vendor Risk Comparison
    vendor_comp_cursor = db.vendors.find().sort("risk_score", -1).limit(6)
    vendor_risk_comparison = [
        {
            "vendor": v.get("vendor_name")[:15],
            "risk_score": v.get("risk_score", 10.0),
            "average_amount": v.get("average_amount", 5000.0)
        }
        for v in vendor_comp_cursor
    ]

    # 8. Recent Alerts Table (Top 10)
    recent_alerts_cursor = db.alerts.find().sort("created_at", -1).limit(10)
    recent_alerts = []
    for a in recent_alerts_cursor:
        a["id"] = str(a["_id"])
        del a["_id"]
        recent_alerts.append(a)

    return {
        "summary": {
            "total_invoices": total_invoices,
            "total_amount": total_amount,
            "low_risk": low_risk,
            "medium_risk": medium_risk,
            "high_risk": high_risk,
            "critical_risk": critical_risk,
            "duplicate_invoices": duplicate_invoices,
            "fraud_alerts": fraud_alerts,
            "pending_reviews": pending_reviews
        },
        "charts": {
            "volume_over_time": volume_over_time,
            "risk_distribution": risk_distribution,
            "alerts_by_month": alerts_by_month,
            "high_risk_by_vendor": high_risk_by_vendor,
            "amount_anomalies": amount_anomalies,
            "vendor_risk_comparison": vendor_risk_comparison
        },
        "recent_alerts": recent_alerts
    }
