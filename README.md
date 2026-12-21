# BarakaShop — E-Commerce Marketplace

Modern full-stack marketplace inspired by Uzum Market, built with **React 18 + Material UI (MUI)** on the frontend and **Django 6 + Django REST Framework** on the backend.

## Project Structure

```
uzum-clone/
├── backend/                 # Django + DRF REST API & SQLite
│   ├── config/              # Django project settings & root URLs
│   ├── marketplace/         # Models, serializers, views, permissions, seed command
│   └── manage.py
└── frontend/                # React + MUI + Vite SPA
    ├── src/
    │   ├── api/             # REST client with Token authentication
    │   ├── components/      # Header, Footer, BottomNav, ProductCard, Logo, Modals
    │   ├── context/         # StoreContext (cart, wishlist, auth, theme, i18n)
    │   ├── i18n/            # RU / UZ / EN translations & categories
    │   ├── pages/           # Home, Catalog, Product, Cart, Profile, Seller, Admin
    │   └── theme/           # Light / Dark / System + 6 primary accent palettes
    ├── package.json
    └── vite.config.js
```

## Getting Started

### 1. Backend (Django)
```powershell
cd backend
.\venv\Scripts\python.exe manage.py migrate
.\venv\Scripts\python.exe manage.py seed_baraka
.\venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

### 2. Frontend (React + MUI + Vite)
```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173/` in your browser.
Admin demo account: `admin@barakashop.uz` / `Admin2026!`.
