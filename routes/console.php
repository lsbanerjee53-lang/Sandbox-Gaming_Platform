<?php

use App\Services\GuestPaymentGateway;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('guest:apply-late-fines', function (GuestPaymentGateway $gateway) {
    $now = new DateTimeImmutable('now', new DateTimeZone('UTC'));
    $rows = DB::table('guest_subscriptions')
        ->where('is_creator', false)
        ->whereNull('canceled_at')
        ->whereNull('late_fine_applied_at')
        ->whereNotNull('trial_ends_at')
        ->get();

    $applied = 0;

    foreach ($rows as $row) {
        if ($gateway->isCreatorExempt((string) $row->guest_username, (string) $row->email)) {
            continue;
        }

        $trialEndsAt = new DateTimeImmutable((string) $row->trial_ends_at, new DateTimeZone('UTC'));
        $lastPaidAt = $row->last_paid_at
            ? new DateTimeImmutable((string) $row->last_paid_at, new DateTimeZone('UTC'))
            : null;

        $due = $gateway->calculateAmountDue($trialEndsAt, $lastPaidAt, $now, (bool) $row->is_creator);
        if (! $due['is_overdue']) {
            continue;
        }

        DB::table('guest_subscriptions')
            ->where('id', $row->id)
            ->update([
                'status' => 'overdue',
                'late_fine_cents' => $due['late_fine_cents'],
                'late_fine_applied_at' => $now->format('Y-m-d H:i:s'),
                'updated_at' => $now->format('Y-m-d H:i:s'),
            ]);

        $applied++;
        $this->line("Applied late fine to {$row->guest_username}: {$due['total_due_formatted']} total due.");
    }

    $this->info("Done. Late fines applied: {$applied}");
})->purpose('Apply the $45.00 late fine to unpaid guest accounts past the 8-month trial.');
