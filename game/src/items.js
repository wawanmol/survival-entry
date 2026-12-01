// Items, food and crafting recipes. The inventory is a plain count map; tools
// are flags on the player once crafted, and a campfire kit becomes a placed
// fire in the world when used.

export const ITEMS = {
  wood:      { name: 'Wood',       color: '#a4713a' },
  stone:     { name: 'Stone',      color: '#9aa0a8' },
  berry:     { name: 'Berries',    color: '#c94f7c' },
  rawmeat:   { name: 'Raw meat',   color: '#b8452e' },
  cookedmeat:{ name: 'Cooked meat',color: '#7c4a21' },
  firekit:   { name: 'Fire kit',   color: '#e08a2e' },
};

// What eating restores. Raw meat fills a little and can turn on you; cooking
// it by a fire is the difference between surviving the night and not.
export const FOOD = {
  berry:      { hunger: 16, hp: 2 },
  rawmeat:    { hunger: 12, hp: -4 },
  cookedmeat: { hunger: 46, hp: 12 },
};

export const RECIPES = [
  {
    id: 'axe', key: '1', name: 'Stone Axe', gives: 'tool',
    cost: { wood: 4, stone: 3 },
    blurb: 'Chop and chip twice as fast.',
  },
  {
    id: 'spear', key: '2', name: 'Spear', gives: 'tool',
    cost: { wood: 5, stone: 2 },
    blurb: 'Real reach against wolves: 34 damage a thrust.',
  },
  {
    id: 'firekit', key: '3', name: 'Campfire Kit', gives: 'item',
    cost: { wood: 6, stone: 4 },
    blurb: 'Place with F. Light, cooking, and wolves keep off.',
  },
];

export function emptyInventory() {
  return { wood: 0, stone: 0, berry: 0, rawmeat: 0, cookedmeat: 0, firekit: 0 };
}

export function canAfford(inv, cost) {
  return Object.entries(cost).every(([item, n]) => (inv[item] || 0) >= n);
}

export function payCost(inv, cost) {
  for (const [item, n] of Object.entries(cost)) inv[item] -= n;
}
