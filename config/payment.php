<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Default Payment Gateway
    |--------------------------------------------------------------------------
    |
    | Supported: "sandbox" (safe local simulation), "stripe" (Stripe Checkout)
    | Always use "sandbox" during local development unless valid test/live
    | Stripe API credentials are set in your local .env file.
    |
    */
    'default' => env('PAYMENT_GATEWAY', 'sandbox'),

    /*
    |--------------------------------------------------------------------------
    | Guest Subscription Plan
    |--------------------------------------------------------------------------
    |
    | Guests receive an 8-month free trial ($0.00 due today), followed by
    | $20.00 USD billed every 3 months (quarterly recurring subscription).
    |
    */
    'guest_plan' => [
        'code' => 'guest_quarterly_trial',
        'name' => 'VoxelRealms Guest Pass',
        'trial_months' => (int) env('GUEST_TRIAL_MONTHS', 8),
        'amount_cents' => (int) env('GUEST_BILLING_AMOUNT_CENTS', 2000),
        'currency' => strtoupper((string) env('PAYMENT_CURRENCY', 'USD')),
        'interval' => 'month',
        'interval_count' => (int) env('GUEST_BILLING_INTERVAL_MONTHS', 3),
        'cancel_anytime' => true,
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
        'success_url' => env('STRIPE_SUCCESS_URL', env('APP_URL', 'http://localhost').'/api/guest/payment/success?session_id={CHECKOUT_SESSION_ID}'),
        'cancel_url' => env('STRIPE_CANCEL_URL', env('APP_URL', 'http://localhost').'/api/guest/payment/cancel'),
    ],
];
