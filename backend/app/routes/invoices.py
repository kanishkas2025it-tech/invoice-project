import os
import shutil
from datetime import datetime
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query, status
from fastapi.responses import FileResponse
from bson import ObjectId

from app.config import settings
from app.database import get_db
from app.services.auth import get_current_user
from app.ocr.extractor import ocr_extractor
from app.fraud_engine.scorer import calculate_fraud_risk

router = APIRouter(prefix="/invoices", tags=["Invoices"])

@router.post("/upload")
async def upload_invoice(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    db = get_db()

    # File Extension & Size Validation
    file_ext = os.path.splitext(file.filename)[1].lower().lstrip(".")
    if file_ext not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Unsupported file format '.{file_ext}'. Allowed formats: PDF, PNG, JPG, JPEG")

    timestamp_str = datetime.now().strftime("%Y%m%d_%H%M%S_%f")
    saved_filename = f"{timestamp_str}_{file.filename}"
    file_path = os.path.join(settings.UPLOAD_DIR, saved_filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # File size check
    file_size = os.path.getsize(file_path)
    if file_size > settings.MAX_FILE_SIZE_MB * 1024 * 1024:
        os.remove(file_path)
        raise HTTPException(status_code=400, detail=f"File exceeds maximum size limit of {settings.MAX_FILE_SIZE_MB}MB")

    # Step 1: Run OCR & Parsing
    extracted_data = ocr_extractor.parse_invoice_data(file_path)

    # Step 2: Run Fraud Analysis Engine
    fraud_analysis = calculate_fraud_risk(extracted_data)

    # Prepare Invoice DB Document
    invoice_doc = {
        "invoice_number": extracted_data["invoice_number"],
        "vendor_name": extracted_data["vendor"]["vendor_name"],
        "vendor_id": extracted_data["vendor"]["vendor_id"],
        "invoice_date": extracted_data["invoice_date"],
        "due_date": extracted_data["due_date"],
        "po_number": extracted_data["po_number"],
        "currency": extracted_data["currency"],
        "subtotal": extracted_data["subtotal"],
        "discount": extracted_data["discount"],
        "tax": extracted_data["tax"],
        "total_amount": extracted_data["total_amount"],
        "status": "PENDING",
        "file_path": file_path,
        "file_name": file.filename,
        "file_type": file_ext,
        "extracted_data": extracted_data,
        "fraud_analysis": fraud_analysis,
        "risk_score": fraud_analysis["risk_score"],
        "risk_level": fraud_analysis["risk_level"],
        "upload_date": datetime.utcnow(),
        "uploaded_by": current_user["email"]
    }

    res = db.invoices.insert_one(invoice_doc)
    invoice_id = str(res.inserted_id)

    # Update Vendor DB record or create if missing
    db.vendors.update_one(
        {"vendor_id": extracted_data["vendor"]["vendor_id"]},
        {
            "$setOnInsert": {
                "vendor_name": extracted_data["vendor"]["vendor_name"],
                "created_at": datetime.utcnow(),
                "rejected_invoices_count": 0,
                "fraud_alerts_count": 0,
                "bank_account_number": extracted_data["payment_details"]["account_number"],
                "bank_name": extracted_data["payment_details"]["bank_name"]
            },
            "$inc": {"invoice_count": 1, "total_billed": extracted_data["total_amount"]}
        },
        upsert=True
    )

    # Step 3: Generate Alert if risk >= MEDIUM
    if fraud_analysis["risk_score"] >= 25.0:
        alert_doc = {
            "invoice_id": invoice_id,
            "invoice_number": extracted_data["invoice_number"],
            "vendor_name": extracted_data["vendor"]["vendor_name"],
            "vendor_id": extracted_data["vendor"]["vendor_id"],
            "total_amount": extracted_data["total_amount"],
            "risk_score": fraud_analysis["risk_score"],
            "severity": fraud_analysis["risk_level"],
            "reason": fraud_analysis["explanation_summary"],
            "status": "NEW",
            "created_at": datetime.utcnow()
        }
        db.alerts.insert_one(alert_doc)
        db.vendors.update_one(
            {"vendor_id": extracted_data["vendor"]["vendor_id"]},
            {"$inc": {"fraud_alerts_count": 1}}
        )

    # Step 4: Record Audit Log
    db.audit_logs.insert_one({
        "action": "UPLOAD_INVOICE",
        "invoice_id": invoice_id,
        "invoice_number": extracted_data["invoice_number"],
        "user_email": current_user["email"],
        "risk_score": fraud_analysis["risk_score"],
        "timestamp": datetime.utcnow()
    })

    invoice_doc["id"] = invoice_id
    del invoice_doc["_id"]
    return invoice_doc

@router.get("")
def list_invoices(
    search: Optional[str] = Query(None),
    risk_level: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    vendor_id: Optional[str] = Query(None),
    limit: int = Query(100, ge=1, le=500),
    skip: int = Query(0, ge=0),
    current_user: dict = Depends(get_current_user)
):
    db = get_db()
    filter_query = {}

    if risk_level:
        filter_query["risk_level"] = risk_level.upper()
    if status:
        filter_query["status"] = status.upper()
    if vendor_id:
        filter_query["vendor_id"] = vendor_id

    if search:
        regex_pattern = {"$regex": search, "$options": "i"}
        filter_query["$or"] = [
            {"invoice_number": regex_pattern},
            {"vendor_name": regex_pattern},
            {"po_number": regex_pattern}
        ]

    total_count = db.invoices.count_documents(filter_query)
    cursor = db.invoices.find(filter_query).sort("upload_date", -1).skip(skip).limit(limit)

    invoices = []
    for doc in cursor:
        doc["id"] = str(doc["_id"])
        del doc["_id"]
        invoices.append(doc)

    return {
        "total": total_count,
        "skip": skip,
        "limit": limit,
        "invoices": invoices
    }

@router.get("/{invoice_id}")
def get_invoice_by_id(invoice_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    try:
        doc = db.invoices.find_one({"_id": ObjectId(invoice_id)})
    except Exception:
        doc = None

    if not doc:
        raise HTTPException(status_code=404, detail="Invoice not found")

    doc["id"] = str(doc["_id"])
    del doc["_id"]
    return doc

@router.get("/{invoice_id}/file")
def get_invoice_file(invoice_id: str):
    db = get_db()
    try:
        doc = db.invoices.find_one({"_id": ObjectId(invoice_id)})
    except Exception:
        doc = None

    if not doc or not os.path.exists(doc.get("file_path", "")):
        # Fallback placeholder if file missing
        raise HTTPException(status_code=404, detail="File not found")

    return FileResponse(doc["file_path"], filename=doc.get("file_name", "invoice.pdf"))

@router.put("/{invoice_id}/status")
def update_invoice_status(
    invoice_id: str,
    status_data: Dict[str, Any],
    current_user: dict = Depends(get_current_user)
):
    db = get_db()
    new_status = status_data.get("status", "").upper()
    comments = status_data.get("comments", "")

    if new_status not in ["APPROVED", "REJECTED", "UNDER_REVIEW", "PENDING"]:
        raise HTTPException(status_code=400, detail="Invalid invoice status")

    try:
        inv = db.invoices.find_one({"_id": ObjectId(invoice_id)})
    except Exception:
        inv = None

    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")

    db.invoices.update_one(
        {"_id": ObjectId(invoice_id)},
        {"$set": {
            "status": new_status,
            "decision_comments": comments,
            "decided_by": current_user["email"],
            "decided_at": datetime.utcnow()
        }}
    )

    if new_status == "REJECTED":
        db.vendors.update_one(
            {"vendor_id": inv.get("vendor_id")},
            {"$inc": {"rejected_invoices_count": 1}}
        )

    # Log Audit Action
    db.audit_logs.insert_one({
        "action": f"INVOICE_{new_status}",
        "invoice_id": invoice_id,
        "invoice_number": inv.get("invoice_number"),
        "user_email": current_user["email"],
        "comments": comments,
        "timestamp": datetime.utcnow()
    })

    return {"message": f"Invoice status updated to {new_status} successfully"}

@router.post("/{invoice_id}/analyze")
def reanalyze_invoice(invoice_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    try:
        doc = db.invoices.find_one({"_id": ObjectId(invoice_id)})
    except Exception:
        doc = None

    if not doc:
        raise HTTPException(status_code=404, detail="Invoice not found")

    extracted_data = doc.get("extracted_data", {})
    fraud_analysis = calculate_fraud_risk(extracted_data, current_invoice_id=str(doc["_id"]))

    db.invoices.update_one(
        {"_id": ObjectId(invoice_id)},
        {"$set": {
            "fraud_analysis": fraud_analysis,
            "risk_score": fraud_analysis["risk_score"],
            "risk_level": fraud_analysis["risk_level"]
        }}
    )

    return fraud_analysis
