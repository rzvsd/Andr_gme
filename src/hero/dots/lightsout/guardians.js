import bolt from "../champions/bolt.js";
import crater from "../champions/crater.js";
import frost from "../champions/frost.js";
import krag from "../champions/krag.js";
import viper from "../champions/viper.js";
import zorg from "../champions/zorg.js";

// LIGHTS OUT! The guardians of chapter 8, Fractured Worlds: six of the old champions, one of each family, who keep the
// relics' last resting places. They protect the worlds from what the player may become. Each is the champion itself (its
// mesh is the champion's: `mesh`), with the rig, hit box and light of a hero of its family (`base`) and a sign in the dark.
const guardian = (of, base, haunt, bio) => ({
  ...of, id: `${of.id}g`, mesh: of.id, base, form: 4, kind: "GUARDIAN", foeName: of.name.toUpperCase(), size: 1.28, haunt, bio, earn: { kind: "free" },
});
export const GUARDIANS = [
  guardian(krag, "clunk", { tint: "#ff8a3a", says: "LAVA CRACKS AND TWO ANGRY EYES" }, ["GUARDS: the last warm stone", "FOR: the Embers", "FEARS: you turning it off"]),
  guardian(bolt, "zip", { tint: "#fff27a", says: "EYES THAT CRACKLE" }, ["GUARDS: the last wire", "FOR: the Bolts", "FEARS: a dark sky"]),
  guardian(crater, "ray", { tint: "#8ff6ff", says: "A VISOR WITH A COLD LIGHT IN IT" }, ["GUARDS: an old promise", "FOR: the Royals", "FEARS: breaking it"]),
  guardian(frost, "nap", { tint: "#dff8ff", says: "ICE BLUE EYES" }, ["GUARDS: a frozen dream", "FOR: the Dreamers", "FEARS: waking it"]),
  guardian(viper, "mochi", { tint: "#c8ff3a", says: "TWO SLIT EYES IN THE GREEN" }, ["GUARDS: the last seed", "FOR: the Sprouts", "FEARS: a hungry hand"]),
  guardian(zorg, "gulp", { tint: "#b6ff9c", says: "TEN RED LAMPS AND TWO EYES" }, ["GUARDS: the empty places", "FOR: the Voids", "FEARS: more hunger"]),
];
