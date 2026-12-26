<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Store guest trial, quarterly billing, Indian UPI reference, and $45 late-fine state.
     * Never store raw card numbers.
     */
    public function up(): void
    {
        Schema::create('guest_subscriptions', function (Blueprint $table) {
            $table->id();
            $table->string('guest_username', 32)->index();
            $table->string('email', 190)->index();
            $table->string('payer_phone', 20)->nullable()->index();
            $table->string('gateway', 32)->default('sandbox');
            $table->boolean('is_creator')->default(false)->index();
            $table->string('plan_code', 64)->default('guest_quarterly_trial');
            $table->string('provider_customer_id')->nullable()->index();
            $table->string('provider_subscription_id')->nullable()->unique();
            $table->string('provider_session_id')->nullable()->unique();
            $table->string('payment_reference', 120)->nullable()->index();
            $table->string('status', 32)->default('trialing');
            $table->unsignedInteger('trial_months')->default(8);
            $table->unsignedInteger('amount_cents')->default(2000);
            $table->unsignedInteger('late_fine_cents')->default(4500);
            $table->string('currency', 3)->default('USD');
            $table->unsignedInteger('interval_months')->default(3);
            $table->timestamp('trial_starts_at')->nullable();
            $table->timestamp('trial_ends_at')->nullable();
            $table->timestamp('last_paid_at')->nullable();
            $table->timestamp('late_fine_applied_at')->nullable();
            $table->timestamp('next_billing_at')->nullable();
            $table->timestamp('canceled_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('guest_subscriptions');
    }
};
