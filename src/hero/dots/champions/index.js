import krag from "./krag.js";
import bolt from "./bolt.js";
import eclipse from "./eclipse.js";
import crater from "./crater.js";
import frost from "./frost.js";
import viper from "./viper.js";
import maw from "./maw.js";
import zorg from "./zorg.js";

// The champions: the bosses at the end of every island. Mockups for the owner's pick (T-391).
export const CHAMPION_LOOKS = [krag, bolt, eclipse, crater, frost, viper, maw, zorg];
export const getChampionLook = (id) => CHAMPION_LOOKS.find((d) => d.id === id) ?? null;
