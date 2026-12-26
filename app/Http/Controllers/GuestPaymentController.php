<?php

namespace App\Http\Controllers;

use App\Services\GuestPaymentGateway;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class GuestPaymentController extends Controller
{
    public function __construct(private readonly GuestPaymentGateway $gateway)
    {
    }

    /**
     * Return guest plan pricing, late-fine rules, trial/billing dates, and Indian UPI info.
     */
    public function plan(): JsonResponse
    {
        return response()->json([
            'gateway' => (string) config('payment.default', 'sandbox'),
            'creator_policy' => $this->gateway->getCreatorPolicy(),
            'plan' => $this->gateway->getGuestPlan(),
            'schedule' => $this->gateway->calculateSchedule(),
            'india_upi' => $this->gateway->getIndianPaymentInfo(),
        ]);
    }

    /**
     * Start a guest subscription checkout session.
     */
    public function checkout(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'username' => ['required', 'string', 'min:3', 'max:32', 'regex:/^[A-Za-z0-9_]+$/'],
            'email' => ['required', 'email:rfc', 'max:190'],
            'payer_phone' => ['nullable', 'string', 'max:20', 'regex:/^\+?[0-9\s-]{10,20}$/'],
            'accept_terms' => ['required', 'accepted'],
        ]);

        try {
            $session = $this->gateway->createGuestCheckoutSession(
                $validated['username'],
                $validated['email'],
                $validated['payer_phone'] ?? null
            );
        } catch (RuntimeException $e) {
            Log::warning('Guest checkout session error', ['error' => $e->getMessage()]);

            return response()->json([
                'error' => $e->getMessage(),
            ], 422);
        }

        return response()->json($session, 201);
    }

    /**
     * Receive and verify Stripe subscription lifecycle webhooks.
     */
    public function webhook(Request $request): JsonResponse
    {
        $rawPayload = $request->getContent();
        $signatureHeader = (string) $request->header('Stripe-Signature', '');

        if (! $this->gateway->verifyStripeWebhookSignature($rawPayload, $signatureHeader)) {
            return response()->json(['error' => 'Invalid webhook signature.'], 400);
        }

        $event = json_decode($rawPayload, true);
        if (! is_array($event)) {
            return response()->json(['error' => 'Invalid JSON payload.'], 400);
        }

        $type = (string) ($event['type'] ?? 'unknown');
        $object = is_array($event['data']['object'] ?? null) ? $event['data']['object'] : [];

        // Persist subscription status changes to `guest_subscriptions` when DB is active.
        Log::info('Verified guest payment webhook', [
            'event_type' => $type,
            'event_id' => $event['id'] ?? null,
            'customer' => $object['customer'] ?? null,
            'subscription' => $object['subscription'] ?? ($object['id'] ?? null),
            'status' => $object['status'] ?? null,
        ]);

        return response()->json(['received' => true]);
    }

    public function success(Request $request): RedirectResponse
    {
        $sessionId = (string) $request->query('session_id', '');
        return redirect('/guest-payment?status=success'.($sessionId !== '' ? '&session_id='.urlencode($sessionId) : ''));
    }

    public function cancel(): RedirectResponse
    {
        return redirect('/guest-payment?status=cancelled');
    }
}
