<?php

namespace App\Services;

use DateTimeImmutable;
use DateTimeZone;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class GuestPaymentGateway
{
    /**
     * Return the configured guest subscription plan.
     * Default: 8-month free trial, then $20.00 USD every 3 months.
     */
    public function getGuestPlan(): array
    {
        $cfg = config('payment.guest_plan', []);

        $trialMonths = max(0, (int) ($cfg['trial_months'] ?? 8));
        $amountCents = max(100, (int) ($cfg['amount_cents'] ?? 2000));
        $currency = strtoupper((string) ($cfg['currency'] ?? 'USD'));
        $interval = (string) ($cfg['interval'] ?? 'month');
        $intervalCount = max(1, (int) ($cfg['interval_count'] ?? 3));

        return [
            'code' => (string) ($cfg['code'] ?? 'guest_quarterly_trial'),
            'name' => (string) ($cfg['name'] ?? 'VoxelRealms Guest Pass'),
            'trial_months' => $trialMonths,
            'due_today_cents' => 0,
            'amount_cents' => $amountCents,
            'amount_formatted' => $this->formatMoney($amountCents, $currency),
            'currency' => $currency,
            'interval' => $interval,
            'interval_count' => $intervalCount,
            'summary' => sprintf(
                '%d-month free trial ($0.00 due today), then %s every %d months.',
                $trialMonths,
                $this->formatMoney($amountCents, $currency),
                $intervalCount
            ),
            'cancel_anytime' => (bool) ($cfg['cancel_anytime'] ?? true),
        ];
    }

    /**
     * Compute calendar-safe trial and recurring billing dates.
     */
    public function calculateSchedule(?DateTimeImmutable $startDate = null): array
    {
        $plan = $this->getGuestPlan();
        $start = ($startDate ?? new DateTimeImmutable('now', new DateTimeZone('UTC')))
            ->setTimezone(new DateTimeZone('UTC'));

        $trialEndsAt = $this->addMonthsSafe($start, $plan['trial_months']);
        $secondChargeAt = $this->addMonthsSafe($trialEndsAt, $plan['interval_count']);

        return [
            'trial_starts_at' => $start->format(DATE_ATOM),
            'trial_ends_at' => $trialEndsAt->format(DATE_ATOM),
            'trial_end_unix' => $trialEndsAt->getTimestamp(),
            'first_charge_at' => $trialEndsAt->format(DATE_ATOM),
            'second_charge_at' => $secondChargeAt->format(DATE_ATOM),
            'due_today' => $this->formatMoney(0, $plan['currency']),
            'recurring_amount' => $plan['amount_formatted'],
            'billing_every_months' => $plan['interval_count'],
        ];
    }

    /**
     * Create a guest checkout session for the 8-month free trial + $20 / 3-month plan.
     */
    public function createGuestCheckoutSession(string $guestUsername, string $email): array
    {
        $gateway = strtolower((string) config('payment.default', 'sandbox'));
        $plan = $this->getGuestPlan();
        $schedule = $this->calculateSchedule();

        if ($gateway === 'sandbox') {
            return [
                'mode' => 'sandbox',
                'session_id' => 'cs_sandbox_'.bin2hex(random_bytes(12)),
                'status' => 'trial_scheduled_simulated',
                'checkout_url' => null,
                'message' => 'Sandbox mode active: no real charge was made and no payment card was collected. Set PAYMENT_GATEWAY=stripe and STRIPE_SECRET_KEY in .env to enable live Stripe Checkout.',
                'guest_username' => $guestUsername,
                'email' => $email,
                'plan' => $plan,
                'schedule' => $schedule,
            ];
        }

        if ($gateway !== 'stripe') {
            throw new RuntimeException("Unsupported payment gateway configured: {$gateway}");
        }

        $secretKey = (string) config('payment.stripe.secret_key', '');
        if ($secretKey === '') {
            throw new RuntimeException('STRIPE_SECRET_KEY is missing. Add it to .env or switch PAYMENT_GATEWAY=sandbox.');
        }

        $apiBase = rtrim((string) config('payment.stripe.api_base', 'https://api.stripe.com'), '/');
        $appUrl = rtrim((string) config('app.url', 'http://localhost'), '/');
        $successUrl = trim((string) config('payment.stripe.success_url', ''));
        if ($successUrl === '') {
            $successUrl = $appUrl.'/api/guest/payment/success?session_id={CHECKOUT_SESSION_ID}';
        }
        $cancelUrl = trim((string) config('payment.stripe.cancel_url', ''));
        if ($cancelUrl === '') {
            $cancelUrl = $appUrl.'/api/guest/payment/cancel';
        }

        // Stripe Checkout supports trial_end up to 730 days ahead; 8 months (~243 days) is valid.
        $payload = [
            'mode' => 'subscription',
            'payment_method_collection' => 'always',
            'customer_email' => $email,
            'success_url' => $successUrl,
            'cancel_url' => $cancelUrl,
            'client_reference_id' => $guestUsername,
            'metadata' => [
                'plan_code' => $plan['code'],
                'guest_username' => $guestUsername,
                'trial_months' => (string) $plan['trial_months'],
            ],
            'line_items' => [
                [
                    'quantity' => 1,
                    'price_data' => [
                        'currency' => strtolower($plan['currency']),
                        'unit_amount' => $plan['amount_cents'],
                        'recurring' => [
                            'interval' => $plan['interval'],
                            'interval_count' => $plan['interval_count'],
                        ],
                        'product_data' => [
                            'name' => $plan['name'],
                            'description' => $plan['summary'],
                        ],
                    ],
                ],
            ],
            'subscription_data' => [
                'trial_end' => $schedule['trial_end_unix'],
                'trial_settings' => [
                    'end_behavior' => [
                        'missing_payment_method' => 'pause',
                    ],
                ],
                'metadata' => [
                    'plan_code' => $plan['code'],
                    'guest_username' => $guestUsername,
                ],
            ],
        ];

        $response = Http::withBasicAuth($secretKey, '')
            ->asForm()
            ->timeout(20)
            ->post($apiBase.'/v1/checkout/sessions', $payload);

        if (! $response->successful()) {
            $err = (string) data_get($response->json(), 'error.message', 'Stripe Checkout request failed.');
            throw new RuntimeException($err);
        }

        $body = $response->json();

        return [
            'mode' => 'stripe',
            'session_id' => (string) ($body['id'] ?? ''),
            'status' => 'checkout_ready',
            'checkout_url' => (string) ($body['url'] ?? ''),
            'guest_username' => $guestUsername,
            'email' => $email,
            'plan' => $plan,
            'schedule' => $schedule,
        ];
    }

    /**
     * Verify Stripe webhook HMAC-SHA256 signature with replay-window protection.
     */
    public function verifyStripeWebhookSignature(string $rawPayload, string $signatureHeader, int $toleranceSeconds = 300): bool
    {
        $webhookSecret = (string) config('payment.stripe.webhook_secret', '');
        if ($webhookSecret === '' || $signatureHeader === '') {
            return false;
        }

        $timestamp = null;
        $signatures = [];

        foreach (explode(',', $signatureHeader) as $part) {
            $pair = explode('=', trim($part), 2);
            if (count($pair) !== 2) {
                continue;
            }
            if ($pair[0] === 't' && ctype_digit($pair[1])) {
                $timestamp = (int) $pair[1];
            } elseif ($pair[0] === 'v1' && $pair[1] !== '') {
                $signatures[] = $pair[1];
            }
        }

        if ($timestamp === null || empty($signatures)) {
            return false;
        }

        if (abs(time() - $timestamp) > $toleranceSeconds) {
            return false;
        }

        $signedPayload = $timestamp.'.'.$rawPayload;
        $expected = hash_hmac('sha256', $signedPayload, $webhookSecret);

        foreach ($signatures as $candidate) {
            if (hash_equals($expected, $candidate)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Add calendar months without day-of-month overflow (e.g. Jan 31 + 8m = Sep 30).
     */
    private function addMonthsSafe(DateTimeImmutable $date, int $months): DateTimeImmutable
    {
        $year = (int) $date->format('Y');
        $month = (int) $date->format('n') + $months;
        $day = (int) $date->format('j');

        $year += intdiv($month - 1, 12);
        $month = (($month - 1) % 12) + 1;

        $daysInTargetMonth = (int) (new DateTimeImmutable(
            sprintf('%04d-%02d-01', $year, $month),
            $date->getTimezone()
        ))->format('t');

        $clampedDay = min($day, $daysInTargetMonth);

        return $date->setDate($year, $month, $clampedDay);
    }

    private function formatMoney(int $cents, string $currency): string
    {
        $amount = number_format($cents / 100, 2, '.', '');
        return $currency === 'USD' ? '$'.$amount : $currency.' '.$amount;
    }
}
