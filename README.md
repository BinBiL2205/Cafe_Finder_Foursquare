# Cafe Finder

Aplikasi pencari kafe terdekat berbasis **Backend-for-Frontend (BFF)** yang mengambil data dari **Foursquare Places API** dan menampilkannya di peta interaktif **Leaflet + OpenStreetMap**.

## Arsitektur

- **Backend (`api/`)**: Cloudflare Workers + Hono + TypeScript (strict) + Zod
  - `src/schemas/cafe.schema.ts` — Validasi query (`CafeFilterSchema`) & tipe `CafeDTO`
  - `src/services/cafe.service.ts` — Integrasi Foursquare Places API (`places-api.foursquare.com/places/search`), kalkulasi jarak Haversine, dan filtering
  - `src/controllers/cafe.controller.ts` — Request/response handler & error handling
  - `src/routes/cafe.routes.ts` — Routing `GET /api/cafes`
- **Frontend (`web/`)**: React + Vite + Tailwind CSS + Leaflet (OpenStreetMap)

## Setup Lokal

### 1. Backend (`api/`)

```powershell
cd api
npm install
copy .dev.vars.example .dev.vars
```

Isi `api/.dev.vars`:

```env
FOURSQUARE_API_KEY=your_foursquare_api_key_here
ALLOWED_ORIGIN=http://localhost:5173
```

Jalankan server backend:

```powershell
npm run dev
```

API berjalan di `http://localhost:8787` (`GET /api/health` dan `GET /api/cafes`).

### 2. Frontend (`web/`)

```powershell
cd web
npm install
npm run dev
```

Buka `http://localhost:5173` di browser.

## Testing & Typecheck

```powershell
# Backend
cd api
npm run typecheck
npm test

# Frontend
cd web
npm run typecheck
npm run build
```
