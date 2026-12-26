(function () {
  var STORAGE_KEY = 'voxelrealms_state_v1';
  var DEFAULT_STATE = {
    pendingGuests: 3,
    approvedGuests: 3,
    activeMods: 5,
    activeShader: 'Complementary Unbound',
    activeRig: 'Classic (4px Arms)',
    activePack: 'Faithful 32x Voxel',
    activeLoadout: 'Emerald Explorer',
    claimedPlots: []
  };

  function getState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return Object.assign({}, DEFAULT_STATE);
      return Object.assign({}, DEFAULT_STATE, JSON.parse(raw));
    } catch (e) {
      return Object.assign({}, DEFAULT_STATE);
    }
  }

  function saveState(patch) {
    var next = Object.assign(getState(), patch || {});
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (e) {}
    return next;
  }

  var toastTimer = null;
  function showToast(msg) {
    var toast = document.getElementById('action-toast');
    var toastText = document.getElementById('action-toast-text');
    if (!toast || !toastText || !msg) return;
    toastText.textContent = msg;
    toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.hidden = true;
    }, 2600);
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(successMsg || ('Copied ' + text));
      }).catch(function () {
        showToast(successMsg || ('Copied ' + text));
      });
    } else {
      showToast(successMsg || ('Copied ' + text));
    }
  }

  // Mobile sidebar toggle
  var toggle = document.getElementById('mobile-menu-toggle');
  var sidebar = document.getElementById('sidebar-nav');
  if (toggle && sidebar) {
    toggle.addEventListener('click', function () {
      var isHidden = sidebar.classList.contains('hidden');
      if (isHidden) {
        sidebar.classList.remove('hidden');
        sidebar.classList.add('flex');
        toggle.setAttribute('aria-expanded', 'true');
      } else {
        sidebar.classList.add('hidden');
        sidebar.classList.remove('flex');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Sync shared guest badge if present in nav
  var state = getState();
  document.querySelectorAll('[data-sync-pending-guests]').forEach(function (el) {
    el.textContent = String(state.pendingGuests);
  });

  // Modals: Crafting & Enchanting, Biomes & World Seeds, World Launcher
  var CRAFTING_ITEMS = [
    { name: 'Netherite Ingot', category: 'Smithing', recipe: '4x Netherite Scrap + 4x Gold Ingot (Shapeless)', note: 'Required for Netherite Armor & Tool upgrades' },
    { name: 'Trial Key Crafter', category: 'Dungeon', recipe: 'Copper Ingot + Breeze Rod + Redstone Dust', note: 'Opens Trial Vaults in Trial Chambers Vault' },
    { name: 'Sakura Paper Lantern', category: 'Decoration', recipe: '8x Cherry Planks + 1x Glowstone / Torch', note: 'Warm ambient light for Cherry Blossom Kingdom plots' },
    { name: 'Beacon Pyramid Core', category: 'Utility', recipe: '5x Glass + 3x Obsidian + 1x Nether Star', note: 'Grants Haste II & Speed II across 50-block radius' },
    { name: 'Potion of Swiftness II', category: 'Brewing', recipe: 'Nether Wart + Sugar + Glowstone Dust', note: '+40% movement speed for Sky Citadel elytra runs' },
    { name: 'Mending I + Unbreaking III', category: 'Enchanting', recipe: 'Anvil Combine (24 Levels + Lapis Lazuli)', note: 'Repairs Netherite gear automatically via XP orbs' }
  ];

  var BIOME_SEEDS = [
    { realm: 'Emerald Valley SMP', seed: '-4829104', biome: 'Cherry Grove / Plains', coords: 'X: 120, Y: 72, Z: -340', status: 'Overworld · 14/32 online' },
    { realm: 'Cherry Blossom Kingdom', seed: '88412093', biome: 'Cherry Blossom Ridge', coords: 'X: -210, Y: 74, Z: 340', status: 'Overworld · 9/24 online' },
    { realm: 'Trial Chambers Vault', seed: '10492817', biome: 'Deep Dark / Tuff Vault', coords: 'X: -240, Y: -28, Z: 912', status: 'Underground · 6/12 online' },
    { realm: 'Nether Bastion Outpost', seed: '-9931044', biome: 'Basalt Deltas / Treasure', coords: 'X: 412, Y: 58, Z: -180', status: 'Nether · 8/16 online' },
    { realm: 'Sky Citadel Isles', seed: '7740129', biome: 'Floating Aether Isles', coords: 'X: 0, Y: 148, Z: 0', status: 'Skyblock · 13/24 online' }
  ];

  var WORLD_DETAILS = {
    'Emerald Valley SMP': {
      mode: 'Survival · Hard',
      players: '14 / 32',
      seed: '-4829104',
      ip: 'emerald.voxelrealms.gg:25565',
      coords: 'X: 120, Y: 72, Z: -340',
      desc: 'Season 4 survival hub featuring the Cherry Blossom Ridge, automated iron foundry, and central Nether rail hub.',
      liveUrl: 'cherry-blossom-live'
    },
    'Redstone Forge Arena': {
      mode: 'Creative · Flat',
      players: '11 / 20',
      seed: '4401920',
      ip: 'forge.voxelrealms.gg:25565',
      coords: 'X: 0, Y: 64, Z: 0',
      desc: 'Creative testing ground for piston doors, automated farms, and command block builds.',
      liveUrl: 'gaming-area'
    },
    'Sky Citadel Isles': {
      mode: 'Skyblock · Co-op',
      players: '13 / 24',
      seed: '7740129',
      ip: 'sky.voxelrealms.gg:25565',
      coords: 'X: 0, Y: 148, Z: 0',
      desc: 'Co-op skyblock progression with custom villager trades, boss raids, and elytra courses.',
      liveUrl: 'gaming-area'
    },
    'Cherry Blossom Kingdom': {
      mode: 'Survival · Peaceful',
      players: '9 / 24',
      seed: '88412093',
      ip: 'sakura.voxelrealms.gg:25565',
      coords: 'X: -210, Y: 74, Z: 340',
      desc: 'Peaceful town-building realm with protected plots, villager markets, and seasonal festivals.',
      liveUrl: 'cherry-blossom-live'
    },
    'Trial Chambers Vault': {
      mode: 'Hardcore · Dungeon',
      players: '6 / 12',
      seed: '10492817',
      ip: 'vault.voxelrealms.gg:25565',
      coords: 'X: -240, Y: -28, Z: 912',
      desc: 'High-stakes dungeon runs for Heavy Cores, Breeze rods, and Warden stealth challenges.',
      liveUrl: 'gaming-area'
    },
    'Nether Bastion Outpost': {
      mode: 'Nether · Faction PvP',
      players: '8 / 16',
      seed: '-9931044',
      ip: 'nether.voxelrealms.gg:25565',
      coords: 'X: 412, Y: 58, Z: -180',
      desc: 'Faction PvP fortress in the Basalt Deltas with Piglin bartering halls and ancient debris mines.',
      liveUrl: 'gaming-area'
    }
  };

  function createEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function clearEl(el) {
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  function ensureModalRoot() {
    var root = document.getElementById('vr-modal-root');
    if (root) return root;
    root = createEl('div', 'fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-dark-scrim/80');
    root.id = 'vr-modal-root';
    root.hidden = true;

    var dialog = createEl('div', 'w-full max-w-2xl bg-dark-surface-container-lowest border-2 border-dark-outline-variant border-b-4 rounded overflow-hidden');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'vr-modal-title');

    var header = createEl('header', 'flex items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md bg-dark-surface-container-low border-b-2 border-dark-outline-variant');
    var titleWrap = createEl('div', 'flex items-center gap-gutter-sm');

    var icon = createEl('span', 'material-symbols-outlined text-title-lg text-dark-primary', 'deployed_code');
    icon.id = 'vr-modal-icon';
    icon.setAttribute('aria-hidden', 'true');

    var title = createEl('h2', 'font-headline text-headline-sm text-dark-on-surface', 'Modal');
    title.id = 'vr-modal-title';

    titleWrap.appendChild(icon);
    titleWrap.appendChild(title);

    var closeBtn = createEl('button', 'inline-flex items-center justify-center w-9 h-9 bg-dark-surface-container-lowest text-dark-on-surface border-2 border-dark-outline-variant rounded-sm hover:border-dark-primary');
    closeBtn.id = 'vr-modal-close';
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close modal');

    var closeIcon = createEl('span', 'material-symbols-outlined text-title-md', 'close');
    closeIcon.setAttribute('aria-hidden', 'true');
    closeBtn.appendChild(closeIcon);

    header.appendChild(titleWrap);
    header.appendChild(closeBtn);

    var body = createEl('div', 'p-gutter-lg max-h-[75vh] overflow-y-auto');
    body.id = 'vr-modal-body';

    dialog.appendChild(header);
    dialog.appendChild(body);
    root.appendChild(dialog);
    document.body.appendChild(root);

    root.addEventListener('click', function (e) {
      if (e.target === root) closeModal();
    });
    closeBtn.addEventListener('click', closeModal);
    return root;
  }

  function closeModal() {
    var root = document.getElementById('vr-modal-root');
    if (root) root.hidden = true;
  }

  function openCraftingModal() {
    var root = ensureModalRoot();
    document.getElementById('vr-modal-icon').textContent = 'construction';
    document.getElementById('vr-modal-title').textContent = 'Crafting & Enchanting Suite';
    var body = document.getElementById('vr-modal-body');
    clearEl(body);

    var container = createEl('div', 'flex flex-col gap-gutter-md');
    container.appendChild(createEl('p', 'font-body text-body-md text-dark-on-surface-variant', 'Quick-reference recipes, smithing templates, and anvil enchant costs synced with VoxelRealms 1.21.4.'));

    var grid = createEl('div', 'grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm');
    CRAFTING_ITEMS.forEach(function (item) {
      var card = createEl('div', 'p-gutter-md bg-dark-surface-container-low border-2 border-dark-outline-variant rounded flex flex-col gap-gutter-xs');
      var top = createEl('div', 'flex items-center justify-between gap-gutter-sm');
      top.appendChild(createEl('span', 'font-title text-title-md text-dark-on-surface', item.name));
      top.appendChild(createEl('span', 'px-gutter-xs py-0.5 bg-dark-primary/10 text-dark-primary border border-dark-primary rounded-sm font-label text-label-sm', item.category));
      card.appendChild(top);
      card.appendChild(createEl('p', 'font-mono text-mono-sm text-dark-secondary', item.recipe));
      card.appendChild(createEl('p', 'font-body text-body-sm text-dark-on-surface-variant', item.note));
      grid.appendChild(card);
    });
    container.appendChild(grid);
    body.appendChild(container);
    root.hidden = false;
  }

  function openBiomesModal() {
    var root = ensureModalRoot();
    document.getElementById('vr-modal-icon').textContent = 'terrain';
    document.getElementById('vr-modal-title').textContent = 'Biomes & World Seed Explorer';
    var body = document.getElementById('vr-modal-body');
    clearEl(body);

    var container = createEl('div', 'flex flex-col gap-gutter-md');
    container.appendChild(createEl('p', 'font-body text-body-md text-dark-on-surface-variant', 'Inspect active Overworld, Nether, and Skyblock waypoints across the VoxelRealms cluster.'));

    var list = createEl('div', 'flex flex-col gap-gutter-sm');
    BIOME_SEEDS.forEach(function (b) {
      var row = createEl('div', 'p-gutter-md bg-dark-surface-container-low border-2 border-dark-outline-variant rounded flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm');
      var info = createEl('div');
      var top = createEl('div', 'flex flex-wrap items-center gap-gutter-xs');
      top.appendChild(createEl('span', 'font-title text-title-md text-dark-on-surface', b.realm));
      top.appendChild(createEl('span', 'px-gutter-xs py-0.5 bg-dark-surface-variant text-dark-on-surface rounded-sm font-mono text-mono-sm', 'Seed: ' + b.seed));
      info.appendChild(top);
      info.appendChild(createEl('p', 'font-body text-body-sm text-dark-on-surface-variant mt-gutter-xs', b.biome + ' · ' + b.status));
      info.appendChild(createEl('p', 'font-mono text-mono-sm text-dark-primary mt-gutter-xs', b.coords));

      var copyBtn = createEl('button', 'px-gutter-sm py-gutter-xs bg-dark-surface-container-lowest text-dark-on-surface border-2 border-dark-outline-variant rounded-sm font-label text-label-md hover:border-dark-primary shrink-0', 'Copy Coords');
      copyBtn.type = 'button';
      copyBtn.addEventListener('click', function () {
        copyText(b.coords, 'Copied coordinates ' + b.coords);
      });

      row.appendChild(info);
      row.appendChild(copyBtn);
      list.appendChild(row);
    });
    container.appendChild(list);
    body.appendChild(container);
    root.hidden = false;
  }

  function addMetaField(parent, label, value, valueClass) {
    var box = createEl('div');
    box.appendChild(createEl('span', 'font-label text-label-sm text-dark-on-surface-variant block', label));
    box.appendChild(createEl('span', valueClass, value));
    parent.appendChild(box);
  }

  function openWorldLaunchModal(worldName) {
    var info = WORLD_DETAILS[worldName] || WORLD_DETAILS['Emerald Valley SMP'];
    var root = ensureModalRoot();
    document.getElementById('vr-modal-icon').textContent = 'sports_esports';
    document.getElementById('vr-modal-title').textContent = 'Connect to ' + worldName;
    var body = document.getElementById('vr-modal-body');
    clearEl(body);
    var st = getState();

    var container = createEl('div', 'flex flex-col gap-gutter-md');
    var badges = createEl('div', 'flex flex-wrap items-center gap-gutter-xs');
    badges.appendChild(createEl('span', 'px-gutter-sm py-gutter-xs bg-dark-primary/10 text-dark-primary border border-dark-primary rounded-sm font-label text-label-md', '20.0 TPS · Online'));
    badges.appendChild(createEl('span', 'px-gutter-sm py-gutter-xs bg-dark-surface-variant text-dark-on-surface rounded-sm font-label text-label-md', info.mode));
    badges.appendChild(createEl('span', 'px-gutter-sm py-gutter-xs bg-dark-secondary/15 text-dark-secondary border border-dark-secondary rounded-sm font-mono text-mono-sm', info.players + ' players'));
    container.appendChild(badges);

    container.appendChild(createEl('p', 'font-body text-body-md text-dark-on-surface-variant', info.desc));

    var metaGrid = createEl('div', 'grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm p-gutter-md bg-dark-surface-container-low border-2 border-dark-outline-variant rounded');
    addMetaField(metaGrid, 'SERVER ADDRESS', info.ip, 'font-mono text-mono-md text-dark-primary');
    addMetaField(metaGrid, 'SPAWN & SEED', info.coords + ' · ' + info.seed, 'font-mono text-mono-sm text-dark-on-surface');
    addMetaField(metaGrid, 'ACTIVE SHADER', st.activeShader, 'font-mono text-mono-sm text-dark-on-surface');
    addMetaField(metaGrid, 'ACTIVE LOADOUT', st.activeLoadout, 'font-mono text-mono-sm text-dark-on-surface');
    container.appendChild(metaGrid);

    var actions = createEl('div', 'flex flex-wrap items-center justify-end gap-gutter-sm pt-gutter-sm border-t-2 border-dark-outline-variant');
    var copyIpBtn = createEl('button', 'px-gutter-md py-gutter-sm bg-dark-surface-container-low text-dark-on-surface border-2 border-dark-outline-variant rounded font-label text-label-md hover:border-dark-primary', 'Copy Server IP');
    copyIpBtn.type = 'button';
    copyIpBtn.id = 'vr-copy-ip-btn';
    copyIpBtn.addEventListener('click', function () {
      copyText(info.ip, 'Copied server IP: ' + info.ip);
    });

    var playLink = createEl('a', 'inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm bg-dark-primary text-dark-on-primary border-2 border-dark-on-surface border-b-4 rounded font-label text-label-lg hover:bg-dark-primary-container');
    playLink.href = info.liveUrl;
    var playIcon = createEl('span', 'material-symbols-outlined text-title-md', 'play_arrow');
    playIcon.setAttribute('aria-hidden', 'true');
    playLink.appendChild(playIcon);
    playLink.appendChild(createEl('span', '', 'Enter Live Play'));

    actions.appendChild(copyIpBtn);
    actions.appendChild(playLink);
    container.appendChild(actions);

    body.appendChild(container);
    root.hidden = false;
  }

  // Bind modal triggers
  document.querySelectorAll('[data-open-crafting]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      openCraftingModal();
    });
  });

  document.querySelectorAll('[data-open-biomes]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      openBiomesModal();
    });
  });

  document.querySelectorAll('[data-launch-world]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      openWorldLaunchModal(el.getAttribute('data-launch-world'));
    });
  });

  document.querySelectorAll('[data-copy-text]').forEach(function (el) {
    el.addEventListener('click', function () {
      copyText(el.getAttribute('data-copy-text'), el.getAttribute('data-copy-msg'));
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeModal();
      closeCreatorGrandEntry();
    }
  });

  // ---------------------------------------------------------------------------
  // Special & Grand Creator Free-Entry Experience
  // NOTE: This is a visual welcome experience only. Real fee/fine exemptions
  // must always be enforced server-side (see app/Services/GuestPaymentGateway.php).
  // ---------------------------------------------------------------------------
  var GRAND_ENTRY_SESSION_KEY = 'voxelrealms_grand_entry_seen_v1';
  var CREATOR_PROFILE = {
    name: 'Sourit Banerjee',
    title: 'Creator · Realm Founder',
    passLabel: 'ALWAYS FREE · $0.00 FOREVER'
  };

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

    // Ambient floating emerald & gold voxel sparks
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
      showToast('Welcome, ' + CREATOR_PROFILE.name + '! Creator Free-Forever Entry active.');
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

  var grandEntryCloseTimer = null;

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
    trigger.addEventListener('click', function () {
      openCreatorGrandEntry();
    });
    document.body.appendChild(trigger);
  }

  function initCreatorGrandEntry() {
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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCreatorGrandEntry);
  } else {
    initCreatorGrandEntry();
  }

  window.VoxelRealms = {
    getState: getState,
    saveState: saveState,
    showToast: showToast,
    copyText: copyText,
    openCraftingModal: openCraftingModal,
    openBiomesModal: openBiomesModal,
    openWorldLaunchModal: openWorldLaunchModal,
    openCreatorGrandEntry: openCreatorGrandEntry,
    closeCreatorGrandEntry: closeCreatorGrandEntry,
    creatorProfile: CREATOR_PROFILE,
    refreshClocks: function () {
      if (window.VoxelWeatherTime && window.VoxelWeatherTime.updateClocks) {
        window.VoxelWeatherTime.updateClocks();
      }
    }
  };
})();
