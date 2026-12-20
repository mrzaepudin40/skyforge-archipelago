// SKYFORGE ARCHIPELAGO — catalogue data: aircraft, courses, modes, ranks.
// Every entry here is playable content, not decoration: handling numbers feed
// the flight model, course palettes feed the renderer, mode rules feed scoring.

export const AIRCRAFT = [
  { id:'kestrel', name:'KESTREL K-9', role:'Trainer', maker:'Skyforge Works',
    topSpeed:210, accel:26, turn:1.15, climb:34, stall:52, hull:100, fuel:100,
    body:'#e8eef4', accent:'#ff7847', wing:'#cfd9e4', canopy:'#123a56', kind:'prop',
    blurb:'Forgiving trainer. Wide wings, gentle stall, perfect first ring run.' },
  { id:'viper', name:'VIPER V-77', role:'Interceptor', maker:'Halcyon Aero',
    topSpeed:340, accel:48, turn:1.45, climb:58, stall:86, hull:78, fuel:82,
    body:'#39424f', accent:'#ffd23f', wing:'#2b333f', canopy:'#0b2036', kind:'jet',
    blurb:'Twin-jet interceptor. Blistering climb, twitchy at low speed.' },
  { id:'albatross', name:'ALBATROSS A-3', role:'Seaplane', maker:'Coral Bay Aviation',
    topSpeed:185, accel:22, turn:0.95, climb:27, stall:46, hull:118, fuel:130,
    body:'#f4f1e6', accent:'#15917b', wing:'#e3ddc9', canopy:'#134e5e', kind:'prop',
    blurb:'Amphibious hauler. Lands on water, shrugs off hard arrivals.' },
  { id:'manta', name:'MANTA M-12', role:'Glider Racer', maker:'Vostok Sailplanes',
    topSpeed:255, accel:30, turn:1.32, climb:40, stall:58, hull:84, fuel:70,
    body:'#7c5cff', accent:'#37e0c8', wing:'#5a3fd6', canopy:'#101d42', kind:'glider',
    blurb:'Carbon sailplane racer. Silent, slippery, turns on a wingtip.' },
  { id:'bison', name:'BISON B-40', role:'Cargo', maker:'Northfield Heavy',
    topSpeed:225, accel:24, turn:0.82, climb:30, stall:64, hull:150, fuel:160,
    body:'#5d6b57', accent:'#f2b134', wing:'#4b5847', canopy:'#16281f', kind:'prop4',
    blurb:'Four-engine cargo lifter. Slow to turn, impossible to discourage.' },
  { id:'aurora', name:'AURORA X-1', role:'Experimental', maker:'Skyforge X-Division',
    topSpeed:395, accel:62, turn:1.58, climb:74, stall:98, hull:66, fuel:76,
    body:'#101826', accent:'#ff3fa4', wing:'#1b2740', canopy:'#2a0a3a', kind:'jet',
    blurb:'Vector-thrust prototype. The fastest thing over the archipelago.' },
];

