from fastapi import APIRouter, Depends, HTTPException, Query
from app.database import get_db
from app.services.auth import get_current_user
from bson import ObjectId

router = APIRouter(prefix="/vendors", tags=["Vendors"])

@router.get("")
def list_vendors(
    search: str = Query(None),
    current_user: dict = Depends(get_current_user)
):
    db = get_db()
    query = {}
    if search:
        query["$or"] = [
            {"vendor_name": {"$regex": search, "$options": "i"}},
            {"vendor_id": {"$regex": search, "$options": "i"}}
        ]

    vendors_cursor = db.vendors.find(query).sort("vendor_name", 1)
    vendors = []
    for doc in vendors_cursor:
        # Calculate live stats from invoices
        inv_stats = list(db.invoices.aggregate([
            {"$match": {"vendor_id": doc.get("vendor_id")}},
            {"$group": {
                "_id": "$vendor_id",
                "count": {"$sum": 1},
                "total_amount": {"$sum": "$total_amount"},
                "avg_amount": {"$avg": "$total_amount"},
                "max_risk": {"$max": "$risk_score"}
            }}
        ]))

        if inv_stats:
            doc["invoice_count"] = inv_stats[0]["count"]
            doc["total_billed"] = round(inv_stats[0]["total_amount"], 2)
            doc["average_amount"] = round(inv_stats[0]["avg_amount"], 2)
            doc["risk_score"] = round(inv_stats[0]["max_risk"], 1)
        else:
            doc["invoice_count"] = doc.get("invoice_count", 0)
            doc["total_billed"] = doc.get("total_billed", 0.0)
            doc["average_amount"] = doc.get("average_amount", 0.0)
            doc["risk_score"] = doc.get("risk_score", 10.0)

        doc["id"] = str(doc["_id"])
        del doc["_id"]
        vendors.append(doc)

    return vendors

@router.get("/{vendor_id}")
def get_vendor_details(vendor_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    vendor = db.vendors.find_one({"vendor_id": vendor_id})
    if not vendor:
        try:
            vendor = db.vendors.find_one({"_id": ObjectId(vendor_id)})
        except Exception:
            pass

    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor not found")

    # Fetch all invoices for vendor
    invoices_cursor = db.invoices.find({"vendor_id": vendor.get("vendor_id")}).sort("upload_date", -1)
    invoices = []
    for inv in invoices_cursor:
        inv["id"] = str(inv["_id"])
        del inv["_id"]
        invoices.append(inv)

    # Fetch alerts for vendor
    alerts_cursor = db.alerts.find({"vendor_id": vendor.get("vendor_id")}).sort("created_at", -1)
    alerts = []
    for alt in alerts_cursor:
        alt["id"] = str(alt["_id"])
        del alt["_id"]
        alerts.append(alt)

    vendor["id"] = str(vendor["_id"])
    del vendor["_id"]
    vendor["invoices"] = invoices
    vendor["alerts"] = alerts

    return vendor
