// How tall the hero scrolls, in vh. Its own module so the placeholder that
// holds the hero's place while ScrollScene's chunk loads (HomeClient) can read
// it without importing three.js. The placeholder and the mounted container
// must agree, or the page jumps the moment the scene lands.
export const HERO_VH = 940;
