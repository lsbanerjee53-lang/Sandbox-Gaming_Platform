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

Guest subscriptions include an **8-month free trial ($0.00 due today)**, then **$20.00 USD billed every 3 months**. If unpaid after the 8-month trial ends, a **$45.00 USD late-payment fine** applies (**$65.00 total overdue**):

- `guest-payment` — Guest Pass billing page, live trial/fine schedule & Indian UPI destination (`/guest-payment`)
- `config/payment.php` — Gateway & plan settings (`trial_months: 8`, `amount_cents: 2000`, `late_fine_cents: 4500`, `interval_count: 3`, `india_upi`)
- `app/Services/GuestPaymentGateway.php` — Calendar-safe trial scheduling, `calculateAmountDue()` ($0 / $20 / $65), Indian UPI deep-link builder, Stripe Checkout builder, sandbox mode, and HMAC webhook verification
- `app/Http/Controllers/GuestPaymentController.php` — `/api/guest/payment/{plan,checkout,webhook,success,cancel}` endpoints
- `routes/console.php` — `php artisan guest:apply-late-fines` command to mark unpaid accounts past 8 months as `overdue` with the `$45.00` fine
- `database/migrations/2026_12_26_000001_create_guest_subscriptions_table.php` — Schema for trial, quarterly billing, Indian UPI reference, and late-fine tracking (no card numbers stored)

Defaults to `PAYMENT_GATEWAY=sandbox` (no real charges):
- **Indian mobile / UPI mode:** Set `PAYMENT_GATEWAY=upi`, `PAYMENT_INDIA_MOBILE`, and `PAYMENT_UPI_ID` inside your **local `.env`** (never commit your personal phone number to GitHub). Optionally set `GUEST_BILLING_AMOUNT_INR` and `GUEST_LATE_FINE_INR` for INR amounts. Note that plain UPI links are manual payments; automatic recurring debits (UPI AutoPay) require a gateway such as Razorpay, Cashfree, or PhonePe PG.
- **Stripe Checkout mode:** Set `PAYMENT_GATEWAY=stripe`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, and `STRIPE_WEBHOOK_SECRET` in `.env`.

## App Icons

Laravel-style isometric voxel icons live in `public/`:

- `public/icons/app-icon.svg` — Full rounded-square SVG app icon
- `public/icons/app-mark.svg` — Transparent standalone vector mark
- `public/favicon.svg` — Crisp SVG favicon
- `public/favicon.ico` — Multi-size ICO favicon (16×16, 32×32, 48×48)
- `public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/icons/apple-touch-icon.png` — Raster icons referenced by `public/manifest.json`
