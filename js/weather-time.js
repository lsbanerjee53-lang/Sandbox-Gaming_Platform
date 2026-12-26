(function () {
  var STORAGE_KEY = 'voxelrealms_state_v1';

  var WEATHER_PRESETS = {
    clear: {
      label: 'Clear Sky',
      icon: 'wb_sunny',
      temp: ' Accordingly weather'
      wind: '8 km/h NE',
      humidity: '100',
      visibility: '16 chunks',
      minecraft: 'Day 142 · 06:26 AM'
    },
    rain: {
      label: 'Light Rain',
      icon: 'rainy',
      temp: '9°C',
      wind: '18 km/h W',
      humidity: '84%',
      visibility: '10 chunks',
      minecraft: 'Day 142 · 02:15 PM'
    },
    storm: {
      label: 'Thunderstorm',
      icon: 'thunderstorm',
      temp: '7°C',
      wind: '34 km/h NW',
      humidity: '93%',
      visibility: '6 chunks',
      minecraft: 'Day 250 · 09:40 PM'
    },
    snow: {
      label: 'Snowfall',
      icon: 'weather_snowy',
      temp: '-2°C',
      wind: '12 km/h N',
      humidity: '78%',
      visibility: '8 chunks',
      minecraft: 'Day 250 · 11:05 PM'
    }
  };

  function readState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function writeState(patch) {
    var next = Object.assign(readState(), patch || {});
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (e) { }
    return next;
  }

  function updateClocks() {
    var now = new Date();
    var localTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    var localDate = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    var tzName = 'Local';
    try {
      tzName = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local';
    } catch (e) { }

    document.querySelectorAll('[data-live-clock]').forEach(function (el) {
      el.textContent = localTime;
    });
    document.querySelectorAll('[data-live-date]').forEach(function (el) {
      el.textContent = localDate + ' · ' + tzName;
    });

    document.querySelectorAll('[data-tz-clock]').forEach(function (el) {
      var tz = el.getAttribute('data-tz-clock');
      var prefix = el.getAttribute('data-tz-prefix') || '';
      try {
        var formatted = now.toLocaleTimeString([], { timeZone: tz, hour: '2-digit', minute: '2-digit' });
        el.textContent = prefix + formatted;
      } catch (e) {
        el.textContent = prefix + localTime;
      }
    });
  }

  function applyWeatherPreset(key, silent) {
    var preset = WEATHER_PRESETS[key] || WEATHER_PRESETS.clear;
    writeState({ clusterWeather: key });

    document.querySelectorAll('[data-weather-label]').forEach(function (el) {
      el.textContent = preset.label + ' · ' + preset.temp;
    });
    document.querySelectorAll('[data-weather-icon]').forEach(function (el) {
      el.textContent = preset.icon;
    });
    document.querySelectorAll('[data-weather-detail]').forEach(function (el) {
      el.textContent = preset.minecraft + ' · Wind ' + preset.wind;
    });
    document.querySelectorAll('[data-weather-humidity]').forEach(function (el) {
      el.textContent = preset.humidity;
    });
    document.querySelectorAll('[data-weather-visibility]').forEach(function (el) {
      el.textContent = preset.visibility;
    });
    document.querySelectorAll('[data-weather-wind]').forEach(function (el) {
      el.textContent = preset.wind;
    });
    document.querySelectorAll('[data-weather-btn]').forEach(function (btn) {
      var isActive = btn.getAttribute('data-weather-btn') === key;
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      btn.className = isActive
        ? 'px-gutter-sm py-gutter-xs bg-dark-primary text-dark-on-primary border-2 border-dark-on-surface rounded-sm font-label text-label-md'
        : 'px-gutter-sm py-gutter-xs bg-dark-surface-container-low text-dark-on-surface border-2 border-dark-outline-variant rounded-sm font-label text-label-md hover:border-dark-primary';
    });

    if (!silent && window.VoxelRealms && window.VoxelRealms.showToast) {
      window.VoxelRealms.showToast('Synced cluster weather to ' + preset.label + ' (' + preset.temp + ')');
    }
  }

  function initTimeAndWeather() {
    updateClocks();
    setInterval(updateClocks, 1000);

    var savedWeather = readState().clusterWeather || 'clear';
    if (document.querySelector('[data-weather-label]') || document.querySelector('[data-weather-btn]')) {
      applyWeatherPreset(savedWeather, true);
    }

    document.querySelectorAll('[data-weather-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyWeatherPreset(btn.getAttribute('data-weather-btn'), false);
      });
    });
  }

  initTimeAndWeather();

  window.VoxelWeatherTime = {
    WEATHER_PRESETS: WEATHER_PRESETS,
    updateClocks: updateClocks,
    applyWeatherPreset: applyWeatherPreset
  };
})();
