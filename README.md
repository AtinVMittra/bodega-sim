# Bodega Sim

A walkable, realistic 3D corner bodega in Brooklyn, running in the browser. This is the world the game will be built on: the plan is a tycoon game where you design your own bodega and serve its customers.

## Run it

```
npm install
npm run dev      # local dev server
npm run build    # dist/index.html, one self-contained file
```

## Controls

| Input | Action |
| --- | --- |
| WASD or arrows, mouse | Walk, look |
| Shift | Walk faster |
| E or click | Open cooler doors, pet the cat |
| T | Afternoon, blue hour, 2 AM |
| M / H | Sound, hide interface |
| Touch | Left side walks, right side looks, tap to use |

## How it fits together

| File | What it does |
| --- | --- |
| `src/layout.js` | **The shop floor as data**: fixture, position, rotation, what is stocked. A builder mode would edit this list. |
| `src/fixtures.js` | Coolers, shelving, deli, register, coffee, ATM, cat. Each is a function that builds itself in local space and registers its own collision. |
| `src/products.js` | Product catalogue, label artwork, geometry and shelf-facing logic |
| `src/store.js`, `src/street.js` | The building shell and storefront; the block around it |
| `src/materials.js` | Generated PBR textures, grime, wet asphalt, box-projected reflections |
| `src/main.js`, `src/post.js` | Lighting, times of day, light-probe baking, ambient occlusion, bloom, film grade |

Everything is generated in code: there are no model or image files, and all brands are invented.

`?time=day|dusk|night` picks the starting light, `?lite` uses smaller buffers, and `?passes=0` skips baking bounced light.

## Startup

Every device opens in a light version (simple shading, one shadow). On computers with a graphics card the realistic version is compiled behind it and swapped in when ready; phones get a "Best graphics" button instead. If an upgrade crashed the page last time, the next visit stays light. `?light` forces the light version, `?full` forces the upgrade.
