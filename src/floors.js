// Floor packs for the Prologue and Floors 1–3.
// Floor 1 box ids, mechanism ids, and the item chain match Phase A.

export const FLOOR1_MECH_IDS = {
  b1: ['b1m1', 'b1m2', 'b1m3'],
  b2: ['b2m1', 'b2m2', 'b2m3', 'b2m4'],
  b3: ['b3m1', 'b3m2', 'b3m3', 'b3m4'],
  b4: ['b4m1', 'b4m2', 'b4m3', 'b4m4'],
};

export const V1_ITEMS = ['brassKey', 'ledgerSlip', 'copperGear', 'fragment1', 'floor2Key'];

export const FLOOR_ITEMS = {
  1: ['brassKey', 'ledgerSlip', 'copperGear'],
  2: ['countingWheel', 'receiptTape', 'glassBead'],
  3: ['bronzeCog', 'teethChart', 'masterCog'],
};

export const KEY_ITEMS = ['floor2Key', 'floor3Key', 'floor4Key'];
export const FRAGMENT_ITEMS = { fragment1: 1, fragment2: 2, fragment3: 3 };

export const FLOOR1_STORY = ['p0.coldopen', 'p1.premise', 'f1.b1', 'f1.b2', 'f1.b3', 'f1.claim'];

export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

export const ITEMS = {
  brassKey: { name: 'Brass key', note: 'From the Greeting Dial', icon: 'key', bag: 'items',
    need: 'The drawer is locked. The Greeting Dial keeps a small brass key for it.',
    use: 'The brass key fits this drawer. Tap it in your bag.',
    where: 'The brass key fits the drawer on the Apprentice Ledger.' },
  ledgerSlip: { name: 'Ledger slip', note: 'A 4-digit code', icon: 'slip', bag: 'items',
    where: 'Open your bag and read the code, then set it on the Strongbox dial.' },
  copperGear: { name: 'Copper gear', note: 'From the hidden casket', icon: 'gear', bag: 'items',
    need: 'The gear slot is empty. A hidden casket inside the Strongbox holds a copper gear.',
    use: 'The copper gear fits this slot. Tap it in your bag.',
    where: "The copper gear fits the slot on the lid of the Curator's Casket." },
  fragment1: { name: 'Fragment I — The Spark', note: 'Seated in the Workshop door', icon: 'frag', bag: 'codex' },
  floor2Key: { name: 'Floor 2 key', note: 'The Grand Counting Room', icon: 'fkey', bag: 'keys',
    where: 'The Floor 2 key opens the Grand Counting Room once Fragment I is in the door.' },
  countingWheel: { name: 'Counting wheel', note: 'From the Tally Cabinet', icon: 'wheel', bag: 'items',
    need: 'The Counting Chest is asleep. The Tally Cabinet keeps a brass number wheel.',
    use: 'The counting wheel fits the top of the Counting Chest. Tap it in your bag.',
    where: 'The counting wheel fits the socket on the Counting Chest.' },
  receiptTape: { name: 'Receipt tape', note: 'Three numbers to add', icon: 'tape', bag: 'items',
    where: 'Add the numbers on the receipt tape, then set the total on the Lockbox dial.' },
  glassBead: { name: 'Glass bead', note: 'From under the Lockbox', icon: 'bead', bag: 'items',
    need: 'The Grand Abacus needs a glass bead. Look under the Treasurer\'s Lockbox.',
    use: 'The glass bead fits the Grand Abacus. Tap it in your bag.',
    where: 'The glass bead fits the socket on the Grand Abacus.' },
  fragment2: { name: 'Fragment II — The Tally', note: 'Seated in the Counting Room door', icon: 'frag', bag: 'codex' },
  floor3Key: { name: 'Floor 3 key', note: 'The Gear Gallery', icon: 'fkey', bag: 'keys',
    where: 'The Floor 3 key opens the Gear Gallery once Fragment II is in the door.' },
  bronzeCog: { name: 'Bronze cog', note: 'From the Display Case', icon: 'cog', bag: 'items',
    need: 'The Cog Cabinet is asleep. The Display Case keeps a bronze cog.',
    use: 'The bronze cog fits the front of the Cog Cabinet. Tap it in your bag.',
    where: 'The bronze cog fits the socket on the Cog Cabinet.' },
  teethChart: { name: 'Teeth chart', note: 'Rows and teeth', icon: 'chart', bag: 'items',
    where: 'Multiply the rows by the teeth on the chart, then set that product on the Gear-Train dial.' },
  masterCog: { name: 'Master cog', note: 'From the Gear-Train Box', icon: 'mastercog', bag: 'items',
    need: 'The Gallery Orrery needs the master cog. Finish the Gear-Train Box.',
    use: 'The master cog fits the axle on the Gallery Orrery. Tap it in your bag.',
    where: 'The master cog fits the axle on the Gallery Orrery.' },
  fragment3: { name: 'Fragment III — The Cog', note: 'Seated in the Gallery door', icon: 'frag', bag: 'codex' },
  floor4Key: { name: 'Floor 4 key', note: 'The Division Mill — coming soon', icon: 'fkey', bag: 'keys',
    where: 'The Floor 4 key stays in your bag. The Division Mill is still being built.' },
};

