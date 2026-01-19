"""
Database seed script to populate Tenant #1 with inventory data from the CSV.
Run this after database tables are created.
"""
import uuid
from datetime import datetime
from sqlmodel import Session
from .database import engine, create_db_and_tables
from .models import Tenant, User, InventoryItem, Supplier, PlanType, UserRole, ControlType
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Seed data derived from the Inventory Master and Weekly Reorder CSV files
SEED_INVENTORY_DATA = [
    {
        "category": "Base",
        "item_name": "Matcha Powder (Yame)",
        "unit": "units",
        "control_type": ControlType.INTERNAL_SUPPLY,
        "par_level": None,
        "current_stock": 7,
        "weekly_usage": None,
        "supplier_storage": "In-house"
    },
    {
        "category": "Base",
        "item_name": "Matcha Powder (Maro)",
        "unit": "units",
        "control_type": ControlType.INTERNAL_SUPPLY,
        "par_level": None,
        "current_stock": 7,
        "weekly_usage": None,
        "supplier_storage": "In-house"
    },
    {
        "category": "Base",
        "item_name": "Oat Milk",
        "unit": "cartons",
        "control_type": ControlType.VENDOR,
        "par_level": 12,
        "current_stock": 14,
        "weekly_usage": 30,
        "supplier_storage": None
    },
    {
        "category": "Base",
        "item_name": "Lemonade Base",
        "unit": "units",
        "control_type": ControlType.VENDOR,
        "par_level": 10,
        "current_stock": 5,
        "weekly_usage": 15,
        "supplier_storage": None
    },
    {
        "category": "Syrup",
        "item_name": "Lavender Syrup",
        "unit": "bottles",
        "control_type": ControlType.VENDOR,
        "par_level": 5,
        "current_stock": 7,
        "weekly_usage": 2,
        "supplier_storage": None
    },
    {
        "category": "Syrup",
        "item_name": "Mango Puree",
        "unit": "bottles",
        "control_type": ControlType.VENDOR,
        "par_level": 5,
        "current_stock": 6,
        "weekly_usage": 2,
        "supplier_storage": None
    },
    {
        "category": "Syrup",
        "item_name": "Passion Fruit Puree",
        "unit": "bottles",
        "control_type": ControlType.VENDOR,
        "par_level": 5,
        "current_stock": 5,
        "weekly_usage": 2,
        "supplier_storage": None
    },
    {
        "category": "Syrup",
        "item_name": "Blueberry Puree",
        "unit": "bottles",
        "control_type": ControlType.VENDOR,
        "par_level": 3,
        "current_stock": 8,
        "weekly_usage": None,
        "supplier_storage": None
    },
    {
        "category": "Syrup",
        "item_name": "Vanilla Syrup",
        "unit": "bottles",
        "control_type": ControlType.VENDOR,
        "par_level": 3,
        "current_stock": 5,
        "weekly_usage": 1,
        "supplier_storage": None
    },
    {
        "category": "Syrup",
        "item_name": "Spicy Mango Syrup",
        "unit": "bottles",
        "control_type": ControlType.VENDOR,
        "par_level": 2,
        "current_stock": 1,
        "weekly_usage": None,
        "supplier_storage": None
    },
    {
        "category": "Syrup",
        "item_name": "Rodo Syrup",
        "unit": "bottles",
        "control_type": ControlType.VENDOR,
        "par_level": 2,
        "current_stock": 4,
        "weekly_usage": None,
        "supplier_storage": None
    },
    {
        "category": "Syrup",
        "item_name": "Triple Sec",
        "unit": "bottles",
        "control_type": ControlType.VENDOR,
        "par_level": 2,
        "current_stock": 2,
        "weekly_usage": None,
        "supplier_storage": None
    },
    {
        "category": "Sauce",
        "item_name": "White Chocolate Sauce",
        "unit": "bottles",
        "control_type": ControlType.VENDOR,
        "par_level": 1,
        "current_stock": 3,
        "weekly_usage": 1,
        "supplier_storage": None
    },
    {
        "category": "Dairy",
        "item_name": "Condensed Milk",
        "unit": "tins",
        "control_type": ControlType.VENDOR,
        "par_level": 3,
        "current_stock": 3,
        "weekly_usage": 1,
        "supplier_storage": None
    },
    {
        "category": "Alcohol",
        "item_name": "818 Tequila",
        "unit": "bottles",
        "control_type": ControlType.CONTROLLED,
        "par_level": 4,
        "current_stock": 1,
        "weekly_usage": 1,
        "supplier_storage": "Locked Storage"
    }
]


def seed_database():
    """Seed the database with initial tenant and inventory data."""
    
    # Ensure tables exist
    create_db_and_tables()
    
    with Session(engine) as session:
        # Check if tenant already exists
        existing_tenant = session.query(Tenant).first()
        if existing_tenant:
            print("Database already seeded. Skipping.")
            return
        
        # Create Tenant #1: Sleek's Cafe
        tenant = Tenant(
            id=uuid.uuid4(),
            business_name="Sleek's Cafe",
            plan_type=PlanType.PROFESSIONAL,
            is_active=True
        )
        session.add(tenant)
        session.flush()
        
        print(f"Created tenant: {tenant.business_name} (ID: {tenant.id})")
        
        # Create default admin user
        admin_user = User(
            id=uuid.uuid4(),
            tenant_id=tenant.id,
            email="admin@sleekscafe.com",
            full_name="Sleek's Admin",
            hashed_password=pwd_context.hash("admin123"),
            role=UserRole.OWNER,
            is_active=True
        )
        session.add(admin_user)
        
        print(f"Created admin user: {admin_user.email}")
        
        # Create suppliers
        vendor_supplier = Supplier(
            id=uuid.uuid4(),
            tenant_id=tenant.id,
            name="Vendor",
            notes="General vendor supplier"
        )
        session.add(vendor_supplier)
        
        inhouse_supplier = Supplier(
            id=uuid.uuid4(),
            tenant_id=tenant.id,
            name="In-house",
            notes="Internal supply"
        )
        session.add(inhouse_supplier)
        
        print("Created suppliers: Vendor, In-house")
        
        # Create inventory items
        for item_data in SEED_INVENTORY_DATA:
            # Determine supplier based on control type
            supplier_id = None
            if item_data["control_type"] == ControlType.INTERNAL_SUPPLY:
                supplier_id = inhouse_supplier.id
            elif item_data["control_type"] == ControlType.VENDOR:
                supplier_id = vendor_supplier.id
            
            # Determine if reorder is needed
            from .services.reorder_service import should_reorder
            
            item = InventoryItem(
                id=uuid.uuid4(),
                tenant_id=tenant.id,
                supplier_id=supplier_id,
                category=item_data["category"],
                item_name=item_data["item_name"],
                unit=item_data["unit"],
                control_type=item_data["control_type"],
                par_level=item_data["par_level"],
                current_stock=item_data["current_stock"],
                weekly_usage=item_data["weekly_usage"],
                supplier_storage=item_data["supplier_storage"],
                is_active=True,
                last_updated=datetime.utcnow()
            )
            
            # Set reorder flag
            item.reorder_needed = should_reorder(item)
            
            session.add(item)
            print(f"  Added: {item.item_name} ({item.current_stock} {item.unit})")
        
        session.commit()
        print(f"\nSeeded {len(SEED_INVENTORY_DATA)} inventory items for {tenant.business_name}")


if __name__ == "__main__":
    seed_database()
