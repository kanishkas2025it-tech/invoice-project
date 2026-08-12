from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

class LineItemSchema(BaseModel):
    item_name: str = ""
    description: str = ""
    quantity: float = 1.0
    unit_price: float = 0.0
    tax: float = 0.0
    line_total: float = 0.0

class PaymentDetailSchema(BaseModel):
    bank_name: str = ""
    account_number: str = "" # Full or masked
    masked_account_number: str = ""
    ifsc_swift: str = ""
    payment_terms: str = ""

class VendorDetailSchema(BaseModel):
    vendor_name: str = ""
    vendor_id: str = ""
    address: str = ""
    tax_id: str = ""
    email: str = ""
    phone: str = ""

class CustomerDetailSchema(BaseModel):
    customer_name: str = ""
    address: str = ""
    tax_id: str = ""

class FraudFactorSchema(BaseModel):
    rule: str
    title: str
    description: str
    score_impact: float
    severity: str # LOW, MEDIUM, HIGH, CRITICAL

class ExtractedInvoiceSchema(BaseModel):
    invoice_number: str = ""
    invoice_date: str = ""
    due_date: str = ""
    po_number: str = ""
    currency: str = "USD"
    subtotal: float = 0.0
    discount: float = 0.0
    tax: float = 0.0
    total_amount: float = 0.0
    vendor: VendorDetailSchema = VendorDetailSchema()
    customer: CustomerDetailSchema = CustomerDetailSchema()
    payment_details: PaymentDetailSchema = PaymentDetailSchema()
    line_items: List[LineItemSchema] = []
    raw_ocr_text: str = ""

class InvoiceCreateUpdateSchema(ExtractedInvoiceSchema):
    pass

class InvoiceStatusUpdateSchema(BaseModel):
    status: str # APPROVED, REJECTED, UNDER_REVIEW, PENDING
    comments: Optional[str] = ""

class FraudAnalysisResponseSchema(BaseModel):
    risk_score: float # 0 - 100
    risk_level: str # LOW, MEDIUM, HIGH, CRITICAL
    duplicate_score: float # 0 - 100
    anomaly_score: float # 0 - 100
    vendor_risk_score: float # 0 - 100
    risk_factors: List[FraudFactorSchema] = []
    recommended_action: str = ""
    explanation_summary: str = ""
    analysis_date: datetime = Field(default_factory=datetime.utcnow)

class InvoiceResponseSchema(BaseModel):
    id: str
    invoice_number: str
    vendor_name: str
    vendor_id: str
    invoice_date: str
    due_date: Optional[str] = ""
    po_number: Optional[str] = ""
    currency: str = "USD"
    subtotal: float
    discount: float
    tax: float
    total_amount: float
    status: str # PENDING, APPROVED, REJECTED, UNDER_REVIEW
    file_path: str
    file_name: str
    file_type: str
    extracted_data: ExtractedInvoiceSchema
    fraud_analysis: FraudAnalysisResponseSchema
    upload_date: datetime
    uploaded_by: str
