/* Haikyu!! Fly High — Contest Bot Configurator v6.3.3 (Main Application Logic) */
(function () {
  'use strict';

  const STORAGE_SAVED_KEY = 'hfh_bot_saved_configs_v1';
  const STORAGE_LANG_KEY = 'hfh_bot_ui_lang_v1';
  const STORAGE_DRAFT_KEY = 'hfh_bot_draft_v1';
  const STORAGE_THEME_KEY = 'hfh_bot_theme_v1';
  const STORAGE_BRIDGE_URL_KEY = 'hfh_bot_bridge_url_v1';

  const I18N = window.HFH_I18N || { fr: {}, en: {} };

  const SCRIPT_DEFAULTS = {
    ADB_FOLDER: 'C:\\LDPlayer\\LDPlayer14',
    WINDOW_TITLE: 'LDPlayer',
    ADB_SERIAL: 'emulator-5554',
    LANG: 'en',
    SHOW_TIMESTAMPS: true,

    GAME_MODE: 'cc',
    CONCEDE_FIRST_POINT: false,
    TANAKA_ON_SECOND_POINT: false,
    TANAKA_TAKES_RALLY: 2,
    TANAKA_ON_CUE: true,
    SKIP_ON_SERVICE_ERROR: true,
    AFTER_TANAKA_SPIKE: 0.5,

    FUTAKUCHI: false,
    FUTAKUCHI_TURN: 1,
    FUTAKUCHI_BLOCK: false,
    FUTAKUCHI_ATTACKS: 1,
    FUTAKUCHI_TURN_2: 2,
    FUTAKUCHI_BAD_SERVE: false,
    FUTAKUCHI_BAD_SERVE_DELAY: 0.24,

    CHECK_UKAI: true,
    UKAI_MISSING: 'reset',
    AONE: false,
    AONE_TURN: 2,
    KOGANE: true,
    KOGANE_TURN: 2,
    KOGANE_UNLOCKS_SUB: 0,

    SPIKER_SLOT: 1,
    TANAKA_SLOT: 4,
    BLOCKER_SLOT: 3,
    FUTAKUCHI_SLOT: 6,
    AONE_SLOT: 5,

    SUBS_1: [[4, 6], [6, 4]],
    SUBS_1_TURN: 1,
    SUBS_2: [[5, 4]],
    SUBS_2_TURN: 2,
    SUBS_3: [[3, 6]],
    SUBS_3_TURN: 3,
    SUBS_4: [],
    SUBS_4_TURN: 4,

    ENABLE_ISSUE_RESET: true,
    ISSUE_LIMIT: 8,
    NO_ABANDON_SCORE_CONTRE: 10,
    ENABLE_NO_KORAI_RESET: false,
    NO_KORAI_LIMIT: 3,
    NO_ABANDON_SCORE_KORAI: 10,
    OPPONENT_POINTS_LIMIT: 2,
    NO_ABANDON_SCORE_CONCEDE: 10,
    RELAUNCH_EVERY_N_RESETS: 10,

    CLICK_MORAL_BOOST: true,
    COUNT_DEAD_RALLY_ONCE: true,

    AFTER_POINT_DELAY: 2.7,
    PLAY_STEP: 0.02,
    FREEZE_TIMEOUT: 45,
    BLOCK_FREEZE_TIMEOUT: 20,
    NO_MATCH_LIMIT: 300,
    STALL_TIMEOUT: 360,
    CONTEST_CLOSED_HOUR: 8,
    RESTART_ON_FREEZE: true,
    RESTART_ON_STUCK_LOADING: true,
    RESTART_ON_MATCH_ERROR: true,
    NARROW_SPIKE_SEARCH: true,

    MANUAL_KUROO_BLOCK: false,
    MANUAL_KUROO_BLOCK_TURN: 0,
    KUROO_BLOCK_AUTO_DELAY: 0.25,
    KUROO_BLOCK_GUARD: 5.5,
    KUROO_POPUP_PER_TURN: 2,
    CONF_NORMAL_POPUP: 0.62,
    USE_DXCAM: true,

    UKAI_FAST_CHECK: true,
    ENABLE_HUD_SCORE: true,
    SERVE_CAMERA_QUICK: true,
    PLAYER_NAME: '',
    WEBHOOK_CLUB_ENABLED: false,
    WEBHOOK_PERSONAL_ENABLED: false,
    DISCORD_WEBHOOK_URL: '',
    WEBHOOK_LANG: 'fr',
    WEBHOOK_MIN_SCORE: 300000000,
    WEBHOOK_ON_RECORD: true,
    WEBHOOK_SEND_ALL_WINS: false,
    WEBHOOK_SESSION_SUMMARY: true,
    WEBHOOK_WATCHDOG_ALERT: true,
    WEBHOOK_WATCHDOG_FREEZE_STREAK: 2,
    SCREENSHOT_OVERLAY: true,
    SCREENSHOT_MIN_SCORE: 0,
    SCREENSHOT_KEEP_ON_RECORD: true,
    MAX_SCREENSHOTS: 0,
    ENABLE_VIDEO_RECORD: false,
    VIDEO_MIN_SCORE: 300000000,
    VIDEO_KEEP_ON_RECORD: true,
    VIDEO_FPS: 15,
    MAX_REPLAYS: 0,
  };

  const INSTALL_KEYS = ['ADB_FOLDER', 'WINDOW_TITLE', 'ADB_SERIAL', 'LANG', 'SHOW_TIMESTAMPS'];

  const KEEP_RATE_TABLE = {
    4: { 8: 26, 6: 61, 4: 97 },
    5: { 8: 47, 6: 82, 4: 100 },
    6: { 8: 68, 6: 94, 4: 100 },
    8: { 8: 94, 6: 100, 4: 100 },
  };

  const ROLES_DEF = [
    { key: 'SPIKER_SLOT', i18n: 'role_spiker', badge: 'bg-[#ea6a1f] text-white', pos: 'WS', cardCls: 'has-spiker' },
    { key: 'TANAKA_SLOT', i18n: 'role_tanaka', badge: 'bg-[#0f766e] text-white', pos: 'WS', cardCls: 'has-tanaka' },
    { key: 'BLOCKER_SLOT', i18n: 'role_blocker', badge: 'bg-[#1e3a8a] text-white', pos: 'MB', cardCls: 'has-blocker' },
    { key: 'FUTAKUCHI_SLOT', i18n: 'role_futakuchi', badge: 'bg-[#475569] text-white', pos: 'WS', cardCls: '', cond: () => cfg.FUTAKUCHI },
    { key: 'AONE_SLOT', i18n: 'role_aone', badge: 'bg-[#0369a1] text-white', pos: 'MB', cardCls: '', cond: () => cfg.FUTAKUCHI && !cfg.FUTAKUCHI_BLOCK && isIT() },
  ];

  // App state
  let activeLang = loadLang();
  let cfg = clone(SCRIPT_DEFAULTS);
  let configName = 'ma_config';
  let includeInstallInTxt = false;
  let exportMode = 'minimal';
  let extraLinesText = '';
  let savedConfigs = loadSavedConfigs();

  // Bridge & remote version state
  let bridgeUrl = loadBridgeUrl();
  let bridgeOnline = false;
  let bridgeRunning = false;
  let bridgeBotVersion = null;
  let bridgeScripts = [];
  let bridgeActiveConfig = null;
  let bridgeStartedAt = null;
  let bridgeLogSeq = 0;
  let liveLogs = [];
  let bridgePollTimer = null;
  let remoteVersionMeta = null;
  let updateDismissed = false;

  // UI state
  let activeSettingsTab = 'strategy';
  let courtMode = 'roles';
  let activeRoleKey = 'SPIKER_SLOT';
  let activeWave = 1;
  let pendingBench = null;
  let previewRotations = 0;
  let selectedStatsSession = '';
  let selectedStatsConfig = 'all';

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function loadLang() {
    try {
      const s = localStorage.getItem(STORAGE_LANG_KEY);
      if (s === 'fr' || s === 'en') return s;
    } catch (e) {}
    return (navigator.language || '').toLowerCase().startsWith('fr') ? 'fr' : 'en';
  }

  function loadBridgeUrl() {
    try {
      const u = localStorage.getItem(STORAGE_BRIDGE_URL_KEY);
      if (u && /^https?:\/\//.test(u)) return u.replace(/\/+$/, '');
    } catch (e) {}
    return 'http://127.0.0.1:8765';
  }

  function t(key, vars) {
    let str = (I18N[activeLang] && I18N[activeLang][key]) || I18N.en[key] || key;
    if (vars) {
      Object.entries(vars).forEach(([k, v]) => {
        str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
      });
    }
    return str;
  }

  function loadSavedConfigs() {
    try {
      const raw = localStorage.getItem(STORAGE_SAVED_KEY);
      return raw ? (JSON.parse(raw) || []) : [];
    } catch (e) { return []; }
  }

  function persistSavedConfigs() {
    try { localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(savedConfigs)); } catch (e) {}
  }

  function persistDraft() {
    try {
      localStorage.setItem(STORAGE_DRAFT_KEY, JSON.stringify({
        configName, cfg, includeInstallInTxt, exportMode, extraLinesText,
      }));
    } catch (e) {}
  }

  function loadDraft() {
    try {
      const raw = localStorage.getItem(STORAGE_DRAFT_KEY);
      if (!raw) return false;
      const d = JSON.parse(raw);
      if (d && d.cfg) {
        cfg = { ...clone(SCRIPT_DEFAULTS), ...d.cfg };
        if (d.configName) configName = d.configName;
        includeInstallInTxt = !!d.includeInstallInTxt;
        if (d.exportMode === 'full' || d.exportMode === 'minimal') exportMode = d.exportMode;
        extraLinesText = d.extraLinesText || '';
        return true;
      }
    } catch (e) {}
    return false;
  }

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const btn = document.getElementById('btnThemeToggle');
    if (btn) btn.textContent = isDark ? '☀️' : '🌙';
    try { localStorage.setItem(STORAGE_THEME_KEY, isDark ? 'dark' : 'light'); } catch (e) {}
  }

  function toggleTheme() {
    const isDark = document.documentElement.classList.contains('dark');
    applyTheme(isDark ? 'light' : 'dark');
  }

  function rotateSlot(startSlot, turns) {
    if (startSlot < 1 || startSlot > 6) return startSlot;
    return ((startSlot - 1 - (turns % 6) + 6) % 6) + 1;
  }

  function subRoute(turn) {
    if (turn <= 0 || (turn === 1 && !cfg.CONCEDE_FIRST_POINT)) return 'ouverture';
    if (turn === 1) return 'point_adverse';
    return 'service';
  }

  function isIT() { return cfg.GAME_MODE === 'it' || cfg.GAME_MODE === 'it2'; }

  function sanitizeFilename(name) {
    return (name || 'ma_config').trim().replace(/\.txt$/i, '').replace(/[^a-zA-Z0-9_\-\.]/g, '_') || 'ma_config';
  }

  function escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function compareVersions(a, b) {
    const pa = String(a || '0').replace(/^v/i, '').split('.').map(x => parseInt(x, 10) || 0);
    const pb = String(b || '0').replace(/^v/i, '').split('.').map(x => parseInt(x, 10) || 0);
    const len = Math.max(pa.length, pb.length);
    for (let i = 0; i < len; i++) {
      const va = pa[i] || 0, vb = pb[i] || 0;
      if (va !== vb) return va < vb ? -1 : 1;
    }
    return 0;
  }

  /* =====================================================================
     REMOTE version.json & UPDATE CHECK
  ===================================================================== */
  async function fetchRemoteVersion() {
    try {
      const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const meta = await res.json();
      if (meta && meta.version) {
        remoteVersionMeta = meta;
        const verEl = document.getElementById('bridgeModalLatestVer');
        const dlBtn = document.getElementById('btnBridgeDownloadPack');
        const hdrVer = document.getElementById('headerVersionSpan');
        if (verEl) verEl.textContent = `v${meta.version}`;
        if (hdrVer) hdrVer.textContent = `· Bot Config v${meta.version}`;
        document.title = `Haikyu!! Fly High — Contest Bot Configurator v${meta.version}`;
        if (dlBtn && meta.download_url) dlBtn.href = meta.download_url;
        refreshUpdateBanner();
      }
    } catch (e) {}
  }

  function refreshUpdateBanner() {
    const banner = document.getElementById('updateBanner');
    if (!banner) return;
    if (updateDismissed || !bridgeOnline || !remoteVersionMeta || !bridgeBotVersion || bridgeBotVersion === 'none') {
      banner.classList.add('hidden');
      return;
    }
    if (compareVersions(bridgeBotVersion, remoteVersionMeta.version) < 0) {
      document.getElementById('updateVersionText').textContent = `v${bridgeBotVersion} → v${remoteVersionMeta.version}`;
      const notes = activeLang === 'fr' ? (remoteVersionMeta.notes_fr || '') : (remoteVersionMeta.notes_en || remoteVersionMeta.notes_fr || '');
      document.getElementById('updateNotesText').textContent = notes ? `· ${notes}` : '';
      const dl = document.getElementById('btnUpdateDownload');
      if (remoteVersionMeta.download_url) dl.href = remoteVersionMeta.download_url;
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
    }
  }

  /* =====================================================================
     .TXT GENERATOR & IMPORTER
  ===================================================================== */
  function pyLiteral(key, val) {
    if (typeof val === 'boolean') return val ? 'True' : 'False';
    if (typeof val === 'number') return String(val);
    if (typeof val === 'string') {
      if (key === 'ADB_FOLDER' && val.includes('\\')) return `r"${val.replace(/"/g, '\\"')}"`;
      return `'${val.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
    }
    if (Array.isArray(val)) return `[${val.map(p => `(${p[0]}, ${p[1]})`).join(', ')}]`;
    return String(val);
  }

  function deepEq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  function generateTxt() {
    const cleanName = sanitizeFilename(configName);
    const lines = [
      `# Haikyu!! Fly High — Contest_stable.py v6.3.3 Config`,
      `# Profile: ${cleanName} (${cfg.GAME_MODE.toUpperCase()})`,
      ``,
    ];

    const sections = [
      { title: 'GAME MODE & STRATEGY', keys: ['GAME_MODE', 'CONCEDE_FIRST_POINT', 'TANAKA_ON_SECOND_POINT', 'TANAKA_TAKES_RALLY', 'TANAKA_ON_CUE', 'SKIP_ON_SERVICE_ERROR', 'AFTER_TANAKA_SPIKE', 'CLICK_MORAL_BOOST', 'COUNT_DEAD_RALLY_ONCE'] },
      { title: 'EFFECTS & FUTAKUCHI', keys: ['CHECK_UKAI', 'UKAI_MISSING', 'MANUAL_KUROO_BLOCK', 'MANUAL_KUROO_BLOCK_TURN', 'AONE', 'AONE_TURN', 'KOGANE', 'KOGANE_TURN', 'KOGANE_UNLOCKS_SUB', 'FUTAKUCHI', 'FUTAKUCHI_TURN', 'FUTAKUCHI_ATTACKS', 'FUTAKUCHI_TURN_2', 'FUTAKUCHI_BLOCK', 'FUTAKUCHI_BAD_SERVE', 'FUTAKUCHI_BAD_SERVE_DELAY'] },
      { title: 'LINE-UP (STARTING SLOTS 1-6)', keys: ['SPIKER_SLOT', 'TANAKA_SLOT', 'BLOCKER_SLOT', 'FUTAKUCHI_SLOT', 'AONE_SLOT'] },
      { title: 'SUBSTITUTIONS (bench, slot)', keys: ['SUBS_1', 'SUBS_1_TURN', 'SUBS_2', 'SUBS_2_TURN', 'SUBS_3', 'SUBS_3_TURN', 'SUBS_4', 'SUBS_4_TURN'] },
      { title: 'FILTERS & RESETS', keys: ['ENABLE_ISSUE_RESET', 'ISSUE_LIMIT', 'NO_ABANDON_SCORE_CONTRE', 'ENABLE_NO_KORAI_RESET', 'NO_KORAI_LIMIT', 'NO_ABANDON_SCORE_KORAI', 'OPPONENT_POINTS_LIMIT', 'NO_ABANDON_SCORE_CONCEDE', 'RELAUNCH_EVERY_N_RESETS'] },
      { title: 'TIMINGS & WATCHDOGS', keys: ['AFTER_POINT_DELAY', 'PLAY_STEP', 'FREEZE_TIMEOUT', 'BLOCK_FREEZE_TIMEOUT', 'NO_MATCH_LIMIT', 'STALL_TIMEOUT', 'CONTEST_CLOSED_HOUR', 'RESTART_ON_FREEZE', 'RESTART_ON_STUCK_LOADING', 'RESTART_ON_MATCH_ERROR', 'NARROW_SPIKE_SEARCH', 'USE_DXCAM', 'UKAI_FAST_CHECK', 'ENABLE_HUD_SCORE', 'SERVE_CAMERA_QUICK', 'KUROO_BLOCK_AUTO_DELAY', 'KUROO_BLOCK_GUARD', 'KUROO_POPUP_PER_TURN', 'CONF_NORMAL_POPUP'] },
      { title: 'WEBHOOK, SCREENSHOTS & REPLAYS', keys: ['PLAYER_NAME', 'WEBHOOK_CLUB_ENABLED', 'WEBHOOK_PERSONAL_ENABLED', 'DISCORD_WEBHOOK_URL', 'WEBHOOK_LANG', 'WEBHOOK_MIN_SCORE', 'WEBHOOK_ON_RECORD', 'WEBHOOK_SEND_ALL_WINS', 'WEBHOOK_SESSION_SUMMARY', 'WEBHOOK_WATCHDOG_ALERT', 'WEBHOOK_WATCHDOG_FREEZE_STREAK', 'SCREENSHOT_OVERLAY', 'SCREENSHOT_MIN_SCORE', 'SCREENSHOT_KEEP_ON_RECORD', 'MAX_SCREENSHOTS', 'ENABLE_VIDEO_RECORD', 'VIDEO_MIN_SCORE', 'VIDEO_KEEP_ON_RECORD', 'VIDEO_FPS', 'MAX_REPLAYS'] },
    ];
    if (includeInstallInTxt) sections.unshift({ title: 'PC INSTALL & OUTPUT', keys: INSTALL_KEYS });

    const alwaysMinimal = new Set([
      'GAME_MODE', 'CONCEDE_FIRST_POINT', 'TANAKA_TAKES_RALLY', 'CHECK_UKAI', 'MANUAL_KUROO_BLOCK',
      'KOGANE', 'KOGANE_TURN', 'KOGANE_UNLOCKS_SUB', 'SPIKER_SLOT', 'TANAKA_SLOT', 'BLOCKER_SLOT',
      'SUBS_1', 'SUBS_1_TURN', 'SUBS_2', 'SUBS_2_TURN', 'SUBS_3', 'SUBS_3_TURN', 'SUBS_4', 'SUBS_4_TURN',
    ]);
    if (includeInstallInTxt) INSTALL_KEYS.forEach(k => alwaysMinimal.add(k));

    sections.forEach(sec => {
      const secLines = [];
      sec.keys.forEach(k => {
        const val = cfg[k], def = SCRIPT_DEFAULTS[k];
        if (exportMode === 'full' || !deepEq(val, def) || alwaysMinimal.has(k)) {
          if (exportMode === 'minimal' && /^SUBS_(\d)_TURN$/.test(k)) {
            const w = k.match(/^SUBS_(\d)_TURN$/)[1];
            if (cfg[`SUBS_${w}`].length === 0 && deepEq(val, def)) return;
          }
          if (exportMode === 'minimal' && /^SUBS_(\d)$/.test(k) && val.length === 0 && deepEq(val, def)) return;
          secLines.push(`${k} = ${pyLiteral(k, val)}`);
        }
      });
      if (secLines.length) {
        lines.push(`# --- ${sec.title} ---`);
        secLines.forEach(l => lines.push(l));
        lines.push('');
      }
    });

    const extras = extraLinesText.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
    if (extras.length) {
      lines.push('# --- EXTRA OVERRIDES ---');
      extras.forEach(l => lines.push(l));
      lines.push('');
    }
    return lines.join('\n').trim() + '\n';
  }

  function stripInlineComment(raw) {
    let inStr = null, esc = false;
    for (let i = 0; i < raw.length; i++) {
      const c = raw[i];
      if (esc) { esc = false; continue; }
      if (inStr) { if (c === '\\') { esc = true; continue; } if (c === inStr) inStr = null; }
      else { if (c === '"' || c === "'") inStr = c; else if (c === '#') return raw.slice(0, i).trim(); }
    }
    return raw.trim();
  }

  function parsePyValue(rawStr) {
    const s = stripInlineComment(rawStr);
    if (s === 'True') return true;
    if (s === 'False') return false;
    if (/^-?\d+$/.test(s)) return parseInt(s, 10);
    if (/^-?\d+\.\d+$/.test(s)) return parseFloat(s);
    const rm = s.match(/^[rR](["'])(.*)\1$/);
    if (rm) return rm[2];
    const sm = s.match(/^(["'])(.*)\1$/);
    if (sm) return sm[2].replace(/\\\\/g, '\\').replace(/\\'/g, "'").replace(/\\"/g, '"');
    if (s.startsWith('[') && s.endsWith(']')) {
      const inner = s.slice(1, -1).trim();
      if (!inner) return [];
      const pairs = [];
      const re = /[\(\[]\s*(\d+)\s*,\s*(\d+)\s*[\)\]]/g;
      let m;
      while ((m = re.exec(inner)) !== null) pairs.push([parseInt(m[1], 10), parseInt(m[2], 10)]);
      return pairs;
    }
    return { __raw: s };
  }

  function importFromText(rawText, suggestedName) {
    const trimmed = (rawText || '').trim();
    if (!trimmed) return 0;

    const hashIdx = trimmed.indexOf('#cfg=');
    if (hashIdx !== -1 || trimmed.startsWith('cfg=')) {
      try {
        let code = hashIdx !== -1 ? trimmed.slice(hashIdx + 5) : trimmed.slice(4);
        code = code.split(/\s/)[0].replace(/-/g, '+').replace(/_/g, '/');
        while (code.length % 4 !== 0) code += '=';
        const bin = atob(code);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const payload = JSON.parse(new TextDecoder().decode(bytes));
        if (payload && payload.c) {
          cfg = { ...clone(SCRIPT_DEFAULTS), ...payload.c };
          if (payload.n) configName = sanitizeFilename(payload.n);
          extraLinesText = payload.e || '';
          includeInstallInTxt = !!payload.i;
          syncInputsFromState(); renderAll();
          return Object.keys(payload.c).length;
        }
      } catch (err) {
        showToast('Invalid share link', 'error');
        return 0;
      }
    }

    const nextCfg = clone(SCRIPT_DEFAULTS);
    const extras = [];
    const seenKeys = new Set();
    let legacyAoneBlock = null;
    let applied = 0, sawInstall = false;
    trimmed.split(/\r?\n/).forEach(line => {
      const clean = line.trim();
      if (!clean || clean.startsWith('#') || !clean.includes('=')) return;
      const eqIdx = clean.indexOf('=');
      const key = clean.slice(0, eqIdx).trim();
      const valRaw = clean.slice(eqIdx + 1).trim();
      if (!/^[A-Z][A-Z0-9_]*$/.test(key)) return;
      if (key === 'AONE_BLOCK') {
        legacyAoneBlock = !!parsePyValue(valRaw);
        applied++;
        return;
      }
      if (key === 'FUTAKUCHI_SECOND_MODE') {
        applied++;
        return;
      }
      if (Object.prototype.hasOwnProperty.call(SCRIPT_DEFAULTS, key)) {
        const parsed = parsePyValue(valRaw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.__raw !== undefined) {
          extras.push(`${key} = ${parsed.__raw}`);
        } else {
          nextCfg[key] = parsed; applied++; seenKeys.add(key);
          if (INSTALL_KEYS.includes(key)) sawInstall = true;
        }
      } else {
        extras.push(`${key} = ${stripInlineComment(valRaw)}`); applied++;
      }
    });
    if (legacyAoneBlock !== null && !seenKeys.has('FUTAKUCHI_BLOCK')) {
      nextCfg.FUTAKUCHI_BLOCK = !legacyAoneBlock;
    }
    if (seenKeys.has('DISCORD_WEBHOOK_URL') && nextCfg.DISCORD_WEBHOOK_URL && !seenKeys.has('WEBHOOK_PERSONAL_ENABLED')) {
      nextCfg.WEBHOOK_PERSONAL_ENABLED = true;
    }
    if (applied > 0) {
      cfg = nextCfg;
      extraLinesText = extras.join('\n');
      if (sawInstall) includeInstallInTxt = true;
      if (suggestedName) configName = sanitizeFilename(suggestedName);
      syncInputsFromState(); renderAll();
    }
    return applied;
  }

  function encodeShareHash() {
    const payload = { v: 1, n: sanitizeFilename(configName), c: cfg, e: extraLinesText, i: includeInstallInTxt };
    const bytes = new TextEncoder().encode(JSON.stringify(payload));
    let bin = '';
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  /* =====================================================================
     VALIDATION & MATCH FLOW TIMELINE
  ===================================================================== */
  function computeWarnings() {
    const warns = [];
    const it = isIT(), isFr = activeLang === 'fr';
    const firstTurn = cfg.CONCEDE_FIRST_POINT ? 0 : 1;

    if (cfg.CONCEDE_FIRST_POINT && cfg.TANAKA_ON_SECOND_POINT) {
      warns.push(isFr ? "Concéder 1er point et Tanaka 2e point se contredisent (Concéder l'emporte)." : 'Concede 1st Point and Tanaka 2nd Point conflict (Concede wins).');
    }
    if (!it && !cfg.CHECK_UKAI) {
      warns.push(isFr ? 'Coach Ukai désactivé en CC : vérifiez que votre compo fonctionne sans.' : 'Coach Ukai is OFF in CC: make sure your strategy works without it.');
    }
    if (cfg.FUTAKUCHI && cfg.FUTAKUCHI_TURN < firstTurn) {
      warns.push(isFr ? `FUTAKUCHI_TURN (${cfg.FUTAKUCHI_TURN}) < 1er tour (${firstTurn}).` : `FUTAKUCHI_TURN (${cfg.FUTAKUCHI_TURN}) < first turn (${firstTurn}).`);
    }
    if (cfg.FUTAKUCHI && Number(cfg.FUTAKUCHI_ATTACKS) === 2) {
      if (cfg.FUTAKUCHI_TURN_2 < firstTurn) {
        warns.push(isFr ? `FUTAKUCHI_TURN_2 (${cfg.FUTAKUCHI_TURN_2}) < 1er tour (${firstTurn}).` : `FUTAKUCHI_TURN_2 (${cfg.FUTAKUCHI_TURN_2}) < first turn (${firstTurn}).`);
      } else if (cfg.FUTAKUCHI_TURN_2 === cfg.FUTAKUCHI_TURN) {
        warns.push(isFr ? 'FUTAKUCHI_TURN_2 doit être différent de FUTAKUCHI_TURN (2e attaque sur un autre point).' : 'FUTAKUCHI_TURN_2 must differ from FUTAKUCHI_TURN (2nd attack on another point).');
      }
    }
    if (cfg.KOGANE && cfg.KOGANE_UNLOCKS_SUB > 0 && (!cfg[`SUBS_${cfg.KOGANE_UNLOCKS_SUB}`].length)) {
      warns.push(isFr ? `Kogane doit débloquer la Vague ${cfg.KOGANE_UNLOCKS_SUB}, mais elle est vide.` : `Kogane gates Wave ${cfg.KOGANE_UNLOCKS_SUB}, but it is empty.`);
    }
    const core = [['SPIKER_SLOT', t('role_spiker')], ['TANAKA_SLOT', t('role_tanaka')], ['BLOCKER_SLOT', t('role_blocker')]];
    for (let i = 0; i < core.length; i++) {
      for (let j = i + 1; j < core.length; j++) {
        if (cfg[core[i][0]] === cfg[core[j][0]]) {
          warns.push(isFr ? `${core[i][1]} et ${core[j][1]} sont sur le même poste (#${cfg[core[i][0]]}).` : `${core[i][1]} and ${core[j][1]} share slot #${cfg[core[i][0]]}.`);
        }
      }
    }
    const byRoute = {};
    for (let w = 1; w <= 4; w++) {
      if (!cfg[`SUBS_${w}`].length || (cfg.KOGANE && cfg.KOGANE_UNLOCKS_SUB === w)) continue;
      const r = subRoute(cfg[`SUBS_${w}_TURN`]);
      if (r !== 'service') (byRoute[r] = byRoute[r] || []).push(w);
    }
    Object.entries(byRoute).forEach(([r, ws]) => {
      if (ws.length > 1) warns.push(isFr ? `Vagues ${ws.join(' & ')} tombent toutes sur « ${r} ».` : `Waves ${ws.join(' & ')} both fire on "${r}".`);
    });
    if (!cfg.CONCEDE_FIRST_POINT) {
      for (let w = 1; w <= 4; w++) {
        if (cfg[`SUBS_${w}`].length && cfg[`SUBS_${w}_TURN`] === 0 && !(cfg.KOGANE && cfg.KOGANE_UNLOCKS_SUB === w)) {
          warns.push(isFr ? `Vague ${w} au Tour 0 sans 1er point concédé : utilisez le Tour 1.` : `Wave ${w} at Turn 0 without Concede 1st Point: use Turn 1.`);
        }
      }
    }
    return warns;
  }

  function computeTimelineSteps() {
    const steps = [], it = isIT(), isFr = activeLang === 'fr';
    const fmtP = arr => arr.map(p => `${isFr ? 'Banc' : 'B'}${p[0]} → ${p[1] === 7 ? 'L' : '#' + p[1]}`).join(', ');

    steps.push({
      tag: isFr ? 'Départ' : 'Start',
      accent: true,
      text: it
        ? (isFr ? 'Passage en Manuel complet + 1er service manuel.' : 'Full Manual + 1st manual serve.')
        : (cfg.CHECK_UKAI
            ? (isFr ? `1er service → contrôle Coach Ukai (${cfg.UKAI_MISSING === 'reset' ? 'reset si absent' : 'continue si absent'}).` : `1st serve → Coach Ukai check (${cfg.UKAI_MISSING === 'reset' ? 'reset if missing' : 'continue'}).`)
            : (isFr ? '1er service (sans contrôle Ukai).' : '1st serve (no Ukai check).')),
    });

    for (let w = 1; w <= 4; w++) {
      if (!cfg[`SUBS_${w}`].length || (cfg.KOGANE && cfg.KOGANE_UNLOCKS_SUB === w)) continue;
      if (subRoute(cfg[`SUBS_${w}_TURN`]) === 'ouverture') {
        steps.push({ tag: `V${w}`, text: `${isFr ? 'Ouverture' : 'Opening'} : ${fmtP(cfg[`SUBS_${w}`])}` });
      }
    }
    if (cfg.CONCEDE_FIRST_POINT) {
      steps.push({ tag: '0–1', text: isFr ? '1er point concédé → rotation préparée.' : '1st point conceded → rotation queued.' });
    } else if (cfg.TANAKA_ON_SECOND_POINT) {
      steps.push({ tag: '1–0', text: isFr ? "1er point joué normalement par l'attaquant principal." : '1st point won normally by main spiker.' });
    }
    for (let w = 1; w <= 4; w++) {
      if (!cfg[`SUBS_${w}`].length || (cfg.KOGANE && cfg.KOGANE_UNLOCKS_SUB === w)) continue;
      if (subRoute(cfg[`SUBS_${w}_TURN`]) === 'point_adverse') {
        steps.push({ tag: `V${w}`, text: `${isFr ? '1er signal point adverse' : 'Opponent serve 1st cue'} : ${fmtP(cfg[`SUBS_${w}`])}` });
      }
    }

    const tScore = (!cfg.CONCEDE_FIRST_POINT && cfg.TANAKA_ON_SECOND_POINT) ? 2 : 1;
    const directManual = !it && cfg.CONCEDE_FIRST_POINT && cfg.TANAKA_TAKES_RALLY <= 1;
    steps.push({
      tag: 'Tanaka',
      accent: true,
      text: isFr
        ? `Point ${tScore} : Tanaka (#${cfg.TANAKA_SLOT}) frappe dès le rang ${cfg.TANAKA_TAKES_RALLY}${directManual ? ' (main immédiate sur service adverse)' : (!it && cfg.TANAKA_ON_CUE ? ' (sur signal)' : '')}.`
        : `Point ${tScore}: Tanaka (#${cfg.TANAKA_SLOT}) spikes from rank ${cfg.TANAKA_TAKES_RALLY}${directManual ? ' (immediate manual on opponent serve)' : (!it && cfg.TANAKA_ON_CUE ? ' (on cue)' : '')}.`,
    });

    if (cfg.FUTAKUCHI) {
      const blkTxt = cfg.FUTAKUCHI_BLOCK
        ? (isFr ? `bloc manuel Futakuchi (#${cfg.FUTAKUCHI_SLOT})` : `manual Futakuchi block (#${cfg.FUTAKUCHI_SLOT})`)
        : (it
            ? (isFr ? `bloc manuel Aone v2 (#${cfg.AONE_SLOT})` : `manual Aone v2 block (#${cfg.AONE_SLOT})`)
            : (isFr ? 'bloc Auto Aone v2 → reprise manuelle' : 'Auto Aone v2 block → manual takeover'));
      const att = Number(cfg.FUTAKUCHI_ATTACKS) === 2 ? 2 : 1;
      const badMs = Math.round((Number(cfg.FUTAKUCHI_BAD_SERVE_DELAY) || 0.24) * 1000);
      const fkTurns = att === 2 ? [cfg.FUTAKUCHI_TURN, cfg.FUTAKUCHI_TURN_2] : [cfg.FUTAKUCHI_TURN];
      const badFirst = !it && cfg.FUTAKUCHI_BAD_SERVE && fkTurns.includes(cfg.CONCEDE_FIRST_POINT ? 0 : 1);
      const badTxt = cfg.FUTAKUCHI_BAD_SERVE
        ? (isFr
            ? ` · service BAD (${badMs} ms${badFirst ? ', relance en manuel' : ''})`
            : ` · BAD serve (${badMs} ms${badFirst ? ', manual relaunch' : ''})`)
        : '';
      if (att === 2) {
        steps.push({
          tag: `T${cfg.FUTAKUCHI_TURN} & T${cfg.FUTAKUCHI_TURN_2}`,
          text: isFr
            ? `Futakuchi (2 tours) : ${blkTxt} → spike (#${cfg.FUTAKUCHI_SLOT}) aux tours ${cfg.FUTAKUCHI_TURN} et ${cfg.FUTAKUCHI_TURN_2}${badTxt}.`
            : `Futakuchi (2 turns): ${blkTxt} → spike (#${cfg.FUTAKUCHI_SLOT}) on turns ${cfg.FUTAKUCHI_TURN} & ${cfg.FUTAKUCHI_TURN_2}${badTxt}.`,
        });
      } else {
        steps.push({
          tag: `T${cfg.FUTAKUCHI_TURN}`,
          text: isFr
            ? `Futakuchi : ${blkTxt} → spike (#${cfg.FUTAKUCHI_SLOT})${badTxt}.`
            : `Futakuchi: ${blkTxt} → spike (#${cfg.FUTAKUCHI_SLOT})${badTxt}.`,
        });
      }
    }

    const later = [];
    for (let w = 1; w <= 4; w++) {
      if (!cfg[`SUBS_${w}`].length) continue;
      if (cfg.KOGANE && cfg.KOGANE_UNLOCKS_SUB === w) {
        later.push({ o: cfg.KOGANE_TURN, tag: `Kogane → V${w}`, text: isFr ? `Dès score ${cfg.KOGANE_TURN} : Kogane 10 stacks → ${fmtP(cfg[`SUBS_${w}`])}` : `From score ${cfg.KOGANE_TURN}: Kogane 10 stacks → ${fmtP(cfg[`SUBS_${w}`])}` });
      } else if (subRoute(cfg[`SUBS_${w}_TURN`]) === 'service') {
        const trn = cfg[`SUBS_${w}_TURN`];
        later.push({ o: trn, tag: `V${w} · T${trn}`, text: `${isFr ? `Service score ${trn - 1}` : `Serve at score ${trn - 1}`} : ${fmtP(cfg[`SUBS_${w}`])}` });
      }
    }
    if (cfg.KOGANE && cfg.KOGANE_UNLOCKS_SUB === 0) {
      later.push({ o: cfg.KOGANE_TURN, tag: `Kogane T${cfg.KOGANE_TURN}`, text: isFr ? 'Contrôle Kogane (reset si absent).' : 'Check Kogane (reset if missing).' });
    }
    if (cfg.AONE) {
      later.push({ o: cfg.AONE_TURN, tag: `Aone v1 T${cfg.AONE_TURN}`, text: isFr ? 'Contrôle Aone v1 (3 stacks, reset si absent).' : 'Check Aone v1 (3 stacks, reset if missing).' });
    }
    later.sort((a, b) => a.o - b.o).forEach(e => steps.push(e));
    if (cfg.MANUAL_KUROO_BLOCK && !it) {
      const kTurn = Number(cfg.MANUAL_KUROO_BLOCK_TURN) || 0;
      const kWhenFr = kTurn > 0 ? ` (dès T${kTurn})` : '';
      const kWhenEn = kTurn > 0 ? ` (from T${kTurn})` : '';
      steps.push({
        tag: isFr ? `Contre${kTurn > 0 ? ' T' + kTurn : ''}` : `Block${kTurn > 0 ? ' T' + kTurn : ''}`,
        accent: true,
        text: isFr
          ? `Phase 2${kWhenFr} : contre manuel (#${cfg.BLOCKER_SLOT}) anticipé puis retour Auto immédiat.`
          : `Phase 2${kWhenEn}: anticipated manual block (#${cfg.BLOCKER_SLOT}) then immediate return to Auto.`,
      });
    }
    return steps;
  }

  /* =====================================================================
     IN-GAME HEXAGONAL COURT & CIRCULAR BENCH RENDERING
  ===================================================================== */
  function addSwapPair(benchSlot, courtSlot) {
    const key = `SUBS_${activeWave}`;
    if (!cfg[key].some(p => p[0] === benchSlot && p[1] === courtSlot)) {
      cfg[key].push([benchSlot, courtSlot]);
    }
    pendingBench = null;
    renderAll();
  }

  function renderCourt() {
    const isRoles = courtMode === 'roles';
    document.getElementById('btnCourtModeRoles').className = isRoles
      ? 'px-3 py-1 rounded-md text-xs font-bold bg-white text-slate-900 shadow-xs transition'
      : 'px-3 py-1 rounded-md text-xs font-bold text-slate-300 hover:text-white transition';
    document.getElementById('btnCourtModeSubs').className = !isRoles
      ? 'px-3 py-1 rounded-md text-xs font-bold bg-white text-slate-900 shadow-xs transition'
      : 'px-3 py-1 rounded-md text-xs font-bold text-slate-300 hover:text-white transition';

    document.getElementById('courtActionHint').textContent = isRoles ? t('hint_roles') : t('hint_subs');
    document.getElementById('bottomRoleBar').classList.toggle('hidden', !isRoles);
    document.getElementById('bottomSubBar').classList.toggle('hidden', isRoles);

    document.getElementById('rotBadge').textContent = String(previewRotations);
    document.getElementById('btnRotateReset').classList.toggle('hidden', previewRotations === 0);

    const visibleRoles = ROLES_DEF.filter(r => !r.cond || r.cond());
    if (!visibleRoles.some(r => r.key === activeRoleKey)) activeRoleKey = 'SPIKER_SLOT';

    document.getElementById('rolePalette').innerHTML = visibleRoles.map(r => {
      const active = r.key === activeRoleKey;
      return `<button type="button" data-pick-role="${r.key}" class="px-3 py-1.5 rounded-lg text-xs font-bold border transition flex items-center gap-1.5 ${active ? `${r.badge} border-transparent shadow-sm ring-2 ring-orange-400/60` : 'ui-card ui-text hover:border-orange-400'}">
        <span>${t(r.i18n)}</span>
        <span class="font-mono text-[10px] opacity-80">#${cfg[r.key]}</span>
      </button>`;
    }).join('');
    document.querySelectorAll('[data-pick-role]').forEach(btn => {
      btn.addEventListener('click', () => { activeRoleKey = btn.dataset.pickRole; renderCourt(); });
    });

    document.getElementById('subWaveTabs').innerHTML = [1, 2, 3, 4].map(w => {
      const cnt = cfg[`SUBS_${w}`].length;
      const active = w === activeWave;
      return `<button type="button" data-wave-tab="${w}" class="px-3 py-1 rounded-lg text-xs font-bold border transition ${active ? 'bg-[#172230] text-white border-[#172230] shadow-xs' : 'ui-card ui-text hover:border-orange-400'}">
        ${t('wave_lbl')} ${w} <span class="font-mono text-[10px] opacity-75">(${cnt})</span>
      </button>`;
    }).join('');
    document.querySelectorAll('[data-wave-tab]').forEach(btn => {
      btn.addEventListener('click', () => { activeWave = Number(btn.dataset.waveTab); pendingBench = null; renderCourt(); });
    });

    const turnVal = cfg[`SUBS_${activeWave}_TURN`];
    document.getElementById('inpActiveSubTurn').value = turnVal;
    const routeBadge = document.getElementById('activeSubRouteBadge');
    if (cfg.KOGANE && cfg.KOGANE_UNLOCKS_SUB === activeWave) {
      routeBadge.textContent = t('route_kogane', { t: cfg.KOGANE_TURN });
    } else {
      const r = subRoute(turnVal);
      routeBadge.textContent = r === 'ouverture' ? t('route_ouverture')
        : r === 'point_adverse' ? t('route_point_adverse')
        : t('route_service', { s: Math.max(0, turnVal - 1) });
    }

    const activePairs = cfg[`SUBS_${activeWave}`];
    document.getElementById('subStepInstruction').textContent = pendingBench
      ? t('step_pick_court', { b: pendingBench })
      : t('step_pick_bench');

    document.getElementById('activeWaveChips').innerHTML = activePairs.length
      ? activePairs.map((p, idx) => `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg ui-card border font-mono text-xs font-bold ui-text shadow-2xs">
          <span>B${p[0]} → ${p[1] === 7 ? 'L (7)' : '#' + p[1]}</span>
          <button type="button" data-del-swap="${idx}" class="text-slate-400 hover:text-rose-500 font-bold">×</button>
        </span>`).join('')
      : `<span class="text-xs ui-faint italic">${t('wave_empty')}</span>`;

    document.querySelectorAll('[data-del-swap]').forEach(btn => {
      btn.addEventListener('click', () => {
        cfg[`SUBS_${activeWave}`].splice(Number(btn.dataset.delSwap), 1);
        renderAll();
      });
    });

    function renderCourtSlot(slotNum) {
      const wrap = document.getElementById(`slotWrap_${slotNum}`);
      if (!wrap) return;
      const isLibero = slotNum === 7;
      const roles = isLibero ? [] : visibleRoles.filter(r => rotateSlot(cfg[r.key], previewRotations) === slotNum);

      const activeIn = activePairs.filter(p => p[1] === slotNum).map(p => p[0]);
      const otherIn = [];
      for (let w = 1; w <= 4; w++) {
        if (w === activeWave) continue;
        cfg[`SUBS_${w}`].forEach(p => { if (p[1] === slotNum) otherIn.push(`V${w}:B${p[0]}`); });
      }

      const targetable = !isRoles && pendingBench !== null;
      const roleCls = isLibero ? 'is-libero' : (roles[0] ? roles[0].cardCls : '');
      const posBadge = isLibero ? 'L' : (roles[0] ? roles[0].pos : `P${slotNum}`);
      const roleBadges = roles.map(r => `<span class="px-2 py-0.5 rounded-md text-[11px] font-extrabold shadow-xs ${r.badge}">${t(r.i18n)}</span>`).join('');
      const activeSwapBadges = activeIn.map(b => `<span class="px-2 py-0.5 rounded-md bg-[#0e7490] text-white font-mono text-[10px] font-bold">← B${b}</span>`).join('');
      const otherSwapHint = otherIn.length ? `<div class="text-[9px] font-mono ui-faint truncate mt-0.5">${otherIn.join(' · ')}</div>` : '';

      wrap.innerHTML = `
        <div class="flex flex-col items-center gap-1.5 relative">
          ${slotNum === 1 ? '<span class="absolute -top-1.5 left-2 z-20 px-2 py-0.5 rounded bg-emerald-600 text-white font-mono text-[10px] font-extrabold shadow">Serve</span>' : ''}
          ${isLibero ? '<span class="absolute -top-1.5 left-2 z-20 px-2 py-0.5 rounded bg-amber-600 text-white font-mono text-[10px] font-extrabold shadow">Libéro</span>' : ''}
          <button type="button" data-court-slot="${slotNum}" class="hex-card-shell w-full cursor-pointer ${targetable ? 'card-targetable' : ''}">
            <div class="hex-card-inner ${roleCls}">
              <div class="flex items-center justify-between px-1">
                <span class="font-mono text-[10px] font-bold ui-faint">#${isLibero ? '7' : slotNum}</span>
                <span class="w-6 h-6 rounded-full bg-slate-900/10 dark:bg-white/10 border border-slate-400/40 font-mono text-[10px] font-extrabold ui-text flex items-center justify-center">${posBadge}</span>
              </div>
              <div class="flex flex-col items-center gap-1 my-auto py-1">
                ${roleBadges || (!isLibero ? '<span class="text-xs ui-faint font-semibold">—</span>' : '<span class="text-xs font-extrabold text-amber-700 dark:text-amber-400">Libéro (7)</span>')}
                ${activeSwapBadges ? `<div class="flex flex-wrap justify-center gap-1 pt-0.5">${activeSwapBadges}</div>` : ''}
              </div>
              ${otherSwapHint || '<div class="h-2"></div>'}
            </div>
          </button>
          <span class="w-6 h-6 rounded-full bg-[#172230] border border-white/30 text-white font-mono text-[11px] font-extrabold flex items-center justify-center shadow">${isLibero ? '7' : slotNum}</span>
        </div>
      `;
    }

    [1, 6, 5, 7, 2, 3, 4].forEach(renderCourtSlot);

    document.getElementById('benchColumn').innerHTML = [1, 2, 3, 4, 5, 6].map(b => {
      const isPicked = !isRoles && pendingBench === b;
      const targetsNow = activePairs.filter(p => p[0] === b).map(p => p[1] === 7 ? 'L' : '#' + p[1]);
      const targetsAny = [];
      for (let w = 1; w <= 4; w++) {
        cfg[`SUBS_${w}`].forEach(p => { if (p[0] === b) targetsAny.push(`V${w}→${p[1] === 7 ? 'L' : '#' + p[1]}`); });
      }
      return `
        <button type="button" draggable="true" data-bench-slot="${b}" class="bench-circle-chip w-full rounded-xl px-2 py-1.5 border flex items-center gap-2 text-left cursor-grab active:cursor-grabbing ${isPicked ? 'is-picked bg-[#ea6a1f] border-orange-300 text-white shadow' : 'bg-slate-800/90 hover:bg-slate-700/90 border-slate-600/80 text-slate-100'}">
          <span class="bench-avatar-ring font-mono text-xs font-extrabold text-white">${b}</span>
          <div class="min-w-0">
            <div class="text-xs font-bold leading-tight truncate">${activeLang === 'fr' ? 'Banc' : 'Bench'} ${b}</div>
            <div class="font-mono text-[10px] truncate ${isPicked ? 'text-orange-100' : 'text-slate-400'}">${targetsNow.length ? '→ ' + targetsNow.join(', ') : (targetsAny.length ? targetsAny[0] : '—')}</div>
          </div>
        </button>
      `;
    }).join('');

    document.querySelectorAll('[data-court-slot]').forEach(btn => {
      const slot = Number(btn.dataset.courtSlot);
      btn.addEventListener('click', () => {
        if (courtMode === 'roles') {
          if (slot === 7) return;
          previewRotations = 0;
          cfg[activeRoleKey] = slot;
          renderAll();
        } else if (pendingBench !== null) {
          addSwapPair(pendingBench, slot);
        }
      });
      btn.addEventListener('dragover', e => { e.preventDefault(); btn.classList.add('drag-over'); });
      btn.addEventListener('dragleave', () => btn.classList.remove('drag-over'));
      btn.addEventListener('drop', e => {
        e.preventDefault(); btn.classList.remove('drag-over');
        const b = parseInt(e.dataTransfer.getData('text/plain'), 10);
        if (b >= 1 && b <= 6) {
          courtMode = 'subs';
          previewRotations = 0;
          addSwapPair(b, slot);
        }
      });
    });

    document.querySelectorAll('[data-bench-slot]').forEach(btn => {
      const b = Number(btn.dataset.benchSlot);
      btn.addEventListener('click', () => {
        courtMode = 'subs';
        previewRotations = 0;
        pendingBench = (pendingBench === b) ? null : b;
        renderCourt();
      });
      btn.addEventListener('dragstart', e => {
        courtMode = 'subs';
        e.dataTransfer.setData('text/plain', String(b));
      });
    });
  }

  function renderSidebarAndPreview() {
    const warns = computeWarnings();
    const pill = document.getElementById('validationStatusPill');
    const wBox = document.getElementById('warningsBox');
    if (!warns.length) {
      pill.textContent = t('val_ok');
      pill.className = 'px-2.5 py-0.5 rounded-full font-mono text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200';
      wBox.classList.add('hidden');
    } else {
      pill.textContent = t('val_warn', { n: warns.length });
      pill.className = 'px-2.5 py-0.5 rounded-full font-mono text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300';
      wBox.classList.remove('hidden');
      wBox.innerHTML = warns.map(w => `<div class="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900 flex items-start gap-2"><span>⚠</span><span>${escapeHtml(w)}</span></div>`).join('');
    }

    const steps = computeTimelineSteps();
    document.getElementById('timelineContainer').innerHTML = steps.map((st, idx) => `
      <div class="flex items-start gap-2.5 rounded-xl ui-subtle border px-3 py-2">
        <span class="font-mono text-[10px] font-bold ui-faint mt-0.5 w-4 shrink-0">${idx + 1}.</span>
        <span class="px-1.5 py-0.5 rounded font-mono text-[10px] font-bold shrink-0 ${st.accent ? 'bg-[#ea6a1f] text-white' : 'bg-slate-200 text-slate-700'}">${escapeHtml(st.tag)}</span>
        <span class="ui-muted leading-snug">${escapeHtml(st.text)}</span>
      </div>
    `).join('');

    const krPill = document.getElementById('keepRatePill');
    if (!cfg.ENABLE_ISSUE_RESET || cfg.ISSUE_LIMIT <= 0) {
      krPill.textContent = activeLang === 'fr' ? 'Filtre : OFF' : 'Filter: OFF';
    } else if (!isIT() && KEEP_RATE_TABLE[cfg.ISSUE_LIMIT] && KEEP_RATE_TABLE[cfg.ISSUE_LIMIT][cfg.NO_ABANDON_SCORE_CONTRE] !== undefined) {
      const pct = KEEP_RATE_TABLE[cfg.ISSUE_LIMIT][cfg.NO_ABANDON_SCORE_CONTRE];
      krPill.textContent = activeLang === 'fr' ? `~${pct}% runs gardées` : `~${pct}% runs kept`;
    } else {
      krPill.textContent = `Max ${cfg.ISSUE_LIMIT} · Safe ≥ ${cfg.NO_ABANDON_SCORE_CONTRE}`;
    }

    const txt = generateTxt();
    document.getElementById('txtPreviewCode').textContent = txt;
    document.getElementById('txtLineCount').textContent = `${txt.trim().split('\n').length} lines`;
    document.getElementById('launchCmdPreview').textContent = `python Contest_stable.py ${sanitizeFilename(configName)}`;

    document.getElementById('btnExportMinimal').className = exportMode === 'minimal'
      ? 'px-2 py-0.5 rounded text-[11px] font-bold ui-card ui-text shadow-2xs transition'
      : 'px-2 py-0.5 rounded text-[11px] font-bold ui-faint transition';
    document.getElementById('btnExportFull').className = exportMode === 'full'
      ? 'px-2 py-0.5 rounded text-[11px] font-bold ui-card ui-text shadow-2xs transition'
      : 'px-2 py-0.5 rounded text-[11px] font-bold ui-faint transition';
  }

  function renderSettingsTabs() {
    document.querySelectorAll('.settings-tab').forEach(btn => {
      const active = btn.dataset.settingsTab === activeSettingsTab;
      btn.className = active
        ? 'settings-tab px-3.5 py-2 text-xs sm:text-sm font-bold border-b-2 border-[#ea6a1f] text-[#ea6a1f] transition'
        : 'settings-tab px-3.5 py-2 text-xs sm:text-sm font-bold border-b-2 border-transparent ui-faint hover:text-[#ea6a1f] transition';
    });
    ['strategy', 'filters', 'advanced', 'stats'].forEach(tab => {
      document.getElementById(`panel_${tab}`).classList.toggle('hidden', tab !== activeSettingsTab);
    });
  }

  function renderAll() {
    const it = isIT();
    document.querySelectorAll('.mode-tab').forEach(btn => {
      const active = btn.dataset.mode === cfg.GAME_MODE;
      btn.className = active
        ? 'mode-tab px-3.5 py-1.5 rounded-md text-xs font-extrabold bg-white text-slate-900 shadow transition'
        : 'mode-tab px-3.5 py-1.5 rounded-md text-xs font-bold text-slate-300 hover:text-white transition';
    });

    const modeInfos = {
      cc: 'Club Contest · Auto 1.2x · 2 spikes/pt',
      it: 'Infinite Trial · Manuel · 1 spike/pt',
      it2: 'Infinite Trial · Manuel · 2 spikes/pt',
    };
    document.getElementById('modeInfoPill').textContent = modeInfos[cfg.GAME_MODE] || cfg.GAME_MODE;

    document.getElementById('wrapTanakaSecond').classList.toggle('opacity-50', cfg.CONCEDE_FIRST_POINT);
    document.getElementById('chkTanakaSecond').disabled = cfg.CONCEDE_FIRST_POINT;
    document.getElementById('wrapTanakaOnCue').classList.toggle('opacity-50', it);
    document.getElementById('chkTanakaOnCue').disabled = it;
    document.getElementById('itExtraOptions').classList.toggle('hidden', !it);

    document.getElementById('selUkaiMissing').disabled = !cfg.CHECK_UKAI;
    document.getElementById('selUkaiMissing').classList.toggle('opacity-50', !cfg.CHECK_UKAI);
    document.getElementById('koganeSubPanel').classList.toggle('hidden', !cfg.KOGANE);
    document.getElementById('aoneSubPanel').classList.toggle('hidden', !cfg.AONE);
    document.getElementById('wrapKurooBlockCard').classList.toggle('opacity-50', it);
    document.getElementById('kurooBlockSubPanel').classList.toggle('hidden', !cfg.MANUAL_KUROO_BLOCK || it);
    document.getElementById('futakuchiSubPanel').classList.toggle('hidden', !cfg.FUTAKUCHI);
    const isFk2 = Number(cfg.FUTAKUCHI_ATTACKS) === 2;
    document.getElementById('fkTurn2Wrap').classList.toggle('hidden', !isFk2);
    document.getElementById('fkBadServeDelayWrap').classList.toggle('hidden', !cfg.FUTAKUCHI_BAD_SERVE);
    document.getElementById('personalWebhookPanel').classList.toggle('hidden', !cfg.WEBHOOK_PERSONAL_ENABLED);
    document.getElementById('btnTestWebhook').disabled = !cfg.WEBHOOK_PERSONAL_ENABLED;
    document.getElementById('btnTestWebhook').classList.toggle('opacity-40', !cfg.WEBHOOK_PERSONAL_ENABLED);

    document.getElementById('issueSubPanel').classList.toggle('hidden', !cfg.ENABLE_ISSUE_RESET);
    document.getElementById('wrapNoKoraiCard').classList.toggle('opacity-50', it);
    document.getElementById('noKoraiSubPanel').classList.toggle('hidden', !cfg.ENABLE_NO_KORAI_RESET || it);

    document.getElementById('savedCountBadge').textContent = String(savedConfigs.length);

    renderSettingsTabs();
    renderCourt();
    renderSidebarAndPreview();
    persistDraft();
  }

  function syncInputsFromState() {
    document.getElementById('configNameInput').value = configName;
    document.getElementById('chkConcedeFirst').checked = !!cfg.CONCEDE_FIRST_POINT;
    document.getElementById('chkTanakaSecond').checked = !!cfg.TANAKA_ON_SECOND_POINT;
    document.getElementById('inpTanakaRally').value = cfg.TANAKA_TAKES_RALLY;
    document.getElementById('chkTanakaOnCue').checked = !!cfg.TANAKA_ON_CUE;
    document.getElementById('chkSkipServErr').checked = !!cfg.SKIP_ON_SERVICE_ERROR;
    document.getElementById('chkClickMoral').checked = !!cfg.CLICK_MORAL_BOOST;
    document.getElementById('chkDeadRallyOnce').checked = !!cfg.COUNT_DEAD_RALLY_ONCE;

    document.getElementById('chkUkai').checked = !!cfg.CHECK_UKAI;
    document.getElementById('chkManualKuroo').checked = !!cfg.MANUAL_KUROO_BLOCK;
    document.getElementById('inpKurooTurn').value = Number(cfg.MANUAL_KUROO_BLOCK_TURN) || 0;
    document.getElementById('selUkaiMissing').value = cfg.UKAI_MISSING || 'reset';
    document.getElementById('chkKogane').checked = !!cfg.KOGANE;
    document.getElementById('inpKoganeTurn').value = cfg.KOGANE_TURN;
    document.getElementById('selKoganeUnlocks').value = String(cfg.KOGANE_UNLOCKS_SUB || 0);
    document.getElementById('chkAone').checked = !!cfg.AONE;
    document.getElementById('inpAoneTurn').value = cfg.AONE_TURN;
    document.getElementById('chkFutakuchi').checked = !!cfg.FUTAKUCHI;
    document.getElementById('inpFutakuchiTurn').value = cfg.FUTAKUCHI_TURN;
    document.getElementById('selFutakuchiAttacks').value = String(Number(cfg.FUTAKUCHI_ATTACKS) === 2 ? 2 : 1);
    document.getElementById('inpFutakuchiTurn2').value = cfg.FUTAKUCHI_TURN_2;
    document.getElementById('chkFutakuchiBlock').checked = !!cfg.FUTAKUCHI_BLOCK;
    document.getElementById('chkFutakuchiBadServe').checked = !!cfg.FUTAKUCHI_BAD_SERVE;
    document.getElementById('inpFutakuchiBadDelay').value = Math.round((Number.isFinite(Number(cfg.FUTAKUCHI_BAD_SERVE_DELAY)) ? Number(cfg.FUTAKUCHI_BAD_SERVE_DELAY) : 0.24) * 1000);

    document.getElementById('chkIssueReset').checked = !!cfg.ENABLE_ISSUE_RESET;
    document.getElementById('inpIssueLimit').value = cfg.ISSUE_LIMIT;
    document.getElementById('inpNoAbandonContre').value = cfg.NO_ABANDON_SCORE_CONTRE;
    document.getElementById('chkNoKoraiReset').checked = !!cfg.ENABLE_NO_KORAI_RESET;
    document.getElementById('inpNoKoraiLimit').value = cfg.NO_KORAI_LIMIT;
    document.getElementById('inpNoAbandonKorai').value = cfg.NO_ABANDON_SCORE_KORAI;
    document.getElementById('inpOppLimit').value = cfg.OPPONENT_POINTS_LIMIT;
    document.getElementById('inpNoAbandonConcede').value = cfg.NO_ABANDON_SCORE_CONCEDE;
    document.getElementById('inpRelaunchEvery').value = cfg.RELAUNCH_EVERY_N_RESETS;

    document.getElementById('chkIncludeInstall').checked = !!includeInstallInTxt;
    document.getElementById('inpAdbFolder').value = cfg.ADB_FOLDER;
    document.getElementById('inpAdbSerial').value = cfg.ADB_SERIAL;
    document.getElementById('inpWindowTitle').value = cfg.WINDOW_TITLE;
    document.getElementById('selScriptLang').value = cfg.LANG;
    document.getElementById('chkShowTimestamps').checked = !!cfg.SHOW_TIMESTAMPS;

    document.querySelectorAll('[data-adv-num]').forEach(el => { el.value = cfg[el.dataset.advNum]; });
    document.querySelectorAll('[data-adv-bool]').forEach(el => { el.checked = !!cfg[el.dataset.advBool]; });
    document.getElementById('inpPlayerName').value = cfg.PLAYER_NAME || '';
    document.getElementById('chkWhClub').checked = !!cfg.WEBHOOK_CLUB_ENABLED;
    document.getElementById('chkWhPersonal').checked = !!cfg.WEBHOOK_PERSONAL_ENABLED;
    document.getElementById('inpWebhookUrl').value = cfg.DISCORD_WEBHOOK_URL || '';
    document.getElementById('selWebhookLang').value = cfg.WEBHOOK_LANG || 'fr';
    document.getElementById('inpExtraLines').value = extraLinesText;
  }

  function applyLanguage() {
    document.documentElement.lang = activeLang;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.dataset.i18n;
      if ((I18N[activeLang] && I18N[activeLang][k]) || I18N.en[k]) el.textContent = t(k);
    });
    document.getElementById('btnLangFR').className = activeLang === 'fr'
      ? 'px-2 py-1 rounded text-[11px] font-mono font-bold bg-[#ea6a1f] text-white transition'
      : 'px-2 py-1 rounded text-[11px] font-mono font-bold text-slate-400 hover:text-white transition';
    document.getElementById('btnLangEN').className = activeLang === 'en'
      ? 'px-2 py-1 rounded text-[11px] font-mono font-bold bg-[#ea6a1f] text-white transition'
      : 'px-2 py-1 rounded text-[11px] font-mono font-bold text-slate-400 hover:text-white transition';
    refreshUpdateBanner();
  }

  /* =====================================================================
     SAVED CONFIGS, TOASTS & TOOLTIPS
  ===================================================================== */
  function renderSavedConfigsList() {
    const list = document.getElementById('savedConfigsList');
    if (!savedConfigs.length) {
      list.innerHTML = `<div class="rounded-xl ui-subtle border p-5 text-center text-xs ui-faint">${t('saved_empty')}</div>`;
      return;
    }
    list.innerHTML = savedConfigs.map((item, idx) => {
      const subsCnt = [1, 2, 3, 4].reduce((a, w) => a + ((item.cfg[`SUBS_${w}`] || []).length), 0);
      return `<div class="rounded-xl ui-subtle border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <span class="font-mono text-xs font-extrabold ui-text truncate">${escapeHtml(item.name)}.txt</span>
            <span class="px-1.5 py-0.5 rounded bg-slate-200 font-mono text-[10px] font-bold text-slate-700 uppercase">${escapeHtml(item.cfg.GAME_MODE || 'cc')}</span>
            <span class="font-mono text-[10px] ui-faint">${subsCnt} swap(s)</span>
          </div>
          <div class="text-[10px] ui-faint mt-0.5">${item.updatedAt ? new Date(item.updatedAt).toLocaleString() : ''}</div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" data-saved-load="${idx}" class="px-2.5 py-1 rounded-lg bg-[#172230] hover:bg-slate-700 text-[11px] font-bold text-white transition">${t('btn_load')}</button>
          <button type="button" data-saved-overwrite="${idx}" class="px-2.5 py-1 rounded-lg ui-card border text-[11px] font-semibold ui-text transition">${t('btn_overwrite')}</button>
          <button type="button" data-saved-del="${idx}" class="px-2 py-1 rounded-lg ui-card border text-[11px] font-semibold text-rose-600 transition">${t('btn_delete')}</button>
        </div>
      </div>`;
    }).join('');

    list.querySelectorAll('[data-saved-load]').forEach(btn => {
      btn.addEventListener('click', () => {
        const itm = savedConfigs[Number(btn.dataset.savedLoad)];
        if (!itm) return;
        cfg = { ...clone(SCRIPT_DEFAULTS), ...clone(itm.cfg) };
        configName = itm.name;
        extraLinesText = itm.extraLinesText || '';
        includeInstallInTxt = !!itm.includeInstallInTxt;
        syncInputsFromState(); renderAll();
        document.getElementById('savedModal').classList.add('hidden');
        showToast(t('toast_loaded', { name: itm.name }), 'success');
      });
    });
    list.querySelectorAll('[data-saved-overwrite]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.savedOverwrite);
        savedConfigs[idx] = { name: savedConfigs[idx].name, cfg: clone(cfg), extraLinesText, includeInstallInTxt, updatedAt: Date.now() };
        persistSavedConfigs(); renderSavedConfigsList();
        showToast(t('toast_saved', { name: savedConfigs[idx].name }), 'success');
      });
    });
    list.querySelectorAll('[data-saved-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        savedConfigs.splice(Number(btn.dataset.savedDel), 1);
        persistSavedConfigs(); renderSavedConfigsList(); renderAll();
      });
    });
  }

  function saveCurrentToBrowser(name) {
    const clean = sanitizeFilename(name);
    configName = clean;
    const entry = { name: clean, cfg: clone(cfg), extraLinesText, includeInstallInTxt, updatedAt: Date.now() };
    const i = savedConfigs.findIndex(x => x.name.toLowerCase() === clean.toLowerCase());
    if (i !== -1) savedConfigs[i] = entry; else savedConfigs.unshift(entry);
    persistSavedConfigs(); syncInputsFromState(); renderAll();
    showToast(t('toast_saved', { name: clean }), 'success');
  }

  function showToast(msg, type = 'info') {
    const box = document.getElementById('toastContainer');
    const el = document.createElement('div');
    const cls = type === 'error' ? 'bg-rose-700 text-white' : type === 'success' ? 'bg-emerald-700 text-white' : 'bg-[#172230] text-white';
    el.className = `pointer-events-auto px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold transition-all duration-200 translate-y-2 opacity-0 ${cls}`;
    el.textContent = msg;
    box.appendChild(el);
    requestAnimationFrame(() => el.classList.remove('translate-y-2', 'opacity-0'));
    setTimeout(() => { el.classList.add('opacity-0', 'translate-y-2'); setTimeout(() => el.remove(), 220); }, 2600);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).catch(() => {}); return true; }
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.top = '-9999px';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta); return ok;
  }

  function setupTooltips() {
    const tipEl = document.getElementById('globalHelpTooltip');
    const show = btn => {
      const k = btn.dataset.tip; if (!k) return;
      tipEl.textContent = t(k); tipEl.classList.remove('hidden');
      const r = btn.getBoundingClientRect();
      tipEl.style.top = `${Math.max(8, r.bottom + 8)}px`;
      tipEl.style.left = `${Math.min(window.innerWidth - tipEl.offsetWidth - 12, Math.max(12, r.left - 24))}px`;
    };
    const hide = () => tipEl.classList.add('hidden');
    document.addEventListener('mouseover', e => { const b = e.target.closest('.help-tip'); if (b) show(b); });
    document.addEventListener('mouseout', e => { if (e.target.closest('.help-tip')) hide(); });
    document.addEventListener('focusin', e => { const b = e.target.closest('.help-tip'); if (b) show(b); });
    document.addEventListener('focusout', e => { if (e.target.closest('.help-tip')) hide(); });
  }

  /* =====================================================================
     PC BRIDGE CONTROLLER, DIAGNOSTIC & CHARTS
  ===================================================================== */
  function formatElapsed(startedSec) {
    if (!startedSec) return '';
    const diff = Math.max(0, Math.floor(Date.now() / 1000 - startedSec));
    const m = Math.floor(diff / 60), s = diff % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function updateBridgeUI() {
    const dot = document.getElementById('bridgeDot');
    const lbl = document.getElementById('bridgeLabel');
    const bar = document.getElementById('pcControlBar');
    const btnStart = document.getElementById('btnBotStart');
    const btnStop = document.getElementById('btnBotStop');
    const statusPill = document.getElementById('botRunStatusPill');
    const selScript = document.getElementById('selBridgeScript');

    bar.classList.toggle('hidden', !bridgeOnline);

    if (!bridgeOnline) {
      dot.className = 'w-2 h-2 rounded-full bg-slate-400';
      lbl.textContent = t('bridge_offline');
    } else if (bridgeRunning) {
      dot.className = 'w-2 h-2 rounded-full bg-orange-400 animate-pulse';
      lbl.textContent = t('bridge_running');
    } else {
      dot.className = 'w-2 h-2 rounded-full bg-emerald-400';
      lbl.textContent = t('bridge_online');
    }

    if (bridgeOnline) {
      btnStart.disabled = bridgeRunning;
      btnStart.classList.toggle('opacity-50', bridgeRunning);
      btnStop.disabled = !bridgeRunning;

      if (bridgeRunning) {
        const el = formatElapsed(bridgeStartedAt);
        statusPill.textContent = `${t('pc_running_lbl')} · ${bridgeActiveConfig || ''}${el ? ' · ' + el : ''}`;
        statusPill.className = 'px-2.5 py-1 rounded-lg bg-emerald-900/60 border border-emerald-500/50 font-mono text-[11px] font-bold text-emerald-200';
      } else {
        statusPill.textContent = `${t('pc_idle')}${bridgeBotVersion && bridgeBotVersion !== 'none' ? ' · v' + bridgeBotVersion : ''}`;
        statusPill.className = 'px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 font-mono text-[11px] font-semibold text-slate-300';
      }

      if (bridgeScripts.length) {
        const cur = selScript.value;
        selScript.innerHTML = bridgeScripts.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
        if (bridgeScripts.includes(cur)) selScript.value = cur;
      } else {
        selScript.innerHTML = '<option value="">Contest_stable.py (?)</option>';
      }
    }

    const stBox = document.getElementById('bridgeModalStatusBox');
    if (stBox) {
      if (bridgeOnline) {
        stBox.className = 'rounded-xl p-3 border bg-emerald-50 border-emerald-200 text-emerald-800 font-semibold';
        stBox.textContent = `✓ ${t('bridge_online')} (${bridgeUrl})${bridgeBotVersion ? ' · Bot v' + bridgeBotVersion : ''}`;
      } else {
        stBox.className = 'rounded-xl p-3 border ui-subtle ui-text font-semibold';
        stBox.textContent = `• ${t('bridge_offline')} (${bridgeUrl})`;
      }
    }
    refreshUpdateBanner();
  }

  function renderLiveLogs() {
    const box = document.getElementById('pcLogsBox');
    document.getElementById('pcLogCount').textContent = `${liveLogs.length} lines`;
    if (!liveLogs.length) {
      box.innerHTML = '<div class="text-slate-500 italic">Waiting for bot output...</div>';
      return;
    }
    box.innerHTML = liveLogs.map(entry => {
      const txt = entry.text || '';
      let color = 'text-slate-200';
      if (entry.src === 'bridge' || txt.includes('[BRIDGE]')) color = 'text-cyan-300 font-semibold';
      else if (/\[ALERTE\]|\[ARRÊT\]|\[PROBLÈME\]|\[ERROR\]|Traceback/i.test(txt)) color = 'text-amber-300';
      else if (/VICTOIRE|confirmé|détecté|PRÉSENT|Démarré|RECORD/i.test(txt)) color = 'text-emerald-300';
      return `<div class="${color} whitespace-pre-wrap break-words">${escapeHtml(txt)}</div>`;
    }).join('');
    if (document.getElementById('chkLogAutoScroll').checked) {
      box.scrollTop = box.scrollHeight;
    }
  }

  async function bridgeFetch(path, options = {}, timeoutMs = 4000) {
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(`${bridgeUrl}${path}`, { ...options, signal: ctrl.signal });
      clearTimeout(tm);
      return res;
    } catch (err) {
      clearTimeout(tm);
      throw err;
    }
  }

  async function pingBridge(silent) {
    try {
      const res = await bridgeFetch('/health', {}, 1100);
      if (res.ok) {
        const data = await res.json();
        const wasOffline = !bridgeOnline;
        bridgeOnline = true;
        bridgeRunning = !!data.running;
        bridgeBotVersion = data.bot_version || null;
        bridgeScripts = Array.isArray(data.scripts) ? data.scripts : [];
        bridgeActiveConfig = data.active_config || null;
        bridgeStartedAt = data.started_at || null;
        updateBridgeUI();
        if (wasOffline && !silent) showToast(t('toast_bridge_ok'), 'success');
        if (bridgeRunning) await pollBridgeLogs();
        scheduleNextPoll();
        return true;
      }
    } catch (e) {}
    bridgeOnline = false;
    bridgeRunning = false;
    updateBridgeUI();
    if (!silent) showToast(t('toast_bridge_fail'), 'info');
    scheduleNextPoll();
    return false;
  }

  async function pollBridgeLogs() {
    if (!bridgeOnline) return;
    try {
      const res = await bridgeFetch(`/logs?since=${bridgeLogSeq}`, {}, 1500);
      if (!res.ok) return;
      const data = await res.json();
      bridgeRunning = !!data.running;
      bridgeActiveConfig = data.active_config || null;
      bridgeStartedAt = data.started_at || null;
      if (Array.isArray(data.lines) && data.lines.length) {
        data.lines.forEach(line => {
          if (line.seq > bridgeLogSeq) {
            bridgeLogSeq = line.seq;
            liveLogs.push(line);
          }
        });
        if (liveLogs.length > 1500) liveLogs = liveLogs.slice(-1500);
        renderLiveLogs();
      }
      updateBridgeUI();
    } catch (e) {
      bridgeOnline = false;
      bridgeRunning = false;
      updateBridgeUI();
    }
  }

  function scheduleNextPoll() {
    if (bridgePollTimer) clearTimeout(bridgePollTimer);
    const delay = bridgeOnline ? (bridgeRunning ? 550 : 2500) : 3500;
    bridgePollTimer = setTimeout(async () => {
      if (bridgeOnline && bridgeRunning) {
        await pollBridgeLogs();
        scheduleNextPoll();
      } else {
        await pingBridge(true);
      }
    }, delay);
  }

  async function doStartBotViaBridge() {
    if (!bridgeOnline) return;
    const clean = sanitizeFilename(configName);
    const script = document.getElementById('selBridgeScript').value || undefined;
    try {
      const res = await bridgeFetch('/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: clean, content: generateTxt(), script }),
      }, 5000);
      const data = await res.json();
      if (res.ok && data.ok) {
        bridgeRunning = true;
        bridgeActiveConfig = clean;
        bridgeStartedAt = data.started_at || (Date.now() / 1000);
        document.getElementById('pcLogsDrawer').classList.remove('hidden');
        updateBridgeUI();
        showToast(t('toast_bot_started', { name: clean }), 'success');
        await pollBridgeLogs();
        scheduleNextPoll();
      } else {
        showToast(data.message || data.error || 'Start failed', 'error');
      }
    } catch (e) {
      showToast(t('toast_bridge_fail'), 'error');
    }
  }

  async function startBotViaBridge() {
    if (!bridgeOnline) return;
    try {
      const res = await bridgeFetch('/precheck', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adb_folder: cfg.ADB_FOLDER || '',
          adb_serial: cfg.ADB_SERIAL || '',
          window_title: cfg.WINDOW_TITLE || 'LDPlayer',
        }),
      }, 6000);
      if (res.ok) {
        const pc = await res.json();
        if (pc && pc.ok && pc.ready === false && Array.isArray(pc.checks)) {
          const isFr = activeLang === 'fr';
          const list = document.getElementById('precheckList');
          list.innerHTML = pc.checks.map(ch => `
            <div class="rounded-xl border px-3 py-2 flex items-center justify-between gap-2 ${ch.ok ? 'ui-subtle ui-border' : 'bg-amber-50 border-amber-200 text-amber-900'}">
              <div class="min-w-0">
                <div class="font-bold ${ch.ok ? 'ui-text' : ''}">${escapeHtml(isFr ? ch.label_fr : ch.label_en)}</div>
                <div class="font-mono text-[10px] opacity-80 truncate">${escapeHtml(ch.detail || '')}</div>
              </div>
              <span class="px-2 py-0.5 rounded font-mono text-[10px] font-bold shrink-0 ${ch.ok ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'}">${ch.ok ? 'OK' : 'WARN'}</span>
            </div>
          `).join('');
          document.getElementById('precheckModal').classList.remove('hidden');
          return;
        }
      }
    } catch (e) {
      // Fallback for older bridge.py without /precheck
    }
    await doStartBotViaBridge();
  }

  async function triggerOneClickUpdate() {
    if (!bridgeOnline) { showToast(t('toast_bridge_fail'), 'info'); return; }
    const btn = document.getElementById('btnUpdateNow');
    if (btn) btn.disabled = true;
    try {
      const dlUrl = remoteVersionMeta && remoteVersionMeta.download_url ? remoteVersionMeta.download_url : '';
      const res = await bridgeFetch('/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ download_url: dlUrl }),
      }, 15000);
      const data = await res.json();
      if (res.ok && data.ok) {
        updateDismissed = true;
        refreshUpdateBanner();
        showToast(t('toast_updating'), 'success');
        bridgeOnline = false;
        bridgeRunning = false;
        updateBridgeUI();
        setTimeout(() => { updateDismissed = false; pingBridge(true); }, 6500);
      } else {
        showToast(data.message || 'Update failed (use update.bat)', 'error');
      }
    } catch (e) {
      showToast('1-click update requires bridge.py v1.6 (run update.bat once)', 'info');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async function runMediaCleanup(target, mode, minScore) {
    if (!bridgeOnline) return;
    try {
      const res = await bridgeFetch('/cleanup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target, mode, min_score: Number(minScore || 0), keep_records: true }),
      }, 8000);
      const data = await res.json();
      if (res.ok && data.ok) {
        const mb = ((data.freed_bytes || 0) / (1024 * 1024)).toFixed(1);
        showToast(t('toast_cleaned', { n: data.deleted_count || 0, mb }), 'success');
        if (target === 'replays') openReplaysModal();
        else openScreenshotsModal();
      } else {
        showToast(data.error || 'Cleanup failed', 'error');
      }
    } catch (e) {
      showToast('Cleanup requires bridge.py v1.6', 'error');
    }
  }

  async function stopBotViaBridge() {
    if (!bridgeOnline) return;
    try {
      const res = await bridgeFetch('/stop', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }, 6000);
      if (res.ok) {
        bridgeRunning = false;
        await pollBridgeLogs();
        updateBridgeUI();
        showToast(t('toast_bot_stopped'), 'info');
      }
    } catch (e) {
      showToast(t('toast_bridge_fail'), 'error');
    }
  }

  async function saveConfigToPcDisk() {
    if (!bridgeOnline) return;
    const clean = sanitizeFilename(configName);
    try {
      const res = await bridgeFetch('/configs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: clean, content: generateTxt() }),
      }, 4000);
      const data = await res.json();
      if (res.ok && data.ok) showToast(t('toast_pc_saved', { name: clean }), 'success');
      else showToast(data.error || 'Save error', 'error');
    } catch (e) {
      showToast(t('toast_bridge_fail'), 'error');
    }
  }

  async function runPcAutoDetect() {
    if (!bridgeOnline) return;
    const panel = document.getElementById('pcDetectPanel');
    const body = document.getElementById('pcDetectBody');
    panel.classList.remove('hidden');
    body.innerHTML = '<div class="ui-faint italic">Scanning LDPlayer / ADB...</div>';
    try {
      const q = cfg.ADB_FOLDER ? `?adb_folder=${encodeURIComponent(cfg.ADB_FOLDER)}` : '';
      const res = await bridgeFetch(`/detect${q}`, {}, 8000);
      const d = await res.json();
      if (!res.ok || !d.ok) throw new Error('Detect failed');

      let changed = false;
      if (d.adb_folders && d.adb_folders.length && (!cfg.ADB_FOLDER || !d.adb_folders.includes(cfg.ADB_FOLDER))) {
        cfg.ADB_FOLDER = d.adb_folders[0]; changed = true;
      }
      const onlineDevs = (d.adb_devices || []).filter(x => x.state === 'device' && x.serial);
      if (onlineDevs.length) { cfg.ADB_SERIAL = onlineDevs[0].serial; changed = true; }
      if (d.windows && d.windows.length) { cfg.WINDOW_TITLE = d.windows[0]; changed = true; }
      if (changed) { includeInstallInTxt = true; syncInputsFromState(); renderAll(); }

      const folderBtns = (d.adb_folders || []).length
        ? d.adb_folders.map(f => `<button type="button" data-pick-adb="${escapeHtml(f)}" class="block w-full text-left px-2 py-1 rounded border font-mono text-[11px] truncate transition ${cfg.ADB_FOLDER === f ? 'bg-emerald-50 border-emerald-400 text-emerald-800 font-bold' : 'ui-card ui-text'}">${escapeHtml(f)}</button>`).join('')
        : '<div class="ui-faint italic">No LDPlayer folder found</div>';

      const devBtns = (d.adb_devices || []).length
        ? d.adb_devices.map(dev => `<button type="button" data-pick-serial="${escapeHtml(dev.serial)}" class="block w-full text-left px-2 py-1 rounded border font-mono text-[11px] truncate transition ${cfg.ADB_SERIAL === dev.serial ? 'bg-emerald-50 border-emerald-400 text-emerald-800 font-bold' : 'ui-card ui-text'}">${escapeHtml(dev.serial || '(none)')} <span class="opacity-70">[${escapeHtml(dev.state)}]</span></button>`).join('')
        : '<div class="ui-faint italic">No ADB device (start LDPlayer & enable ADB)</div>';

      const winBtns = (d.windows || []).length
        ? d.windows.map(w => `<button type="button" data-pick-win="${escapeHtml(w)}" class="block w-full text-left px-2 py-1 rounded border font-mono text-[11px] truncate transition ${cfg.WINDOW_TITLE === w ? 'bg-emerald-50 border-emerald-400 text-emerald-800 font-bold' : 'ui-card ui-text'}">${escapeHtml(w)}</button>`).join('')
        : '<div class="ui-faint italic">No emulator window detected</div>';

      body.innerHTML = `
        <div class="space-y-1"><div class="text-[10px] font-bold uppercase ui-faint">ADB_FOLDER</div>${folderBtns}</div>
        <div class="space-y-1"><div class="text-[10px] font-bold uppercase ui-faint">ADB_SERIAL</div>${devBtns}</div>
        <div class="space-y-1"><div class="text-[10px] font-bold uppercase ui-faint">WINDOW_TITLE</div>${winBtns}</div>
      `;

      body.querySelectorAll('[data-pick-adb]').forEach(b => b.addEventListener('click', () => { cfg.ADB_FOLDER = b.dataset.pickAdb; includeInstallInTxt = true; syncInputsFromState(); renderAll(); runPcAutoDetect(); }));
      body.querySelectorAll('[data-pick-serial]').forEach(b => b.addEventListener('click', () => { if (!b.dataset.pickSerial) return; cfg.ADB_SERIAL = b.dataset.pickSerial; includeInstallInTxt = true; syncInputsFromState(); renderAll(); }));
      body.querySelectorAll('[data-pick-win]').forEach(b => b.addEventListener('click', () => { cfg.WINDOW_TITLE = b.dataset.pickWin; includeInstallInTxt = true; syncInputsFromState(); renderAll(); }));
      showToast(t('toast_detect_ok'), 'success');
    } catch (e) {
      body.innerHTML = '<div class="text-rose-600">Detection failed. Make sure bridge.py is running.</div>';
    }
  }

  async function runPcDiagnostic() {
    const box = document.getElementById('diagResultBox');
    const badge = document.getElementById('diagSummaryBadge');
    if (!bridgeOnline) {
      box.textContent = t('help_diag_offline');
      badge.textContent = '';
      return;
    }
    box.innerHTML = '<div class="italic">Analyse en cours...</div>';
    try {
      const res = await bridgeFetch('/check', {}, 5000);
      const d = await res.json();
      if (!res.ok || !d.ok) throw new Error('Check failed');
      const isFr = activeLang === 'fr';
      badge.textContent = d.ready
        ? (isFr ? `✓ Prêt (Python ${d.python} · Bot v${d.bot_version})` : `✓ Ready (Python ${d.python} · Bot v${d.bot_version})`)
        : (isFr ? `⚠ ${d.missing_required_count} élément(s) requis manquant(s)` : `⚠ ${d.missing_required_count} required item(s) missing`);
      badge.className = d.ready ? 'font-mono text-[11px] font-bold text-emerald-600' : 'font-mono text-[11px] font-bold text-amber-600';

      const pill = (ok, req) => ok
        ? '<span class="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono text-[10px] font-bold">OK</span>'
        : (req
            ? '<span class="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 font-mono text-[10px] font-bold">MANQUANT</span>'
            : '<span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 font-mono text-[10px] font-bold">OPT</span>');

      const modsHtml = (d.modules || []).map(m => `
        <div class="flex items-center justify-between gap-2 py-1 border-b ui-border last:border-0">
          <div><span class="font-mono font-bold ui-text">${escapeHtml(m.name)}</span> <span class="ui-faint">(${escapeHtml(m.desc)})</span></div>
          ${pill(m.ok, m.required)}
        </div>`).join('');

      const filesHtml = (d.files || []).map(f => `
        <div class="flex items-center justify-between gap-2 py-1 border-b ui-border last:border-0">
          <div><span class="font-mono font-bold ui-text">${escapeHtml(f.name)}</span> <span class="ui-faint">(${escapeHtml(f.desc)})</span></div>
          ${pill(f.ok, f.required)}
        </div>`).join('');

      box.innerHTML = `
        <div class="space-y-3">
          <div>
            <div class="text-[10px] font-extrabold uppercase tracking-wider ui-faint mb-1">${isFr ? 'Modules Python' : 'Python Packages'}</div>
            ${modsHtml}
          </div>
          <div>
            <div class="text-[10px] font-extrabold uppercase tracking-wider ui-faint mb-1">${isFr ? 'Fichiers & Gabarits (ressources/)' : 'Files & Templates (ressources/)'}</div>
            ${filesHtml}
          </div>
        </div>`;
    } catch (e) {
      box.innerHTML = '<div class="text-rose-600">Erreur lors du diagnostic (/check). Mettez à jour bridge.py en v1.5.</div>';
    }
  }

  async function openPcConfigsModal() {
    if (!bridgeOnline) return;
    const list = document.getElementById('pcConfigsList');
    list.innerHTML = '<div class="text-xs ui-faint p-4 text-center">Loading...</div>';
    document.getElementById('pcConfigsModal').classList.remove('hidden');
    try {
      const res = await bridgeFetch('/configs', {}, 4000);
      const data = await res.json();
      const items = data.configs || [];
      if (!items.length) {
        list.innerHTML = `<div class="rounded-xl ui-subtle border p-5 text-center text-xs ui-faint">${t('pc_cfg_empty')}</div>`;
        return;
      }
      list.innerHTML = items.map(it => `
        <div class="rounded-xl ui-subtle border p-3 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="font-mono text-xs font-extrabold ui-text truncate">${escapeHtml(it.filename)}</div>
            <div class="text-[10px] ui-faint">${it.size} B · ${new Date(it.mtime * 1000).toLocaleString()}</div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" data-pc-load="${escapeHtml(it.name)}" class="px-2.5 py-1 rounded-lg bg-[#172230] hover:bg-slate-700 text-[11px] font-bold text-white transition">${t('btn_load')}</button>
            <button type="button" data-pc-del="${escapeHtml(it.name)}" class="px-2 py-1 rounded-lg ui-card border text-[11px] font-semibold text-rose-600 transition">${t('btn_delete')}</button>
          </div>
        </div>
      `).join('');

      list.querySelectorAll('[data-pc-load]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const nm = btn.dataset.pcLoad;
          const r = await bridgeFetch(`/configs/${encodeURIComponent(nm)}`, {}, 4000);
          if (r.ok) {
            const d = await r.json();
            importFromText(d.content, d.name);
            document.getElementById('pcConfigsModal').classList.add('hidden');
            showToast(t('toast_loaded', { name: d.name }), 'success');
          }
        });
      });
      list.querySelectorAll('[data-pc-del]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const r = await bridgeFetch(`/configs/${encodeURIComponent(btn.dataset.pcDel)}`, { method: 'DELETE' }, 4000);
          if (r.ok) openPcConfigsModal();
        });
      });
    } catch (e) {
      list.innerHTML = '<div class="text-xs text-rose-600 p-4 text-center">Error loading PC configs.</div>';
    }
  }

  async function openScreenshotsModal() {
    if (!bridgeOnline) return;
    const inpT = document.getElementById('inpCleanScrThreshold');
    if (inpT && cfg.SCREENSHOT_MIN_SCORE > 0) inpT.value = cfg.SCREENSHOT_MIN_SCORE;
    const grid = document.getElementById('screenshotsGrid');
    grid.innerHTML = '<div class="col-span-full text-xs ui-faint p-5 text-center">Loading...</div>';
    document.getElementById('screenshotsModal').classList.remove('hidden');
    try {
      const res = await bridgeFetch('/screenshots', {}, 4000);
      const data = await res.json();
      const items = data.screenshots || [];
      if (!items.length) {
        grid.innerHTML = `<div class="col-span-full rounded-xl ui-subtle border p-6 text-center text-xs ui-faint">${t('pc_scr_empty')}</div>`;
        return;
      }
      grid.innerHTML = items.map(sc => {
        const url = `${bridgeUrl}/screenshots/${encodeURIComponent(sc.filename)}`;
        return `<div class="group rounded-xl overflow-hidden border ui-border ui-subtle hover:border-[#ea6a1f] transition flex flex-col">
          <a href="${url}" target="_blank" rel="noopener" class="aspect-video bg-slate-900 overflow-hidden block">
            <img src="${url}" alt="${escapeHtml(sc.filename)}" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition duration-200" />
          </a>
          <div class="px-2.5 py-2 flex items-center justify-between gap-2 text-[10px]">
            <span class="font-mono font-bold ui-text truncate">${escapeHtml(sc.filename)}</span>
            <div class="flex items-center gap-1.5 shrink-0">
              <span class="ui-faint">${new Date(sc.mtime * 1000).toLocaleDateString()}</span>
              <button type="button" data-scr-del="${escapeHtml(sc.filename)}" class="px-1.5 py-0.5 rounded ui-card border text-rose-600 hover:bg-rose-50 font-bold" title="Delete">×</button>
            </div>
          </div>
        </div>`;
      }).join('');
      grid.querySelectorAll('[data-scr-del]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const r = await bridgeFetch(`/screenshots/${encodeURIComponent(btn.dataset.scrDel)}`, { method: 'DELETE' }, 4000);
          if (r.ok) openScreenshotsModal();
        });
      });
    } catch (e) {
      grid.innerHTML = '<div class="col-span-full text-xs text-rose-600 p-5 text-center">Error loading screenshots.</div>';
    }
  }

  async function openReplaysModal() {
    if (!bridgeOnline) return;
    const inpR = document.getElementById('inpCleanRepThreshold');
    if (inpR && cfg.VIDEO_MIN_SCORE > 0) inpR.value = cfg.VIDEO_MIN_SCORE;
    const list = document.getElementById('replaysList');
    list.innerHTML = '<div class="text-xs ui-faint p-4 text-center">Loading...</div>';
    document.getElementById('replaysModal').classList.remove('hidden');
    try {
      const res = await bridgeFetch('/replays', {}, 4000);
      const data = await res.json();
      const items = data.replays || [];
      if (!items.length) {
        list.innerHTML = `<div class="rounded-xl ui-subtle border p-5 text-center text-xs ui-faint">${t('pc_rep_empty')}</div>`;
        return;
      }
      list.innerHTML = items.map(it => {
        const url = `${bridgeUrl}/replays/${encodeURIComponent(it.filename)}`;
        const mb = (it.size / (1024 * 1024)).toFixed(1);
        return `<div class="rounded-xl ui-subtle border p-3 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="font-mono text-xs font-extrabold ui-text truncate">🎬 ${escapeHtml(it.filename)}</div>
            <div class="text-[10px] ui-faint">${mb} MB · ${new Date(it.mtime * 1000).toLocaleString()}</div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <a href="${url}" target="_blank" rel="noopener" class="px-2.5 py-1 rounded-lg bg-[#172230] hover:bg-slate-700 text-[11px] font-bold text-white transition">${t('btn_download_sm')}</a>
            <button type="button" data-rep-del="${escapeHtml(it.filename)}" class="px-2 py-1 rounded-lg ui-card border text-[11px] font-semibold text-rose-600 transition">${t('btn_delete')}</button>
          </div>
        </div>`;
      }).join('');
      list.querySelectorAll('[data-rep-del]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const r = await bridgeFetch(`/replays/${encodeURIComponent(btn.dataset.repDel)}`, { method: 'DELETE' }, 4000);
          if (r.ok) openReplaysModal();
        });
      });
    } catch (e) {
      list.innerHTML = '<div class="text-xs text-rose-600 p-4 text-center">Error loading replays.</div>';
    }
  }

  /* =====================================================================
     STATISTICS DASHBOARD & SVG CHARTS
  ===================================================================== */
  function fmtNum(n) {
    const v = Number(n || 0);
    return v ? v.toLocaleString(activeLang === 'fr' ? 'fr-FR' : 'en-US') : '—';
  }

  function fmtShortM(n) {
    const v = Number(n || 0);
    if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
    if (v >= 1_000) return `${Math.round(v / 1_000)}k`;
    return String(v);
  }

  function fmtDur(sec) {
    const s = Math.max(0, Math.round(Number(sec || 0)));
    if (!s) return '—';
    return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
  }

  function renderScoreLineChart(container, series) {
    const valid = (series || []).filter(p => p.score > 0);
    if (valid.length < 2) {
      container.innerHTML = `<div class="text-[11px] ui-faint italic py-6 text-center">${activeLang === 'fr' ? 'Au moins 2 victoires avec score requises.' : 'At least 2 scored victories required.'}</div>`;
      return;
    }
    const W = 360, H = 148, padL = 44, padR = 12, padT = 14, padB = 22;
    const vals = valid.map(p => p.score);
    const minV = Math.min(...vals) * 0.92;
    const maxV = Math.max(...vals) * 1.04;
    const avgV = vals.reduce((a, b) => a + b, 0) / vals.length;
    const span = Math.max(1, maxV - minV);
    const xOf = i => padL + (i / (valid.length - 1)) * (W - padL - padR);
    const yOf = v => padT + (1 - (v - minV) / span) * (H - padT - padB);

    const ptsStr = valid.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.score).toFixed(1)}`).join(' ');
    const areaStr = `${xOf(0).toFixed(1)},${H - padB} ${ptsStr} ${xOf(valid.length - 1).toFixed(1)},${H - padB}`;
    const yAvg = yOf(avgV).toFixed(1);

    const dots = valid.map((p, i) => {
      const cx = xOf(i).toFixed(1), cy = yOf(p.score).toFixed(1);
      const fill = p.is_record ? '#f59e0b' : '#ea6a1f';
      const r = p.is_record ? 4.5 : 3;
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="#ffffff" stroke-width="1.2"><title>#${i + 1} (${escapeHtml(p.config)}): ${fmtNum(p.score)}</title></circle>`;
    }).join('');

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="stat-chart-svg w-full h-36">
        <line x1="${padL}" y1="${padT}" x2="${W - padR}" y2="${padT}" class="grid-line" />
        <line x1="${padL}" y1="${yAvg}" x2="${W - padR}" y2="${yAvg}" stroke="#10b981" stroke-width="1.2" stroke-dasharray="4 3" />
        <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" class="grid-line" />
        <text x="${padL - 4}" y="${padT + 3}" text-anchor="end" font-size="9">${fmtShortM(maxV)}</text>
        <text x="${padL - 4}" y="${Number(yAvg) + 3}" text-anchor="end" font-size="9" fill="#10b981">${fmtShortM(avgV)}</text>
        <text x="${padL - 4}" y="${H - padB + 3}" text-anchor="end" font-size="9">${fmtShortM(minV)}</text>
        <polygon points="${areaStr}" fill="#ea6a1f" fill-opacity="0.14" />
        <polyline points="${ptsStr}" fill="none" stroke="#ea6a1f" stroke-width="2.2" stroke-linejoin="round" />
        ${dots}
      </svg>`;
  }

  function renderHitBarChart(container, series) {
    const valid = (series || []).filter(p => p.max_hit > 0).slice(-20);
    if (!valid.length) {
      container.innerHTML = `<div class="text-[11px] ui-faint italic py-6 text-center">${activeLang === 'fr' ? 'Aucune donnée de dégâts pour le moment.' : 'No attack damage data yet.'}</div>`;
      return;
    }
    const W = 360, H = 148, padL = 44, padR = 10, padT = 14, padB = 22;
    const maxV = Math.max(...valid.map(p => p.max_hit)) * 1.08;
    const slotW = (W - padL - padR) / valid.length;
    const barW = Math.max(4, Math.min(20, slotW * 0.68));
    const bestVal = Math.max(...valid.map(p => p.max_hit));

    const bars = valid.map((p, i) => {
      const bh = Math.max(2, (p.max_hit / maxV) * (H - padT - padB));
      const x = padL + i * slotW + (slotW - barW) / 2;
      const y = H - padB - bh;
      const fill = p.max_hit === bestVal ? '#10b981' : '#0e7490';
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="2.5" fill="${fill}"><title>#${i + 1} (${escapeHtml(p.config)}): +${fmtNum(p.max_hit)}</title></rect>`;
    }).join('');

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="stat-chart-svg w-full h-36">
        <line x1="${padL}" y1="${padT}" x2="${W - padR}" y2="${padT}" class="grid-line" />
        <line x1="${padL}" y1="${(padT + H - padB) / 2}" x2="${W - padR}" y2="${(padT + H - padB) / 2}" class="grid-line" />
        <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" class="grid-line" />
        <text x="${padL - 4}" y="${padT + 3}" text-anchor="end" font-size="9">+${fmtShortM(maxV)}</text>
        <text x="${padL - 4}" y="${(padT + H - padB) / 2 + 3}" text-anchor="end" font-size="9">+${fmtShortM(maxV / 2)}</text>
        <text x="${padL - 4}" y="${H - padB + 3}" text-anchor="end" font-size="9">0</text>
        ${bars}
      </svg>`;
  }

  async function loadAndRenderStats() {
    const notice = document.getElementById('statsOfflineNotice');
    const content = document.getElementById('statsContent');
    if (!bridgeOnline) {
      notice.classList.remove('hidden');
      content.classList.add('hidden');
      return;
    }
    notice.classList.add('hidden');
    content.classList.remove('hidden');
    try {
      const params = new URLSearchParams();
      if (selectedStatsSession) params.set('session', selectedStatsSession);
      if (selectedStatsConfig && selectedStatsConfig !== 'all') params.set('config', selectedStatsConfig);
      const q = params.toString() ? `?${params.toString()}` : '';
      const res = await bridgeFetch(`/stats${q}`, {}, 4000);
      if (!res.ok) return;
      const d = await res.json();
      const isFr = activeLang === 'fr';

      const sel = document.getElementById('selStatsSession');
      const opts = [`<option value="all">${isFr ? 'Toutes les sessions' : 'All sessions'} (${d.all_time.total_runs})</option>`];
      (d.sessions || []).forEach(s => {
        const dt = s.started_at ? new Date(s.started_at * 1000).toLocaleString() : s.session_id;
        opts.push(`<option value="${escapeHtml(s.session_id)}">${escapeHtml(dt)} · ${s.victories}W/${s.runs}R</option>`);
      });
      sel.innerHTML = opts.join('');
      sel.value = d.active_session || 'all';
      selectedStatsSession = sel.value;

      const selCfg = document.getElementById('selStatsConfig');
      const cfgOpts = [`<option value="all">${isFr ? 'Toutes les équipes' : 'All teams / configs'}</option>`];
      (d.configs || []).forEach(cn => {
        cfgOpts.push(`<option value="${escapeHtml(cn)}">${escapeHtml(cn)}</option>`);
      });
      selCfg.innerHTML = cfgOpts.join('');
      selCfg.value = d.active_config || 'all';
      selectedStatsConfig = selCfg.value;

      const s = d.summary || {};
      const kpi = document.getElementById('statsKpiGrid');
      if (!s.total_runs) {
        kpi.innerHTML = `<div class="col-span-full rounded-xl ui-subtle border p-5 text-center text-xs ui-faint">${t('stats_empty')}</div>`;
        document.getElementById('statsScoreChart').innerHTML = '';
        document.getElementById('statsHitChart').innerHTML = '';
        document.getElementById('statsCompareBox').classList.add('hidden');
        document.getElementById('statsReasonsBars').innerHTML = '';
        document.getElementById('statsWinsTable').innerHTML = '';
        return;
      }

      const cards = [
        { lbl: isFr ? 'Proc Coach Ukai' : 'Coach Ukai Rate', val: `${s.ukai_rate_pct}%`, sub: `${s.ukai_procs} / ${s.ukai_checked}` },
        { lbl: isFr ? 'Score Moyen (Victoires)' : 'Avg Score (Wins)', val: fmtNum(s.avg_score), sub: `${isFr ? 'Record' : 'Best'}: ${fmtNum(s.best_score)}` },
        { lbl: isFr ? 'Meilleure Attaque' : 'Best Attack', val: s.best_korai_hit ? `+${fmtNum(s.best_korai_hit)}` : '—', sub: s.avg_korai_hit ? `${isFr ? 'Moy.' : 'Avg'}: +${fmtNum(s.avg_korai_hit)}` : '—' },
        { lbl: isFr ? 'Moy. Blocks / Manuels' : 'Avg Blocks / Manual', val: `${s.avg_blocks_deduced} / ${s.avg_kuroo_manual}`, sub: isFr ? 'déduits / manuels' : 'deduced / manual' },
        { lbl: isFr ? 'Victoires' : 'Victories', val: `${s.victories} / ${s.total_runs}`, sub: `${s.win_rate_pct}% · ${s.avg_points} pts` },
        { lbl: isFr ? 'Durée Moy. (Victoire)' : 'Avg Win Duration', val: fmtDur(s.avg_win_duration_s), sub: isFr ? 'par run complète' : 'per full run' },
      ];
      kpi.innerHTML = cards.map(c => `
        <div class="rounded-xl ui-subtle border p-3">
          <div class="text-[10px] font-bold uppercase tracking-wider ui-faint">${c.lbl}</div>
          <div class="font-mono text-sm sm:text-base font-extrabold ui-text mt-1">${c.val}</div>
          <div class="font-mono text-[10px] ui-faint mt-0.5">${c.sub}</div>
        </div>
      `).join('');

      renderScoreLineChart(document.getElementById('statsScoreChart'), d.win_series || []);
      renderHitBarChart(document.getElementById('statsHitChart'), d.win_series || []);

      const cmpList = d.config_comparison || [];
      const cmpBox = document.getElementById('statsCompareBox');
      if (cmpList.length >= 1) {
        cmpBox.classList.remove('hidden');
        document.getElementById('statsCompareTable').innerHTML = `
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b ui-border text-[10px] uppercase ui-faint">
                <th class="py-1.5 pr-2">${isFr ? 'Équipe / Config' : 'Team / Config'}</th>
                <th class="py-1.5 pr-2">W / Runs</th>
                <th class="py-1.5 pr-2">${isFr ? 'Score Moy.' : 'Avg Score'}</th>
                <th class="py-1.5 pr-2">Record</th>
                <th class="py-1.5 pr-2">${isFr ? 'Max Att.' : 'Best Hit'}</th>
                <th class="py-1.5">Ukai %</th>
              </tr>
            </thead>
            <tbody class="divide-y ui-border font-mono text-[11px]">
              ${cmpList.map((row, i) => `<tr>
                <td class="py-1.5 pr-2 font-bold ui-text">${i === 0 && cmpList.length > 1 ? '🥇 ' : ''}${escapeHtml(row.config)}</td>
                <td class="py-1.5 pr-2 ui-muted">${row.victories}/${row.total_runs}</td>
                <td class="py-1.5 pr-2 font-bold text-[#ea6a1f]">${fmtNum(row.avg_score)}</td>
                <td class="py-1.5 pr-2 ui-text">${fmtNum(row.best_score)}</td>
                <td class="py-1.5 pr-2 text-emerald-600 dark:text-emerald-400">${row.best_korai_hit ? '+' + fmtNum(row.best_korai_hit) : '—'}</td>
                <td class="py-1.5 ui-muted">${row.ukai_rate_pct}%</td>
              </tr>`).join('')}
            </tbody>
          </table>`;
      } else {
        cmpBox.classList.add('hidden');
      }

      const reasons = Object.entries(s.reasons || {}).sort((a, b) => b[1] - a[1]);
      document.getElementById('statsReasonsBars').innerHTML = reasons.map(([k, cnt]) => {
        const pct = Math.round((100 * cnt) / s.total_runs);
        const barCls = k === 'VICTOIRE' ? 'bg-emerald-500' : k === 'UKAI_ABSENT' ? 'bg-slate-400' : 'bg-[#ea6a1f]';
        return `<div class="space-y-0.5">
          <div class="flex justify-between font-mono text-[11px]">
            <span class="font-bold ui-text">${escapeHtml(k)}</span>
            <span class="ui-faint">${cnt} (${pct}%)</span>
          </div>
          <div class="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div class="h-full ${barCls}" style="width:${pct}%"></div>
          </div>
        </div>`;
      }).join('');

      const wins = d.recent_wins || [];
      if (!wins.length) {
        document.getElementById('statsWinsTable').innerHTML = `<div class="ui-faint italic">${isFr ? 'Aucune victoire sur cette sélection.' : 'No victories in this selection.'}</div>`;
      } else {
        document.getElementById('statsWinsTable').innerHTML = `
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b ui-border text-[10px] uppercase ui-faint">
                <th class="py-1.5 pr-2">Date</th>
                <th class="py-1.5 pr-2">Config</th>
                <th class="py-1.5 pr-2">Score</th>
                <th class="py-1.5 pr-2">${isFr ? 'Max Att.' : 'Best Hit'}</th>
                <th class="py-1.5 pr-2">Pts</th>
                <th class="py-1.5">Media</th>
              </tr>
            </thead>
            <tbody class="divide-y ui-border font-mono text-[11px]">
              ${wins.map(w => `<tr>
                <td class="py-1.5 pr-2 ui-faint whitespace-nowrap">${w.ts ? new Date(w.ts * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                <td class="py-1.5 pr-2 ui-muted truncate max-w-[110px]">${escapeHtml(w.config || 'default')}</td>
                <td class="py-1.5 pr-2 font-bold ui-text">${fmtNum(w.final_score)}${w.is_record ? ' 🏆' : ''}</td>
                <td class="py-1.5 pr-2 text-emerald-600 dark:text-emerald-400">${w.max_korai_hit ? '+' + fmtNum(w.max_korai_hit) : '—'}</td>
                <td class="py-1.5 pr-2 ui-muted">${w.points || 0}</td>
                <td class="py-1.5 whitespace-nowrap">
                  ${w.screenshot ? `<a href="${bridgeUrl}/screenshots/${encodeURIComponent(w.screenshot)}" target="_blank" rel="noopener" class="text-[#0e7490] dark:text-cyan-400 hover:underline mr-2">PNG</a>` : ''}
                  ${w.replay ? `<a href="${bridgeUrl}/replays/${encodeURIComponent(w.replay)}" target="_blank" rel="noopener" class="text-[#ea6a1f] hover:underline font-bold">MP4</a>` : ''}
                </td>
              </tr>`).join('')}
            </tbody>
          </table>`;
      }
    } catch (e) {}
  }

  function exportStatsFile(fmt) {
    if (!bridgeOnline) return;
    const params = new URLSearchParams({ format: fmt });
    if (selectedStatsSession) params.set('session', selectedStatsSession);
    if (selectedStatsConfig && selectedStatsConfig !== 'all') params.set('config', selectedStatsConfig);
    window.open(`${bridgeUrl}/stats/export?${params.toString()}`, '_blank', 'noopener');
  }

  function handleFileUpload(file) {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      const n = importFromText(String(r.result || ''), file.name);
      if (n > 0) {
        document.getElementById('importModal').classList.add('hidden');
        showToast(t('toast_imported', { n }), 'success');
      }
    };
    r.readAsText(file, 'utf-8');
  }

  /* =====================================================================
     EVENT WIRING
  ===================================================================== */
  function wireEvents() {
    document.getElementById('btnThemeToggle').addEventListener('click', toggleTheme);
    document.getElementById('btnLangFR').addEventListener('click', () => { activeLang = 'fr'; try { localStorage.setItem(STORAGE_LANG_KEY, 'fr'); } catch (e) {} applyLanguage(); renderAll(); updateBridgeUI(); });
    document.getElementById('btnLangEN').addEventListener('click', () => { activeLang = 'en'; try { localStorage.setItem(STORAGE_LANG_KEY, 'en'); } catch (e) {} applyLanguage(); renderAll(); updateBridgeUI(); });
    document.getElementById('configNameInput').addEventListener('input', e => { configName = e.target.value; renderSidebarAndPreview(); persistDraft(); });

    document.getElementById('btnDismissUpdate').addEventListener('click', () => { updateDismissed = true; refreshUpdateBanner(); });
    document.getElementById('btnUpdateNow').addEventListener('click', triggerOneClickUpdate);
    document.getElementById('btnOpenHelp').addEventListener('click', () => {
      document.getElementById('helpModal').classList.remove('hidden');
      if (bridgeOnline) runPcDiagnostic();
    });
    document.getElementById('btnCloseHelp').addEventListener('click', () => document.getElementById('helpModal').classList.add('hidden'));
    document.getElementById('btnRunDiagnostic').addEventListener('click', runPcDiagnostic);

    document.getElementById('btnBridgePing').addEventListener('click', () => {
      document.getElementById('inpBridgeUrl').value = bridgeUrl;
      updateBridgeUI();
      document.getElementById('bridgeModal').classList.remove('hidden');
      pingBridge(true);
    });
    document.getElementById('btnCloseBridgeModal').addEventListener('click', () => document.getElementById('bridgeModal').classList.add('hidden'));
    document.getElementById('btnRetryBridge').addEventListener('click', async () => {
      const val = (document.getElementById('inpBridgeUrl').value || '').trim().replace(/\/+$/, '');
      if (/^https?:\/\//.test(val)) {
        bridgeUrl = val;
        try { localStorage.setItem(STORAGE_BRIDGE_URL_KEY, bridgeUrl); } catch (e) {}
      }
      const ok = await pingBridge(false);
      if (ok) document.getElementById('bridgeModal').classList.add('hidden');
    });

    document.getElementById('btnBotStart').addEventListener('click', startBotViaBridge);
    document.getElementById('btnBotStop').addEventListener('click', stopBotViaBridge);
    document.getElementById('btnPcDetect').addEventListener('click', runPcAutoDetect);
    document.getElementById('btnCloseDetect').addEventListener('click', () => document.getElementById('pcDetectPanel').classList.add('hidden'));
    document.getElementById('btnPcSaveDisk').addEventListener('click', saveConfigToPcDisk);
    document.getElementById('btnPcConfigs').addEventListener('click', openPcConfigsModal);
    document.getElementById('btnClosePcConfigs').addEventListener('click', () => document.getElementById('pcConfigsModal').classList.add('hidden'));
    document.getElementById('btnPcScreenshots').addEventListener('click', openScreenshotsModal);
    document.getElementById('btnRefreshScreens').addEventListener('click', openScreenshotsModal);
    document.getElementById('btnCloseScreenshots').addEventListener('click', () => document.getElementById('screenshotsModal').classList.add('hidden'));
    document.getElementById('btnPcReplays').addEventListener('click', openReplaysModal);
    document.getElementById('btnRefreshReplays').addEventListener('click', openReplaysModal);
    document.getElementById('btnCloseReplays').addEventListener('click', () => document.getElementById('replaysModal').classList.add('hidden'));
    document.getElementById('btnCleanScrNonRec').addEventListener('click', () => runMediaCleanup('screenshots', 'non_records', 0));
    document.getElementById('btnCleanScrBelow').addEventListener('click', () => runMediaCleanup('screenshots', 'below_score', document.getElementById('inpCleanScrThreshold').value));
    document.getElementById('btnCleanRepNonRec').addEventListener('click', () => runMediaCleanup('replays', 'non_records', 0));
    document.getElementById('btnCleanRepBelow').addEventListener('click', () => runMediaCleanup('replays', 'below_score', document.getElementById('inpCleanRepThreshold').value));
    document.getElementById('btnClosePrecheck').addEventListener('click', () => document.getElementById('precheckModal').classList.add('hidden'));
    document.getElementById('btnPrecheckCancel').addEventListener('click', () => document.getElementById('precheckModal').classList.add('hidden'));
    document.getElementById('btnPrecheckForce').addEventListener('click', () => {
      document.getElementById('precheckModal').classList.add('hidden');
      doStartBotViaBridge();
    });

    document.getElementById('inpPlayerName').addEventListener('input', e => { cfg.PLAYER_NAME = e.target.value.trim(); renderAll(); });
    document.getElementById('chkWhClub').addEventListener('change', e => { cfg.WEBHOOK_CLUB_ENABLED = e.target.checked; renderAll(); });
    document.getElementById('chkWhPersonal').addEventListener('change', e => { cfg.WEBHOOK_PERSONAL_ENABLED = e.target.checked; renderAll(); });
    document.getElementById('inpWebhookUrl').addEventListener('input', e => { cfg.DISCORD_WEBHOOK_URL = e.target.value.trim(); renderAll(); });
    document.getElementById('selWebhookLang').addEventListener('change', e => { cfg.WEBHOOK_LANG = e.target.value; renderAll(); });
    document.getElementById('btnTestWebhook').addEventListener('click', async () => {
      if (!bridgeOnline) { showToast(t('toast_bridge_fail'), 'info'); return; }
      try {
        const res = await bridgeFetch('/webhook/test', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: cfg.DISCORD_WEBHOOK_URL || '', lang: cfg.WEBHOOK_LANG || 'fr' }),
        }, 10000);
        const data = await res.json();
        if (res.ok && data.ok) showToast(t('toast_wh_ok'), 'success');
        else showToast(data.message || 'Webhook error', 'error');
      } catch (e) { showToast(t('toast_bridge_fail'), 'error'); }
    });

    document.getElementById('selStatsSession').addEventListener('change', e => { selectedStatsSession = e.target.value; loadAndRenderStats(); });
    document.getElementById('selStatsConfig').addEventListener('change', e => { selectedStatsConfig = e.target.value; loadAndRenderStats(); });
    document.getElementById('btnExportStatsCsv').addEventListener('click', () => exportStatsFile('csv'));
    document.getElementById('btnExportStatsJson').addEventListener('click', () => exportStatsFile('json'));
    document.getElementById('btnRefreshStats').addEventListener('click', loadAndRenderStats);
    document.getElementById('btnClearStats').addEventListener('click', async () => {
      if (!bridgeOnline) return;
      const r = await bridgeFetch('/stats', { method: 'DELETE' }, 4000);
      if (r.ok) { selectedStatsSession = ''; selectedStatsConfig = 'all'; loadAndRenderStats(); showToast(t('toast_stats_cleared'), 'info'); }
    });

    document.getElementById('btnPcDownloadLog').addEventListener('click', () => window.open(`${bridgeUrl}/log_detailed`, '_blank', 'noopener'));
    document.getElementById('btnToggleLogs').addEventListener('click', () => {
      const d = document.getElementById('pcLogsDrawer');
      d.classList.toggle('hidden');
      if (!d.classList.contains('hidden')) { renderLiveLogs(); pollBridgeLogs(); }
    });
    document.getElementById('btnCopyLiveLogs').addEventListener('click', () => { copyText(liveLogs.map(x => x.text).join('\n')); showToast(t('toast_logs_copied'), 'success'); });
    document.getElementById('btnClearLiveLogs').addEventListener('click', async () => {
      liveLogs = []; renderLiveLogs();
      try { await bridgeFetch('/clear_logs', { method: 'POST', body: '{}' }, 2000); } catch (e) {}
    });

    document.querySelectorAll('.mode-tab').forEach(btn => btn.addEventListener('click', () => { cfg.GAME_MODE = btn.dataset.mode; renderAll(); }));
    document.querySelectorAll('.settings-tab').forEach(btn => btn.addEventListener('click', () => {
      activeSettingsTab = btn.dataset.settingsTab; renderSettingsTabs();
      if (activeSettingsTab === 'stats') loadAndRenderStats();
    }));

    document.getElementById('btnCourtModeRoles').addEventListener('click', () => { courtMode = 'roles'; pendingBench = null; renderCourt(); });
    document.getElementById('btnCourtModeSubs').addEventListener('click', () => { courtMode = 'subs'; previewRotations = 0; renderCourt(); });
    document.getElementById('btnGoToSubs').addEventListener('click', () => { courtMode = 'subs'; previewRotations = 0; renderCourt(); });
    document.getElementById('btnRotateStep').addEventListener('click', () => { previewRotations = (previewRotations + 1) % 6; renderCourt(); });
    document.getElementById('btnRotateReset').addEventListener('click', () => { previewRotations = 0; renderCourt(); });
    document.getElementById('inpActiveSubTurn').addEventListener('input', e => {
      cfg[`SUBS_${activeWave}_TURN`] = Math.max(0, Math.min(20, parseInt(e.target.value, 10) || 0)); renderAll();
    });
    document.getElementById('btnClearActiveWave').addEventListener('click', () => { cfg[`SUBS_${activeWave}`] = []; pendingBench = null; renderAll(); });

    document.getElementById('chkConcedeFirst').addEventListener('change', e => {
      cfg.CONCEDE_FIRST_POINT = e.target.checked;
      if (cfg.CONCEDE_FIRST_POINT) {
        cfg.TANAKA_ON_SECOND_POINT = false;
        const anyAtZero = [1, 2, 3, 4].some(w => cfg[`SUBS_${w}`].length && cfg[`SUBS_${w}_TURN`] === 0);
        if (!anyAtZero && cfg.SUBS_1_TURN === 1) {
          cfg.SUBS_1_TURN = 0;
        }
      } else {
        for (let w = 1; w <= 4; w++) {
          if (cfg[`SUBS_${w}_TURN`] === 0) cfg[`SUBS_${w}_TURN`] = 1;
        }
      }
      syncInputsFromState(); renderAll();
    });
    document.getElementById('chkTanakaSecond').addEventListener('change', e => { cfg.TANAKA_ON_SECOND_POINT = e.target.checked; renderAll(); });
    document.getElementById('inpTanakaRally').addEventListener('input', e => { cfg.TANAKA_TAKES_RALLY = Math.max(1, Math.min(10, parseInt(e.target.value, 10) || 1)); renderAll(); });
    document.getElementById('btnTanakaDec').addEventListener('click', () => { cfg.TANAKA_TAKES_RALLY = Math.max(1, cfg.TANAKA_TAKES_RALLY - 1); syncInputsFromState(); renderAll(); });
    document.getElementById('btnTanakaInc').addEventListener('click', () => { cfg.TANAKA_TAKES_RALLY = Math.min(10, cfg.TANAKA_TAKES_RALLY + 1); syncInputsFromState(); renderAll(); });
    document.getElementById('chkTanakaOnCue').addEventListener('change', e => { cfg.TANAKA_ON_CUE = e.target.checked; renderAll(); });
    document.getElementById('chkSkipServErr').addEventListener('change', e => { cfg.SKIP_ON_SERVICE_ERROR = e.target.checked; renderAll(); });
    document.getElementById('chkClickMoral').addEventListener('change', e => { cfg.CLICK_MORAL_BOOST = e.target.checked; renderAll(); });
    document.getElementById('chkDeadRallyOnce').addEventListener('change', e => { cfg.COUNT_DEAD_RALLY_ONCE = e.target.checked; renderAll(); });

    document.getElementById('chkUkai').addEventListener('change', e => { cfg.CHECK_UKAI = e.target.checked; renderAll(); });
    document.getElementById('chkManualKuroo').addEventListener('change', e => { cfg.MANUAL_KUROO_BLOCK = e.target.checked; renderAll(); });
    document.getElementById('inpKurooTurn').addEventListener('input', e => { cfg.MANUAL_KUROO_BLOCK_TURN = Math.max(0, Math.min(20, parseInt(e.target.value, 10) || 0)); renderAll(); });
    document.getElementById('selUkaiMissing').addEventListener('change', e => { cfg.UKAI_MISSING = e.target.value; renderAll(); });
    document.getElementById('chkKogane').addEventListener('change', e => { cfg.KOGANE = e.target.checked; renderAll(); });
    document.getElementById('inpKoganeTurn').addEventListener('input', e => { cfg.KOGANE_TURN = Math.max(0, parseInt(e.target.value, 10) || 0); renderAll(); });
    document.getElementById('selKoganeUnlocks').addEventListener('change', e => { cfg.KOGANE_UNLOCKS_SUB = Number(e.target.value) || 0; renderAll(); });
    document.getElementById('chkAone').addEventListener('change', e => { cfg.AONE = e.target.checked; renderAll(); });
    document.getElementById('inpAoneTurn').addEventListener('input', e => { cfg.AONE_TURN = Math.max(0, parseInt(e.target.value, 10) || 0); renderAll(); });
    document.getElementById('chkFutakuchi').addEventListener('change', e => { cfg.FUTAKUCHI = e.target.checked; renderAll(); });
    document.getElementById('inpFutakuchiTurn').addEventListener('input', e => { cfg.FUTAKUCHI_TURN = Math.max(0, parseInt(e.target.value, 10) || 0); renderAll(); });
    document.getElementById('selFutakuchiAttacks').addEventListener('change', e => {
      cfg.FUTAKUCHI_ATTACKS = Number(e.target.value) === 2 ? 2 : 1;
      if (cfg.FUTAKUCHI_ATTACKS === 2 && cfg.FUTAKUCHI_TURN_2 === cfg.FUTAKUCHI_TURN) {
        cfg.FUTAKUCHI_TURN_2 = cfg.FUTAKUCHI_TURN + 1;
        document.getElementById('inpFutakuchiTurn2').value = cfg.FUTAKUCHI_TURN_2;
      }
      renderAll();
    });
    document.getElementById('inpFutakuchiTurn2').addEventListener('input', e => { cfg.FUTAKUCHI_TURN_2 = Math.max(0, parseInt(e.target.value, 10) || 0); renderAll(); });
    document.getElementById('chkFutakuchiBlock').addEventListener('change', e => { cfg.FUTAKUCHI_BLOCK = e.target.checked; renderAll(); });
    document.getElementById('chkFutakuchiBadServe').addEventListener('change', e => { cfg.FUTAKUCHI_BAD_SERVE = e.target.checked; renderAll(); });
    document.getElementById('inpFutakuchiBadDelay').addEventListener('input', e => {
      const ms = parseFloat(e.target.value);
      if (Number.isFinite(ms)) cfg.FUTAKUCHI_BAD_SERVE_DELAY = Math.max(0, Math.min(1.5, ms / 1000));
      renderAll();
    });

    document.getElementById('chkIssueReset').addEventListener('change', e => { cfg.ENABLE_ISSUE_RESET = e.target.checked; renderAll(); });
    document.getElementById('inpIssueLimit').addEventListener('input', e => { cfg.ISSUE_LIMIT = Math.max(0, parseInt(e.target.value, 10) || 0); renderAll(); });
    document.getElementById('inpNoAbandonContre').addEventListener('input', e => { cfg.NO_ABANDON_SCORE_CONTRE = Math.max(0, parseInt(e.target.value, 10) || 0); renderAll(); });
    document.getElementById('chkNoKoraiReset').addEventListener('change', e => { cfg.ENABLE_NO_KORAI_RESET = e.target.checked; renderAll(); });
    document.getElementById('inpNoKoraiLimit').addEventListener('input', e => { cfg.NO_KORAI_LIMIT = Math.max(0, parseInt(e.target.value, 10) || 0); renderAll(); });
    document.getElementById('inpNoAbandonKorai').addEventListener('input', e => { cfg.NO_ABANDON_SCORE_KORAI = Math.max(0, parseInt(e.target.value, 10) || 0); renderAll(); });
    document.getElementById('inpOppLimit').addEventListener('input', e => { cfg.OPPONENT_POINTS_LIMIT = Math.max(0, parseInt(e.target.value, 10) || 0); renderAll(); });
    document.getElementById('inpNoAbandonConcede').addEventListener('input', e => { cfg.NO_ABANDON_SCORE_CONCEDE = Math.max(0, parseInt(e.target.value, 10) || 0); renderAll(); });
    document.getElementById('inpRelaunchEvery').addEventListener('input', e => { cfg.RELAUNCH_EVERY_N_RESETS = Math.max(0, parseInt(e.target.value, 10) || 0); renderAll(); });

    document.getElementById('chkIncludeInstall').addEventListener('change', e => { includeInstallInTxt = e.target.checked; renderAll(); });
    document.getElementById('inpAdbFolder').addEventListener('input', e => { cfg.ADB_FOLDER = e.target.value; renderAll(); });
    document.getElementById('inpAdbSerial').addEventListener('input', e => { cfg.ADB_SERIAL = e.target.value; renderAll(); });
    document.getElementById('inpWindowTitle').addEventListener('input', e => { cfg.WINDOW_TITLE = e.target.value; renderAll(); });
    document.getElementById('selScriptLang').addEventListener('change', e => { cfg.LANG = e.target.value; renderAll(); });
    document.getElementById('chkShowTimestamps').addEventListener('change', e => { cfg.SHOW_TIMESTAMPS = e.target.checked; renderAll(); });
    document.querySelectorAll('[data-adv-num]').forEach(el => {
      el.addEventListener('input', () => { const v = parseFloat(el.value); if (Number.isFinite(v)) cfg[el.dataset.advNum] = v; renderAll(); });
    });
    document.querySelectorAll('[data-adv-bool]').forEach(el => {
      el.addEventListener('change', () => { cfg[el.dataset.advBool] = el.checked; renderAll(); });
    });
    document.getElementById('inpExtraLines').addEventListener('input', e => { extraLinesText = e.target.value; renderAll(); });

    document.getElementById('btnExportMinimal').addEventListener('click', () => { exportMode = 'minimal'; renderSidebarAndPreview(); persistDraft(); });
    document.getElementById('btnExportFull').addEventListener('click', () => { exportMode = 'full'; renderSidebarAndPreview(); persistDraft(); });
    document.getElementById('btnCopyTxt').addEventListener('click', () => { copyText(generateTxt()); showToast(t('toast_copied_txt'), 'success'); });
    document.getElementById('btnCopyCmd').addEventListener('click', () => { copyText(document.getElementById('launchCmdPreview').textContent); showToast(t('toast_copied_cmd'), 'success'); });
    document.getElementById('btnDownloadTxt').addEventListener('click', () => {
      const clean = sanitizeFilename(configName);
      const blob = new Blob([generateTxt()], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `${clean}.txt`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 500);
      showToast(t('toast_downloaded', { name: clean }), 'success');
    });
    document.getElementById('btnCopyShareLink').addEventListener('click', () => {
      const base = window.location.href.split('#')[0];
      const code = `#cfg=${encodeShareHash()}`;
      copyText(base.startsWith('http') ? `${base}${code}` : code);
      showToast(t('toast_copied_link'), 'success');
    });

    document.getElementById('btnResetAll').addEventListener('click', () => {
      cfg = clone(SCRIPT_DEFAULTS); extraLinesText = ''; previewRotations = 0; pendingBench = null;
      syncInputsFromState(); renderAll(); showToast(t('toast_reset'), 'info');
    });

    document.getElementById('btnOpenSaved').addEventListener('click', () => {
      document.getElementById('saveConfigNameInput').value = sanitizeFilename(configName);
      renderSavedConfigsList();
      document.getElementById('savedModal').classList.remove('hidden');
    });
    document.getElementById('btnCloseSaved').addEventListener('click', () => document.getElementById('savedModal').classList.add('hidden'));
    document.getElementById('btnQuickSave').addEventListener('click', () => saveCurrentToBrowser(configName));
    document.getElementById('saveConfigForm').addEventListener('submit', e => {
      e.preventDefault();
      saveCurrentToBrowser(document.getElementById('saveConfigNameInput').value);
      renderSavedConfigsList();
    });

    document.getElementById('btnOpenImport').addEventListener('click', () => {
      document.getElementById('importTextArea').value = '';
      document.getElementById('importModal').classList.remove('hidden');
    });
    document.getElementById('btnCloseImport').addEventListener('click', () => document.getElementById('importModal').classList.add('hidden'));
    document.getElementById('btnCancelImport').addEventListener('click', () => document.getElementById('importModal').classList.add('hidden'));
    document.getElementById('btnConfirmImport').addEventListener('click', () => {
      const n = importFromText(document.getElementById('importTextArea').value);
      if (n > 0) { document.getElementById('importModal').classList.add('hidden'); showToast(t('toast_imported', { n }), 'success'); }
    });

    const wireDrop = (zone, fileInp) => {
      zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drop-active'); });
      zone.addEventListener('dragleave', () => zone.classList.remove('drop-active'));
      zone.addEventListener('drop', e => {
        e.preventDefault(); zone.classList.remove('drop-active');
        if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFileUpload(e.dataTransfer.files[0]);
      });
      fileInp.addEventListener('change', e => {
        if (e.target.files && e.target.files[0]) handleFileUpload(e.target.files[0]);
        e.target.value = '';
      });
    };
    wireDrop(document.getElementById('quickDropZone'), document.getElementById('hiddenFileInput'));
    wireDrop(document.getElementById('modalDropZone'), document.getElementById('modalFileInput'));
    document.getElementById('btnQuickImportFile').addEventListener('click', () => document.getElementById('hiddenFileInput').click());
    document.getElementById('modalDropZone').addEventListener('click', () => document.getElementById('modalFileInput').click());

    const modals = ['savedModal', 'importModal', 'bridgeModal', 'helpModal', 'pcConfigsModal', 'screenshotsModal', 'replaysModal', 'precheckModal'];
    modals.forEach(id => {
      const m = document.getElementById(id);
      m.addEventListener('click', e => { if (e.target === m) m.classList.add('hidden'); });
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') modals.forEach(id => document.getElementById(id).classList.add('hidden'));
    });
  }

  /* =====================================================================
     INIT
  ===================================================================== */
  applyTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
  applyLanguage();
  setupTooltips();
  wireEvents();
  if (window.location.hash && window.location.hash.includes('#cfg=')) {
    importFromText(window.location.hash);
  } else {
    loadDraft();
    syncInputsFromState();
    renderAll();
  }
  fetchRemoteVersion();
  pingBridge(true);
})();
