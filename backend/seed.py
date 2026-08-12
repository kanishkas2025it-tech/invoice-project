import sys
import os
from datetime import datetime, timedelta
import random
from app.config import settings

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import get_db, init_db
from app.services.auth import hash_password
from app.fraud_engine.scorer import calculate_fraud_risk

def seed_database():
    print("Initializing database indexes...")
    init_db()
    db = get_db()

    # Clear existing collections
    db.users.delete_many({})
    db.vendors.delete_many({})
    db.invoices.delete_many({})
    db.alerts.delete_many({})
    db.audit_logs.delete_many({})

    print("Seeding Users...")
    users = [
        {
            "email": "admin@invoiceguard.com",
            "full_name": "Sarah Connor (Admin)",
            "role": "ADMIN",
            "password": hash_password("admin123"),
            "is_active": True,
            "created_at": datetime.utcnow()
        },
        {
            "email": "finance@invoiceguard.com",
            "full_name": "Michael Scott (Finance Specialist)",
            "role": "FINANCE",
            "password": hash_password("finance123"),
            "is_active": True,
            "created_at": datetime.utcnow()
        }
    ]
    db.users.insert_many(users)

    print("Seeding 10 Vendors...")
    vendors_data = [
        {
            "vendor_id": "VEND-ACME01",
            "vendor_name": "Acme Enterprise Systems",
            "bank_account_number": "112233445566",
            "bank_name": "JPMorgan Chase Bank",
            "ifsc_swift": "CHASUS33XXX",
            "average_amount": 12500.0,
            "max_amount": 18500.0,
            "rejected_invoices_count": 0,
            "fraud_alerts_count": 0,
            "bank_account_changed": False,
            "risk_score": 5.0
        },
        {
            "vendor_id": "VEND-NEXUS02",
            "vendor_name": "Nexus Global Logistics",
            "bank_account_number": "998877665544",
            "bank_name": "Bank of America",
            "ifsc_swift": "BOFAUS3NXXX",
            "average_amount": 8400.0,
            "max_amount": 14000.0,
            "rejected_invoices_count": 0,
            "fraud_alerts_count": 0,
            "bank_account_changed": False,
            "risk_score": 10.0
        },
        {
            "vendor_id": "VEND-CYBER03",
            "vendor_name": "CyberSec Cloud Solutions",
            "bank_account_number": "554433221100",
            "bank_name": "Wells Fargo Bank",
            "ifsc_swift": "WFBIUS6SXXX",
            "average_amount": 25000.0,
            "max_amount": 32000.0,
            "rejected_invoices_count": 1,
            "fraud_alerts_count": 2,
            "bank_account_changed": False,
            "risk_score": 35.0
        },
        {
            "vendor_id": "VEND-APEX04",
            "vendor_name": "Apex Consulting Group",
            "bank_account_number": "776655443322",
            "bank_name": "Citibank N.A.",
            "ifsc_swift": "CITIUS33XXX",
            "average_amount": 15000.0,
            "max_amount": 15000.0,
            "rejected_invoices_count": 0,
            "fraud_alerts_count": 3,
            "bank_account_changed": False,
            "risk_score": 65.0
        },
        {
            "vendor_id": "VEND-DELTA05",
            "vendor_name": "Delta Hardware Supplies",
            "bank_account_number": "332211445566",
            "bank_name": "HSBC Bank",
            "ifsc_swift": "HSBCUS33XXX",
            "average_amount": 4200.0,
            "max_amount": 6500.0,
            "rejected_invoices_count": 2,
            "fraud_alerts_count": 4,
            "bank_account_changed": False,
            "risk_score": 45.0
        },
        {
            "vendor_id": "VEND-ORION06",
            "vendor_name": "Orion Digital Marketing",
            "bank_account_number": "887766554433",
            "bank_name": "Barclays Capital",
            "ifsc_swift": "BARCUS33XXX",
            "average_amount": 6800.0,
            "max_amount": 9500.0,
            "rejected_invoices_count": 1,
            "fraud_alerts_count": 5,
            "bank_account_changed": True, # Changed account flag!
            "risk_score": 75.0
        },
        {
            "vendor_id": "VEND-QUANTUM07",
            "vendor_name": "Quantum Software Labs",
            "bank_account_number": "445566778899",
            "bank_name": "Morgan Stanley",
            "ifsc_swift": "MSCOUS33XXX",
            "average_amount": 9800.0,
            "max_amount": 9950.0,
            "rejected_invoices_count": 0,
            "fraud_alerts_count": 2,
            "bank_account_changed": False,
            "risk_score": 50.0
        },
        {
            "vendor_id": "VEND-TITAN08",
            "vendor_name": "Titan Facilities Mgmt",
            "bank_account_number": "114477885522",
            "bank_name": "Goldman Sachs",
            "ifsc_swift": "GSACUS33XXX",
            "average_amount": 11000.0,
            "max_amount": 16000.0,
            "rejected_invoices_count": 0,
            "fraud_alerts_count": 1,
            "bank_account_changed": False,
            "risk_score": 30.0
        },
        {
            "vendor_id": "VEND-VORTEX09",
            "vendor_name": "Vortex Electronics",
            "bank_account_number": "663399225588",
            "bank_name": "PNC Bank",
            "ifsc_swift": "PNCBUS33XXX",
            "average_amount": 18000.0,
            "max_amount": 89000.0,
            "rejected_invoices_count": 4,
            "fraud_alerts_count": 8,
            "bank_account_changed": True,
            "risk_score": 85.0
        },
        {
            "vendor_id": "VEND-ZENITH10",
            "vendor_name": "Zenith Legal Advisory",
            "bank_account_number": "991122334455",
            "bank_name": "TD Bank N.A.",
            "ifsc_swift": "TDOMUS33XXX",
            "average_amount": 14500.0,
            "max_amount": 95000.0,
            "rejected_invoices_count": 5,
            "fraud_alerts_count": 10,
            "bank_account_changed": True,
            "risk_score": 95.0
        }
    ]
    db.vendors.insert_many(vendors_data)

    print("Generating 55+ Realistic Seed Invoices...")
    invoices = []
    alerts = []
    audit_logs = []

    start_date = datetime.now() - timedelta(days=180)

    # Vendor index reference map
    v_map = {v["vendor_id"]: v for v in vendors_data}

    sample_items_catalog = [
        {"item_name": "Enterprise Cloud Server Node", "price": 4500.0},
        {"item_name": "Database High-Availability License", "price": 8000.0},
        {"item_name": "Network Security Audit Consulting", "price": 6500.0},
        {"item_name": "Hardware Server Rack Installation", "price": 3200.0},
        {"item_name": "Software Maintenance Subscription", "price": 1800.0},
        {"item_name": "Facilities Security Systems Service", "price": 2400.0},
        {"item_name": "Executive Advisory Retainer", "price": 12000.0},
        {"item_name": "Logistics Route Freight Delivery", "price": 2900.0}
    ]

    # Generate 55 invoices
    for i in range(1, 56):
        # Pick vendor
        if i <= 20:
            # Clean normal invoices
            v_id = random.choice(["VEND-ACME01", "VEND-NEXUS02", "VEND-TITAN08"])
            scenario = "CLEAN"
        elif i <= 32:
            # Medium risk / calculation error / threshold avoidance
            v_id = random.choice(["VEND-DELTA05", "VEND-QUANTUM07", "VEND-CYBER03"])
            scenario = "MEDIUM_RISK"
        elif i <= 44:
            # High risk / bank account change / amount anomaly
            v_id = random.choice(["VEND-ORION06", "VEND-APEX04"])
            scenario = "HIGH_RISK"
        else:
            # Critical risk / exact duplicate / near duplicate / major fraud attempt
            v_id = random.choice(["VEND-VORTEX09", "VEND-ZENITH10"])
            scenario = "CRITICAL_RISK"

        v_info = v_map[v_id]
        inv_date_dt = start_date + timedelta(days=i * 3 + random.randint(0, 2))
        inv_date_str = inv_date_dt.strftime("%Y-%m-%d")
        due_date_str = (inv_date_dt + timedelta(days=30)).strftime("%Y-%m-%d")
        inv_num = f"INV-2026-{1000 + i}"
        po_num = f"PO-2026-{8000 + i}"

        # Scenario specific attributes
        if scenario == "CLEAN":
            subtotal = round(random.uniform(3000.0, 15000.0), 2)
            tax = round(subtotal * 0.10, 2)
            discount = 0.0
            total_amount = round(subtotal + tax - discount, 2)
            acc_num = v_info["bank_account_number"]
            bank_name = v_info["bank_name"]
            status_inv = "APPROVED" if i % 2 == 0 else "PENDING"

        elif scenario == "MEDIUM_RISK":
            if i % 2 == 0:
                # Tax calculation mismatch scenario!
                subtotal = 10000.0
                tax = 1000.0
                discount = 0.0
                total_amount = 14500.0 # Mismatch! Expected 11000.0
            else:
                # Split invoice right below $10,000 threshold avoidance
                subtotal = 9000.0
                tax = 950.0
                discount = 0.0
                total_amount = 9950.0 # $9,950 threshold avoidance
            acc_num = v_info["bank_account_number"]
            bank_name = v_info["bank_name"]
            status_inv = "PENDING"

        elif scenario == "HIGH_RISK":
            if i % 2 == 0:
                # Bank account mismatch scenario!
                acc_num = "990011223344" # Mismatch from master account
                bank_name = "Offshore Atlantic International Bank"
            else:
                # Spike amount anomaly! (3x - 5x historical avg)
                subtotal = v_info["average_amount"] * 4.2
                tax = round(subtotal * 0.10, 2)
                discount = 0.0
                total_amount = round(subtotal + tax, 2)
                acc_num = v_info["bank_account_number"]
                bank_name = v_info["bank_name"]

            subtotal = round(v_info["average_amount"] * 2.5, 2)
            tax = round(subtotal * 0.10, 2)
            discount = 0.0
            total_amount = round(subtotal + tax, 2)
            status_inv = "UNDER_REVIEW"

        else: # CRITICAL_RISK
            if i == 50:
                # Exact Duplicate of invoice 48!
                inv_num = "INV-2026-1048"
                v_id = "VEND-VORTEX09"
                v_info = v_map[v_id]
                subtotal = 45000.0
                tax = 4500.0
                discount = 0.0
                total_amount = 49500.0
                acc_num = "990088776655" # Changed bank
                bank_name = "Unverified Cayman Financial"
            elif i == 52:
                # Near duplicate of invoice 45
                subtotal = 89000.0 # High anomaly
                tax = 8900.0
                discount = 0.0
                total_amount = 97900.0
                acc_num = "663399225588"
                bank_name = v_info["bank_name"]
            else:
                subtotal = 92000.0
                tax = 9200.0
                discount = 0.0
                total_amount = 101200.0
                acc_num = "889900112233"
                bank_name = "Suspicious Offshore Corp Bank"

            status_inv = "REJECTED"

        masked_acc = "X" * (len(acc_num) - 4) + acc_num[-4:] if len(acc_num) > 4 else "****"

        # Item generation
        cat_item = random.choice(sample_items_catalog)
        line_items = [
            {
                "item_name": cat_item["item_name"],
                "description": f"{cat_item['item_name']} for {v_info['vendor_name']}",
                "quantity": 1.0,
                "unit_price": subtotal,
                "tax": tax,
                "line_total": subtotal
            }
        ]

        extracted_data = {
            "invoice_number": inv_num,
            "invoice_date": inv_date_str,
            "due_date": due_date_str,
            "po_number": po_num,
            "currency": "USD",
            "subtotal": subtotal,
            "discount": discount,
            "tax": tax,
            "total_amount": total_amount,
            "vendor": {
                "vendor_name": v_info["vendor_name"],
                "vendor_id": v_info["vendor_id"],
                "address": "450 Corporate Plaza, Suite 900",
                "tax_id": f"TAX-{v_info['vendor_id']}",
                "email": f"billing@{v_info['vendor_id'].lower()}.com",
                "phone": "+1 (555) 234-5678"
            },
            "customer": {
                "customer_name": "Enterprise Corp Global",
                "address": "700 Corporate HQ Way, Tech City",
                "tax_id": "CUST-TAX-1002"
            },
            "payment_details": {
                "bank_name": bank_name,
                "account_number": acc_num,
                "masked_account_number": masked_acc,
                "ifsc_swift": v_info["ifsc_swift"],
                "payment_terms": "Net 30"
            },
            "line_items": line_items,
            "raw_ocr_text": f"INVOICE {inv_num}\nDATE: {inv_date_str}\nVENDOR: {v_info['vendor_name']}\nSUBTOTAL: ${subtotal:,.2f}\nTAX: ${tax:,.2f}\nTOTAL: ${total_amount:,.2f}\nBANK: {bank_name}\nACCOUNT: {acc_num}"
        }

        # Calculate Fraud Score using Engine
        fraud_analysis = calculate_fraud_risk(extracted_data)

        invoice_doc = {
            "invoice_number": inv_num,
            "vendor_name": v_info["vendor_name"],
            "vendor_id": v_info["vendor_id"],
            "invoice_date": inv_date_str,
            "due_date": due_date_str,
            "po_number": po_num,
            "currency": "USD",
            "subtotal": subtotal,
            "discount": discount,
            "tax": tax,
            "total_amount": total_amount,
            "status": status_inv,
            "file_path": os.path.join(settings.UPLOAD_DIR, f"seed_{inv_num}.pdf"),
            "file_name": f"{inv_num}.pdf",
            "file_type": "pdf",
            "extracted_data": extracted_data,
            "fraud_analysis": fraud_analysis,
            "risk_score": fraud_analysis["risk_score"],
            "risk_level": fraud_analysis["risk_level"],
            "upload_date": inv_date_dt,
            "uploaded_by": "finance@invoiceguard.com"
        }

        invoices.append(invoice_doc)

    print("Inserting invoices into MongoDB...")
    res_inv = db.invoices.insert_many(invoices)
    inserted_ids = res_inv.inserted_ids

    print("Generating Alerts & Audit Logs...")
    for idx, inv_doc in enumerate(invoices):
        inv_id_str = str(inserted_ids[idx])
        fa = inv_doc["fraud_analysis"]

        if fa["risk_score"] >= 25.0:
            alerts.append({
                "invoice_id": inv_id_str,
                "invoice_number": inv_doc["invoice_number"],
                "vendor_name": inv_doc["vendor_name"],
                "vendor_id": inv_doc["vendor_id"],
                "total_amount": inv_doc["total_amount"],
                "risk_score": fa["risk_score"],
                "severity": fa["risk_level"],
                "reason": fa["explanation_summary"],
                "status": "NEW" if inv_doc["status"] == "PENDING" else ("RESOLVED" if inv_doc["status"] == "APPROVED" else "UNDER_REVIEW"),
                "created_at": inv_doc["upload_date"]
            })

        audit_logs.append({
            "action": "UPLOAD_INVOICE",
            "invoice_id": inv_id_str,
            "invoice_number": inv_doc["invoice_number"],
            "user_email": "finance@invoiceguard.com",
            "risk_score": fa["risk_score"],
            "timestamp": inv_doc["upload_date"]
        })

    if alerts:
        db.alerts.insert_many(alerts)
    if audit_logs:
        db.audit_logs.insert_many(audit_logs)

    print(f"SEED COMPLETE SUCCESS! Inserted {len(users)} users, {len(vendors_data)} vendors, {len(invoices)} invoices, and {len(alerts)} fraud alerts.")

if __name__ == "__main__":
    seed_database()
