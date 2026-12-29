// The maps of the story, one for every level (Razvan, 2026-12-29: "A new map on every level"). A chapter keeps its world
// (how it looks) and has ten shapes, no shape twice; no level has the rule of the level before it. The boss waits on the
// map of its chapter (config/levels.js CHAPTER_MAPS). The map of level 41 is "s41". Each is a recipe as in plan.js, chosen by
// hand; build.js makes the map. rules.js says what a rule does, shapes.js what a shape is.
const row = (name, world, shape, rule, seed = 1) => ({ name, world, shape, rules: [rule], seed });

const RECIPES = {
  // 1 The Blackout: a tour, every level another world
  4: row("SKY BRIDGES", "sky", "bridges", "wind"),
  6: row("FROZEN POND", "snow", "field", "ice"),
  9: row("COOKIE STAIRS", "candy", "net", "cake"),
  10: row("TWIN TOWERS", "tower", "towers", "calm"),
  // 2 Pillow Kingdom
  11: row("FROZEN LAKE", "snow", "field", "ice", 41),
  12: row("SNOW VALLEY", "snow", "valley", "wind"),
  13: row("SNOW BURROW", "snow", "caves", "calm"),
  14: row("PILLOW HILLS", "snow", "craters", "moon"),
  15: row("SKI LIFT", "snow", "towers", "lifts", 121),
  16: row("COLD BRIDGES", "snow", "bridges", "wind"),
  17: row("SNOWY PINE", "snow", "trunk", "bounce", 121),
  18: row("ICE PILLARS", "snow", "pillars", "ice"),
  19: row("SNOWFLAKES", "snow", "net", "moon"),
  // 3 Bottomless Kitchen
  21: row("JELLY BOWL", "candy", "valley", "bounce"),
  22: row("GINGERBREAD", "candy", "towers", "cake"),
  23: row("MARSHMALLOWS", "candy", "isles", "moon"),
  24: row("TEA TROLLEYS", "candy", "shafts", "lifts"),
  25: row("CHEESE CAVES", "candy", "caves", "cake"),
  26: row("HOT CHOCOLATE", "candy", "field", "swim"),
  27: row("LOLLY TREE", "candy", "trunk", "bounce"),
  28: row("ICE CREAM BOX", "candy", "arcade", "ice"),
  29: row("WAFER BRIDGES", "candy", "bridges", "wind"),
  // 4 Mount Meltdown
  31: row("FIRE TOWERS", "volcano", "towers", "calm"),
  32: row("LAVA BOWL", "volcano", "valley", "lava"),
  33: row("FORGE LIFTS", "volcano", "shafts", "lifts"),
  34: row("HOT CAVES", "volcano", "caves", "lava"),
  35: row("ASH FIELD", "volcano", "field", "wind"),
  36: row("COAL STEPS", "volcano", "layers", "lifts", 41),
  37: row("SMOKE ROCKS", "volcano", "craters", "moon"),
  38: row("HOT SPRINGS", "volcano", "bridges", "bounce"),
  39: row("GLASS PEAK", "volcano", "mountain", "ice"),
  // 5 Thunder Arcade
  41: row("PIXEL TOWERS", "neon", "towers", "lifts"),
  42: row("SPACE GAME", "neon", "craters", "moon"),
  43: row("BLOCK STAIRS", "neon", "net", "wind"),
  44: row("LASER BRIDGES", "neon", "bridges", "ice"),
  45: row("COIN SLOTS", "neon", "shafts", "lifts"),
  46: row("PINBALL", "neon", "valley", "bounce"),
  47: row("SECRET LEVEL", "neon", "caves", "doors", 81),
  48: row("BRICK BREAKER", "neon", "layers", "cake"),
  49: row("JOYSTICK", "neon", "trunk", "moon"),
  // 6 Upside-Down Garden
  51: row("GREEN VALLEY", "wood", "valley", "calm", 41),
  52: row("VINE BRIDGES", "wood", "bridges", "wind"),
  53: row("ROOT CAVES", "wood", "caves", "moon"),
  54: row("CAP STEPS", "wood", "layers", "bounce"),
  55: row("LILY POND", "wood", "wreck", "swim"),
  56: row("HEDGE MAZE", "wood", "towers", "cake"),
  57: row("LEAF NET", "wood", "net", "moon", 121),
  58: row("SNAIL LIFTS", "wood", "shafts", "lifts"),
  59: row("TALL GRASS", "wood", "field", "wind"),
  // 7 Golden Palace
  61: row("PALACE TOWERS", "manor", "towers", "calm"),
  62: row("THRONE HALL", "manor", "pillars", "moon"),
  63: row("GRAND STAIRS", "manor", "layers", "lifts"),
  64: row("SECRET TUNNEL", "manor", "caves", "doors", 81),
  65: row("BALCONIES", "manor", "bridges", "wind"),
  66: row("MAGIC CARPETS", "manor", "isles", "moon"),
  67: row("LIFT HALL", "manor", "shafts", "lifts"),
  68: row("BOOKSHELVES", "manor", "net", "cake"),
  69: row("MARBLE HALL", "manor", "valley", "ice", 41),
  // 8 Fractured Worlds: a piece of every world (71 and 72 are SUNKEN SHIP and WINDY ISLES)
  73: row("MOON VALLEY", "moon", "valley", "moon", 81),
  74: row("GEAR MINE", "works", "caves", "lifts"),
  75: row("BROKEN ICE", "snow", "bridges", "ice"),
  76: row("TORN FOREST", "wood", "net", "wind"),
  77: row("BURNING FIELD", "volcano", "field", "lava"),
  78: row("CAKE RUINS", "candy", "towers", "cake"),
  79: row("GLITCH ROCKS", "neon", "craters", "moon", 41),
  // 9 The Lost Lighthouse
  81: row("TWO LIGHTS", "lighthouse", "towers", "calm", 121),
  82: row("SHIPWRECK", "lighthouse", "wreck", "swim"),
  83: row("STORM BAY", "lighthouse", "valley", "wind"),
  84: row("BOAT LIFTS", "lighthouse", "shafts", "lifts"),
  85: row("SEA CAVES", "lighthouse", "caves", "swim"),
  86: row("ROPE BRIDGES", "lighthouse", "bridges", "wind"),
  87: row("WET ROCKS", "lighthouse", "pillars", "ice", 81),
  88: row("LONELY HOUSE", "lighthouse", "layers", "doors"),
  89: row("GULL NEST", "lighthouse", "net", "moon"),
  // 10 The Last Light
  91: row("GLASS BOWL", "lantern", "valley", "calm", 41),
  92: row("COLD GLASS", "lantern", "caves", "ice", 41),
  93: row("LOST PIECES", "lantern", "isles", "wind"),
  94: row("LAMP LIFTS", "lantern", "shafts", "lifts"),
  95: row("MIRROR DOORS", "lantern", "towers", "doors"),
  96: row("SPRING LAMPS", "lantern", "pillars", "bounce"),
  97: row("BROKEN PANES", "lantern", "net", "wind"),
  98: row("HIGH LAMP", "lantern", "trunk", "lifts"),
  99: row("LAST BRIDGES", "lantern", "bridges", "calm"),
  // Hush's memories (story/memories.js)
  103: row("OLD STEPS", "lighthouse", "layers", "calm"),
  106: row("THE DARK BELOW", "lantern", "caves", "calm"),
};

// The recipe of a story map ("s41"), or null for another map.
const ID = /^s([1-9]\d{0,2})$/;
export function storyRecipe(id) {
  const n = Number(ID.exec(id)?.[1] ?? 0);
  return Object.hasOwn(RECIPES, n) ? { ...RECIPES[n], id, n, ...(process.env.TS ? { seed: Number(process.env.TS) } : {}) } : null;
}
// The map a level has of its own, or null: then it is one of the maps that every player knows from a boss or the tour.
export const storyMapId = (n) => (Object.hasOwn(RECIPES, n) ? `s${n}` : null);
export const STORY_MAP_LEVELS = Object.freeze(Object.keys(RECIPES).map(Number));
