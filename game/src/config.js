// Duskfall Vale — tuning constants. Everything the game balances on lives here,
// so the feel of a run can be changed without touching the logic modules.

export const VIEW_W = 960;
export const VIEW_H = 640;
export const TILE = 32;

// The world is a fixed grid of tiles, generated once per run from the seed.
export const WORLD_W = 64;
export const WORLD_H = 48;

// One full day/night cycle, in seconds. Daylight is the first DAY_FRACTION of
// it; after that the light falls, and the last stretch is full night, when the
// wolves come out of the tree line.
export const DAY_LENGTH = 120;
export const DAY_FRACTION = 0.58;
export const DUSK_FRACTION = 0.72;

export const PLAYER_SPEED = 158;          // px per second
export const PLAYER_RADIUS = 11;
export const PLAYER_MAX_HP = 100;
export const PLAYER_MAX_HUNGER = 100;
export const HUNGER_PER_SECOND = 100 / 165;   // an empty belly in ~2.75 minutes
export const STARVE_HP_PER_SECOND = 3.2;      // health drain while starving

export const GATHER_RANGE = 44;           // px from player centre to a node
export const GATHER_COOLDOWN = 0.34;      // seconds between swings
export const ATTACK_RANGE = 52;
export const ATTACK_COOLDOWN = 0.38;
export const FIST_DAMAGE = 9;

export const WOLF_HP = 60;
export const WOLF_SPEED = 118;
export const WOLF_BITE = 8;
export const WOLF_BITE_COOLDOWN = 0.9;
export const WOLF_SIGHT = 300;            // px: beyond this a wolf just prowls
export const WOLF_FIRE_FEAR = 120;        // px: wolves keep off a campfire's light
export const MAX_WOLVES = 6;

export const FIRE_RADIUS = 132;           // campfire light radius, px
export const FIRE_LIFE = 75;              // seconds a placed campfire burns

// Node yields and toughness. `tool` names the tool that speeds the work up.
export const NODE_KINDS = {
  tree:  { hp: 3, item: 'wood',  amount: 2, tool: 'axe' },
  pine:  { hp: 4, item: 'wood',  amount: 3, tool: 'axe' },
  rock:  { hp: 4, item: 'stone', amount: 2, tool: 'axe' },
  bush:  { hp: 1, item: 'berry', amount: 2, tool: null, regrow: 40 },
};
