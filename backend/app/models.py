import uuid
from datetime import datetime
from typing import Optional, List
from sqlmodel import SQLModel, Field, Relationship
from enum import Enum


class PlanType(str, Enum):
    """Subscription plan types for tenants."""
    FREE = "free"
    STARTER = "starter"
    PROFESSIONAL = "professional"
    ENTERPRISE = "enterprise"


class UserRole(str, Enum):
    """User roles within a tenant."""
    OWNER = "owner"
    ADMIN = "admin"
    MANAGER = "manager"
    STAFF = "staff"


class ControlType(str, Enum):
    """Inventory control classification."""
    VENDOR = "vendor"
    INTERNAL_SUPPLY = "internal_supply"
    CONTROLLED = "controlled"


class AlertStatus(str, Enum):
    """Reorder alert status levels."""
    CRITICAL = "critical"      # Stock below par level
    URGENT = "urgent"          # Less than 1 week remaining
    LOW = "low"                # Less than 2 weeks remaining
    OK = "ok"                  # Stock levels acceptable


# Base model with common fields
class TimestampMixin(SQLModel):
    """Mixin providing created and updated timestamps."""
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


# Tenant Model
class TenantBase(SQLModel):
    """Base fields for Tenant."""
    business_name: str = Field(index=True, max_length=255)
    plan_type: PlanType = Field(default=PlanType.FREE)
    is_active: bool = Field(default=True)


class Tenant(TenantBase, table=True):
    """Multi-tenant organization representing a cafe business."""
    __tablename__ = "tenants"
    
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    
    # Relationships
    users: List["User"] = Relationship(back_populates="tenant")
    inventory_items: List["InventoryItem"] = Relationship(back_populates="tenant")
    suppliers: List["Supplier"] = Relationship(back_populates="tenant")
    daily_logs: List["DailyLog"] = Relationship(back_populates="tenant")


class TenantCreate(TenantBase):
    """Schema for creating a new tenant."""
    pass


class TenantRead(TenantBase):
    """Schema for reading tenant data."""
    id: uuid.UUID
    created_at: datetime


# User Model
class UserBase(SQLModel):
    """Base fields for User."""
    email: str = Field(index=True, max_length=255)
    full_name: str = Field(max_length=255)
    role: UserRole = Field(default=UserRole.STAFF)
    is_active: bool = Field(default=True)


class User(UserBase, table=True):
    """User account linked to a tenant."""
    __tablename__ = "users"
    
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    tenant_id: uuid.UUID = Field(foreign_key="tenants.id", index=True)
    hashed_password: str = Field(max_length=255)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    
    # Relationships
    tenant: Optional[Tenant] = Relationship(back_populates="users")
    daily_logs: List["DailyLog"] = Relationship(back_populates="user")


class UserCreate(UserBase):
    """Schema for creating a new user."""
    password: str


class UserRead(UserBase):
    """Schema for reading user data."""
    id: uuid.UUID
    tenant_id: uuid.UUID
    created_at: datetime


# Supplier Model
class SupplierBase(SQLModel):
    """Base fields for Supplier."""
    name: str = Field(index=True, max_length=255)
    contact_email: Optional[str] = Field(default=None, max_length=255)
    contact_phone: Optional[str] = Field(default=None, max_length=50)
    notes: Optional[str] = Field(default=None)


