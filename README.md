# Zilqa — Curated E-Commerce Marketplace

Original full-stack marketplace built with **React 18 + Material UI (MUI)** on the frontend and **Django 6 + Django REST Framework** on the backend.

## Project Structure

```
Zilqa/
├── backend/                 # Django + DRF REST API & SQLite
│   ├── config/              # Django project settings & root URLs
│   ├── marketplace/         # Models, serializers, views, permissions, tests, seed_zilqa
│   └── manage.py
└── frontend/                # React + MUI + Vite SPA (Premium Minimal Emerald & Cream)
    ├── public/favicon.svg   # Original Zilqa monogram favicon
    ├── src/
    │   ├── api/             # REST client with Token authentication
    │   ├── components/      # Header, Footer, BottomNav, ProductCard, ZilqaLogo, Modals
    │   ├── context/         # StoreContext (cart, wishlist, auth, theme, i18n)
    │   ├── i18n/            # RU / UZ / EN translations & categories
    │   ├── pages/           # Home, Catalog, Product, Cart, Profile, Seller, Admin
    │   └── theme/           # Light / Dark / System + Emerald & Cream palette
    ├── package.json
    └── vite.config.js
```

## Getting Started

### 1. Backend (Django)
```powershell
cd backend
.\venv\Scripts\python.exe manage.py migrate
.\venv\Scripts\python.exe manage.py seed_zilqa
.\venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

### 2. Frontend (React + MUI + Vite)
```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173/` in your browser.
- **Admin demo account:** `admin@zilqa.uz` / `Admin2026!`
- **Promo codes:** `ZILQA10` (10% off), `SALE50` (50 000 сум from 500 000 сум), `WELCOME15` (15% off for new accounts)

## CI/CD (GitHub Actions)

Every push or pull request to `main` runs `.github/workflows/ci-cd.yml`:
1. **Backend Checks & Tests:** `manage.py check`, `makemigrations --check --dry-run`, `manage.py test marketplace`.
2. **Frontend Build:** `npm ci && npm run build` and uploads `frontend/dist`.
3. **Deploy to VPS (on `push` to `main`):** packages the release (preserving production `db.sqlite3`, `.env`, and `media/`), deploys to `/opt/zilqa/`, runs migrations & `collectstatic`, restarts `zilqa-backend`, reloads Nginx, and verifies `/api/health`.

### Required GitHub Secrets
Under **Settings → Secrets and variables → Actions**, add:
- `VPS_HOST` — `31.56.189.145`
- `VPS_USER` — `root`
- `VPS_SSH_KEY` — private ED25519 deploy key matching `/root/.ssh/authorized_keys` on the VPS
