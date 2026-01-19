from typing import List, Optional
from uuid import UUID
from datetime import datetime, date
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select

from ..database import get_session
from ..models import (
    DailyLog,
    DailyLogCreate,
    DailyLogRead,
    InventoryItem,
    User
)
from ..services.reorder_service import should_reorder
from ..dependencies import get_current_tenant_id, get_current_user

router = APIRouter(prefix="/logs", tags=["daily-logs"])


@router.post("", response_model=DailyLogRead, status_code=201)
def create_daily_log(
    log_data: DailyLogCreate,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Record a stock count. This is the core function for the Speed Count screen.
    Updates the inventory item's current stock and creates an audit log.
    """
    tenant_id = current_user.tenant_id
    user_id = current_user.id
    
    # Get the inventory item
    item = session.exec(
        select(InventoryItem).where(
            InventoryItem.id == log_data.item_id,
            InventoryItem.tenant_id == tenant_id
        )
    ).first()
    
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    
    # Calculate adjustment
    previous_stock = item.current_stock
    adjustment = log_data.new_stock - previous_stock
    
    # Create the log entry
    daily_log = DailyLog(
        tenant_id=tenant_id,
        item_id=log_data.item_id,
        user_id=user_id,
        previous_stock=previous_stock,
        new_stock=log_data.new_stock,
        adjustment=adjustment,
        notes=log_data.notes,
        logged_at=datetime.utcnow()
    )
    
    # Update the inventory item
    item.current_stock = log_data.new_stock
    item.reorder_needed = should_reorder(item)
    item.last_updated = datetime.utcnow()
    
    session.add(daily_log)
    session.add(item)
    session.commit()
    session.refresh(daily_log)
    
    return daily_log


@router.post("/quick-adjust/{item_id}")
def quick_adjust(
    item_id: UUID,
    amount: int = Query(..., ge=-100, le=100, description="Amount to add or subtract"),
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Quick stock adjustment for the Speed Count screen.
    Use positive values to add stock, negative to subtract.
    """
    tenant_id = current_user.tenant_id
    user_id = current_user.id
    
    item = session.exec(
        select(InventoryItem).where(
            InventoryItem.id == item_id,
            InventoryItem.tenant_id == tenant_id
        )
    ).first()
    
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    
    previous_stock = item.current_stock
    new_stock = max(0, previous_stock + amount)  # Prevent negative stock
    
    # Create log entry
    daily_log = DailyLog(
        tenant_id=tenant_id,
        item_id=item_id,
        user_id=user_id,
        previous_stock=previous_stock,
        new_stock=new_stock,
        adjustment=amount,
        notes=f"Quick adjust: {'+' if amount > 0 else ''}{amount}",
        logged_at=datetime.utcnow()
    )
    
    # Update item
    item.current_stock = new_stock
    item.reorder_needed = should_reorder(item)
    item.last_updated = datetime.utcnow()
    
    session.add(daily_log)
    session.add(item)
    session.commit()
    
    return {
        "item_id": str(item_id),
        "item_name": item.item_name,
        "previous_stock": previous_stock,
        "new_stock": new_stock,
        "adjustment": amount
    }


@router.get("", response_model=List[DailyLogRead])
def list_logs(
    item_id: Optional[UUID] = Query(None, description="Filter by item"),
    log_date: Optional[date] = Query(None, description="Filter by date"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    tenant_id: UUID = Depends(get_current_tenant_id),
    session: Session = Depends(get_session)
):
    """List daily log entries with optional filters."""
    query = select(DailyLog).where(
        DailyLog.tenant_id == tenant_id
    )
    
    if item_id:
        query = query.where(DailyLog.item_id == item_id)
    
    if log_date:
        start_of_day = datetime.combine(log_date, datetime.min.time())
        end_of_day = datetime.combine(log_date, datetime.max.time())
        query = query.where(
            DailyLog.logged_at >= start_of_day,
            DailyLog.logged_at <= end_of_day
        )
    
    query = query.order_by(DailyLog.logged_at.desc()).offset(offset).limit(limit)
    
    logs = session.exec(query).all()
    return logs


@router.get("/today")
def get_today_summary(
    tenant_id: UUID = Depends(get_current_tenant_id),
    session: Session = Depends(get_session)
):
    """Get summary of today's stock counts."""
    today = date.today()
    start_of_day = datetime.combine(today, datetime.min.time())
    end_of_day = datetime.combine(today, datetime.max.time())
    
    query = select(DailyLog).where(
        DailyLog.tenant_id == tenant_id,
        DailyLog.logged_at >= start_of_day,
        DailyLog.logged_at <= end_of_day
    )
    
    logs = session.exec(query).all()
    
    # Get unique items counted today
    items_counted = set(log.item_id for log in logs)
    
    # Get total inventory count
    total_items = session.exec(
        select(InventoryItem).where(
            InventoryItem.tenant_id == tenant_id,
            InventoryItem.is_active == True
        )
    ).all()
    
    return {
        "date": str(today),
        "total_logs": len(logs),
        "items_counted": len(items_counted),
        "total_items": len(total_items),
        "completion_percentage": round(len(items_counted) / len(total_items) * 100, 1) if total_items else 0
    }
