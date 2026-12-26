<?php

return [
    'name' => env('APP_NAME', 'Voxel Sandbox Gaming Platform'),
    'author' => env('APP_AUTHOR', 'Sourit Banerjee'),
    'env' => env('APP_ENV', 'local'),
    'debug' => (bool) env('APP_DEBUG', true),
    'url' => env('APP_URL', 'http://localhost'),
    'timezone' => env('APP_TIMEZONE', 'UTC'),
    'locale' => env('APP_LOCALE', 'en'),
    'fallback_locale' => env('APP_FALLBACK_LOCALE', 'en'),
    'cipher' => 'AES-256-CBC',
    'key' => env('APP_KEY'),
    'previous_keys' => [
        ...array_filter(
            explode(',', (string) env('APP_PREVIOUS_KEYS', ''))
        ),
    ],
    'version' => '1.21.4',
    'realm_host' => env('REALM_HOST', 'play.voxelrealms.gg'),
    'mentors' => [
        'krishan_sir' => [
            'name' => env('KRISHAN_SIR_NAME', 'Krishan Sir'),
            'phone' => env('KRISHAN_SIR_PHONE', ''),
        ],
    ],
];
