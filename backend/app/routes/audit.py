from fastapi import APIRouter, Depends, Query
from app.database import get_db
from app.services.auth import get_current_user, require_admin

router = APIRouter(prefix="/audit", tags=["Audit"])

@router.get("/logs")
def get_audit_logs(
    limit: int = Query(100, ge=1, le=500),
    current_user: dict = Depends(get_current_user)
):
    db = get_db()
    logs_cursor = db.audit_logs.find().sort("timestamp", -1).limit(limit)
    logs = []
    for doc in logs_cursor:
        doc["id"] = str(doc["_id"])
        del doc["_id"]
        logs.append(doc)
    return logs
