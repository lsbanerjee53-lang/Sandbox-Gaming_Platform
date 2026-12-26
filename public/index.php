<?php

use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

// Determine if the application is in maintenance mode...
if (file_exists($maintenance = __DIR__.'/../storage/framework/maintenance.php')) {
    require $maintenance;
}

// Register the Composer autoloader...
if (! file_exists(__DIR__.'/../vendor/autoload.php')) {
    http_response_code(503);
    header('Content-Type: text/html; charset=UTF-8');
    echo '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Setup Required — VoxelRealms</title>'
        .'<link rel="icon" type="image/svg+xml" href="/favicon.svg">'
        .'<style>body{background:#10150F;color:#E0E4DA;font-family:system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:24px}'
        .'.card{max-width:560px;background:#181D17;border:2px solid #40493D;border-bottom:4px solid #40493D;border-radius:6px;padding:28px}'
        .'h1{color:#88D982;margin:0 0 12px;font-size:22px}code,pre{background:#0B0F0A;border:1px solid #40493D;border-radius:4px;padding:2px 6px;color:#CBFFC2}'
        .'pre{padding:12px;overflow:auto}</style></head><body><div class="card">'
        .'<h1>VoxelRealms — Laragon / Laravel Setup Required</h1>'
        .'<p>Composer dependencies are not installed yet. Open the Laragon terminal in this project folder and run:</p>'
        .'<pre>composer install&#10;copy .env.example .env&#10;php artisan key:generate</pre>'
        .'<p>Then refresh this page.</p></div></body></html>';
    exit(0);
}

require __DIR__.'/../vendor/autoload.php';

// Bootstrap Laravel and handle the request...
(require_once __DIR__.'/../bootstrap/app.php')
    ->handleRequest(Request::capture());
