// Which game the app shows. Razvan, 2026-12-27: "vreau sa putem folosi in joc doar acesti eroi ... vechiul la arhiva":
// only the LIGHTS OUT heroes (Dot, Gulp, Nap). Classic (the ladder, the old heroes and champions, coins, Daily, event,
// challenge links) is archived: its code and its saves stay untouched, it is only not shown. false brings it back.
// The tests of Classic run with it off (vitest sets VITEST); tests/storyEdition.test.js turns it on.
const underTest = typeof process !== "undefined" && Boolean(process.env?.VITEST);
export const EDITION = { storyOnly: !underTest };
export const storyOnly = () => EDITION.storyOnly;
