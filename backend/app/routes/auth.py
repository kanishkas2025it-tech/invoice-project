from fastapi import APIRouter, Depends, HTTPException, status
from app.schemas.auth import UserCreate, UserLogin, Token, UserResponse
from app.services.auth import hash_password, verify_password, create_access_token, get_current_user
from app.database import get_db
from datetime import datetime

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/register", response_model=UserResponse)
def register_user(user_data: UserCreate):
    db = get_db()
    existing_user = db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="User with this email already exists")

    hashed_pwd = hash_password(user_data.password)
    user_doc = {
        "email": user_data.email,
        "full_name": user_data.full_name,
        "role": user_data.role.upper(),
        "password": hashed_pwd,
        "is_active": True,
        "created_at": datetime.utcnow()
    }
    
    res = db.users.insert_one(user_doc)
    user_doc["id"] = str(res.inserted_id)
    return user_doc

@router.post("/login", response_model=Token)
def login_user(credentials: UserLogin):
    db = get_db()
    user = db.users.find_one({"email": credentials.email})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    access_token = create_access_token(data={"sub": user["email"], "role": user["role"]})
    
    user_resp = {
        "id": str(user["_id"]),
        "email": user["email"],
        "full_name": user["full_name"],
        "role": user["role"],
        "is_active": user.get("is_active", True),
        "created_at": user.get("created_at", datetime.utcnow())
    }

    return {"access_token": access_token, "token_type": "bearer", "user": user_resp}

@router.get("/me", response_model=UserResponse)
def get_current_user_profile(current_user: dict = Depends(get_current_user)):
    return {
        "id": str(current_user["_id"]),
        "email": current_user["email"],
        "full_name": current_user["full_name"],
        "role": current_user["role"],
        "is_active": current_user.get("is_active", True),
        "created_at": current_user.get("created_at", datetime.utcnow())
    }
