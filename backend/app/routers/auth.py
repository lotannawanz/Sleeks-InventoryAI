from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlmodel import Session, select

from ..database import get_session
from ..models import (
    User, UserRole, Tenant, TenantRead, UserRead, PlanType
)
from ..services.auth_service import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token,
    is_refresh_token,
)
from ..dependencies import get_current_user
from pydantic import BaseModel, EmailStr
from typing import Optional


router = APIRouter(prefix="/auth", tags=["Authentication"])


# Request/Response Schemas
class UserRegister(BaseModel):
    """Schema for user registration with new business."""
    email: EmailStr
    password: str
    full_name: str
    business_name: str  # Creates a new tenant


class UserLogin(BaseModel):
    """Schema for user login."""
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    """Response schema for authentication tokens."""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserRead


class RefreshRequest(BaseModel):
    """Request schema for token refresh."""
    refresh_token: str


class MessageResponse(BaseModel):
    """Generic message response."""
    message: str


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(
    data: UserRegister,
    session: Session = Depends(get_session)
):
    """
    Register a new business owner with their cafe.
    
    Creates both a new Tenant and the first User (as OWNER role).
    Returns access and refresh tokens for immediate login.
    """
    # Check if email already exists globally (for simplicity in MVP)
    existing_user = session.exec(
        select(User).where(User.email == data.email)
    ).first()
    
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Create the tenant (cafe business)
    tenant = Tenant(
        business_name=data.business_name,
        plan_type=PlanType.FREE,  # Start with free plan
        is_active=True
    )
    session.add(tenant)
    session.flush()  # Get tenant ID without committing
    
    # Create the owner user
    user = User(
        email=data.email,
        full_name=data.full_name,
        hashed_password=hash_password(data.password),
        role=UserRole.OWNER,
        tenant_id=tenant.id,
        is_active=True
    )
    session.add(user)
    session.commit()
    session.refresh(user)
    session.refresh(tenant)
    
    # Generate tokens
    access_token = create_access_token(
        user_id=user.id,
        tenant_id=user.tenant_id,
        role=user.role.value
    )
    refresh_token = create_refresh_token(
        user_id=user.id,
        tenant_id=user.tenant_id
    )
    
    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=UserRead(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            role=user.role,
            is_active=user.is_active,
            tenant_id=user.tenant_id,
            created_at=user.created_at
        )
    )


@router.post("/login", response_model=TokenResponse)
def login(
    data: UserLogin,
    session: Session = Depends(get_session)
):
    """
    Authenticate a user and return tokens.
    
    Verifies email and password, then returns access and refresh tokens.
    """
    # Find user by email
    user = session.exec(
        select(User).where(User.email == data.email, User.is_active == True)
    ).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    # Verify password
    if not verify_password(data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    # Generate tokens
    access_token = create_access_token(
        user_id=user.id,
        tenant_id=user.tenant_id,
        role=user.role.value
    )
    refresh_token = create_refresh_token(
        user_id=user.id,
        tenant_id=user.tenant_id
    )
    
    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=UserRead(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            role=user.role,
            is_active=user.is_active,
            tenant_id=user.tenant_id,
            created_at=user.created_at
        )
    )


@router.post("/refresh", response_model=TokenResponse)
def refresh_token(
    data: RefreshRequest,
    session: Session = Depends(get_session)
):
    """
    Exchange a refresh token for new access and refresh tokens.
    
    Implements token rotation: old refresh token is invalidated (implicitly by time).
    """
    # Decode refresh token
    payload = decode_token(data.refresh_token)
    
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token"
        )
    
    # Verify it's a refresh token
    if not is_refresh_token(payload):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token type"
        )
    
    # Get user from database
    try:
        user_id = UUID(payload.get("sub"))
    except (ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token"
        )
    
    user = session.exec(
        select(User).where(User.id == user_id, User.is_active == True)
    ).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive"
        )
    
    # Generate new tokens (rotation)
    access_token = create_access_token(
        user_id=user.id,
        tenant_id=user.tenant_id,
        role=user.role.value
    )
    new_refresh_token = create_refresh_token(
        user_id=user.id,
        tenant_id=user.tenant_id
    )
    
    return TokenResponse(
        access_token=access_token,
        refresh_token=new_refresh_token,
        user=UserRead(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            role=user.role,
            is_active=user.is_active,
            tenant_id=user.tenant_id,
            created_at=user.created_at
        )
    )


@router.get("/me", response_model=UserRead)
def get_me(
    current_user: User = Depends(get_current_user)
):
    """
    Get current authenticated user's information.
    
    Requires a valid access token.
    """
    return UserRead(
        id=current_user.id,
        email=current_user.email,
        full_name=current_user.full_name,
        role=current_user.role,
        is_active=current_user.is_active,
        tenant_id=current_user.tenant_id,
        created_at=current_user.created_at
    )
