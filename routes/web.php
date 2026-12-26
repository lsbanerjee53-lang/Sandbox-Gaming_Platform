<?php

use App\Http\Controllers\GuestPaymentController;
use Illuminate\Support\Facades\Route;

$pages = [
    '/' => 'index',
    '/index' => 'index',
    '/admin-dashboard' => 'admin-dashboard',
    '/cherry-blossom-kingdom' => 'cherry-blossom-kingdom',
    '/cherry-blossom-live' => 'cherry-blossom-live',
    '/creator-updates' => 'creator-updates',
    '/gaming-area' => 'gaming-area',
    '/guest-payment' => 'guest-payment',
    '/guest-registration' => 'guest-registration',
    '/krishan-sir-dashboard' => 'krishan-sir-dashboard',
    '/modpacks-shaders' => 'modpacks-shaders',
    '/skin-studio' => 'skin-studio',
    '/user-profile' => 'user-profile',
    '/weather-time' => 'weather-time',
];

Route::get('/api/mentor/krishan-sir', function () {
    return response()->json([
        'name' => (string) config('app.mentors.krishan_sir.name', 'Krishan Sir'),
        'phone' => (string) config('app.mentors.krishan_sir.phone', ''),
    ])->header('Cache-Control', 'no-store, private');
})->middleware('throttle:20,1');

Route::prefix('api/guest/payment')->group(function () {
    Route::get('/plan', [GuestPaymentController::class, 'plan'])->middleware('throttle:20,1');
    Route::post('/checkout', [GuestPaymentController::class, 'checkout'])->middleware('throttle:5,1');
    Route::post('/webhook', [GuestPaymentController::class, 'webhook'])->middleware('throttle:60,1');
    Route::get('/success', [GuestPaymentController::class, 'success'])->middleware('throttle:20,1');
    Route::get('/cancel', [GuestPaymentController::class, 'cancel'])->middleware('throttle:20,1');
});

foreach ($pages as $uri => $filename) {
    Route::get($uri, function () use ($filename) {
        $path = base_path($filename);
        abort_unless(is_file($path), 404);

        return response()->file($path, [
            'Content-Type' => 'text/html; charset=UTF-8',
        ]);
    });
}

$mimeTypes = [
    'css' => 'text/css; charset=UTF-8',
    'js' => 'application/javascript; charset=UTF-8',
    'json' => 'application/json; charset=UTF-8',
    'jpg' => 'image/jpeg',
    'jpeg' => 'image/jpeg',
    'png' => 'image/png',
    'svg' => 'image/svg+xml',
    'ico' => 'image/x-icon',
    'webp' => 'image/webp',
    'pipe' => 'text/plain; charset=UTF-8',
    'woff2' => 'font/woff2',
];

Route::get('/{dir}/{file}', function (string $dir, string $file) use ($mimeTypes) {
    $allowedDirs = ['css', 'js', 'images', 'sculta'];
    abort_unless(in_array($dir, $allowedDirs, true), 404);

    $root = realpath(base_path($dir));
    $target = realpath(base_path($dir.DIRECTORY_SEPARATOR.$file));

    if ($root === false || $target === false || ! is_file($target)) {
        abort(404);
    }

    $prefix = rtrim($root, DIRECTORY_SEPARATOR).DIRECTORY_SEPARATOR;
    abort_unless(str_starts_with($target, $prefix), 403);

    $ext = strtolower(pathinfo($target, PATHINFO_EXTENSION));
    abort_unless(isset($mimeTypes[$ext]), 404);

    return response()->file($target, [
        'Content-Type' => $mimeTypes[$ext],
    ]);
})->where('dir', 'css|js|images|sculta')->where('file', '[A-Za-z0-9._-]+');
