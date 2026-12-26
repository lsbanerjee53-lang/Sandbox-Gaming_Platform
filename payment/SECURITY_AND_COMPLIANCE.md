# Security, Indian Banking Readiness & Cyber Crime Reporting Guide

> **Important Disclaimer:** VoxelRealms is an **independent software project**. It is **NOT** affiliated with, endorsed by, certified by, or directly connected to the **Reserve Bank of India (RBI)**, **State Bank of India (SBI)**, or the **Cyber Crime Police**. Never display fake RBI, SBI, or police logos/badges as "approved by" seals.

## 1. Security Protections Implemented in Code

- **HTTP Security Headers** (`app/Http/Middleware/SecurityHeaders.php` & `public/.htaccess`):
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY` (prevents clickjacking)
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `Content-Security-Policy`
  - `Strict-Transport-Security` (enabled automatically over HTTPS in production/staging)
  - `Cache-Control: no-store, private` on all `/api/guest/payment/*` responses
- **Dotfile & Secret Protection** (`.gitignore`, `public/.htaccess`):
  - `.env` and personal phone numbers are **excluded from GitHub** and blocked by Apache rules.
  - Raw card numbers, CVVs, and banking passwords are **never collected or stored**.
- **Request Hardening** (`routes/web.php`, `bootstrap/app.php`, `GuestPaymentController.php`):
  - Rate limiting on payment API endpoints (`throttle:20,1` plan, `throttle:5,1` checkout, `throttle:60,1` webhook).
  - CSRF protection kept active on browser checkout (`X-XSRF-TOKEN`); webhook uses HMAC-SHA256 signature verification (`hash_equals`) + 5-minute replay window.
  - Masked PII (`email` and `phone`) in payment audit logs.
  - Safe DOM APIs (`createEl`/`textContent`, zero `innerHTML`) in `js/app.js`, `js/creator-grand-entry.js`, and `guest-payment`.
  - Strict `realpath()` allowlist on static asset serving (`css/`, `js/`, `images/`, `sculta/`).

## 2. RBI Compliance & SBI Integration (How It Really Works)

- **RBI (Reserve Bank of India)** is the central banking regulator — there is no public "RBI API" to attach to a website. To accept real recurring payments in India lawfully, use an **RBI-authorized payment aggregator** and follow:
  - **Card Tokenization** (never store raw card data).
  - **AFA / 2FA & UPI AutoPay e-Mandates** for recurring charges.
  - **Pre-debit notifications** before charging recurring subscriptions and easy one-click cancellation.
  - **Transparent pricing & late-fee terms** (consult a qualified Indian lawyer/CA regarding recurring billing disclosures and late-payment penalties).
- **SBI (State Bank of India)** provides **SBI ePay** for businesses. To integrate SBI ePay:
  1. Register as a merchant directly with SBI ePay (`merchant account + KYC`).
  2. Receive your official Merchant ID and encryption key from SBI.
  3. Store those credentials **only inside your server's `.env`** (never in GitHub).
  4. Wire the official SBI ePay SDK/callback verifier into a dedicated gateway adapter.

## 3. Reporting Payment Fraud (India Cyber Crime Helpline)

If a user or creator ever experiences suspected online payment fraud or unauthorized transactions in India:

- **National Cyber Crime Helpline:** **`1930`**
- **Official Portal:** https://cybercrime.gov.in

*(Listed strictly as an informational public-safety resource.)*

## 4. Before Going Live — Required Checklist

1. Enable **HTTPS / SSL** on your domain (e.g., Cloudflare Tunnel / Let's Encrypt) and set `APP_ENV=production`, `APP_DEBUG=false`.
2. Add real **user authentication (login + role check)** before enforcing the creator free-entry exemption server-side.
3. Run `composer audit` (once Composer/PHP is installed) to check dependency vulnerabilities.
4. Tighten CSP in `SecurityHeaders.php` to per-request nonces after moving inline scripts into Vite bundles.
5. Never commit `.env`, API keys, webhook secrets, or personal phone numbers to GitHub.
