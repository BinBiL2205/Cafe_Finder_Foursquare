# Cafe Finder (MVP)

Cari kafe untuk WFC/nugas dengan filter harga, WiFi, colokan, suasana, dan jarak terdekat.
Stack: React + TypeScript + Tailwind (gaya shadcn/ui, ikon lucide) · Hono + Zod di Cloudflare Workers · Supabase (Postgres + Storage).

```
supabase/   schema.sql (tabel, RLS, fungsi Haversine search_cafes) + seed.sql (DATA CONTOH)
api/        Hono + Zod (GET /api/cafes, GET /api/cafes/:slug, POST /api/cafes, GET /api/health)
web/        Vite + React
```

## 1. Database (Supabase)
1. Buat proyek di supabase.com (free tier).
2. SQL Editor → jalankan `supabase/schema.sql`, lalu `supabase/seed.sql`.
3. Salin **Project URL** dan **service_role key** (Settings → API). Kunci ini hanya untuk API, jangan masuk ke frontend.

> `seed.sql` berisi 16 kafe **fiktif** ("Kafe Contoh ...") agar filter bisa langsung dicoba.
> Untuk DoD, ganti dengan 15–20 kafe nyata di satu area (via SQL atau `POST /api/cafes`).

## 2. Jalankan lokal
```bash
npm install
cp api/.dev.vars.example api/.dev.vars     # isi SUPABASE_URL, SERVICE_ROLE_KEY, ADMIN_API_KEY
npm run dev:api                            # http://localhost:8787
npm run dev:web                            # http://localhost:5173 (proxy /api ke :8787)
npm test && npm run typecheck
```
Geolocation butuh HTTPS atau `localhost`.

## 3. Deploy (Rp0)
**API → Cloudflare Workers**
```bash
cd api
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put ADMIN_API_KEY
# ubah ALLOWED_ORIGIN di wrangler.toml ke URL frontend, mis. https://cafe-finder.pages.dev
npx wrangler deploy
```
**Frontend → Cloudflare Pages** (atau Vercel): root `web`, build `npm run build`, output `dist`,
environment variable `VITE_API_URL=https://cafe-finder-api.<akun>.workers.dev`.
(`public/_redirects` dan `vercel.json` sudah menangani routing SPA.)

**Supabase free tier** menjeda proyek yang tidak aktif ±1 minggu. Pasang ping gratis (mis. UptimeRobot) ke `/api/health` tiap beberapa hari.

## Menambah kafe
```bash
curl -X POST $API/api/cafes -H "Content-Type: application/json" -H "x-admin-key: $ADMIN_API_KEY" -d '{
  "name":"Nama Kafe","area":"Senopati","lat":-6.23,"lng":106.80,"min_price_idr":28000,
  "has_wifi":true,"wifi_note":"Cepat","outlet":"many","noise":"quiet","has_ac":true,
  "opening_hours":{"mon":"08:00-22:00","tue":"08:00-22:00","wed":"08:00-22:00","thu":"08:00-22:00","fri":"08:00-22:00","sat":"09:00-23:00","sun":null},
  "photos":[{"url":"https://<proyek>.supabase.co/storage/v1/object/public/cafe-photos/nama.webp"}]}'
```
Foto: kompres ke `.webp`, unggah ke bucket publik `cafe-photos`, lalu pakai URL-nya.

## Keputusan desain
- Filter, jarak (Haversine), dan pengurutan dikerjakan satu query di Postgres (`search_cafes`), bukan di API.
- Tabel dikunci RLS tanpa policy; hanya API (service role) yang bisa membaca/menulis. Kunci admin dibandingkan dengan waktu konstan.
- Kategori harga dihitung otomatis dari `min_price_idr` (generated column), jadi tidak bisa tidak konsisten.
- Filter tersimpan di URL, jadi tombol Kembali dan berbagi tautan mempertahankan hasil pencarian.
- Jika izin lokasi ditolak, pengguna diberi pesan dan tetap bisa mencari per area.
