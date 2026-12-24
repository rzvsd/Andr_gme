import { load, save } from "../utils/storage.js";

export const VERSUS_MATCH_MODE_STORAGE_KEY = "versus_match_mode";
export const DEFAULT_VERSUS_MATCH_MODE_KEY = "human-vs-bot";

// One mode until online play exists (PRD Phase 6): a mode that does not work is not offered.
// A saved key from an older build ("human-vs-human") falls back to the default.
export const VERSUS_MATCH_MODE_ROSTER = Object.freeze([
  Object.freeze({
    key: "human-vs-bot",
    name: "VS Bot",
    subLabel: "Solo",
    p1Label: "YOU",
    p2Label: "BOT",
    botEnabled: true,
  }),
]);

const VERSUS_MATCH_MODE_MAP = new Map(
  VERSUS_MATCH_MODE_ROSTER.map((mode, index) => [mode.key, Object.freeze({ ...mode, index })])
);

export function getVersusMatchMode(key = DEFAULT_VERSUS_MATCH_MODE_KEY) {
  return VERSUS_MATCH_MODE_MAP.get(key) ?? VERSUS_MATCH_MODE_MAP.get(DEFAULT_VERSUS_MATCH_MODE_KEY);
}

export function isVersusBotMatchMode(key) {
  return getVersusMatchMode(key).botEnabled === true;
}

export function loadSelectedVersusMatchModeKey() {
  const stored = load(VERSUS_MATCH_MODE_STORAGE_KEY, DEFAULT_VERSUS_MATCH_MODE_KEY);
  return getVersusMatchMode(typeof stored === "string" ? stored : DEFAULT_VERSUS_MATCH_MODE_KEY).key;
}

export function saveSelectedVersusMatchModeKey(key) {
  const selectedKey = getVersusMatchMode(key).key;
  save(VERSUS_MATCH_MODE_STORAGE_KEY, selectedKey);
  return selectedKey;
}
