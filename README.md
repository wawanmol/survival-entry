# survival-entry

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/wawanmol/survival-entry/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/wawanmol/survival-entry/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Duskfall Vale** — a top-down survival game in plain JavaScript and canvas, no engine and no build step. You wake in a vale of grass, pine and pond water with empty hands. By day you chop trees, chip stone and pick berries; before dusk you turn them into a stone axe, a spear and a campfire kit. Hunger never stops draining, raw wolf meat is a gamble, and cooked meat by a fire is the difference between a third day and none. At night the vale goes truly dark — light survives only around you and your campfires — and the wolves come out of the tree line, hunt by sight, and keep off the firelight. Survive as many days as you can.

The code is split by job: `world.js` generates the seeded vale, `state.js` holds the run and every verb (gather, craft, eat, cook, place fire), `entities.js` moves the player and thinks for the wolves, `render.js` draws the world, the darkness layer and the HUD, and `shots.js` arranges the frozen scenes the entry's screenshots are taken from, so the pictures are the game itself.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=r34zvqj2&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