const floor1Boxes = [
  { id: 'b1', name: 'The Greeting Dial', tint: 0xffffff, scale: 1, reward: 'brassKey', beat: 'f1.b1',
    intro: "The Greeting Dial is awake. Turn it, then tap a glowing lamp. Tap me if you want a hint.",
    opened: 'Click! The lid lifts. A small brass key is yours — the Apprentice Ledger\'s drawer needs it.',
    mechs: [
      { id: 'b1m1', face: 'front', type: 'dial', n: 4, gen: 'pvCompose', title: 'The Greeting Dial' },
      { id: 'b1m2', face: 'right', type: 'slider', gen: 'slider', title: 'The Place-Value Track' },
      { id: 'b1m3', face: 'left', type: 'choice', style: 'key', gen: 'round10', title: 'The Rounding Keys' },
    ] },
  { id: 'b2', name: 'The Apprentice Ledger', tint: 0xe0a47c, scale: 0.75, reward: 'ledgerSlip', beat: 'f1.b2',
    intro: 'This is the Apprentice Ledger. The drawer on the left stays locked until you use the brass key. The other lamps can be solved in any order.',
    opened: 'The ledger balances! A slip with a 4-digit code is in your bag. The Strongbox dial will ask for it.',
    mechs: [
      { id: 'b2m1', face: 'front', type: 'counters', gen: 'countersAdd', title: 'The Ledger Abacus' },
      { id: 'b2m2', face: 'right', type: 'choice', style: 'gear', gen: 'missing', title: 'The Gear Lock' },
      { id: 'b2m3', face: 'left', type: 'dial', n: 3, gen: 'add3', title: 'The Ledger Drawer', drawer: true, lock: 'brassKey' },
      { id: 'b2m4', face: 'back', type: 'subbar', gen: 'subBar', title: 'The Difference Bar' },
    ] },
  { id: 'b3', name: 'The Workshop Strongbox', tint: 0x9a7556, scale: 0.56, reward: 'casket', beat: 'f1.b3',
    intro: 'The Workshop Strongbox. Set the front dial to the code on your ledger slip before that lock will open. The other lamps can be solved in any order.',
    opened: 'The Strongbox opens. A smaller casket rises — one short question, and a hidden compartment beneath it.',
    mechs: [
      { id: 'b3m1', face: 'front', type: 'dial', n: 4, gen: 'expanded4', title: 'The Strongbox Dial', needsCode: true, clue: 'ledgerSlip' },
      { id: 'b3m2', face: 'right', type: 'choice', style: 'key', gen: 'round100', title: 'The Hundreds Keys' },
      { id: 'b3m3', face: 'left', type: 'slider', gen: 'slider', title: 'The Vault Track' },
      { id: 'b3m4', face: 'top', type: 'dial', n: 4, gen: 'word4', title: 'The Casket Lid' },
    ] },
  { id: 'b4', name: "The Curator's Casket", tint: 0xd7b07a, scale: 0.46, reward: 'fragment', needsItem: 'copperGear', slotItem: 'copperGear', slotFace: 'top',
    intro: "The Curator's Casket. It stays asleep until the copper gear sits in the slot on the lid. Then rounding and expanded form will reveal Fragment I.",
    opened: 'The casket opens. Fragment I, the Spark, rises into the light.',
    mechs: [
      { id: 'b4m1', face: 'front', type: 'dial', n: 4, gen: 'expanded4', title: 'Expanded Form' },
      { id: 'b4m2', face: 'right', type: 'choice', style: 'key', gen: 'round1000', title: 'The Thousand Keys' },
      { id: 'b4m3', face: 'left', type: 'choice', style: 'key', gen: 'expandedChoice', title: 'Form Plates' },
      { id: 'b4m4', face: 'back', type: 'dial', n: 4, gen: 'roundDial', title: 'The Rounding Dials' },
    ] },
];

