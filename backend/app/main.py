from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings
from .database import create_db_and_tables
from .routers import inventory_router, daily_logs_router, suppliers_router
from .routers.auth import router as auth_router

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler for startup and shutdown events."""
    # Startup: create database tables
    create_db_and_tables()
    print("Database tables created/verified")
    yield
    # Shutdown: cleanup if needed
    print("Application shutting down")


app = FastAPI(
    title="Sleeks Inventory AI",
    description="Multi-tenant SaaS inventory management system for cafes",
    version="1.0.0-beta",
    lifespan=lifespan
)

# CORS configuration for mobile app and web access
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",      # Web dev
        "http://localhost:8081",      # Expo web
        "http://localhost:19006",     # Expo web alt
        "exp://localhost:19000",      # Expo Go
        "*"                           # Allow all for MVP (restrict in production)
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Health check endpoint
@app.get("/health")
def health_check():
    """Health check endpoint for container orchestration."""
    return {
        "status": "healthy",
        "environment": settings.environment,
        "version": "1.0.0-beta"
    }


# API documentation redirect
@app.get("/")
def root():
    """Root endpoint redirecting to API documentation."""
    return {
        "message": "Welcome to Sleeks Inventory AI API",
        "docs": "/docs",
        "redoc": "/redoc"
    }


# Mount routers
app.include_router(auth_router, prefix=settings.api_v1_prefix)
app.include_router(inventory_router, prefix=settings.api_v1_prefix)
app.include_router(daily_logs_router, prefix=settings.api_v1_prefix)
app.include_router(suppliers_router, prefix=settings.api_v1_prefix)

