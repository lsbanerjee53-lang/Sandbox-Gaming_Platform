<?php

namespace App\Services;

use DateTimeImmutable;
use DateTimeZone;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class GuestPaymentGateway
{
    /**
     * Return creator always-free policy (never exposes configured private emails).
     */
    public function getCreatorPolicy(): array
    {
        return [
            'creator_name' => (string) config('payment.creator.name', 'Sourit Banerjee'),
            'always_free' => (bool) config('payment.creator.always_free', true),
            'exempt_from_recurring_fee' => true,
            'exempt_from_late_fine' => true,
            'summary' => 'Creator accounts are always free ($0.00 forever) and exempt from all quarterly fees and late fines.',
        ];
    }

    /**
     * Check whether a username/email matches the configured creator exemption list.
     * NOTE: Call this only with authenticated identity once login/auth is enabled.
     */
    public function isCreatorExempt(string $username, ?string $email = null): bool
    {
        if (! (bool) config('payment.creator.always_free', true)) {
            return false;
        }

        $exemptUsernames = array_map('strtolower', (array) config('payment.creator.exempt_usernames', []));
        $exemptEmails = array_map('strtolower', (array) config('payment.creator.exempt_emails', []));

        if ($username !== '' && in_array(strtolower(trim($username)), $exemptUsernames, true)) {
            return true;
        }

        if ($email !== null && $email !== '' && in_array(strtolower(trim($email)), $exemptEmails, true)) {
            return true;
        }

        return false;
    }

    /**
     * Return the configured guest subscription plan.
     * Default: 8-month free trial, then $20.00 USD every 3 months.
     * Unpaid after 8 months: $45.00 USD late-payment fine ($65.00 total overdue).
     */
    public function getGuestPlan(): array
    {
        $cfg = config('payment.guest_plan', []);

        $trialMonths = max(0, (int) ($cfg['trial_months'] ?? 8));
        $amountCents = max(100, (int) ($cfg['amount_cents'] ?? 2000));
        $lateFineCents = max(0, (int) ($cfg['late_fine_cents'] ?? 4500));
        $gracePeriodDays = max(0, (int) ($cfg['grace_period_days'] ?? 0));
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
            'late_fine_cents' => $lateFineCents,
            'late_fine_formatted' => $this->formatMoney($lateFineCents, $currency),
            'grace_period_days' => $gracePeriodDays,
            'total_if_overdue_cents' => $amountCents + $lateFineCents,
            'total_if_overdue_formatted' => $this->formatMoney($amountCents + $lateFineCents, $currency),
            'currency' => $currency,
            'interval' => $interval,
            'interval_count' => $intervalCount,
            'summary' => sprintf(
                '%d-month free trial ($0.00 due today), then %s every %d months. Unpaid accounts after %d months incur a %s late fine (%s total due).',
                $trialMonths,
                $this->formatMoney($amountCents, $currency),
                $intervalCount,
                $trialMonths,
                $this->formatMoney($lateFineCents, $currency),
                $this->formatMoney($amountCents + $lateFineCents, $currency)
            ),
            'cancel_anytime' => (bool) ($cfg['cancel_anytime'] ?? true),
        ];
    }

    /**
     * Return Indian mobile number / UPI destination configured in .env.
     */
    public function getIndianPaymentInfo(): array
    {
        $cfg = config('payment.india_upi', []);
        $mobile = trim((string) ($cfg['mobile'] ?? ''));
        $upiId = trim((string) ($cfg['upi_id'] ?? ''));
        $payeeName = trim((string) ($cfg['payee_name'] ?? 'VoxelRealms'));
        $inrQuarterly = trim((string) ($cfg['inr_amount_quarterly'] ?? ''));
        $inrLateFine = trim((string) ($cfg['inr_late_fine'] ?? ''));

        $upiDeepLink = null;
        if ($upiId !== '') {
            $params = [
                'pa' => $upiId,
                'pn' => $payeeName !== '' ? $payeeName : 'VoxelRealms',
                'cu' => 'INR',
                'tn' => 'VoxelRealms Guest Pass',
            ];
            if ($inrQuarterly !== '' && is_numeric($inrQuarterly) && (float) $inrQuarterly > 0) {
                $params['am'] = number_format((float) $inrQuarterly, 2, '.', '');
            }
            $upiDeepLink = 'upi://pay?'.http_build_query($params, '', '&', PHP_QUERY_RFC3986);
        }

        return [
            'configured' => ($mobile !== '' || $upiId !== ''),
            'mobile' => $mobile !== '' ? $mobile : null,
            'upi_id' => $upiId !== '' ? $upiId : null,
            'payee_name' => $payeeName !== '' ? $payeeName : 'VoxelRealms',
            'inr_amount_quarterly' => $inrQuarterly !== '' ? $inrQuarterly : null,
            'inr_late_fine' => $inrLateFine !== '' ? $inrLateFine : null,
            'upi_deep_link' => $upiDeepLink,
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
        $fineStartsAt = $plan['grace_period_days'] > 0
            ? $trialEndsAt->modify('+'.$plan['grace_period_days'].' days')
            : $trialEndsAt;
        $secondChargeAt = $this->addMonthsSafe($trialEndsAt, $plan['interval_count']);

        return [
            'trial_starts_at' => $start->format(DATE_ATOM),
            'trial_ends_at' => $trialEndsAt->format(DATE_ATOM),
            'trial_end_unix' => $trialEndsAt->getTimestamp(),
            'first_charge_at' => $trialEndsAt->format(DATE_ATOM),
            'fine_applies_after' => $fineStartsAt->format(DATE_ATOM),
            'second_charge_at' => $secondChargeAt->format(DATE_ATOM),
            'due_today' => $this->formatMoney(0, $plan['currency']),
            'recurring_amount' => $plan['amount_formatted'],
            'late_fine_amount' => $plan['late_fine_formatted'],
            'total_if_overdue' => $plan['total_if_overdue_formatted'],
            'billing_every_months' => $plan['interval_count'],
        ];
    }

    /**
     * Calculate whether a guest owes $0 (trial/paid), $20 (due), or $65 ($20 + $45 late fine).
     */
    public function calculateAmountDue(
        DateTimeImmutable $trialEndsAt,
        ?DateTimeImmutable $lastPaidAt = null,
        ?DateTimeImmutable $asOf = null,
        bool $isCreator = false
    ): array {
        $plan = $this->getGuestPlan();
        if ($isCreator && (bool) config('payment.creator.always_free', true)) {
            return [
                'status' => 'creator_free',
                'is_creator' => true,
                'is_overdue' => false,
                'base_amount_cents' => 0,
                'late_fine_cents' => 0,
                'total_due_cents' => 0,
                'total_due_formatted' => $this->formatMoney(0, $plan['currency']),
                'currency' => $plan['currency'],
            ];
        }

        $utc = new DateTimeZone('UTC');
        $trialEnd = $trialEndsAt->setTimezone($utc);
        $now = ($asOf ?? new DateTimeImmutable('now', $utc))->setTimezone($utc);
        $graceEnd = $plan['grace_period_days'] > 0
            ? $trialEnd->modify('+'.$plan['grace_period_days'].' days')
            : $trialEnd;

        if ($lastPaidAt !== null && $lastPaidAt->setTimezone($utc) >= $trialEnd) {
            return [
                'status' => 'paid',
                'is_overdue' => false,
                'base_amount_cents' => 0,
                'late_fine_cents' => 0,
                'total_due_cents' => 0,
                'total_due_formatted' => $this->formatMoney(0, $plan['currency']),
                'currency' => $plan['currency'],
            ];
        }

        if ($now <= $trialEnd) {
            return [
                'status' => 'trialing',
                'is_overdue' => false,
                'base_amount_cents' => 0,
                'late_fine_cents' => 0,
                'total_due_cents' => 0,
                'total_due_formatted' => $this->formatMoney(0, $plan['currency']),
                'currency' => $plan['currency'],
            ];
        }

        $applyFine = $now > $graceEnd;
        $base = $plan['amount_cents'];
        $fine = $applyFine ? $plan['late_fine_cents'] : 0;
        $total = $base + $fine;

        return [
            'status' => $applyFine ? 'overdue' : 'payment_due',
            'is_overdue' => $applyFine,
            'base_amount_cents' => $base,
            'late_fine_cents' => $fine,
            'total_due_cents' => $total,
            'total_due_formatted' => $this->formatMoney($total, $plan['currency']),
            'currency' => $plan['currency'],
            'fine_applies_after' => $graceEnd->format(DATE_ATOM),
        ];
    }

    /**
     * Create a guest checkout session for the 8-month free trial + $20 / 3-month plan (+ $45 late fine).
     */
    public function createGuestCheckoutSession(string $guestUsername, string $email, ?string $payerPhone = null): array
    {
        $gateway = strtolower((string) config('payment.default', 'sandbox'));
        $plan = $this->getGuestPlan();
        $schedule = $this->calculateSchedule();
        $indiaUpi = $this->getIndianPaymentInfo();

        if ($this->isCreatorExempt($guestUsername, $email)) {
            return [
                'mode' => 'creator_exempt',
                'session_id' => 'creator_free_'.bin2hex(random_bytes(8)),
                'status' => 'creator_exempt_free',
                'is_creator' => true,
                'checkout_url' => null,
                'total_due_cents' => 0,
                'total_due_formatted' => $this->formatMoney(0, $plan['currency']),
                'message' => 'Creator account is always free ($0.00 forever) — exempt from the $20.00 quarterly fee and $45.00 late fine. Enforce via login authentication in production.',
                'guest_username' => $guestUsername,
                'email' => $email,
                'creator_policy' => $this->getCreatorPolicy(),
            ];
        }

        if ($gateway === 'sandbox') {
            return [
                'mode' => 'sandbox',
                'session_id' => 'cs_sandbox_'.bin2hex(random_bytes(12)),
                'status' => 'trial_scheduled_simulated',
                'checkout_url' => null,
                'message' => 'Sandbox mode active: no real charge was made. After 8 months, unpaid accounts incur a '.$plan['late_fine_formatted'].' fine ('.$plan['total_if_overdue_formatted'].' total due). Set PAYMENT_GATEWAY=upi (with PAYMENT_INDIA_MOBILE / PAYMENT_UPI_ID) or PAYMENT_GATEWAY=stripe in .env.',
                'guest_username' => $guestUsername,
                'email' => $email,
                'payer_phone' => $payerPhone,
                'india_upi' => $indiaUpi,
                'plan' => $plan,
                'schedule' => $schedule,
            ];
        }

        if ($gateway === 'upi') {
            if (! $indiaUpi['configured']) {
                throw new RuntimeException('Indian payment number / UPI ID is not configured. Set PAYMENT_INDIA_MOBILE and PAYMENT_UPI_ID in your local .env file.');
            }

            $destination = $indiaUpi['upi_id'] ?: $indiaUpi['mobile'];

            return [
                'mode' => 'upi',
                'session_id' => 'upi_ref_'.bin2hex(random_bytes(8)),
                'status' => 'trial_scheduled_upi_manual',
                'checkout_url' => null,
                'message' => sprintf(
                    '8-month free trial scheduled ($0.00 due today). Pay %s every %d months to Indian payment destination %s starting %s. Unpaid accounts after %d months incur a %s late fine (%s total due). Save your UPI UTR/transaction ID for verification.',
                    $plan['amount_formatted'],
                    $plan['interval_count'],
                    $destination,
                    substr($schedule['first_charge_at'], 0, 10),
                    $plan['trial_months'],
                    $plan['late_fine_formatted'],
                    $plan['total_if_overdue_formatted']
                ),
                'guest_username' => $guestUsername,
                'email' => $email,
                'payer_phone' => $payerPhone,
                'india_upi' => $indiaUpi,
                'plan' => $plan,
                'schedule' => $schedule,
            ];
        }

        if ($gateway !== 'stripe') {
            throw new RuntimeException("Unsupported payment gateway configured: {$gateway}");
        }

        $secretKey = (string) config('payment.stripe.secret_key', '');
        if ($secretKey === '') {
            throw new RuntimeException('STRIPE_SECRET_KEY is missing. Add it to .env or switch PAYMENT_GATEWAY=upi or sandbox.');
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
                'late_fine_cents' => (string) $plan['late_fine_cents'],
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
                    'late_fine_cents' => (string) $plan['late_fine_cents'],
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
            'payer_phone' => $payerPhone,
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
