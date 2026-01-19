from typing import List, Optional
from uuid import UUID
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select

from ..database import get_session
from ..models import (
    InventoryItem, 
    InventoryItemCreate, 
    InventoryItemRead, 
    InventoryItemUpdate,
    AlertStatus
)
from ..services.reorder_service import (
    enrich_inventory_item, 
    get_items_needing_attention,
    should_reorder
)
from ..dependencies import get_current_tenant_id

router = APIRouter(prefix="/inventory", tags=["inventory"])


@router.get("", response_model=List[InventoryItemRead])
def list_inventory(
    category: Optional[str] = Query(None, description="Filter by category"),
    search: Optional[str] = Query(None, description="Search by item name"),
    tenant_id: UUID = Depends(get_current_tenant_id),
    session: Session = Depends(get_session)
):
    """
    List all inventory items for the current tenant.
    Optionally filter by category or search by item name.
    """
    query = select(InventoryItem).where(
        InventoryItem.tenant_id == tenant_id,
        InventoryItem.is_active == True
    )
    
    if category:
        query = query.where(InventoryItem.category == category)
    
    if search:
        query = query.where(InventoryItem.item_name.ilike(f"%{search}%"))
    
    query = query.order_by(InventoryItem.category, InventoryItem.item_name)
    
    items = session.exec(query).all()
    return [enrich_inventory_item(item) for item in items]


@router.get("/alerts")
def get_alerts(
    tenant_id: UUID = Depends(get_current_tenant_id),
    session: Session = Depends(get_session)
):
    """
    Get inventory items grouped by alert status.
    Critical and urgent items are prioritized at the top.
    """
    query = select(InventoryItem).where(
        InventoryItem.tenant_id == tenant_id,
        InventoryItem.is_active == True
    )
    
    items = session.exec(query).all()
    categorized = get_items_needing_attention(list(items))
    
    return {
        "critical": categorized["critical"],
        "urgent": categorized["urgent"],
        "low": categorized["low"],
        "ok_count": len(categorized["ok"]),
        "total_items": len(items)
    }


@router.get("/categories")
def list_categories(
    tenant_id: UUID = Depends(get_current_tenant_id),
    session: Session = Depends(get_session)
):
    """Get all unique inventory categories for the current tenant."""
    query = select(InventoryItem.category).where(
        InventoryItem.tenant_id == tenant_id,
        InventoryItem.is_active == True
    ).distinct()
    
    categories = session.exec(query).all()
    return {"categories": categories}


@router.get("/{item_id}", response_model=InventoryItemRead)
def get_inventory_item(
    item_id: UUID,
    tenant_id: UUID = Depends(get_current_tenant_id),
    session: Session = Depends(get_session)
):
    """Get a single inventory item by ID."""
    item = session.exec(
        select(InventoryItem).where(
            InventoryItem.id == item_id,
            InventoryItem.tenant_id == tenant_id
        )
    ).first()
    
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    return enrich_inventory_item(item)


@router.post("", response_model=InventoryItemRead, status_code=201)
def create_inventory_item(
    item_data: InventoryItemCreate,
    tenant_id: UUID = Depends(get_current_tenant_id),
    session: Session = Depends(get_session)
):
    """Create a new inventory item."""
    item = InventoryItem(
        tenant_id=tenant_id,
        **item_data.model_dump()
    )
    
    # Calculate reorder status
    item.reorder_needed = should_reorder(item)
    
    session.add(item)
    session.commit()
    session.refresh(item)
    
    return enrich_inventory_item(item)


@router.patch("/{item_id}", response_model=InventoryItemRead)
def update_inventory_item(
    item_id: UUID,
    item_update: InventoryItemUpdate,
    tenant_id: UUID = Depends(get_current_tenant_id),
    session: Session = Depends(get_session)
):
    """Update an inventory item. Used for adjusting par levels, stock, etc."""
    item = session.exec(
        select(InventoryItem).where(
            InventoryItem.id == item_id,
            InventoryItem.tenant_id == tenant_id
        )
    ).first()
    
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    # Apply updates
    update_data = item_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(item, field, value)
    
    # Recalculate reorder status
    item.reorder_needed = should_reorder(item)
    item.last_updated = datetime.utcnow()
    
    session.add(item)
    session.commit()
    session.refresh(item)
    
    return enrich_inventory_item(item)


@router.delete("/{item_id}", status_code=204)
def delete_inventory_item(
    item_id: UUID,
    tenant_id: UUID = Depends(get_current_tenant_id),
    session: Session = Depends(get_session)
):
    """Soft delete an inventory item."""
    item = session.exec(
        select(InventoryItem).where(
            InventoryItem.id == item_id,
            InventoryItem.tenant_id == tenant_id
        )
    ).first()
    
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    item.is_active = False
    session.add(item)
    session.commit()
    
    return None
