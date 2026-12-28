# Bodega Sim

Design your own Brooklyn bodega. Buy fixtures, place them, set prices, open for the day, and listen: customers buy what they can find and reach, and walk out when they can't.

```
npm install
npm run dev          # game at /, first-person 3D store at /walk.html
npm run build        # dist/index.html, one self-contained file
npm run build:walk   # dist/walk.html
npm run bots         # bots play 16 days to check the balance
```

## The game (`src/game`)

- `data.js`: fixtures, customers, what they say, upgrades, goals. Balance lives here.
- `sim.js`: the rules, with no graphics: floor space, walking routes, the line, moods, the daily report.
- `main.js`, `style.css`: drawing, building and menus. Plain 2D canvas, no WebGL.
  One panel holds every menu (`VIEWS` in `main.js`); the store is never covered. Colors, corners and type are the variables at the top of `style.css`, light and dark.
- `assets/`: pictures of every fixture, customer and room.

## The pictures (`tools/sprites`)

The realistic fixtures from the walkable store are photographed from the game's fixed camera, 40 exposures each. To redo them after changing a fixture, run `npm run dev -- --port 5199`, then
`node tools/sprites/shoot.cjs <pictures dir> 5199 800 0 1 item/counter` (rooms need size 2500) and
`python3 tools/sprites/pack.py src/game/assets <pictures dir>`. Needs Playwright and Pillow.

## The walkable store

`walk.html` and the files directly in `src/`. It opens in a light version and upgrades itself on computers with a graphics card. `?light` and `?full` force either.
