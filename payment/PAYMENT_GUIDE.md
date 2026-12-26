# VoxelRealms Guest Payment Gateway Guide

All payment rules and helpers are grouped here for quick reference, while the live Laravel runtime files stay in their standard framework paths.

## Pricing & Fine Policy

| Stage | Timing | Amount |
| --- | --- | --- |
| Creator Account | Always (Sourit Banerjee) | **$0.00 forever** (exempt from fee & fine) |
| Free Trial (Guests) | First **8 months** | **$0.00** due today |
| Recurring Fee | After 8 months, **every 3 months** | **$20.00 USD** |
| Late-Payment Fine | Unpaid after 8 months | **+$45.00 USD** |
| Total If Overdue | Quarterly fee + late fine | **$65.00 USD** |

## Files in This Folder (`payment/`)

- `guest-payment-gateway.json` — Complete JSON spec of the plan, fine, env vars, endpoints, and Laravel file map
- `payment-calculator.js` — Standalone JS helper for trial dates, `$0 / $20 / $65` due calculation, and `upi://pay?...` link generation
- `upi-indian-payment.env.example` — Copy-paste snippet for your **local `.env`** (keep your real Indian phone number out of GitHub!)
- `PAYMENT_GUIDE.md` — This guide

## Connected Laravel Files

- `config/payment.php` — Central gateway, Indian UPI, Stripe, and `$45.00` fine settings
- `app/Services/GuestPaymentGateway.php` — Core billing schedule, `calculateAmountDue()`, UPI deep link, Stripe Checkout, and webhook signature verification
- `app/Http/Controllers/GuestPaymentController.php` — API endpoints under `/api/guest/payment/*`
- `guest-payment` — Web checkout page (`/guest-payment`)
- `database/migrations/2026_12_26_000001_create_guest_subscriptions_table.php` — Database table (no raw card data stored)
- `routes/console.php` — `php artisan guest:apply-late-fines` command

## Setup Your Indian Number / UPI Payment

1. Copy the contents of `payment/upi-indian-payment.env.example` into your **local `.env`**.
2. Fill in `PAYMENT_INDIA_MOBILE` (e.g. `+91XXXXXXXXXX`) and `PAYMENT_UPI_ID` (e.g. `yournumber@ybl` / `yournumber@okaxis` / `yournumber@paytm`).
3. Optionally set `GUEST_BILLING_AMOUNT_INR` and `GUEST_LATE_FINE_INR` since UPI settles in INR (₹).
4. In Laragon Terminal, run:
   ```bash
   php artisan migrate
   php artisan guest:apply-late-fines
   ```

> **Important:** A plain Indian phone number / UPI link collects **manual payments only**. To auto-debit guests automatically after 8 months, connect a UPI AutoPay gateway (such as **Razorpay**, **Cashfree**, or **PhonePe PG**).
