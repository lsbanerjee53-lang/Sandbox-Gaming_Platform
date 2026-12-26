/**
 * VoxelRealms — Special & Grand Creator Free-Entry Pass
 * Creator: Sourit Banerjee (Always Free · $0.00 Forever)
 *
 * Dedicated standalone module for the royal emerald-and-gold creator welcome
 * overlay, ambient voxel sparks, celebratory confetti burst, and replay pill.
 *
 * NOTE: This file is a visual welcome experience only. Real fee/fine exemptions
 * must always be enforced server-side (see app/Services/GuestPaymentGateway.php).
 */
(function () {
  if (window.__VR_GRAND_ENTRY_LOADED__) return;
  window.__VR_GRAND_ENTRY_LOADED__ = true;

  var GRAND_ENTRY_SESSION_KEY = 'voxelrealms_grand_entry_seen_v1';
  var CREATOR_PROFILE = {
    name: 'Sourit Banerjee',
    title: 'Creator · Realm Founder',
    passLabel: 'ALWAYS FREE · $0.00 FOREVER'
  };

  var grandEntryCloseTimer = null;

  function createEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function notify(msg) {
    if (window.VoxelRealms && typeof window.VoxelRealms.showToast === 'function') {
      window.VoxelRealms.showToast(msg);
    }
  }

  function injectGrandEntryStyles() {
    if (document.getElementById('vr-grand-entry-style')) return;
    var style = document.createElement('style');
    style.id = 'vr-grand-entry-style';
    style.textContent = [
      '@keyframes vr-ge-fade { from { opacity: 0; } to { opacity: 1; } }',
      '@keyframes vr-ge-rise { from { opacity: 0; transform: translateY(28px) scale(0.94); } to { opacity: 1; transform: translateY(0) scale(1); } }',
      '@keyframes vr-ge-shimmer { 0% { transform: translateX(-140%) skewX(-18deg); } 100% { transform: translateX(220%) skewX(-18deg); } }',
      '@keyframes vr-ge-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }',
      '@keyframes vr-ge-pulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(136,217,132,0.35), 0 0 40px rgba(234,179,8,0.28); } 50% { box-shadow: 0 0 0 12px rgba(136,217,132,0), 0 0 60px rgba(136,217,132,0.42); } }',
      '@keyframes vr-ge-spark { 0% { opacity: 0; transform: translateY(0) rotate(0deg) scale(0.6); } 20% { opacity: 1; } 100% { opacity: 0; transform: translateY(-130px) rotate(220deg) scale(1.1); } }',
      '@keyframes vr-ge-confetti { 0% { opacity: 1; transform: translate(-50%,-50%) scale(1) rotate(0deg); } 100% { opacity: 0; transform: translate(var(--vr-dx), var(--vr-dy)) scale(0.45) rotate(var(--vr-rot)); } }',
      '.vr-ge-backdrop { position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; padding: 16px; background: radial-gradient(circle at 50% 35%, rgba(46,125,50,0.42), rgba(11,15,10,0.92) 60%, rgba(5,8,5,0.97)); backdrop-filter: blur(8px); animation: vr-ge-fade 280ms ease-out; }',
      '.vr-ge-backdrop[hidden] { display: none !important; }',
      '.vr-ge-backdrop.vr-ge-closing { opacity: 0; transition: opacity 260ms ease-in; }',
      '.vr-ge-card { position: relative; width: 100%; max-width: 600px; overflow: hidden; border-radius: 10px; border: 2px solid #EAB308; border-bottom: 6px solid #B45309; background: linear-gradient(155deg, #162415 0%, #0E150D 55%, #1D1A0E 100%); box-shadow: 0 28px 80px rgba(0,0,0,0.75), 0 0 48px rgba(136,217,132,0.18); padding: 32px 28px 26px; text-align: center; animation: vr-ge-rise 420ms cubic-bezier(0.2,0.8,0.2,1); }',
      '.vr-ge-sheen { pointer-events: none; position: absolute; inset: 0; overflow: hidden; }',
      '.vr-ge-sheen::after { content: ""; position: absolute; top: 0; left: 0; width: 42%; height: 100%; background: linear-gradient(90deg, transparent, rgba(255,215,128,0.14), transparent); animation: vr-ge-shimmer 4.6s ease-in-out infinite; }',
      '.vr-ge-crest { width: 78px; height: 78px; margin: 0 auto 14px; display: flex; align-items: center; justify-content: center; border-radius: 12px; border: 3px solid #FEF08A; background: linear-gradient(135deg, #88D982 0%, #2E7D32 52%, #EAB308 100%); color: #0B0F0A; animation: vr-ge-float 3s ease-in-out infinite, vr-ge-pulse 2.6s ease-in-out infinite; }',
      '.vr-ge-crest .material-symbols-outlined { font-size: 42px; font-variation-settings: "FILL" 1; }',
      '.vr-ge-title { font-family: "Alatsi", sans-serif; font-size: clamp(26px, 5vw, 38px); line-height: 1.08; color: #F7FBF0; letter-spacing: 0.4px; margin: 6px 0 8px; }',
      '.vr-ge-sub { font-family: "Instrument Sans", sans-serif; font-size: 14px; color: #BFCABA; max-width: 460px; margin: 0 auto 18px; }',
      '.vr-ge-pill-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin-bottom: 18px; }',
      '.vr-ge-pill-gold { padding: 5px 12px; border-radius: 4px; border: 2px solid #FDE047; background: rgba(234,179,8,0.16); color: #FEF08A; font-family: "Source Code Pro", monospace; font-size: 12px; font-weight: 700; letter-spacing: 0.5px; }',
      '.vr-ge-pill-emerald { padding: 5px 12px; border-radius: 4px; border: 2px solid #88D982; background: rgba(136,217,132,0.14); color: #CBFFC2; font-family: "Source Code Pro", monospace; font-size: 12px; font-weight: 700; letter-spacing: 0.5px; }',
      '.vr-ge-perks { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin: 0 0 22px; text-align: left; }',
      '@media (max-width: 560px) { .vr-ge-perks { grid-template-columns: 1fr; } .vr-ge-card { padding: 24px 18px 20px; } }',
      '.vr-ge-perk { padding: 12px; border-radius: 6px; border: 1.5px solid #40493D; background: rgba(11,15,10,0.68); }',
      '.vr-ge-perk-title { display: block; font-family: "Instrument Sans", sans-serif; font-size: 13px; font-weight: 700; color: #88D982; margin-bottom: 3px; }',
      '.vr-ge-perk-desc { display: block; font-family: "Instrument Sans", sans-serif; font-size: 12px; color: #BFCABA; line-height: 1.35; }',
      '.vr-ge-actions { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; align-items: center; }',
      '.vr-ge-enter-btn { display: inline-flex; align-items: center; gap: 8px; padding: 12px 26px; border-radius: 6px; border: 2px solid #FEF08A; border-bottom: 4px solid #166534; background: linear-gradient(135deg, #88D982 0%, #4ADE80 55%, #EAB308 100%); color: #0B0F0A; font-family: "Instrument Sans", sans-serif; font-size: 15px; font-weight: 700; cursor: pointer; transition: transform 120ms ease, filter 120ms ease; }',
      '.vr-ge-enter-btn:hover { filter: brightness(1.08); transform: translateY(-1px); }',
      '.vr-ge-link { display: inline-flex; align-items: center; gap: 6px; padding: 11px 16px; border-radius: 6px; border: 2px solid #40493D; background: rgba(24,29,23,0.9); color: #E0E4DA; font-family: "Instrument Sans", sans-serif; font-size: 13px; font-weight: 600; text-decoration: none; }',
      '.vr-ge-link:hover { border-color: #88D982; color: #CBFFC2; }',
      '.vr-ge-note { margin-top: 14px; font-family: "Source Code Pro", monospace; font-size: 11px; color: #8A9485; }',
      '.vr-ge-spark { pointer-events: none; position: absolute; width: 9px; height: 9px; border-radius: 1px; animation: vr-ge-spark 3.2s ease-out infinite; }',
      '.vr-ge-confetti { pointer-events: none; position: fixed; left: 50%; top: 50%; width: 10px; height: 10px; z-index: 70; border-radius: 1px; animation: vr-ge-confetti 900ms cubic-bezier(0.15,0.85,0.3,1) forwards; }',
      '.vr-ge-trigger { position: fixed; bottom: 24px; left: 24px; z-index: 40; display: inline-flex; align-items: center; gap: 8px; padding: 9px 14px; border-radius: 6px; border: 2px solid #EAB308; border-bottom: 4px solid #92400E; background: linear-gradient(135deg, #182717, #221D0E); color: #FEF08A; font-family: "Instrument Sans", sans-serif; font-size: 13px; font-weight: 700; cursor: pointer; box-shadow: 0 8px 24px rgba(0,0,0,0.45); transition: transform 120ms ease, filter 120ms ease; }',
      '.vr-ge-trigger:hover { filter: brightness(1.12); transform: translateY(-2px); }',
      '.vr-ge-trigger .material-symbols-outlined { font-size: 18px; color: #88D982; font-variation-settings: "FILL" 1; }',
      '@media (max-width: 640px) { .vr-ge-trigger { bottom: 16px; left: 16px; padding: 8px 11px; font-size: 12px; } }',
      '@media (prefers-reduced-motion: reduce) { .vr-ge-backdrop, .vr-ge-card, .vr-ge-sheen::after, .vr-ge-crest, .vr-ge-spark, .vr-ge-confetti { animation: none !important; } }'
    ].join('\n');
    document.head.appendChild(style);
  }

  function spawnGrandConfetti() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var colors = ['#88D982', '#4ADE80', '#EAB308', '#FEF08A', '#CBFFC2', '#FFB77D'];
    for (var i = 0; i < 28; i++) {
      (function (idx) {
        var piece = createEl('span', 'vr-ge-confetti');
        var angle = (Math.PI * 2 * idx) / 28 + (Math.random() - 0.5) * 0.25;
        var dist = 120 + Math.random() * 200;
        piece.style.background = colors[idx % colors.length];
        piece.style.setProperty('--vr-dx', Math.round(Math.cos(angle) * dist) + 'px');
        piece.style.setProperty('--vr-dy', Math.round(Math.sin(angle) * dist - 40) + 'px');
        piece.style.setProperty('--vr-rot', Math.round((Math.random() - 0.5) * 720) + 'deg');
        document.body.appendChild(piece);
        setTimeout(function () {
          if (piece.parentNode) piece.parentNode.removeChild(piece);
        }, 950);
      })(i);
    }
  }

  function ensureCreatorGrandEntry() {
    var existing = document.getElementById('vr-grand-entry-root');
    if (existing) return existing;

    injectGrandEntryStyles();

    var root = createEl('div', 'vr-ge-backdrop');
    root.id = 'vr-grand-entry-root';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'vr-ge-title');

    var card = createEl('div', 'vr-ge-card');
    card.appendChild(createEl('div', 'vr-ge-sheen'));

    var sparkColors = ['#88D982', '#FDE047', '#CBFFC2', '#FFB77D'];
    for (var s = 0; s < 10; s++) {
      var spark = createEl('span', 'vr-ge-spark');
      spark.style.left = (8 + s * 9) + '%';
      spark.style.bottom = (10 + (s % 4) * 14) + '%';
      spark.style.background = sparkColors[s % sparkColors.length];
      spark.style.animationDelay = (s * 0.31) + 's';
      card.appendChild(spark);
    }

    var crest = createEl('div', 'vr-ge-crest');
    var crown = createEl('span', 'material-symbols-outlined', 'workspace_premium');
    crown.setAttribute('aria-hidden', 'true');
    crest.appendChild(crown);
    card.appendChild(crest);

    var pillRow = createEl('div', 'vr-ge-pill-row');
    pillRow.appendChild(createEl('span', 'vr-ge-pill-gold', 'CREATOR ROYAL PASS'));
    pillRow.appendChild(createEl('span', 'vr-ge-pill-emerald', CREATOR_PROFILE.passLabel));
    card.appendChild(pillRow);

    var title = createEl('h2', 'vr-ge-title', 'Welcome, ' + CREATOR_PROFILE.name);
    title.id = 'vr-ge-title';
    card.appendChild(title);

    card.appendChild(createEl(
      'p',
      'vr-ge-sub',
      CREATOR_PROFILE.title + ' — Enjoy special grand free entry to every VoxelRealms world, studio, and command hub with zero fees forever.'
    ));

    var perks = createEl('div', 'vr-ge-perks');
    var perkData = [
      { title: 'Grand Free Entry', desc: 'All realms & creative studios open at $0.00 forever.' },
      { title: 'No Quarterly Fee', desc: 'Exempt from the $20.00 / 3-month guest billing cycle.' },
      { title: 'No Late Fines', desc: 'Exempt from the $45.00 overdue payment fine.' }
    ];
    perkData.forEach(function (item) {
      var box = createEl('div', 'vr-ge-perk');
      box.appendChild(createEl('span', 'vr-ge-perk-title', item.title));
      box.appendChild(createEl('span', 'vr-ge-perk-desc', item.desc));
      perks.appendChild(box);
    });
    card.appendChild(perks);

    var actions = createEl('div', 'vr-ge-actions');
    var enterBtn = createEl('button', 'vr-ge-enter-btn');
    enterBtn.type = 'button';
    enterBtn.id = 'vr-ge-enter-btn';
    var enterIcon = createEl('span', 'material-symbols-outlined', 'auto_awesome');
    enterIcon.setAttribute('aria-hidden', 'true');
    enterBtn.appendChild(enterIcon);
    enterBtn.appendChild(createEl('span', '', 'Enter Realm — Free Forever'));
    enterBtn.addEventListener('click', function () {
      spawnGrandConfetti();
      closeCreatorGrandEntry();
      notify('Welcome, ' + CREATOR_PROFILE.name + '! Creator Free-Forever Entry active.');
    });

    var guestLink = createEl('a', 'vr-ge-link');
    guestLink.href = 'guest-payment';
    var payIcon = createEl('span', 'material-symbols-outlined', 'badge');
    payIcon.style.fontSize = '17px';
    payIcon.setAttribute('aria-hidden', 'true');
    guestLink.appendChild(payIcon);
    guestLink.appendChild(createEl('span', '', 'Guest Pass & Billing'));

    actions.appendChild(enterBtn);
    actions.appendChild(guestLink);
    card.appendChild(actions);

    card.appendChild(createEl(
      'p',
      'vr-ge-note',
      'Guests: 8-month free trial, then $20.00 / 3 mo ($45.00 late fine if unpaid).'
    ));

    root.appendChild(card);
    root.addEventListener('click', function (e) {
      if (e.target === root) closeCreatorGrandEntry();
    });
    document.body.appendChild(root);
    return root;
  }

  function openCreatorGrandEntry() {
    if (grandEntryCloseTimer) {
      clearTimeout(grandEntryCloseTimer);
      grandEntryCloseTimer = null;
    }
    var root = ensureCreatorGrandEntry();
    root.classList.remove('vr-ge-closing');
    root.hidden = false;
    try {
      sessionStorage.setItem(GRAND_ENTRY_SESSION_KEY, '1');
    } catch (e) {}
    var btn = document.getElementById('vr-ge-enter-btn');
    if (btn) btn.focus();
  }

  function closeCreatorGrandEntry() {
    var root = document.getElementById('vr-grand-entry-root');
    if (!root || root.hidden) return;
    if (grandEntryCloseTimer) clearTimeout(grandEntryCloseTimer);
    root.classList.add('vr-ge-closing');
    grandEntryCloseTimer = setTimeout(function () {
      grandEntryCloseTimer = null;
      root.hidden = true;
      root.classList.remove('vr-ge-closing');
    }, 240);
  }

  function mountCreatorEntryTrigger() {
    injectGrandEntryStyles();
    if (document.getElementById('vr-ge-trigger-btn')) return;
    var trigger = createEl('button', 'vr-ge-trigger');
    trigger.id = 'vr-ge-trigger-btn';
    trigger.type = 'button';
    trigger.setAttribute('aria-label', 'Open Creator Grand Free Entry');
    var icon = createEl('span', 'material-symbols-outlined', 'workspace_premium');
    icon.setAttribute('aria-hidden', 'true');
    trigger.appendChild(icon);
    trigger.appendChild(createEl('span', '', 'Creator Pass · Free'));
    trigger.addEventListener('click', openCreatorGrandEntry);
    document.body.appendChild(trigger);
  }

  function init() {
    mountCreatorEntryTrigger();
    var path = (window.location.pathname || '').replace(/\/+$/, '');
    var isHome = path === '' || path === '/' || /\/index(\.html)?$/i.test(path);
    if (!isHome) return;
    var alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(GRAND_ENTRY_SESSION_KEY) === '1';
    } catch (e) {}
    if (!alreadySeen) {
      openCreatorGrandEntry();
    }
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeCreatorGrandEntry();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.VoxelCreatorEntry = {
    open: openCreatorGrandEntry,
    close: closeCreatorGrandEntry,
    profile: CREATOR_PROFILE
  };

  if (window.VoxelRealms) {
    window.VoxelRealms.openCreatorGrandEntry = openCreatorGrandEntry;
    window.VoxelRealms.closeCreatorGrandEntry = closeCreatorGrandEntry;
    window.VoxelRealms.creatorProfile = CREATOR_PROFILE;
  }
})();
