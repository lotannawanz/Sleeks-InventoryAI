# Sleeks Inventory AI

A multi-tenant SaaS inventory management system for cafes, featuring smart reorder alerts, mobile-first stock counting, and JWT authentication.

![Python](https://img.shields.io/badge/Python-3.11+-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-0.109-009688)
![React Native](https://img.shields.io/badge/React_Native-Expo-000020)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791)
![License](https://img.shields.io/badge/License-MIT-green)

## Overview

Sleeks Inventory AI helps cafe owners track stock levels, identify low inventory before it becomes critical, and streamline daily counting workflows. The system uses a traffic-light alert model to prioritize restocking decisions.

**Key Features:**
- Speed Count interface for rapid daily stock updates
- Traffic-light alerts (Critical, Urgent, Low, OK)
- Multi-tenant architecture with row-level data isolation
- JWT-based authentication with refresh tokens
- Cross-platform mobile app (iOS, Android, Web)

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Mobile App    │────▶│   FastAPI       │────▶│   PostgreSQL    │
│   (Expo/RN)     │     │   Backend       │     │   Database      │
└─────────────────┘     └─────────────────┘     └─────────────────┘
        │                       │
        │                       │
   React Query            JWT Auth
   Secure Store           SQLModel ORM
```

## Quick Start

### Prerequisites

- Docker & Docker Compose
- Node.js 18+
- Expo Go app (for mobile testing)

### 1. Start Backend

```bash
cp .env.example .env
docker-compose up -d
docker-compose exec backend python -m app.seed
```

API docs available at http://localhost:8000/docs

### 2. Start Mobile App

```bash
cd mobile
npm install
npm start
```

Press `w` for web, or scan QR with Expo Go.

## Project Structure

```
sleeks-inventory-saas/
├── docker-compose.yml
├── .env.example
│
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── app/
│       ├── main.py
│       ├── models.py
│       ├── dependencies.py
│       ├── routers/
│       │   ├── auth.py
│       │   ├── inventory.py
│       │   ├── daily_logs.py
│       │   └── suppliers.py
│       └── services/
│           ├── auth_service.py
│           └── reorder_service.py
│
└── mobile/
    ├── App.tsx
    └── src/
        ├── context/AuthContext.tsx
        ├── screens/
        ├── components/
        └── services/api.ts
```

## API Reference

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Create tenant + owner |
| POST | `/api/v1/auth/login` | Authenticate user |
| POST | `/api/v1/auth/refresh` | Refresh access token |
| GET | `/api/v1/auth/me` | Get current user |

### Inventory (Protected)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/inventory` | List all items |
| GET | `/api/v1/inventory/alerts` | Items grouped by alert status |
| PATCH | `/api/v1/inventory/{id}` | Update item |

### Daily Logs (Protected)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/logs/quick-adjust/{id}?amount=N` | Adjust stock |
| GET | `/api/v1/logs/today` | Today's counting summary |

## Alert Logic

The reorder service calculates alert status based on stock levels and weekly usage:

| Status | Condition |
|--------|-----------|
| Critical | `current_stock < par_level` |
| Urgent | `weeks_remaining < 1` |
| Low | `weeks_remaining < 2` |
| OK | All thresholds met |

Where `weeks_remaining = current_stock / weekly_usage`

## Multi-Tenancy

- All tables include `tenant_id` foreign key
- JWT tokens contain `tenant_id` claim
- API queries automatically filter by tenant
- Scalable to ~100 tenants per database

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React Native, Expo, TypeScript |
| State | React Query, Context API |
| Backend | FastAPI, SQLModel, Pydantic |
| Database | PostgreSQL 15 |
| Auth | JWT (python-jose), bcrypt |
| DevOps | Docker Compose |

## Environment Variables

| Variable | Default |
|----------|---------|
| `POSTGRES_USER` | `sleeks_admin` |
| `POSTGRES_PASSWORD` | `sleeks_secret_2024` |
| `POSTGRES_DB` | `sleeks_inventory` |
| `SECRET_KEY` | (change in production) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `30` |

## Development

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: .\venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Mobile

```bash
cd mobile
npm install
npm start
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## License

MIT License - see [LICENSE](LICENSE) for details.
