/**
 * VoxelRealms Guest Payment Calculator & Indian UPI Link Helper
 * Plan: 8-month free trial ($0.00 today), then $20.00 every 3 months.
 * Fine: $45.00 late fine if unpaid after 8 months ($65.00 total overdue).
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.VoxelPayment = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  var PLAN = {
    trialMonths: 8,
    recurringAmountCents: 2000,
    lateFineCents: 4500,
    gracePeriodDays: 0,
    intervalMonths: 3,
    currency: 'USD'
  };

  function addMonthsSafe(date, months) {
    var d = date instanceof Date ? date : new Date(date);
    var year = d.getUTCFullYear();
    var month = d.getUTCMonth() + months;
    var day = d.getUTCDate();
    year += Math.floor(month / 12);
    month = ((month % 12) + 12) % 12;
    var daysInTarget = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return new Date(Date.UTC(year, month, Math.min(day, daysInTarget)));
  }

  function formatUsd(cents) {
    return '$' + (cents / 100).toFixed(2);
  }

  function calculateSchedule(startDate, customPlan) {
    var cfg = Object.assign({}, PLAN, customPlan || {});
    var start = startDate ? new Date(startDate) : new Date();
    var trialEndsAt = addMonthsSafe(start, cfg.trialMonths);
    var fineStartsAt = new Date(trialEndsAt.getTime() + cfg.gracePeriodDays * 86400000);
    var secondChargeAt = addMonthsSafe(trialEndsAt, cfg.intervalMonths);

    return {
      trialStartsAt: start.toISOString(),
      trialEndsAt: trialEndsAt.toISOString(),
      fineAppliesAfter: fineStartsAt.toISOString(),
      firstChargeAt: trialEndsAt.toISOString(),
      secondChargeAt: secondChargeAt.toISOString(),
      dueToday: formatUsd(0),
      recurringAmount: formatUsd(cfg.recurringAmountCents),
      lateFineAmount: formatUsd(cfg.lateFineCents),
      totalIfOverdue: formatUsd(cfg.recurringAmountCents + cfg.lateFineCents)
    };
  }

  function calculateAmountDue(trialEndsAt, lastPaidAt, asOf, customPlan) {
    var cfg = Object.assign({}, PLAN, customPlan || {});
    if (cfg.isCreator) {
      return {
        status: 'creator_free',
        isCreator: true,
        isOverdue: false,
        baseAmountCents: 0,
        lateFineCents: 0,
        totalDueCents: 0,
        totalDueFormatted: formatUsd(0)
      };
    }

    var trialEnd = new Date(trialEndsAt);
    var now = asOf ? new Date(asOf) : new Date();
    var graceEnd = new Date(trialEnd.getTime() + cfg.gracePeriodDays * 86400000);

    if (lastPaidAt && new Date(lastPaidAt).getTime() >= trialEnd.getTime()) {
      return {
        status: 'paid',
        isOverdue: false,
        baseAmountCents: 0,
        lateFineCents: 0,
        totalDueCents: 0,
        totalDueFormatted: formatUsd(0)
      };
    }

    if (now.getTime() <= trialEnd.getTime()) {
      return {
        status: 'trialing',
        isOverdue: false,
        baseAmountCents: 0,
        lateFineCents: 0,
        totalDueCents: 0,
        totalDueFormatted: formatUsd(0)
      };
    }

    var applyFine = now.getTime() > graceEnd.getTime();
    var base = cfg.recurringAmountCents;
    var fine = applyFine ? cfg.lateFineCents : 0;
    var total = base + fine;

    return {
      status: applyFine ? 'overdue' : 'payment_due',
      isOverdue: applyFine,
      baseAmountCents: base,
      lateFineCents: fine,
      totalDueCents: total,
      totalDueFormatted: formatUsd(total)
    };
  }

  function buildUpiDeepLink(options) {
    var opts = options || {};
    var upiId = String(opts.upiId || '').trim();
    if (!upiId) return null;

    var params = new URLSearchParams();
    params.set('pa', upiId);
    params.set('pn', String(opts.payeeName || 'VoxelRealms').trim() || 'VoxelRealms');
    params.set('cu', 'INR');
    params.set('tn', String(opts.note || 'VoxelRealms Guest Pass'));

    if (opts.amountInr !== undefined && opts.amountInr !== null && String(opts.amountInr).trim() !== '') {
      var num = Number(opts.amountInr);
      if (Number.isFinite(num) && num > 0) {
        params.set('am', num.toFixed(2));
      }
    }

    return 'upi://pay?' + params.toString();
  }

  return {
    PLAN: PLAN,
    addMonthsSafe: addMonthsSafe,
    calculateSchedule: calculateSchedule,
    calculateAmountDue: calculateAmountDue,
    buildUpiDeepLink: buildUpiDeepLink
  };
});