class Supplier(SupplierBase, table=True):
    """Supplier/vendor information linked to a tenant."""
    __tablename__ = "suppliers"
    
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    tenant_id: uuid.UUID = Field(foreign_key="tenants.id", index=True)
    is_active: bool = Field(default=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    
    # Relationships
    tenant: Optional[Tenant] = Relationship(back_populates="suppliers")
    inventory_items: List["InventoryItem"] = Relationship(back_populates="supplier")


class SupplierCreate(SupplierBase):
    """Schema for creating a new supplier."""
    pass


class SupplierRead(SupplierBase):
    """Schema for reading supplier data."""
    id: uuid.UUID
    tenant_id: uuid.UUID
    is_active: bool


# Inventory Item Model
class InventoryItemBase(SQLModel):
    """Base fields for InventoryItem derived from Inventory Master sheet."""
    category: str = Field(index=True, max_length=100)
    item_name: str = Field(index=True, max_length=255)
    unit: str = Field(max_length=50)  # cartons, bottles, units, tins, etc.
    control_type: ControlType = Field(default=ControlType.VENDOR)
    par_level: Optional[float] = Field(default=None)  # Minimum stock threshold
    current_stock: float = Field(default=0.0)
    weekly_usage: Optional[float] = Field(default=None)  # Estimated weekly consumption
    reorder_needed: bool = Field(default=False)
    supplier_storage: Optional[str] = Field(default=None, max_length=255)


class InventoryItem(InventoryItemBase, table=True):
    """Inventory item belonging to a tenant."""
    __tablename__ = "inventory_items"
    
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    tenant_id: uuid.UUID = Field(foreign_key="tenants.id", index=True)
    supplier_id: Optional[uuid.UUID] = Field(default=None, foreign_key="suppliers.id")
    is_active: bool = Field(default=True)
    last_updated: datetime = Field(default_factory=datetime.utcnow)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    # Relationships
    tenant: Optional[Tenant] = Relationship(back_populates="inventory_items")
    supplier: Optional[Supplier] = Relationship(back_populates="inventory_items")
    daily_logs: List["DailyLog"] = Relationship(back_populates="item")


class InventoryItemCreate(InventoryItemBase):
    """Schema for creating a new inventory item."""
    supplier_id: Optional[uuid.UUID] = None


class InventoryItemRead(InventoryItemBase):
    """Schema for reading inventory item data."""
    id: uuid.UUID
    tenant_id: uuid.UUID
    supplier_id: Optional[uuid.UUID]
    is_active: bool
    last_updated: datetime
    
    # Computed fields will be added by the service layer
    alert_status: Optional[AlertStatus] = None
    weeks_remaining: Optional[float] = None


class InventoryItemUpdate(SQLModel):
    """Schema for updating an inventory item."""
    category: Optional[str] = None
    item_name: Optional[str] = None
    unit: Optional[str] = None
    control_type: Optional[ControlType] = None
    par_level: Optional[float] = None
    current_stock: Optional[float] = None
    weekly_usage: Optional[float] = None
    supplier_id: Optional[uuid.UUID] = None
    supplier_storage: Optional[str] = None


# Daily Log Model
class DailyLogBase(SQLModel):
    """Base fields for DailyLog derived from Daily Check sheet."""
    previous_stock: float
    new_stock: float
    adjustment: float  # Difference between new and previous
    notes: Optional[str] = Field(default=None)


class DailyLog(DailyLogBase, table=True):
    """Stock count log entry recording who counted what and when."""
    __tablename__ = "daily_logs"
    
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    tenant_id: uuid.UUID = Field(foreign_key="tenants.id", index=True)
    item_id: uuid.UUID = Field(foreign_key="inventory_items.id", index=True)
    user_id: uuid.UUID = Field(foreign_key="users.id", index=True)
    logged_at: datetime = Field(default_factory=datetime.utcnow, index=True)
    
    # Relationships
    tenant: Optional[Tenant] = Relationship(back_populates="daily_logs")
    item: Optional[InventoryItem] = Relationship(back_populates="daily_logs")
    user: Optional[User] = Relationship(back_populates="daily_logs")


class DailyLogCreate(SQLModel):
    """Schema for creating a daily log entry."""
    item_id: uuid.UUID
    new_stock: float
    notes: Optional[str] = None


class DailyLogRead(DailyLogBase):
    """Schema for reading daily log data."""
    id: uuid.UUID
    tenant_id: uuid.UUID
    item_id: uuid.UUID
    user_id: uuid.UUID
    logged_at: datetime
