from typing import List, Optional
from uuid import UUID
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select

from ..database import get_session
from ..models import Supplier, SupplierBase, SupplierCreate, SupplierRead
from ..dependencies import get_current_tenant_id

router = APIRouter(prefix="/suppliers", tags=["suppliers"])


@router.get("", response_model=List[SupplierRead])
def list_suppliers(
    tenant_id: UUID = Depends(get_current_tenant_id),
    session: Session = Depends(get_session)
):
    """List all suppliers for the current tenant."""
    query = select(Supplier).where(
        Supplier.tenant_id == tenant_id,
        Supplier.is_active == True
    ).order_by(Supplier.name)
    
    suppliers = session.exec(query).all()
    return suppliers


@router.get("/{supplier_id}", response_model=SupplierRead)
def get_supplier(
    supplier_id: UUID,
    tenant_id: UUID = Depends(get_current_tenant_id),
    session: Session = Depends(get_session)
):
    """Get a single supplier by ID."""
    supplier = session.exec(
        select(Supplier).where(
            Supplier.id == supplier_id,
            Supplier.tenant_id == tenant_id
        )
    ).first()
    
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")
    
    return supplier


@router.post("", response_model=SupplierRead, status_code=201)
def create_supplier(
    supplier_data: SupplierCreate,
    tenant_id: UUID = Depends(get_current_tenant_id),
    session: Session = Depends(get_session)
):
    """Create a new supplier."""
    supplier = Supplier(
        tenant_id=tenant_id,
        **supplier_data.model_dump()
    )
    
    session.add(supplier)
    session.commit()
    session.refresh(supplier)
    
    return supplier


@router.patch("/{supplier_id}", response_model=SupplierRead)
def update_supplier(
    supplier_id: UUID,
    supplier_update: SupplierBase,
    tenant_id: UUID = Depends(get_current_tenant_id),
    session: Session = Depends(get_session)
):
    """Update a supplier."""
    supplier = session.exec(
        select(Supplier).where(
            Supplier.id == supplier_id,
            Supplier.tenant_id == tenant_id
        )
    ).first()
    
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")
    
    update_data = supplier_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(supplier, field, value)
    
    supplier.updated_at = datetime.utcnow()
    
    session.add(supplier)
    session.commit()
    session.refresh(supplier)
    
    return supplier


@router.delete("/{supplier_id}", status_code=204)
def delete_supplier(
    supplier_id: UUID,
    tenant_id: UUID = Depends(get_current_tenant_id),
    session: Session = Depends(get_session)
):
    """Soft delete a supplier."""
    supplier = session.exec(
        select(Supplier).where(
            Supplier.id == supplier_id,
            Supplier.tenant_id == tenant_id
        )
    ).first()
    
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")
    
    supplier.is_active = False
    session.add(supplier)
    session.commit()
    
    return None
