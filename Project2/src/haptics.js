// Cross-Platform Haptics Engine:
// 1. iPhone / iOS 17.4–18+ Safari & WebKit: Dual-channel native Taptic Engine via layout-active
//    <input type="checkbox" switch> + <label> pool AND direct-tap button switch bindings!
// 2. Android / Chromium / Firefox: Standard Web Vibration API (navigator.vibrate) waveforms!
// 3. Smart priority + cooldown throttling so rapid roguelike combat feels crisp, never muddy!

const STORAGE_KEY = "starlight_sanctuary_haptics_v1";

// Distinct rhythmic profiles:
// - iosOffsets: millisecond offsets for chained Taptic Engine switch clicks
// - android: navigator.vibrate() duration/pause pattern (ms)
// - priority: higher priority interrupts lower pending chains (e.g. hurt / nova > normal hit)
// - cooldown: minimum ms between triggers of the same kind
const HAPTIC_PROFILES = {
  tap:          { iosOffsets: [0],               android: [10],                       priority: 1, cooldown: 45 },
  ui:           { iosOffsets: [0],               android: [12],                       priority: 1, cooldown: 45 },
  joyEngage:    { iosOffsets: [0],               android: [10],                       priority: 1, cooldown: 90 },
  joyNotch:     { iosOffsets: [0],               android: [8],                        priority: 0, cooldown: 120 },
  joySprint:    { iosOffsets: [0],               android: [12],                       priority: 1, cooldown: 260 },
  gem:          { iosOffsets: [0],               android: [7],                        priority: 0, cooldown: 125 },
  hit:          { iosOffsets: [0],               android: [10],                       priority: 1, cooldown: 95 },
  shield:       { iosOffsets: [0],               android: [15],                       priority: 2, cooldown: 110 },
  kill:         { iosOffsets: [0],               android: [16],                       priority: 2, cooldown: 110 },
  crit:         { iosOffsets: [0, 56],           android: [20, 26, 26],               priority: 3, cooldown: 140 },
  dash:         { iosOffsets: [0, 58],           android: [18, 28, 22],               priority: 4, cooldown: 140 },
  vortex:       { iosOffsets: [0, 72],           android: [20, 38, 26],               priority: 4, cooldown: 180 },
  meteor:       { iosOffsets: [0, 62],           android: [28, 30, 24],               priority: 3, cooldown: 190 },
  perfectDodge: { iosOffsets: [0, 52, 108],      android: [20, 26, 28, 26, 36],       priority: 5, cooldown: 220 },
  sunbeam:      { iosOffsets: [0, 54, 112, 174], android: [28, 24, 42, 26, 24],       priority: 5, cooldown: 260 },
  nova:         { iosOffsets: [0, 58, 122, 192], android: [34, 28, 48, 30, 28],       priority: 5, cooldown: 260 },
  hurt:         { iosOffsets: [0, 88],           android: [44, 40, 54],               priority: 6, cooldown: 240 },
  eliteKill:    { iosOffsets: [0, 62, 130],      android: [28, 30, 38],               priority: 5, cooldown: 220 },
  levelup:      { iosOffsets: [0, 68, 142],      android: [18, 34, 26, 34, 44],       priority: 6, cooldown: 300 },
  chest:        { iosOffsets: [0, 65, 138],      android: [22, 32, 30, 32, 42],       priority: 6, cooldown: 300 },
  victory:      { iosOffsets: [0, 68, 142, 225], android: [24, 34, 34, 34, 60],       priority: 7, cooldown: 500 },
  bossSpawn:    { iosOffsets: [0, 105, 220],     android: [56, 48, 66],               priority: 7, cooldown: 500 },
  bossKill:     { iosOffsets: [0, 65, 135, 215], android: [48, 36, 56, 36, 68],       priority: 7, cooldown: 500 },
  death:        { iosOffsets: [0, 96, 210],      android: [54, 50, 38, 50, 26],       priority: 7, cooldown: 500 },
};

function detectIOSDevice() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  if (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1) return true;
  return false;
}

function detectTouchCapable() {
  if (typeof window === "undefined") return false;
  const coarse = window.matchMedia?.("(pointer: coarse)")?.matches;
  const ua = navigator.userAgent || "";
  return Boolean(coarse || /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (navigator.maxTouchPoints || 0) > 0);
}

