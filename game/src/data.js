// RIVER ATLAS data: 5 spots, 15 species + 1 boss, 6 lures, 4 rods, daily quests.
// Every number the game balances on lives here so main.js stays about play.

export const SPOTS = [
  { id: 'rapids', name: '1 · Kite Rapids', x: 150, y: 150, weather: 'Sun + spray', temp: '19°C',
    flow: 0.95, depth: [0.25, 0.75], hue: '#2fb7c9', bank: '#7fae56',
    blurb: 'Fast white water over boulders. Trout hold behind every stone.',
    species: ['rainbow', 'brown', 'grayling', 'minnow'] },
  { id: 'pool', name: '2 · Lantern Deep Pool', x: 400, y: 300, weather: 'Calm, misty', temp: '16°C',
    flow: 0.18, depth: [0.55, 1.0], hue: '#1668a8', bank: '#5d8f4e',
    blurb: 'A slow, deep bend. Big shadows cruise the bottom ledge.',
    species: ['carp', 'perch', 'pike', 'eel', 'boss'] },
  { id: 'marsh', name: '3 · Firefly Marsh', x: 610, y: 130, weather: 'Warm drizzle', temp: '24°C',
    flow: 0.08, depth: [0.1, 0.55], hue: '#3d9e7a', bank: '#8fbf5a',
    blurb: 'Reeds, lily pads and rising bubbles. Surface feeders everywhere.',
    species: ['bluegill', 'bass', 'frogfish', 'perch'] },
  { id: 'falls', name: '4 · Veil Falls', x: 820, y: 330, weather: 'Rainbow mist', temp: '15°C',
    flow: 0.7, depth: [0.35, 0.9], hue: '#35a6d8', bank: '#6a9a5f',
    blurb: 'The plunge pool under the falls. Salmon rest, then leap.',
    species: ['salmon', 'rainbow', 'sturgeon', 'grayling'] },
  { id: 'mouth', name: '5 · Amber River Mouth', x: 1040, y: 170, weather: 'Sea breeze', temp: '22°C',
    flow: 0.45, depth: [0.3, 0.85], hue: '#1f8fae', bank: '#c2a15e',
    blurb: 'Where river meets sea. Brackish hunters ride the tide in.',
    species: ['seabass', 'catfish', 'eel', 'perch', 'boss'] },
];

// shape: body plan for fishart.js · depth: preferred band 0 surface..1 bottom
// lure: favourite lure id · fight: stamina/run strength · value: coins per kg
export const SPECIES = [
  { id: 'minnow',   name: 'Silver Minnow',    shape: 'slim',  body: '#cfe8ef', belly: '#ffffff', fin: '#8fc6d8', stripe: '#5f9db8', kg: [0.05, 0.2],  depth: 0.3, lure: 'fly',     fight: 0.15, value: 40,  rare: 1 },
  { id: 'bluegill', name: 'Sun Bluegill',     shape: 'round', body: '#4f9fd8', belly: '#ffd76a', fin: '#2c6ea8', stripe: '#1d4e79', kg: [0.2, 0.7],   depth: 0.35, lure: 'worm',   fight: 0.3,  value: 55,  rare: 1 },
  { id: 'perch',    name: 'Tiger Perch',      shape: 'deep',  body: '#7fae4c', belly: '#f2e7b8', fin: '#e2672e', stripe: '#33511f', kg: [0.3, 1.4],   depth: 0.55, lure: 'spinner', fight: 0.45, value: 70,  rare: 1 },
  { id: 'rainbow',  name: 'Rainbow Trout',    shape: 'slim',  body: '#7fb6a4', belly: '#f6d9c8', fin: '#4c8571', stripe: '#e2678e', kg: [0.4, 2.2],   depth: 0.45, lure: 'fly',     fight: 0.65, value: 110, rare: 2 },
  { id: 'brown',    name: 'Copper Brown Trout', shape: 'slim', body: '#a8743c', belly: '#ecd9ae', fin: '#7c5226', stripe: '#5e3c16', kg: [0.5, 2.8], depth: 0.6, lure: 'minnowlure', fight: 0.7, value: 120, rare: 2 },
  { id: 'grayling', name: 'Sail Grayling',    shape: 'deep',  body: '#9a8fc7', belly: '#e8e4f6', fin: '#6a5aa8', stripe: '#4a3f7d', kg: [0.3, 1.2],   depth: 0.4, lure: 'fly',     fight: 0.5,  value: 95,  rare: 2 },
  { id: 'bass',     name: 'Marsh Bass',       shape: 'deep',  body: '#5d8f4e', belly: '#eef0d0', fin: '#3f6b34', stripe: '#2c4d24', kg: [0.6, 3.4],   depth: 0.5, lure: 'frog',    fight: 0.75, value: 130, rare: 2 },
  { id: 'frogfish', name: 'Reed Frogfish',    shape: 'round', body: '#6fae5a', belly: '#e6f0c0', fin: '#4c7d3c', stripe: '#375e2b', kg: [0.3, 1.1],   depth: 0.2, lure: 'frog',    fight: 0.55, value: 150, rare: 3 },
  { id: 'carp',     name: 'Golden Carp',      shape: 'deep',  body: '#d8a83c', belly: '#fbeec0', fin: '#b07f22', stripe: '#8a5f14', kg: [1.2, 7.5],   depth: 0.85, lure: 'worm',   fight: 0.8,  value: 90,  rare: 2 },
  { id: 'pike',     name: 'Jade Pike',        shape: 'long',  body: '#4c7d5a', belly: '#e2eed2', fin: '#33573e', stripe: '#d8e8b0', kg: [1.0, 6.0],   depth: 0.55, lure: 'minnowlure', fight: 0.9, value: 140, rare: 3 },
  { id: 'eel',      name: 'Moon Eel',         shape: 'long',  body: '#5a6a8a', belly: '#c8d4e8', fin: '#3c4a63', stripe: '#e8eef8', kg: [0.5, 2.4],   depth: 0.95, lure: 'worm',   fight: 0.85, value: 170, rare: 3 },
  { id: 'salmon',   name: 'Ember Salmon',     shape: 'slim',  body: '#b8c4cc', belly: '#f4ece2', fin: '#7d8b94', stripe: '#e2672e', kg: [1.5, 8.0],   depth: 0.6, lure: 'spinner', fight: 1.0,  value: 190, rare: 3 },
  { id: 'sturgeon', name: 'Stone Sturgeon',   shape: 'long',  body: '#7d7a6e', belly: '#e8e2d2', fin: '#57544a', stripe: '#a8a294', kg: [2.5, 14],    depth: 0.95, lure: 'jig',    fight: 1.1,  value: 210, rare: 4 },
  { id: 'seabass',  name: 'Tide Seabass',     shape: 'deep',  body: '#8aa8b8', belly: '#f0f4f6', fin: '#5a7684', stripe: '#3c545f', kg: [0.8, 5.2],   depth: 0.65, lure: 'jig',    fight: 0.95, value: 180, rare: 3 },
  { id: 'catfish',  name: 'Whisker Catfish',  shape: 'cat',   body: '#6a6e7d', belly: '#d8dae2', fin: '#484c59', stripe: '#2e313c', kg: [1.0, 9.0],   depth: 0.9, lure: 'jig',     fight: 1.0,  value: 160, rare: 3 },
  { id: 'boss',     name: 'OLD LANTERN — Boss Catfish', shape: 'cat', body: '#3d4457', belly: '#b8c0d4', fin: '#262c3c', stripe: '#ffd76a', kg: [12, 22], depth: 0.95, lure: 'jig', fight: 1.6, value: 400, rare: 5 },
];

