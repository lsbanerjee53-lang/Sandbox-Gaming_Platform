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
      if (window.VoxelCreatorEntry && typeof window.VoxelCreatorEntry.close === 'function') {
        window.VoxelCreatorEntry.close();
      }
    }
  });

  window.VoxelRealms = {
    getState: getState,
    saveState: saveState,
    showToast: showToast,
    copyText: copyText,
    openCraftingModal: openCraftingModal,
    openBiomesModal: openBiomesModal,
    openWorldLaunchModal: openWorldLaunchModal,
    openCreatorGrandEntry: function () {
      if (window.VoxelCreatorEntry && typeof window.VoxelCreatorEntry.open === 'function') {
        window.VoxelCreatorEntry.open();
      }
    },
    closeCreatorGrandEntry: function () {
      if (window.VoxelCreatorEntry && typeof window.VoxelCreatorEntry.close === 'function') {
        window.VoxelCreatorEntry.close();
      }
    },
    refreshClocks: function () {
      if (window.VoxelWeatherTime && window.VoxelWeatherTime.updateClocks) {
        window.VoxelWeatherTime.updateClocks();
      }
    }
  };

  // Load dedicated creator grand free-entry file if the page didn't already include it
  function loadCreatorGrandEntry() {
    if (!window.__VR_GRAND_ENTRY_LOADED__ && !document.querySelector('script[src*="creator-grand-entry.js"]')) {
      var entryScript = document.createElement('script');
      entryScript.src = 'js/creator-grand-entry.js';
      entryScript.async = true;
      document.body.appendChild(entryScript);
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadCreatorGrandEntry);
  } else {
    loadCreatorGrandEntry();
  }
})();
