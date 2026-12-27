// Which game the app is. Razvan, 2026-12-27: only the LIGHTS OUT heroes (Dot, Gulp, Nap) play; everything the game had
// before (the ladder, coins, stars, the Star Road, the gifts, the Daily, the event, the book, challenge links) stays and
// works with them. LIGHTS_OUT true is that game. false is the game of before (Classic), with its own cast and its own
// save; the two never write each other's save (config/progress.js).
// It is fixed when the app loads: the cast, the cards and the level gifts are built from it once. The tests of Classic run
// with it off (vitest sets VITEST); a test of the new game mocks this file, and GAME=lights-out npm test turns it on for all.
const env = typeof process !== "undefined" ? process.env ?? {} : {};
export const LIGHTS_OUT = !env.VITEST || env.GAME === "lights-out";
