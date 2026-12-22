// The eight proposals, in page order, and the one of a kind.
export const IDS = ["shark", "dino", "octopus", "ghost", "cat", "burger", "frog", "chicken", "gum"];
export const loadHero = (id) => import(`./chars/${id}.js`).then((m) => m.default);