export function createHapticsEngine() {
  const isIOS = detectIOSDevice();
  const isTouch = detectTouchCapable();
  const hasWebVibrate =
    typeof navigator !== "undefined" && typeof navigator.vibrate === "function" && !isIOS;
  const supported = isIOS || hasWebVibrate;

  let enabled = true;
  try {
    const saved = window.localStorage?.getItem(STORAGE_KEY);
    if (saved === "0" || saved === "false") {
      enabled = false;
    } else if (saved === "1" || saved === "true") {
      enabled = true;
    } else if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
      enabled = false;
    }
  } catch {}

  const lastByKind = {};
  let pendingTimers = [];
  let activePriority = -1;
  let activeUntil = 0;

  // Layout-rendered (NEVER display:none!) iOS 17.4+/18+ <input type="checkbox" switch> Taptic Engine rig
  let iosHost = null;
  const iosPool = [];
  const directSwitches = [];
  let poolCursor = 0;

  function ensureIOSHost() {
    if (iosHost || typeof document === "undefined" || !document.body) return;
    iosHost = document.createElement("div");
    iosHost.id = "ios-haptics-host";
    iosHost.setAttribute("aria-hidden", "true");
    // Must remain rendered in layout tree (opacity > 0, no display:none/visibility:hidden) so iOS WebKit fires Taptic Engine!
    Object.assign(iosHost.style, {
      position: "fixed",
      left: "0px",
      top: "0px",
      width: "52px",
      height: "36px",
      opacity: "0.0001",
      pointerEvents: "none",
      overflow: "hidden",
      zIndex: "-1",
      contain: "strict",
    });

    // 2 alternating switch inputs so rapid double/triple taps never coalesce in WebKit
    for (let i = 0; i < 2; i++) {
      const id = `ios-haptic-pool-${i}`;
      const input = document.createElement("input");
      input.type = "checkbox";
      input.id = id;
      input.setAttribute("switch", "");
      input.tabIndex = -1;
      input.setAttribute("aria-hidden", "true");
      input.disabled = !enabled;

      const label = document.createElement("label");
      label.htmlFor = id;
      label.tabIndex = -1;
      label.setAttribute("aria-hidden", "true");
      label.textContent = ".";

      iosHost.appendChild(input);
      iosHost.appendChild(label);
      iosPool.push({ input, label });
    }
    document.body.appendChild(iosHost);
  }

  function syncDirectSwitchStates() {
    for (const sw of directSwitches) {
      sw.disabled = !enabled;
    }
    for (const item of iosPool) {
      item.input.disabled = !enabled;
    }
  }

  // Create a dedicated native switch input linked to a <label for="id"> touch button (e.g. Dash / Nova)
  // On iOS 18+, tapping that <label> physically triggers Apple's native Taptic Engine at 0ms latency!
  function registerDirectSwitch(switchId) {
    if (typeof document === "undefined") return null;
    ensureIOSHost();
    if (!iosHost) return null;
    let existing = document.getElementById(switchId);
    if (!existing) {
      existing = document.createElement("input");
      existing.type = "checkbox";
      existing.id = switchId;
      existing.setAttribute("switch", "");
      existing.tabIndex = -1;
      existing.setAttribute("aria-hidden", "true");
      existing.disabled = !enabled;
      iosHost.appendChild(existing);
    }
    if (!directSwitches.includes(existing)) {
      directSwitches.push(existing);
    }
    return existing;
  }

  function fireSingleIOSTap() {
    if (!enabled) return;
    ensureIOSHost();
    if (iosPool.length === 0) return;
    const item = iosPool[poolCursor];
    poolCursor = (poolCursor + 1) % iosPool.length;
    try {
      item.input.disabled = false;
      item.label.click();
    } catch {}
  }

  function clearPending() {
    for (const id of pendingTimers) clearTimeout(id);
    pendingTimers.length = 0;
  }

  function play(kind = "tap", opts = {}) {
    if (!enabled) return false;
    if (typeof document !== "undefined" && document.hidden) return false;
    if (!isIOS && !hasWebVibrate) return false;

    const prof = HAPTIC_PROFILES[kind] || HAPTIC_PROFILES.tap;
    const now = performance.now();
    if (!opts.force && lastByKind[kind] && now - lastByKind[kind] < prof.cooldown) {
      return false;
    }
    // Never let a low-priority hit tick interrupt a higher-priority nova/hurt/levelup pattern!
    if (!opts.force && now < activeUntil && prof.priority < activePriority) {
      return false;
    }

    lastByKind[kind] = now;
    activePriority = prof.priority;

    if (hasWebVibrate) {
      const totalMs = prof.android.reduce((s, v) => s + v, 0);
      activeUntil = now + totalMs;
      try {
        navigator.vibrate(prof.android);
      } catch {}
      return true;
    }

    if (isIOS) {
      clearPending();
      const offsets = prof.iosOffsets || [0];
      const maxOff = offsets[offsets.length - 1] || 0;
      activeUntil = now + maxOff + 35;

      for (let i = 0; i < offsets.length; i++) {
        const delay = offsets[i];
        // If button already triggered hardware tap #0 via direct <label for="switch">, only fire follow-up taps!
        if (i === 0 && delay === 0 && opts.skipFirstOnIOS) continue;
        if (delay <= 0) {
          fireSingleIOSTap();
        } else {
          const tid = setTimeout(() => {
            fireSingleIOSTap();
          }, delay);
          pendingTimers.push(tid);
        }
      }
      return true;
    }

    return false;
  }

  function setEnabled(next) {
    enabled = Boolean(next);
    try {
      window.localStorage?.setItem(STORAGE_KEY, enabled ? "1" : "0");
    } catch {}
    if (!enabled) {
      clearPending();
      if (hasWebVibrate) {
        try {
          navigator.vibrate(0);
        } catch {}
      }
    }
    syncDirectSwitchStates();
    if (enabled) {
      play("ui", { force: true });
    }
    return enabled;
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  function destroy() {
    clearPending();
    if (iosHost && iosHost.parentNode) {
      iosHost.parentNode.removeChild(iosHost);
    }
    iosHost = null;
    iosPool.length = 0;
    directSwitches.length = 0;
  }

  if (isIOS && typeof document !== "undefined" && document.body) {
    ensureIOSHost();
  }

  return {
    isIOS,
    isTouch,
    hasWebVibrate,
    supported,
    isEnabled: () => enabled,
    setEnabled,
    toggle,
    play,
    registerDirectSwitch,
    destroy,
  };
}
