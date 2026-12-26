/* Everything you can buy, everyone who can walk in, and what they say. Balance lives here. */
// w x d: footprint in tiles. sell: what customers come for. price/unit: what they pay, what restocking costs you.
export const ITEMS = {
  counter: { name: 'Checkout', w: 2, d: 2, cost: 260, tab: 'sell', note: 'Every sale is paid here. A second one halves the line.' },
  shelf: { name: 'Grocery shelf', w: 2, d: 1, cost: 120, tab: 'sell', sell: 'grocery', price: 9, unit: 4, note: 'Bread, rice, cans, cereal.' },
  chips: { name: 'Chip rack', w: 1, d: 1, cost: 60, tab: 'sell', sell: 'snacks', price: 3, unit: 0.9, grab: 2, note: 'People grab these on the way past.' },
  cooler: { name: 'Soda cooler', w: 2, d: 1, cost: 260, tab: 'sell', sell: 'drinks', price: 3.5, unit: 1, note: 'Put it at the back so people walk past everything else.' },
  coffee: { name: 'Coffee station', w: 2, d: 1, cost: 180, tab: 'sell', sell: 'coffee', price: 3, unit: 0.5, note: 'Morning rush. Commuters won’t hunt for it.' },
  deli: { name: 'Deli and grill', w: 3, d: 2, cost: 900, tab: 'sell', sell: 'food', price: 9.5, unit: 3, time: 3.2, note: 'Bacon egg and cheese. The reason bodegas exist.' },
  beer: { name: 'Beer cooler', w: 2, d: 1, cost: 320, tab: 'sell', sell: 'beer', price: 12, unit: 6, note: 'Busy after 5 PM.' },
  icecream: { name: 'Ice cream chest', w: 2, d: 1, cost: 200, tab: 'sell', sell: 'icecream', price: 4, unit: 1.2, grab: 1.6, note: 'Impulse buy, best near the line.' },
  fruit: { name: 'Fruit stand', w: 2, d: 1, cost: 150, tab: 'sell', sell: 'fruit', price: 5, unit: 1.8, curb: 1, note: 'By the front it pulls people in off the street.' },
  flowers: { name: 'Flower buckets', w: 1, d: 1, cost: 80, tab: 'sell', sell: 'flowers', price: 10, unit: 5, curb: 1, charm: 2, note: 'Pretty by the front. Someone always forgot an anniversary.' },
  home: { name: 'Household shelf', w: 2, d: 1, cost: 130, tab: 'sell', sell: 'home', price: 8, unit: 3.6, note: 'Detergent, paper towels, toilet paper.' },
  lotto: { name: 'Scratch-offs', w: 1, d: 1, cost: 100, tab: 'sell', sell: 'lotto', price: 5, unit: 4, grab: 1.8, note: 'Thin margin, but people ask for it.' },
  atm: { name: 'ATM', w: 1, d: 1, cost: 240, tab: 'sell', sell: 'cash', price: 3.5, unit: 0, note: 'Pure fee. Also lets people spend more.' },
  stack: { name: 'Soda cases', w: 1, d: 1, cost: 50, tab: 'sell', sell: 'cases', price: 9, unit: 6, grab: 0.7, note: 'Cheap way to fill a corner.' },
  cat: { name: 'Bodega cat', w: 1, d: 1, cost: 60, tab: 'decor', charm: 7, note: 'Does nothing. Everyone loves it.' },
  plant: { name: 'Potted plant', w: 1, d: 1, cost: 25, tab: 'decor', charm: 2, note: 'A little life in the corner.' },
  arcade: { name: 'Arcade cabinet', w: 1, d: 1, cost: 300, tab: 'decor', charm: 4, sell: 'arcade', price: 1, unit: 0, grab: 1.5, note: 'Pigeon Panic, 25 cents a life.' },
};
export const UPGRADES = {
  big1: { name: 'Knock down a wall', cost: 700, level: 1, note: 'Bigger floor: 10 by 7. Rent goes up.' },
  big2: { name: 'Take over next door', cost: 2200, level: 2, need: 'big1', note: 'Bigger still: 12 by 9.' },
  tap: { name: 'Tap to pay', cost: 220, note: 'Checkout moves 40% faster.' },
  sign: { name: 'Neon window sign', cost: 280, note: '15% more people come in, every day.' },
  flyer: { name: 'Flyers on the block', cost: 45, once: true, note: '35% more people today only.' },
};
export const ROOMS = [[8, 6], [10, 7], [12, 9]], RENT = [35, 70, 130], DOOR = [3, 5];
export const PRICES = { low: { k: 0.8, name: 'Cheap' }, fair: { k: 1, name: 'Fair' }, high: { k: 1.35, name: 'Steep' } };