export const LURES = [
  { id: 'worm',       name: 'Garden Worm',   icon: '🪱', price: 0,   sink: 0.35, wiggle: 0.4, note: 'Slow, honest, everything eats it.' },
  { id: 'fly',        name: 'Mayfly',        icon: '🪰', price: 60,  sink: 0.08, wiggle: 0.9, note: 'Floats on top. Trout cannot resist.' },
  { id: 'spinner',    name: 'Copper Spinner', icon: '✦', price: 120, sink: 0.5,  wiggle: 1.0, note: 'Flashes in fast water. Reel it steady.' },
  { id: 'frog',       name: 'Reed Frog',     icon: '🐸', price: 180, sink: 0.12, wiggle: 0.7, note: 'Hops over lily pads. Bass explode on it.' },
  { id: 'minnowlure', name: 'Glass Minnow',  icon: '🐟', price: 260, sink: 0.55, wiggle: 0.85, note: 'A wounded baitfish, perfectly faked.' },
  { id: 'jig',        name: 'Lantern Jig',   icon: '🏮', price: 380, sink: 0.95, wiggle: 0.5, note: 'Glows in the deep. The boss notices.' },
];

export const RODS = [
  { id: 'bamboo', name: 'Bamboo Rod',    price: 0,    power: 1.0,  line: 1.0,  note: 'Grandad’s rod. Bends like a smile.' },
  { id: 'river',  name: 'River Carbon',  price: 300,  power: 1.25, line: 1.2,  note: 'Lighter, stronger, casts further.' },
  { id: 'atlas',  name: 'Atlas Pro',     price: 800,  power: 1.55, line: 1.45, note: 'Built for the deep pool ledge.' },
  { id: 'bossrod', name: 'Lantern Hunter', price: 1800, power: 1.9, line: 1.8, note: 'The only rod Old Lantern respects.' },
];

export const QUESTS = [
  { id: 'q1', text: 'Catch 5 fish today',        goal: 5,   metric: 'caught', reward: 80 },
  { id: 'q2', text: 'Land a fish over 3 kg',     goal: 3,   metric: 'biggest', reward: 120 },
  { id: 'q3', text: 'Fill 6 journal species',    goal: 6,   metric: 'species', reward: 150 },
  { id: 'q4', text: 'Earn 500 coins from sales', goal: 500, metric: 'earned', reward: 200 },
  { id: 'q5', text: 'Hook OLD LANTERN, the boss', goal: 1,  metric: 'boss', reward: 500 },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);
export const lureById = (id) => LURES.find((l) => l.id === id);
export const spotById = (id) => SPOTS.find((s) => s.id === id);
