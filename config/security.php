<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Rate Limiting (requests per minute)
    |--------------------------------------------------------------------------
    */
    'rate_limits' => [
        'payment_plan_per_minute' => 20,
        'payment_checkout_per_minute' => 5,
        'payment_webhook_per_minute' => 60,
    ],

    /*
    |--------------------------------------------------------------------------
    | Regulatory & Banking Readiness (Informational Only)
    |--------------------------------------------------------------------------
    |
    | VoxelRealms is an independent application and is NOT affiliated with,
    | certified by, or endorsed by the Reserve Bank of India (RBI), State Bank
    | of India (SBI), or Cyber Crime Police.
    |
    | Real recurring charges in India must use an RBI-authorized payment
    | aggregator (e.g., SBI ePay, Razorpay, Cashfree, or PhonePe PG) with a
    | verified merchant account, e-mandate / AFA compliance, and pre-debit
    | notifications.
    |
    */
    'india_compliance' => [
        'affiliated_with_rbi' => false,
        'affiliated_with_sbi' => false,
        'affiliated_with_cyber_police' => false,
        'store_raw_card_data' => false,
        'require_https_in_production' => true,
        'mask_pii_in_logs' => true,
        'authorized_gateway_options' => [
            'sbi_epay' => 'Requires approved SBI ePay merchant onboarding & credentials in .env.',
            'razorpay' => 'RBI-authorized aggregator option (supports UPI AutoPay e-mandates).',
            'cashfree' => 'RBI-authorized aggregator option (supports UPI AutoPay e-mandates).',
            'phonepe_pg' => 'RBI-authorized aggregator option (supports UPI AutoPay).',
            'stripe' => 'Optional international hosted Checkout gateway (keys in .env).',
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Official India Cyber Crime Reporting Reference (Informational Link)
    |--------------------------------------------------------------------------
    */
    'cyber_crime_help' => [
        'helpline' => '1930',
        'portal_url' => 'https://cybercrime.gov.in',
        'label' => 'National Cyber Crime Reporting Portal (India)',
        'disclaimer' => 'Informational reference for reporting suspected payment fraud. Not an endorsement or direct police integration.',
    ],
];
