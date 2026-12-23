// The eight proposals, in page order, then the one of a kind and the one each player builds.
export const IDS = ["shark", "dino", "octopus", "ghost", "cat", "burger", "frog", "chicken", "gum", "dot"];
export const loadHero = (id) => import(`./chars/${id}.js`).then((m) => m.default);