const floor2Boxes = [
  { id: 'f2b1', name: 'The Tally Cabinet', tint: 0xf0d2a8, scale: 1, reward: 'countingWheel',
    intro: 'The Tally Cabinet is awake. Adding, skip-counting, and comparing will turn its wheel.',
    opened: 'The cabinet clicks. A brass counting wheel rolls free.',
    mechs: [
      { id: 'f2b1m1', face: 'front', type: 'dial', n: 4, gen: 'add4Regroup', title: 'The Adding Drums' },
      { id: 'f2b1m2', face: 'right', type: 'slider', gen: 'skipSeq', title: 'The Skip Track' },
      { id: 'f2b1m3', face: 'left', type: 'choice', style: 'key', gen: 'cmpSymbol', title: 'The Compare Keys' },
    ] },
  { id: 'f2b2', name: 'The Counting Chest', tint: 0xe0b0c8, scale: 0.75, reward: 'receiptTape', beat: 'f2.b2',
    needsItem: 'countingWheel', slotItem: 'countingWheel', slotFace: 'top',
    intro: 'The Counting Chest. Set the counting wheel on top, then put the numbers in order.',
    opened: 'A receipt tape curls out. Add those three numbers for the Lockbox.',
    mechs: [
      { id: 'f2b2m2', face: 'front', type: 'order', gen: 'order4', title: 'The Order Rail' },
      { id: 'f2b2m3', face: 'right', type: 'dial', n: 4, gen: 'sub4Regroup', title: 'The Regroup Dials' },
      { id: 'f2b2m4', face: 'left', type: 'choice', style: 'key', gen: 'estSum', title: 'The Estimate Keys' },
    ] },
  { id: 'f2b3', name: "The Treasurer's Lockbox", tint: 0xc4896a, scale: 0.56, reward: 'glassBead',
    intro: 'The Treasurer\'s Lockbox. Read the receipt tape, then set the total on the front dial. One lock hides underneath.',
    opened: 'The lockbox springs. A glass abacus bead was waiting underneath.',
    mechs: [
      { id: 'f2b3m1', face: 'front', type: 'dial', n: 4, gen: 'receiptTotal', title: 'The Receipt Dial', clue: 'receiptTape', codeOnly: true },
      { id: 'f2b3m2', face: 'right', type: 'subbar', gen: 'subBar', title: 'The Difference Bar' },
      { id: 'f2b3m3', face: 'left', type: 'dial', n: 4, gen: 'twoStepWord', title: 'The Two-Step Drums' },
      { id: 'f2b3m4', face: 'bottom', type: 'dial', n: 3, gen: 'missingPattern', title: 'The Hidden Pattern', under: true },
    ] },
  { id: 'f2b4', name: 'The Grand Abacus', tint: 0xf2d48a, scale: 0.46, reward: 'fragment',
    needsItem: 'glassBead', slotItem: 'glassBead', slotFace: 'top',
    intro: 'The Grand Abacus. Seat the glass bead, then the last counting locks will open.',
    opened: 'The abacus chimes. Fragment II, the Tally, lifts into the light.',
    mechs: [
      { id: 'f2b4m2', face: 'front', type: 'counters', gen: 'countersAdd', title: 'The Bead Frame' },
      { id: 'f2b4m3', face: 'right', type: 'choice', style: 'key', gen: 'cmpGreatest', title: 'The Greatest Key' },
      { id: 'f2b4m4', face: 'back', type: 'dial', n: 4, gen: 'roundDial', title: 'The Rounding Dials' },
    ] },
];

