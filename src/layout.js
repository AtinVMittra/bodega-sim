import * as F from './fixtures.js';

const ALL = [0, 1, 2, 3, 4, 5, 6, 7];
/* Cooler planograms, one list per door, bottom shelf first: [product kind, product ids]. */
const SODA = [
  [['pet', [0, 1]], ['pet', [2, 0]], ['pet', [3, 4]], ['can', [0, 7]], ['can', [1, 2]], ['can', [3, 4]]],
  [['juice', [0, 1]], ['pet', [5, 6]], ['pet', [5, 6]], ['tall', [4, 5]], ['tall', [6, 4]], ['can', [5, 6]]],
  [['water', [0, 1]], ['water', [0]], ['water', [1]], ['tall', [0, 1]], ['tall', [7, 0]], ['can', [5]]],
];
const DAIRY = [[['juice', [3, 4]], ['juice', [3, 4]], ['juice', [0, 2]], ['juice', [1, 2]], ['pet', [7]]]];
const BEER = [
  [['beer', [0, 1]], ['beer', [2]], ['beer', [3, 4]], ['tall', [2, 3]], ['tall', [3, 2]], ['can', [4]]],
  [['beer', [2, 4]], ['beer', [0]], ['beer', [1, 3]], ['tall', [3]], ['tall', [2]], ['can', [4]]],
];
const T = Math.PI / 2;

/**
 * The whole shop floor as data. x runs left to right, z from the street (0) to the
 * back wall (-12), `r` is rotation. The future builder mode edits exactly this list.
 */
export const LAYOUT = [
  // left wall: counter, deli, coffee
  { f: F.counter, x: -2.3, z: -2.6, r: T, o: { length: 2.6 } },
  { f: F.deli, x: -2.32, z: -4.98, r: T, o: { length: 2.1 } },
  { f: F.wallShelf, x: -3.99, z: -2.4, r: T, o: { length: 2.2, y0: 1.02, depth: 0.2, color: 'white', rows: [[['pack', [0, 1, 2]]], [['pack', [3, 4, 0]]], [['pack', [1, 2, 4]]], [['pack', [0, 3]]], [['pack', [2, 1]]], [['pack', [4, 0, 3]]], [['pack', [1, 0, 2]]]] } },
  { f: F.wallShelf, x: -3.99, z: -2.4, r: T, o: { length: 2.2, y0: 0.12, depth: 0.3, color: 'white', rows: [[['tp', [0, 1]]], [['noodle', [0, 1, 2]]], [['tin', ALL]]] } },
  { f: F.lottery, x: -3.94, z: -3.86, r: T, y: 1.12 },
  { f: F.grill, x: -3.68, z: -5.42, r: T, o: { length: 2.4 } },
  { f: F.coffee, x: -3.7, z: -7.7, r: T },
  { f: F.atm, x: -3.74, z: -9.15, r: T },
  // refrigeration
  { f: F.cooler, x: 3.62, z: -5.6, r: -T, o: { doors: 4, plan: SODA, title: 'ICE COLD SODA' } },
  { f: F.cooler, x: 3.62, z: -8.72, r: -T, o: { doors: 4, plan: [SODA[1], DAIRY[0], DAIRY[0], SODA[2]], title: 'JUICE · WATER · MILK' } },
  { f: F.cooler, x: 0.55, z: -11.62, r: 0, o: { doors: 4, plan: BEER, title: 'COLD BEER' } },
  { f: F.freezer, x: 3.6, z: -1.85, r: -T },
  // aisles
  { f: F.gondola, x: -0.5, z: -6.2, r: T, o: { length: 4.8, sides: [
    [[['det', [0, 1]], ['det', [2, 3]], ['roll', [0, 1]]], [['box', [0, 1]], ['box', [2, 3]], ['box', [4, 5]]], [['box', [5, 6]], ['box', [7, 6]], ['box', [3, 0]]], [['tin', [0, 1, 2]], ['tin', [3, 4]], ['tin', [5, 6, 7]]]],
    [[['bag', [6, 7]], ['bag', [8, 9]], ['bag', [0, 4]]], [['bag', [0, 1]], ['bag', [2, 3]], ['bag', [4, 5]]], [['bag', [5, 8]], ['bag', [1, 0]], ['bag', [3, 7]]], [['bag', [2, 9]], ['bag', [6, 1]], ['bag', [7, 5]]]],
  ] } },
  { f: F.gondola, x: 1.42, z: -6.2, r: T, o: { length: 4.8, sides: [
    [[['tin', ALL], ['tin', [2, 0, 1]], ['box', [6, 7]]], [['noodle', [0, 1, 2]], ['tin', [3, 4, 5]], ['tin', [6, 7]]], [['box', [6]], ['box', [7]], ['noodle', [1, 2]]], [['bread', [0, 1]], ['bread', [1, 2]], ['box', [5, 4]]]],
    [[['roll', [0]], ['roll', [1]], ['tp', [0, 1]]], [['det', [1, 0]], ['det', [2]], ['det', [3, 1]]], [['bread', [1, 0]], ['box', [4, 3]], ['box', [1, 2]]], [['bag', [1, 2]], ['bag', [9, 6]], ['tin', [1, 5]]]],
  ] } },
  { f: F.chipRack, x: -0.5, z: -3.5, r: 0 },
  { f: F.stack, x: 1.42, z: -3.45, r: 0, o: { ids: [1, 1, 0], nx: 2, ny: 3 } },
  { f: F.cat, x: 1.3, z: -3.44, r: 0.5, y: 0.781 },
  { f: F.stack, x: -0.5, z: -8.85, r: 0, o: { ids: [3, 0], nx: 2, ny: 4 } },
  { f: F.stack, x: 1.42, z: -8.85, r: 0, o: { ids: [2], nx: 2, ny: 3 } },
  { f: F.baskets, x: 1.55, z: -0.55, r: 0 },
  { f: F.stack, x: -1.3, z: -0.42, r: 0, o: { kind: 'carton', ids: [0, 2, 3], nx: 2, ny: 2 } },
  // tucked wherever it fits: overstock and crates
  { f: F.milkCrate, x: -1.75, z: -11.75, r: 0.1 }, { f: F.milkCrate, x: -1.75, z: -11.74, r: -0.06, y: 0.285, o: 'red' }, { f: F.milkCrate, x: -1.76, z: -11.75, r: 0.04, y: 0.57 },
  ...[-4.4, -5.35, -6.3, -7.25, -8.2, -9.15, -10.1].map((z, i) => ({ f: F.stack, x: 3.6, z, r: -T, y: 2.17, o: i % 3 === 2 ? { kind: 'tp', ids: [i % 2], nx: 2, ny: 2 } : { ids: [i % 4, (i + 1) % 4], nx: 2, ny: 1 + (i % 2) } })),
  ...[-0.4, 0.55, 1.5].map((x, i) => ({ f: F.stack, x, z: -11.6, r: 0, y: 2.17, o: { ids: [i], nx: 2, ny: 2 } })),
  { f: F.mirror, x: 3.62, z: -11.5, r: -0.75, y: 2.6 }, { f: F.mirror, x: -3.7, z: -11.6, r: 0.75, y: 2.6 },
  { f: F.cctv, x: 0.4, z: -1.2, y: 2.99 }, { f: F.cctv, x: 0.4, z: -10.2, y: 2.99 },
];
