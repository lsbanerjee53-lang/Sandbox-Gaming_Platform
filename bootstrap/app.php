<?php

use App\Http\Middleware\SecurityHeaders;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

$trustedProxies = [];
$trustedProxyConfig = __DIR__.'/../config/trustedproxy.php';
if (file_exists($trustedProxyConfig)) {
    $loaded = require $trustedProxyConfig;
    if (is_array($loaded) && isset($loaded['proxies']) && is_array($loaded['proxies'])) {
        $trustedProxies = $loaded['proxies'];
    }
}

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) use ($trustedProxies) {
        $middleware->append(SecurityHeaders::class);

        if (! empty($trustedProxies)) {
            $middleware->trustProxies(at: $trustedProxies);
        }

        // Stripe webhooks are authenticated via Stripe-Signature HMAC, not session CSRF.
        $middleware->validateCsrfTokens(except: [
            'api/guest/payment/webhook',
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        //
    })->create();
