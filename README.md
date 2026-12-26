# VoxelRealms — Voxel Sandbox Gaming Platform

Author: **Sourit Banerjee**

A voxel gaming hub and character studio packaged with **Laragon / Laravel 11** structure, Cloudflare Tunnel trusted-proxy config, and custom Laravel-style isometric app icons.

## Run Locally with Laragon

1. Install [Laragon](https://laragon.org/download/) (PHP 8.2+, Composer, Apache/Nginx).
2. Copy or clone this repository into `C:\laragon\www\voxelrealms`.
3. Open **Laragon → Terminal** inside `C:\laragon\www\voxelrealms` and run:
   ```bash
   composer install
   copy .env.example .env
   php artisan key:generate
   ```
4. Click **Start All** in Laragon and open `http://voxelrealms.test` (or run `php artisan serve` and open `http://127.0.0.1:8000`).

> Note: Existing static routes (`/`, `/gaming-area`, `/cherry-blossom-kingdom`, `/cherry-blossom-live`, `/admin-dashboard`, `/creator-updates`, `/guest-registration`, `/modpacks-shaders`, `/skin-studio`, `/user-profile`, `/weather-time`) and assets (`/css/*`, `/js/*`, `/images/*`, `/sculta/*`) are wired through `routes/web.php`.

## Deploy

Run the included PowerShell deployment script from Laragon Terminal (or PowerShell with PHP 8.2+ & Composer in `PATH`):

```powershell
# Production deploy
.\deploy.ps1

# Local Laragon deploy
.\deploy.ps1 -Environment local
```

It ensures runtime directories and `.env` exist, runs `composer install`, generates `APP_KEY` if blank, prepares SQLite and runs migrations, builds Vite assets (when `npm` is available), creates `public/storage`, and caches config/routes/views in production/staging.

## Guest Payment Gateway

Guest subscriptions include an **8-month free trial ($0.00 due today)**, then **$20.00 USD billed every 3 months**:

- `guest-payment` — Guest Pass billing page & live billing schedule preview (`/guest-payment`)
- `config/payment.php` — Gateway & plan settings (`trial_months: 8`, `amount_cents: 2000`, `interval_count: 3`)
- `app/Services/GuestPaymentGateway.php` — Safe calendar-month trial scheduling, Stripe Checkout session builder, sandbox simulator, and HMAC webhook signature verification
- `app/Http/Controllers/GuestPaymentController.php` — `/api/guest/payment/{plan,checkout,webhook,success,cancel}` endpoints
- `database/migrations/2026_12_26_000001_create_guest_subscriptions_table.php` — Schema for tracking trial & recurring billing status (no card numbers stored)

Defaults to `PAYMENT_GATEWAY=sandbox` (no real charges). To enable live Stripe Checkout, set `PAYMENT_GATEWAY=stripe`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, and `STRIPE_WEBHOOK_SECRET` in `.env`.

## App Icons

Laravel-style isometric voxel icons live in `public/`:

- `public/icons/app-icon.svg` — Full rounded-square SVG app icon
- `public/icons/app-mark.svg` — Transparent standalone vector mark
- `public/favicon.svg` — Crisp SVG favicon
- `public/favicon.ico` — Multi-size ICO favicon (16×16, 32×32, 48×48)
- `public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/icons/apple-touch-icon.png` — Raster icons referenced by `public/manifest.json`
