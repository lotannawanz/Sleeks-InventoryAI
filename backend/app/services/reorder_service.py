from typing import List, Optional
from ..models import InventoryItem, InventoryItemRead, AlertStatus


def calculate_weeks_remaining(current_stock: float, weekly_usage: Optional[float]) -> Optional[float]:
    """
    Calculate how many weeks of stock remain based on usage.
    Returns None if weekly_usage is not set or is zero.
    """
    if weekly_usage is None or weekly_usage <= 0:
        return None
    return current_stock / weekly_usage


def determine_alert_status(
    current_stock: float,
    par_level: Optional[float],
    weekly_usage: Optional[float]
) -> AlertStatus:
    """
    Determine the reorder alert status for an inventory item.
    
    Priority order (highest to lowest):
    1. CRITICAL - Current stock is below par level
    2. URGENT - Less than 1 week of stock remaining
    3. LOW - Less than 2 weeks of stock remaining
    4. OK - Stock levels are acceptable
    """
    # Check critical condition first: stock below par level
    if par_level is not None and current_stock < par_level:
        return AlertStatus.CRITICAL
    
    # Check weeks remaining if we have usage data
    weeks_remaining = calculate_weeks_remaining(current_stock, weekly_usage)
    
    if weeks_remaining is not None:
        if weeks_remaining < 1:
            return AlertStatus.URGENT
        elif weeks_remaining < 2:
            return AlertStatus.LOW
    
    return AlertStatus.OK


def enrich_inventory_item(item: InventoryItem) -> InventoryItemRead:
    """
    Convert an InventoryItem to InventoryItemRead with computed alert fields.
    """
    weeks_remaining = calculate_weeks_remaining(item.current_stock, item.weekly_usage)
    alert_status = determine_alert_status(
        item.current_stock,
        item.par_level,
        item.weekly_usage
    )
    
    return InventoryItemRead(
        id=item.id,
        tenant_id=item.tenant_id,
        supplier_id=item.supplier_id,
        category=item.category,
        item_name=item.item_name,
        unit=item.unit,
        control_type=item.control_type,
        par_level=item.par_level,
        current_stock=item.current_stock,
        weekly_usage=item.weekly_usage,
        reorder_needed=item.reorder_needed,
        supplier_storage=item.supplier_storage,
        is_active=item.is_active,
        last_updated=item.last_updated,
        alert_status=alert_status,
        weeks_remaining=weeks_remaining
    )


def get_items_needing_attention(items: List[InventoryItem]) -> dict:
    """
    Categorize inventory items by their alert status.
    Returns a dictionary with critical, urgent, low, and ok lists.
    """
    result = {
        "critical": [],
        "urgent": [],
        "low": [],
        "ok": []
    }
    
    for item in items:
        enriched = enrich_inventory_item(item)
        
        if enriched.alert_status == AlertStatus.CRITICAL:
            result["critical"].append(enriched)
        elif enriched.alert_status == AlertStatus.URGENT:
            result["urgent"].append(enriched)
        elif enriched.alert_status == AlertStatus.LOW:
            result["low"].append(enriched)
        else:
            result["ok"].append(enriched)
    
    return result


def should_reorder(item: InventoryItem) -> bool:
    """
    Determine if an item should be flagged for reorder.
    Returns True if status is CRITICAL or URGENT.
    """
    status = determine_alert_status(
        item.current_stock,
        item.par_level,
        item.weekly_usage
    )
    return status in (AlertStatus.CRITICAL, AlertStatus.URGENT)
