import { load as loadStorage, save as saveStorage } from '../utils/storage.js';

const STORAGE_KEY = 'settings';
const VALID_CONTROL_SCHEMES = new Set(['touch', 'keyboard']);

export const DEFAULT_SETTINGS = Object.freeze({
  soundEnabled: true,
  musicEnabled: true,
  musicVolume: 0.7,
  sfxVolume: 0.8,
  controlScheme: 'touch', // dead key, kept for old saves
  vibration: true,
  leftHanded: false,
  playCounts: true, // anonymous play counts (config/playCounts.js)
  reduceFlashing: null, // true, false, or null = follow the system (prefers-reduced-motion)
});

// currentSettings is the stored object (what is saved). effectiveSettings is what the game reads:
// reduceFlashing resolved against the system setting.
let currentSettings = { ...DEFAULT_SETTINGS };
let systemReduceHint;
let effectiveSettings = toEffective(currentSettings);

function systemReducesMotion() {
  return systemReduceHint ?? globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
}

function toEffective(stored) {
  return Object.freeze({ ...stored, reduceFlashing: stored.reduceFlashing ?? systemReducesMotion() });
}

function asSettingsObject(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value;
  }

  return {};
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function coerceBoolean(value, fallbackValue) {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') {
      return true;
    }
    if (normalized === 'false' || normalized === '0') {
      return false;
    }
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return value !== 0;
  }

  return fallbackValue;
}

function coerceVolume(value, fallbackValue) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return fallbackValue;
  }

  return clamp(numeric, 0, 1);
}

function coerceControlScheme(value, fallbackValue) {
  if (typeof value !== 'string') {
    return fallbackValue;
  }

  const normalized = value.trim().toLowerCase();
  if (!VALID_CONTROL_SCHEMES.has(normalized)) {
    return fallbackValue;
  }

  return normalized;
}

// Only a real boolean is a player choice; anything else means "follow the system".
function coerceTriState(value) {
  return typeof value === 'boolean' ? value : null;
}

function normalizeSettings(rawSettings, fallbackSettings = DEFAULT_SETTINGS) {
  const source = asSettingsObject(rawSettings);
  const fallback = asSettingsObject(fallbackSettings);

  return {
    soundEnabled: coerceBoolean(source.soundEnabled, fallback.soundEnabled ?? DEFAULT_SETTINGS.soundEnabled),
    musicEnabled: coerceBoolean(source.musicEnabled, fallback.musicEnabled ?? DEFAULT_SETTINGS.musicEnabled),
    musicVolume: coerceVolume(source.musicVolume, fallback.musicVolume ?? DEFAULT_SETTINGS.musicVolume),
    sfxVolume: coerceVolume(source.sfxVolume, fallback.sfxVolume ?? DEFAULT_SETTINGS.sfxVolume),
    controlScheme: coerceControlScheme(
      source.controlScheme,
      fallback.controlScheme ?? DEFAULT_SETTINGS.controlScheme
    ),
    vibration: coerceBoolean(source.vibration, fallback.vibration ?? DEFAULT_SETTINGS.vibration),
    leftHanded: coerceBoolean(source.leftHanded, fallback.leftHanded ?? DEFAULT_SETTINGS.leftHanded),
    playCounts: coerceBoolean(source.playCounts, fallback.playCounts ?? DEFAULT_SETTINGS.playCounts),
    reduceFlashing: coerceTriState('reduceFlashing' in source ? source.reduceFlashing : fallback.reduceFlashing),
  };
}

let stored = true;
function persistSettings(settings) {
  stored = saveStorage(STORAGE_KEY, settings);
}

// False when the phone refused the last change: it holds until the game closes.
export const settingsStored = () => stored;

// Reads storage and returns the effective settings. Old saves get the new keys from the defaults; nothing is
// written on load. systemReduce overrides the prefers-reduced-motion query (tests, platform hints).
export function loadSettings({ systemReduce } = {}) {
  const loaded = loadStorage(STORAGE_KEY, {});
  systemReduceHint = typeof systemReduce === 'boolean' ? systemReduce : undefined;
  currentSettings = normalizeSettings(loaded, DEFAULT_SETTINGS);
  effectiveSettings = toEffective(currentSettings);
  return { ...effectiveSettings };
}

// The current effective settings (frozen), without reading storage. Call it at the moment of use.
export function getSettings() {
  return effectiveSettings;
}

// Persists and returns the stored object, so reduceFlashing stays null (follow the system) unless the
// caller sets it. Read getSettings() for the effective value.
export function saveSettings(partialOrFull = {}) {
  currentSettings = normalizeSettings(partialOrFull, currentSettings);
  effectiveSettings = toEffective(currentSettings);
  persistSettings(currentSettings);
  return { ...currentSettings };
}

export function resetSettings() {
  currentSettings = { ...DEFAULT_SETTINGS };
  effectiveSettings = toEffective(currentSettings);
  persistSettings(currentSettings);
  return { ...currentSettings };
}