export const COURSES = [
  { id:'dawn-harbor', name:'Dawn Harbor', region:'Coral Bay', time:'dawn', weather:'clear',
    seed:1101, rings:48, par:240, wind:4, palette:['#ffb37a','#7ec8e3','#1d6f8e','#2e8b6e'],
    blurb:'Golden light over the home harbor and its lighthouse run.' },
  { id:'emerald-chain', name:'Emerald Chain', region:'Verdant Isles', time:'day', weather:'clear',
    seed:2202, rings:48, par:255, wind:6, palette:['#bfe8ff','#5ec8e6','#17708f','#27a06b'],
    blurb:'Twelve green islands strung like beads across a bright sea.' },
  { id:'canyon-teeth', name:'Canyon Teeth', region:'Red Mesa', time:'day', weather:'haze',
    seed:3303, rings:48, par:270, wind:9, palette:['#ffe3b3','#e8a56b','#9c5a2e','#b5533c'],
    blurb:'Thread the ring line between rust-red mesas and stone teeth.' },
  { id:'frostbite', name:'Frostbite Strait', region:'North Reach', time:'day', weather:'snow',
    seed:4404, rings:48, par:285, wind:12, palette:['#dfeefc','#a8cdea','#4a7ca5','#e8f2f8'],
    blurb:'Icebergs, white peaks and a runway that never quite thaws.' },
  { id:'neon-bay', name:'Neon Bay', region:'Port Lumen', time:'night', weather:'clear',
    seed:5505, rings:48, par:250, wind:5, palette:['#1b2350','#2a3a7a','#0d2b45','#123a2e'],
    blurb:'A lit-up port city, searchlights and rings over black water.' },
  { id:'stormwall', name:'Stormwall', region:'Tempest Sea', time:'dusk', weather:'storm',
    seed:6606, rings:48, par:300, wind:18, palette:['#5a5f7a','#3c4258','#1d2c3a','#274435'],
    blurb:'Rain, lightning and crosswinds. Experts only past ring twenty.' },
  { id:'volcano-heart', name:'Volcano Heart', region:'Ember Isles', time:'dusk', weather:'ash',
    seed:7707, rings:48, par:290, wind:10, palette:['#ff9a5c','#8a4a3a','#3a2a33','#4a3a2e'],
    blurb:'Circle a smoking caldera and dive the lava-lit lagoon.' },
  { id:'sakura-drift', name:'Sakura Drift', region:'Hanami Coast', time:'dawn', weather:'petals',
    seed:8808, rings:48, par:245, wind:5, palette:['#ffd9e8','#ffb7d5','#3a7ca5','#5aa469'],
    blurb:'Pink dawn, blossom on the wind, pagodas on every headland.' },
  { id:'golden-steppe', name:'Golden Steppe', region:'Amber Plains', time:'day', weather:'clear',
    seed:9909, rings:48, par:260, wind:8, palette:['#ffe9b0','#e8c86b','#8a7a3a','#a58a3a'],
    blurb:'Wheat-gold plains, windmills and one very long runway.' },
  { id:'midnight-fjord', name:'Midnight Fjord', region:'Aurora Reach', time:'night', weather:'aurora',
    seed:11110, rings:48, par:280, wind:7, palette:['#0d1b3a','#1b3a5c','#0d2b3a','#1d4a3a'],
    blurb:'Northern lights over a black fjord. Instruments earn their keep.' },
  { id:'carrier-row', name:'Carrier Row', region:'Fleet Anchorage', time:'day', weather:'clear',
    seed:12111, rings:48, par:265, wind:11, palette:['#cfeaff','#6bb8dd','#1d5f7f','#3a6b57'],
    blurb:'Trap aboard three carriers between ring gates. Mind the deck.' },
  { id:'skyforge-summit', name:'Skyforge Summit', region:'The Crown', time:'dusk', weather:'clear',
    seed:13112, rings:48, par:320, wind:14, palette:['#ffb37a','#7a5a9e','#2a3a6b','#3a5a4a'],
    blurb:'The championship course: every island, every trick, one sunset.' },
];

export const MODES = [
  { id:'ring-run', name:'RING RUN', icon:'◎', timeLimit:0,
    blurb:'Fly all 48 rings in order. Combo bonuses for clean, centred passes.' },
  { id:'time-trial', name:'TIME TRIAL', icon:'◷', timeLimit:300,
    blurb:'48 rings against the clock. Every ring adds 6 seconds.' },
  { id:'canyon-slalom', name:'CANYON SLALOM', icon:'≋', timeLimit:0,
    blurb:'Low gates between the mesas. Altitude above 220 m scores nothing.' },
  { id:'carrier-landing', name:'CARRIER LANDING', icon:'⚓', timeLimit:0,
    blurb:'Short ring approach, then trap on the deck. Gentle hands win.' },
  { id:'storm-delivery', name:'STORM DELIVERY', icon:'✉', timeLimit:360,
    blurb:'Deliver 12 crates to lit drop zones through the weather.' },
  { id:'airshow', name:'AIRSHOW', icon:'★', timeLimit:240,
    blurb:'Stunt scoring: barrel rolls (Q/E), low passes, ring threading, near-miss bonuses.' },
  { id:'free-flight', name:'FREE FLIGHT', icon:'✈', timeLimit:0,
    blurb:'No timer, no score. Explore the archipelago at your own pace.' },
];

