<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Default Payment Gateway
    |--------------------------------------------------------------------------
    |
    | Supported:
    |   - "sandbox" (safe local simulation; no real charge)
    |   - "upi"     (Indian mobile number / UPI payment destination from .env)
    |   - "stripe"  (Stripe Hosted Checkout)
    |
    | Note: A plain Indian phone number / UPI deep link cannot auto-debit
    | guests after 8 months. For automatic recurring mandates (UPI AutoPay),
    | connect a gateway such as Razorpay, Cashfree, or PhonePe PG.
    |
    */
    'default' => env('PAYMENT_GATEWAY', 'sandbox'),

    /*
    |--------------------------------------------------------------------------
    | Creator Always-Free Exemption
    |--------------------------------------------------------------------------
    |
    | The platform creator is always free ($0.00 forever) and exempt from both
    | the $20.00 quarterly fee and the $45.00 late-payment fine.
    | IMPORTANT: In production, enforce creator exemptions using authenticated
    | account identity/roles (never trust an unauthenticated form field alone).
    |
    */
    'creator' => [
        'name' => env('APP_AUTHOR', 'Sourit Banerjee'),
        'always_free' => true,
        'exempt_usernames' => array_values(array_filter(array_map(
            'trim',
            explode(',', (string) env('PAYMENT_CREATOR_EXEMPT_USERNAMES', ''))
        ))),
        'exempt_emails' => array_values(array_filter(array_map(
            'trim',
            explode(',', (string) env('PAYMENT_CREATOR_EXEMPT_EMAILS', ''))
        ))),
    ],

    /*
    |--------------------------------------------------------------------------
    | Guest Subscription Plan
    |--------------------------------------------------------------------------
    |
    | Guests receive an 8-month free trial ($0.00 due today), followed by
    | $20.00 USD billed every 3 months. If payment is not received after the
    | 8-month trial ends (plus any grace period), a $45.00 USD late fine applies.
    |
    */
    'guest_plan' => [
        'code' => 'guest_quarterly_trial',
        'name' => 'VoxelRealms Guest Pass',
        'trial_months' => (int) env('GUEST_TRIAL_MONTHS', 8),
        'amount_cents' => (int) env('GUEST_BILLING_AMOUNT_CENTS', 2000),
        'late_fine_cents' => (int) env('GUEST_LATE_FINE_CENTS', 4500),
        'grace_period_days' => (int) env('GUEST_GRACE_PERIOD_DAYS', 0),
        'currency' => strtoupper((string) env('PAYMENT_CURRENCY', 'USD')),
        'interval' => 'month',
        'interval_count' => (int) env('GUEST_BILLING_INTERVAL_MONTHS', 3),
        'cancel_anytime' => true,
    ],

    /*
    |--------------------------------------------------------------------------
    | Indian Number / UPI Payment Destination
    |--------------------------------------------------------------------------
    |
    | Keep your real Indian phone number and UPI ID strictly inside your local
    | .env file (never commit personal phone numbers to GitHub).
    |
    */
    'india_upi' => [
        'mobile' => env('PAYMENT_INDIA_MOBILE', ''),
        'upi_id' => env('PAYMENT_UPI_ID', ''),
        'payee_name' => env('PAYMENT_PAYEE_NAME', 'VoxelRealms'),
        'inr_amount_quarterly' => env('GUEST_BILLING_AMOUNT_INR', ''),
        'inr_late_fine' => env('GUEST_LATE_FINE_INR', ''),
    ],

    /*
    |--------------------------------------------------------------------------
    | Stripe Hosted Checkout Configuration
    |--------------------------------------------------------------------------
    |
    | Card details are entered exclusively on Stripe's PCI-compliant Checkout
    | page. Never store or log raw card numbers or secret keys.
    |
    */
    'stripe' => [
        'publishable_key' => env('STRIPE_PUBLISHABLE_KEY', ''),
        'secret_key' => env('STRIPE_SECRET_KEY', ''),
        'webhook_secret' => env('STRIPE_WEBHOOK_SECRET', ''),
        'api_base' => env('STRIPE_API_BASE', 'https://api.stripe.com'),
        'success_url' => env('STRIPE_SUCCESS_URL', ''),
        'cancel_url' => env('STRIPE_CANCEL_URL', ''),
    ],
];
