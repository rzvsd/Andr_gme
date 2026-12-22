// The eight proposals, in page order.
export const IDS = ["shark", "dino", "octopus", "ghost", "cat", "burger", "frog", "chicken"];
export const loadHero = (id) => import(`./chars/${id}.js`).then((m) => m.default);