export const RANKS = [
  { min: 0, name:'Cadet' }, { min: 4000, name:'Wingman' }, { min: 9000, name:'Pilot' },
  { min: 16000, name:'Captain' }, { min: 26000, name:'Ace' }, { min: 40000, name:'Skyforge Legend' },
];

export const MEDALS = [
  { id:'bronze', name:'Bronze', icon:'●', color:'#cd7f32' },
  { id:'silver', name:'Silver', icon:'●', color:'#c0c8d4' },
  { id:'gold',   name:'Gold',   icon:'●', color:'#ffd23f' },
  { id:'platinum', name:'Platinum', icon:'◆', color:'#7ee8fa' },
];

export const CONTROLS = [
  ['W / ↑', 'Pitch down (dive)'], ['S / ↓', 'Pitch up (climb)'],
  ['A D / ← →', 'Bank and turn'], ['Shift / Ctrl', 'Throttle up / down'],
  ['Space', 'Boost'], ['F', 'Flaps'], ['G', 'Landing gear'], ['B', 'Air brake'],
  ['Mouse', 'Steer toward pointer (hold)'], ['C', 'Camera: chase / cockpit / tower'],
  ['P', 'Pause'], ['M', 'Mute'], ['R', 'Restart course'], ['Esc', 'Back to hangar'],
];

export const CALLOUTS = {
  start: ['Tower: Skyforge traffic, you are cleared for the ring line.',
          'Tower: Wind calm, visibility unlimited. Good hunting.'],
  ring: ['Tower: Clean gate. Keep that line.', 'Tower: Ring confirmed. Next gate lit.'],
  combo: ['Tower: That is a streak — the crowd loves it.'],
  stall: ['Warning: stall. Nose down, power up.'],
  terrain: ['Warning: terrain. Pull up.'],
  landing: ['Tower: Beautiful arrival. Welcome home.'],
  crash: ['Tower: We have you on the water. Rescue boat inbound.'],
};

export function rankFor(score) {
  let r = RANKS[0];
  for (const x of RANKS) if (score >= x.min) r = x;
  return r.name;
}
export function medalFor(score, par) {
  if (score >= par * 90) return MEDALS[3];
  if (score >= par * 65) return MEDALS[2];
  if (score >= par * 40) return MEDALS[1];
  if (score >= par * 18) return MEDALS[0];
  return null;
}

export const LIVERIES = [
  { id:'factory', name:'Factory', accent:null },
  { id:'sunset', name:'Sunset Stripe', accent:'#ff5a3c' },
  { id:'mint', name:'Mint Racer', accent:'#2ee6a8' },
  { id:'royal', name:'Royal Gold', accent:'#ffd23f' },
];
export const RIVALS = [
  { name:'Mira "Comet" Vale', skill:0.94, color:'#ff5a8a' },
  { name:'Juno Park', skill:0.9, color:'#37e0c8' },
  { name:'Captain Rook', skill:0.87, color:'#ffd23f' },
  { name:'Sable Quinn', skill:0.84, color:'#7c5cff' },
  { name:'Theo Marlin', skill:0.8, color:'#4ab8ff' },
  { name:'Ivy Solace', skill:0.76, color:'#8aff9a' },
  { name:'Duke Harrow', skill:0.72, color:'#ff9a5c' },
  { name:'Pip Larkspur', skill:0.66, color:'#f2f2f2' },
];
export const LANDMARKS = ['Lighthouse Point','Turbine Ridge','Pagoda Headland','Carrier Row',
  'Ember Caldera','Neon Harbor','Frostbite Gate','Sakura Shore','Golden Windmills',
  'Aurora Fjord','Mesa Teeth','Skyforge Summit'];
export const STUNTS = [
  { id:'barrel-roll', name:'Barrel Roll', points:750 },
  { id:'low-pass', name:'Low Pass', points:500 },
  { id:'near-miss', name:'Near Miss', points:650 },
  { id:'golden-ring', name:'Golden Ring', points:1500 },
];