// want: how often each kind of customer looks for something. when: hours they show up. thrift: how much steep prices bother them.
export const PEOPLE = {
  worker: { name: 'Construction worker', want: { food: 5, coffee: 4, drinks: 3, snacks: 1 }, when: [7, 15], budget: 45, wait: 9, thrift: 0.5 },
  office: { name: 'Commuter', want: { coffee: 6, food: 2, drinks: 1, fruit: 1, cash: 1 }, when: [7, 19], budget: 38, wait: 6, thrift: 0.3 },
  student: { name: 'Student', want: { snacks: 5, drinks: 4, icecream: 2, arcade: 1, food: 1 }, when: [14, 20], budget: 22, wait: 9, thrift: 0.9 },
  abuela: { name: 'Neighborhood grandma', want: { grocery: 6, fruit: 4, home: 3, lotto: 2 }, when: [8, 17], budget: 70, wait: 13, thrift: 0.8 },
  nurse: { name: 'Night-shift nurse', want: { food: 3, coffee: 3, grocery: 2, drinks: 2 }, when: [7, 23], budget: 50, wait: 8, thrift: 0.4 },
  skater: { name: 'Skater', want: { drinks: 4, snacks: 4, arcade: 2, beer: 1, icecream: 1 }, when: [12, 23], budget: 24, wait: 8, thrift: 0.8 },
  parent: { name: 'Tired parent', want: { grocery: 4, home: 4, fruit: 2, icecream: 2, drinks: 1 }, when: [8, 20], budget: 80, wait: 8, thrift: 0.6 },
  tourist: { name: 'Tourist', want: { drinks: 4, food: 3, icecream: 2, cash: 3, snacks: 1 }, when: [10, 21], budget: 65, wait: 11, thrift: 0.1 },
  runner: { name: 'Runner', want: { drinks: 6, fruit: 4, coffee: 1 }, when: [7, 20], budget: 22, wait: 7, thrift: 0.4 },
  local: { name: 'Regular', want: { beer: 3, lotto: 4, cash: 2, food: 3, cases: 2, snacks: 2, flowers: 1 }, when: [11, 23], budget: 60, wait: 11, thrift: 0.6 },
};
export const WANTS = { food: 'hot food', coffee: 'coffee', drinks: 'cold drinks', snacks: 'chips', grocery: 'groceries', fruit: 'fresh fruit', home: 'household stuff', lotto: 'scratch-offs', cash: 'an ATM', icecream: 'ice cream', beer: 'beer', cases: 'soda by the case', flowers: 'flowers', arcade: 'an arcade game' };
export const SAY = {
  miss: {
    food: ['No bacon egg and cheese? This is Brooklyn.', 'No grill? What kind of bodega is this?', 'I came for a chopped cheese.'],
    coffee: ['No coffee? It’s 7 in the morning.', 'I just needed a coffee.'], drinks: ['Nothing cold to drink?', 'Where are the sodas at?'],
    snacks: ['Not even a bag of chips?', 'No chips? For real?'], grocery: ['I needed rice and a can of beans.', 'No groceries here?'],
    fruit: ['You should carry some fruit, mi amor.', 'Not one banana?'], home: ['We’re out of toilet paper and so are you.', 'No detergent? Ay.'],
    lotto: ['No scratch-offs? I felt lucky today.', 'Where’s the lotto?'], cash: ['There’s no ATM?', 'I need cash and you got no machine.'],
    icecream: ['No ice cream? It’s hot out.', 'My kid wanted an ice cream.'], beer: ['No beer? Alright then.', 'You don’t sell beer?'],
    cases: ['Got soda by the case? No?', 'I’m hosting. I need a whole case.'], flowers: ['I forgot our anniversary. No flowers?', 'No flowers? I’m in trouble tonight.'], arcade: ['A spot like this needs an arcade machine.', 'Nothing to play?'],
  },
  blocked: ['I can see it, I just can’t get to it.', 'Who put a shelf there? I can’t get through.'], price: ['How much? No way.', 'That’s downtown prices.', 'I’ll get it at the other place.'],
  line: ['I got a train to catch.', 'This line is not moving.', 'Forget it, too slow.'], noline: ['There’s nowhere to pay.', 'Hello? Can I pay somewhere?'], far: ['It’s a maze in here.', 'Coffee’s all the way back there?'],
  good: ['Got everything. You’re the best.', 'This is my spot now.', 'See you tomorrow, boss.', 'In and out. Love it.'], cat: ['The cat! Hi, baby.', 'I only come for the cat.'], charm: ['It’s nice in here.', 'You fixed the place up.'], cheap: ['These prices? Respect.', 'Cheaper than the supermarket.'], grab: ['Ooh, let me get one of those.', 'And one of these.', 'I wasn’t going to, but…'], ok: ['Thanks, boss.', 'Have a good one.', 'Alright, later.'],
};
export const GOALS = [
  { id: 'serve', text: 'Serve 15 customers in one day', pay: 80, ok: (s, r) => r.served >= 15 }, { id: 'deli', text: 'Open a deli and grill', pay: 100, ok: (s) => s.items.some((i) => i.t === 'deli') },
  { id: 'nowalk', text: 'Nobody walks out all day', pay: 120, ok: (s, r) => r.served >= 12 && !r.lost }, { id: 'star4', text: 'Reach 4 stars', pay: 200, ok: (s) => s.rep >= 80 },
  { id: 'big', text: 'Make $400 profit in one day', pay: 300, ok: (s, r) => r.profit >= 400 }, { id: 'all', text: 'Fill the biggest store with 15 fixtures', pay: 500, ok: (s) => s.level === 2 && s.items.length >= 15 },
];
