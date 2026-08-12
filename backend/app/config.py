import os

class Settings:
    PROJECT_NAME: str = "AI Invoice Fraud Detection System"
    VERSION: str = "1.0.0"
    API_PREFIX: str = "/api"
    
    # Database Settings
    MONGO_URI: str = os.getenv("MONGO_URI", "mongodb://localhost:27017")
    DB_NAME: str = os.getenv("DB_NAME", "invoice_fraud_db")
    
    # Security Settings
    JWT_SECRET: str = os.getenv("JWT_SECRET", "invoice_fraud_super_secret_jwt_key_2026_x99_enterprise")
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7 # 7 days
    
    # File Storage
    BASE_DIR: str = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    UPLOAD_DIR: str = os.path.join(BASE_DIR, "uploads")
    MAX_FILE_SIZE_MB: int = 15
    ALLOWED_EXTENSIONS: set = {"pdf", "png", "jpg", "jpeg"}
    
    # Fraud Risk Scoring Weights (Total Max = 100)
    WEIGHT_DUPLICATE: float = 25.0
    WEIGHT_AMOUNT_ANOMALY: float = 20.0
    WEIGHT_VENDOR_RISK: float = 15.0
    WEIGHT_PAYMENT_MISMATCH: float = 15.0
    WEIGHT_VALIDATION_FAILURE: float = 10.0
    WEIGHT_SUSPICIOUS_PATTERN: float = 10.0
    WEIGHT_DOCUMENT_MANIPULATION: float = 5.0

settings = Settings()

# Ensure upload directory exists
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
