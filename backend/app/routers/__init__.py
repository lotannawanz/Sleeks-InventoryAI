# Routers package
from .inventory import router as inventory_router
from .daily_logs import router as daily_logs_router
from .suppliers import router as suppliers_router

__all__ = ["inventory_router", "daily_logs_router", "suppliers_router"]