const floor3Boxes = [
  { id: 'f3b1', name: 'The Display Case', tint: 0xd7e4ee, scale: 1, reward: 'bronzeCog',
    intro: 'The Display Case is awake. Multiplication facts will loosen the bronze cog.',
    opened: 'The case unlatches. A bronze cog is yours.',
    mechs: [
      { id: 'f3b1m1', face: 'front', type: 'dial', n: 2, gen: 'mulFact', title: 'The Fact Drums' },
      { id: 'f3b1m2', face: 'right', type: 'choice', style: 'gear', gen: 'missingFactor', title: 'The Missing Gear' },
      { id: 'f3b1m3', face: 'left', type: 'slider', gen: 'multiples', title: 'The Multiple Track' },
    ] },
  { id: 'f3b2', name: 'The Cog Cabinet', tint: 0xc5d0d8, scale: 0.75, reward: 'teethChart', beat: 'f3.b2',
    needsItem: 'bronzeCog', slotItem: 'bronzeCog', slotFace: 'front',
    intro: 'The Cog Cabinet. Fit the bronze cog in the front socket, then build the array.',
    opened: 'Numerio\'s teeth chart slides out. Multiply the rows by the teeth.',
    mechs: [
      { id: 'f3b2m2', face: 'right', type: 'array', gen: 'mulArray', title: 'The Peg Array' },
      { id: 'f3b2m3', face: 'left', type: 'dial', n: 3, gen: 'mul2x1', title: 'The Times Drums' },
      { id: 'f3b2m4', face: 'back', type: 'choice', style: 'key', gen: 'isMultiple', title: 'The Multiple Keys' },
    ] },
  { id: 'f3b3', name: 'The Gear-Train Box', tint: 0xb7c4ce, scale: 0.56, reward: 'masterCog',
    intro: 'The Gear-Train Box. Set the teeth-chart product on the front dial. A gear hides on the bottom.',
    opened: 'The train turns once. The master cog rolls free.',
    mechs: [
      { id: 'f3b3m1', face: 'front', type: 'dial', n: 4, gen: 'chartProduct', title: 'The Chart Dial', clue: 'teethChart', codeOnly: true },
      { id: 'f3b3m2', face: 'right', type: 'choice', style: 'key', gen: 'factorPairs', title: 'The Factor Plates' },
      { id: 'f3b3m3', face: 'left', type: 'slider', gen: 'multiples', title: 'The Multiple Track' },
      { id: 'f3b3m4', face: 'bottom', type: 'dial', n: 3, gen: 'mulWord', title: 'The Underside Story', under: true },
    ] },
  { id: 'f3b4', name: 'The Gallery Orrery', tint: 0xe7d3b0, scale: 0.46, reward: 'fragment',
    needsItem: 'masterCog', slotItem: 'masterCog', slotFace: 'top',
    intro: 'The Gallery Orrery. Seat the master cog on the axle, then the last gears will turn.',
    opened: 'The orrery spins. Fragment III, the Cog, rises into the light.',
    mechs: [
      { id: 'f3b4m2', face: 'front', type: 'dial', n: 4, gen: 'mul3x1', title: 'The Great Product' },
      { id: 'f3b4m3', face: 'right', type: 'choice', style: 'gear', gen: 'missingFactor', title: 'The Missing Gear' },
      { id: 'f3b4m4', face: 'left', type: 'array', gen: 'mulArray', title: 'The Peg Array' },
      { id: 'f3b4m5', face: 'back', type: 'dial', n: 3, gen: 'mulWord', title: 'The Story Dials' },
    ] },
];

const workshop = {
  wall: '#6b4426', floor: '#8a5a32', trim: '#d4a548', fog: '#1b120c',
  accent: '#2fb5a5', door: '#2fb5a5', keyLight: '#ffe2b0', crest: 'diamond', props: 'workshop', bench: 'wood',
};
const counting = {
  wall: '#5a2f45', floor: '#b98a52', trim: '#d9b25a', fog: '#1a1018',
  accent: '#fff1d6', door: '#7a4060', keyLight: '#ffe9c4', crest: 'hex', props: 'counting', bench: 'wood',
};
const gallery = {
  wall: '#2f4a5c', floor: '#7c8a93', trim: '#b8794a', fog: '#0f1a22',
  accent: '#cfe6ff', door: '#3d5c73', keyLight: '#e6f0ff', crest: 'cog', props: 'gallery', bench: 'stone',
};

export const FLOORS = [
  { n: 1, name: 'The Welcome Workshop', numeral: 'I', theme: workshop, boxes: floor1Boxes,
    fragment: 1, fragmentName: 'The Spark', key: 'floor2Key', claim: 'f1.claim' },
  { n: 2, name: 'The Grand Counting Room', numeral: 'II', theme: counting, boxes: floor2Boxes,
    fragment: 2, fragmentName: 'The Tally', key: 'floor3Key', claim: 'f2.claim', enter: 'f2.enter' },
  { n: 3, name: 'The Gear Gallery', numeral: 'III', theme: gallery, boxes: floor3Boxes,
    fragment: 3, fragmentName: 'The Cog', key: 'floor4Key', claim: 'f3.claim', enter: 'f3.enter' },
];

export const TOWER = [
  { n: 10, name: 'The Data & Pattern Observatory', locked: true },
  { n: 9, name: 'The Decimal Conservatory', locked: true },
  { n: 8, name: 'The Angle & Shape Atelier', locked: true },
  { n: 7, name: 'The Fraction Foundry', locked: true },
  { n: 6, name: 'The Hall of Measure & Clocks', locked: true },
  { n: 5, name: 'The MDAS Clockworks', locked: true },
  { n: 4, name: 'The Division Mill', teaser: true },
  { n: 3, name: 'The Gear Gallery' },
  { n: 2, name: 'The Grand Counting Room' },
  { n: 1, name: 'The Welcome Workshop' },
];

export function floorByNumber(n) {
  return FLOORS.find((f) => f.n === n) || null;
}
