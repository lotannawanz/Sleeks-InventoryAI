# Contributing to Sleeks Inventory AI

Thank you for your interest in contributing! This guide will help you get started.

## 🚀 Getting Started

### Prerequisites

- Python 3.11+
- Node.js 18+
- Docker & Docker Compose
- Git

### Development Setup

1. **Fork and clone the repository**

```bash
git clone https://github.com/yourusername/sleeks-inventory-saas.git
cd sleeks-inventory-saas
```

2. **Start the backend**

```bash
cp .env.example .env
docker-compose up -d
docker-compose exec backend python -m app.seed
```

3. **Start the mobile app**

```bash
cd mobile
npm install
npm start
```

## 📁 Project Structure

- `backend/` - FastAPI Python backend
- `mobile/` - Expo React Native app
- `docker-compose.yml` - Container configuration

## 🔧 Development Guidelines

### Backend (Python)

- Follow PEP 8 style guide
- Add type hints to all functions
- Write docstrings for public functions
- Run tests before submitting PRs

### Mobile (TypeScript)

- Use TypeScript for all new files
- Follow React best practices
- Test on both iOS and Android if possible

## 🐛 Reporting Bugs

1. Check existing issues first
2. Use the bug report template
3. Include steps to reproduce
4. Attach logs if applicable

## 💡 Feature Requests

1. Open an issue with `[Feature]` prefix
2. Describe the use case
3. Explain expected behavior

## 📝 Pull Request Process

1. Create a feature branch from `main`
2. Make your changes
3. Test thoroughly
4. Update documentation if needed
5. Submit PR with clear description

## 📜 Code of Conduct

Be respectful and inclusive. We're all here to build something great!

---

Questions? Open an issue or reach out to the maintainers.
