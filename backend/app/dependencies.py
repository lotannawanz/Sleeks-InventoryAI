from typing import List, Callable
from uuid import UUID
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlmodel import Session, select

from .database import get_session
from .models import User, UserRole
from .services.auth_service import decode_token, is_access_token, TokenData

# OAuth2 scheme for token extraction from Authorization header
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    session: Session = Depends(get_session)
) -> User:
    """
    Dependency to get the current authenticated user.
    
    Extracts and validates the JWT from the Authorization header,
    then fetches the user from the database.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    # Decode token
    payload = decode_token(token)
    if payload is None:
        raise credentials_exception
    
    # Verify it's an access token
    if not is_access_token(payload):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token type",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Extract user ID
    user_id_str = payload.get("sub")
    if user_id_str is None:
        raise credentials_exception
    
    try:
        user_id = UUID(user_id_str)
    except ValueError:
        raise credentials_exception
    
    # Fetch user from database
    user = session.exec(
        select(User).where(User.id == user_id, User.is_active == True)
    ).first()
    
    if user is None:
        raise credentials_exception
    
    return user


async def get_current_tenant_id(
    user: User = Depends(get_current_user)
) -> UUID:
    """
    Dependency to get the current tenant ID from the authenticated user.
    
    This ensures all queries are automatically scoped to the user's tenant.
    """
    return user.tenant_id


def require_roles(allowed_roles: List[UserRole]) -> Callable:
    """
    Dependency factory for role-based access control.
    
    Usage:
        @router.post("/admin-action")
        def admin_action(user: User = Depends(require_roles([UserRole.OWNER, UserRole.ADMIN]))):
            ...
    """
    async def role_checker(user: User = Depends(get_current_user)) -> User:
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions"
            )
        return user
    
    return role_checker


# Convenience dependencies for common role checks
require_owner = require_roles([UserRole.OWNER])
require_admin_or_owner = require_roles([UserRole.OWNER, UserRole.ADMIN])
require_manager_or_above = require_roles([UserRole.OWNER, UserRole.ADMIN, UserRole.MANAGER])
