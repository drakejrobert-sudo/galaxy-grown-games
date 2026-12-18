export const tank = { width: 800, height: 600, floor: 550, margin: 62 };
export const guppy = {
  unlock: 0, name: 'Star Guppy', cost: 100, max: 12, growth: [2, 5], speed: 56, chase: 156,
  hungry: 9, warning: 30, starvation: 60, income: 20, interval: 9, variation: 2,
};
export const idol = {
  unlock: 1, name: 'Nebula Idol', cost: 165, growth: [3, 7], speed: 48, chase: 156,
  hungry: 7, warning: 23, starvation: 44, income: 44, interval: 10, variation: 2,
};
export const species = { guppy, idol };
export type Species = keyof typeof species;
export const pellet = { price: 5, max: 5, speed: 44 };
// Run-only capacity and prices are playtest values.
export const capacityUpgrades = [
  { limit: 8, price: 150 },
  { limit: 12, price: 300 },
] as const;
export type FoodTier = 0 | 1 | 2;
export const chow = [
  { name: 'Space Flakes', symbol: '≋', price: 0, nutrition: 1, lifetime: 12 },
  { name: 'Galactic Pellets', symbol: '●', price: 250, nutrition: 2, lifetime: 12 },
  { name: 'Nova Pellets', symbol: '▬', price: 500, nutrition: 3, lifetime: 18 },
] as const;
export const nextFoodTier = (tier: FoodTier): 1 | 2 => tier === 0 ? 1 : 2;
export const star = { max: 32, speed: 54, lifetime: 15 };
export const level = {
  name: 'Starlight Reef', project: 'Nova Incubator', victory: 'Nova activated!', track: 'windowSeat' as const, credits: 200, fish: 2,
  parts: [
    { name: 'Containment Shell', price: 300, adults: 2 },
    { name: 'Stellar Core', price: 600, adults: 3 },
    { name: 'Hatching Matrix', price: 1000, adults: 4 },
  ],
};
export const aquariums = {
  reef: level,
  grotto: {
    name: 'Prism Grotto', project: 'Prism Beacon', victory: 'Prism Beacon lit!',
    track: 'starlightThroughGlass' as const, credits: 240, fish: 2,
    parts: [
      { name: 'Anchor Frame', price: 350, adults: 2 },
      { name: 'Prism Array', price: 650, adults: 3 },
      { name: 'Beacon Lens', price: 1050, adults: 4 },
    ],
  },
};
export type AquariumId = keyof typeof aquariums;
export type InvaderKind = 'snapper' | 'thief';
export const invaderName = { snapper: 'Void Snapper', thief: 'Credit Thief' };

export const shop = [
  { id: 'fish', name: guppy.name, price: guppy.cost },
  { id: 'idol', name: idol.name, price: idol.cost },
  { id: 'food', name: chow[1].name, price: chow[1].price },
  { id: 'part', name: 'Nova Incubator', price: level.parts[0].price },
  { id: 'capacity', name: 'Pellets', price: capacityUpgrades[0].price },
] as const;
export type Item = typeof shop[number]['id'];

// Provisional Phase 2A playtest tuning, in seconds and tank coordinates.
export const invasion = {
  calm: 90, warning: 5, health: 8, duration: 25, cooldown: 0.2, radius: 50,
  speed: 112, windupRange: 145, windupGap: 103, windup: 0.85,
  lungeSpeed: 310, lunge: 0.42, jawOffset: 54, biteRadius: 24, recoil: 1.55,
};
export const farewell = 2;

// Provisional Prism Grotto tuning. The haul cap uses credit value, not drop count.
export const thief = {
  health: 6, radius: 42, speed: 140, reach: 22, search: 2,
  duration: 15, exit: 9, exitSpeed: 90, cap: 88,
};
