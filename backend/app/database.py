from pymongo import MongoClient, ASCENDING, DESCENDING
from app.config import settings
import logging

logger = logging.getLogger(__name__)

# MongoDB client
client = MongoClient(settings.MONGO_URI)

# Database
db = client[settings.DB_NAME]


def get_db():
    return db


def init_db():
    """Create collections and indexes on startup."""

    try:
        # -------------------------
        # Users Collection
        # -------------------------
        db.users.create_index(
            "email",
            unique=True
        )

        # -------------------------
        # Vendors Collection
        # -------------------------
        db.vendors.create_index(
            "vendor_id",
            unique=True
        )

        db.vendors.create_index("vendor_name")
        db.vendors.create_index("risk_score")

        # -------------------------
        # Invoices Collection
        # -------------------------
        db.invoices.create_index("invoice_number")
        db.invoices.create_index("vendor_id")
        db.invoices.create_index("invoice_date")
        db.invoices.create_index("total_amount")
        db.invoices.create_index("risk_score")
        db.invoices.create_index("risk_level")
        db.invoices.create_index("status")

        db.invoices.create_index([
            ("vendor_id", ASCENDING),
            ("invoice_number", ASCENDING)
        ])

        # -------------------------
        # Alerts Collection
        # -------------------------
        db.alerts.create_index("invoice_id")
        db.alerts.create_index("vendor_id")
        db.alerts.create_index("severity")
        db.alerts.create_index("status")

        db.alerts.create_index([
            ("created_at", DESCENDING)
        ])

        # -------------------------
        # Audit Logs Collection
        # -------------------------
        db.audit_logs.create_index([
            ("timestamp", DESCENDING)
        ])

        db.audit_logs.create_index("user_email")

        logger.info(
            "MongoDB collections and indexes initialized successfully."
        )

    except Exception as e:
        logger.error(
            f"Error initializing MongoDB indexes: {e}"
        )