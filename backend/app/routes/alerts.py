from fastapi import APIRouter, Depends, HTTPException, Query
from app.database import get_db
from app.services.auth import get_current_user
from bson import ObjectId
from datetime import datetime
from typing import Dict, Any, Optional

router = APIRouter(prefix="/alerts", tags=["Alerts"])

@router.get("")
def list_alerts(
    severity: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    current_user: dict = Depends(get_current_user)
):
    db = get_db()
    query = {}

    if severity:
        query["severity"] = severity.upper()
    if status:
        query["status"] = status.upper()

    cursor = db.alerts.find(query).sort("created_at", -1)
    alerts = []
    for doc in cursor:
        doc["id"] = str(doc["_id"])
        del doc["_id"]
        alerts.append(doc)

    return alerts

@router.put("/{alert_id}")
def update_alert_status(
    alert_id: str,
    payload: Dict[str, Any],
    current_user: dict = Depends(get_current_user)
):
    db = get_db()
    new_status = payload.get("status", "").upper()

    if new_status not in ["NEW", "UNDER_REVIEW", "RESOLVED", "FALSE_POSITIVE"]:
        raise HTTPException(status_code=400, detail="Invalid alert status")

    try:
        alt = db.alerts.find_one({"_id": ObjectId(alert_id)})
    except Exception:
        alt = None

    if not alt:
        raise HTTPException(status_code=404, detail="Alert not found")

    db.alerts.update_one(
        {"_id": ObjectId(alert_id)},
        {"$set": {
            "status": new_status,
            "resolved_by": current_user["email"],
            "updated_at": datetime.utcnow()
        }}
    )

    db.audit_logs.insert_one({
        "action": f"ALERT_STATUS_{new_status}",
        "alert_id": alert_id,
        "invoice_id": alt.get("invoice_id"),
        "user_email": current_user["email"],
        "timestamp": datetime.utcnow()
    })

    return {"message": f"Alert status updated to {new_status}"}
