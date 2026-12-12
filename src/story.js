// Pip's story beats. Each line is short enough for a Grade 4 reader.
// Seen-once ids live in save.story.seen. Replay never grants items again.

export const BEATS = {
  'p0.coldopen': {
    lines: [
      'Bzzt… is someone there? A Junior Curator! You came!',
      'The Archive has been so quiet since the Great Hiccup.',
    ],
  },
  'p1.premise': {
    lines: [
      'The Heartstone cracked into 10 Fragments. They hid in puzzle boxes, one on every floor.',
      'Help me find them and the Archive will wake up!',
    ],
  },
  'f1.b1': {
    lines: ['A key! Maestro Numerio always hid things in order.'],
  },
  'f1.b2': {
    lines: ['A ledger code! Numerio loved codes. Keep it safe in your bag.'],
  },
  'f1.b3': {
    lines: ['My wing is tingling… a Fragment is very close!'],
  },
  'f1.claim': {
    lines: [
      'Fragment I — the Spark! I remember… my name!',
      "Numerio said: 'Hello, little Pip.'",
    ],
    memory: 'Numerio gently names Pip: "Hello, little Pip. You are the first thing I ever built to notice things."',
  },
  'f2.enter': {
    lines: ['Wow — the Grand Counting Room! Numerio counted every wish in here.'],
  },
  'f2.b2': {
    lines: ['A receipt tape! Add up those numbers and it will open the Lockbox.'],
  },
  'f2.b3': {
    lines: ['You looked underneath! Numerio loved hiding the best things down low.'],
  },
  'f2.claim': {
    lines: [
      'Fragment II — the Tally! I remember Numerio counting my gears at night.',
      "'Don't hurry. Every number gets a turn.'",
    ],
    memory: 'Numerio counting Pip\'s gears at night: "Don\'t hurry. Every number gets a turn."',
  },
  'f3.enter': {
    lines: ['The Gear Gallery! All these gears stopped when the Heartstone cracked.'],
  },
  'f3.b2': {
    lines: ['Numerio wrote this chart for me. Count the teeth — multiply!'],
  },
  'f3.claim': {
    lines: [
      'Fragment III — the Cog! I remember my wings. Numerio made them last.',
      "'A spare cog and one tiny piece of the Heartstone.' That's me!",
    ],
    memory: 'Numerio fitting Pip\'s last wing: "A spare cog — and one tiny piece of the Heartstone. Go find your friends."',
  },
  'f3.teaser': {
    lines: ['Something is grinding upstairs… the Division Mill! Floor 4 is next.'],
  },
};

export const FRAGMENT_CODEX = [
  { n: 1, name: 'The Spark', beat: 'f1.claim', shape: 'diamond' },
  { n: 2, name: 'The Tally', beat: 'f2.claim', shape: 'hex' },
  { n: 3, name: 'The Cog', beat: 'f3.claim', shape: 'cog' },
  { n: 4, name: 'The Share', floor: 4, shape: 'split' },
  { n: 5, name: 'The Petal', floor: 5, shape: 'petal' },
  { n: 6, name: 'The Measure', floor: 6, shape: 'ruler' },
  { n: 7, name: 'The Moment', floor: 7, shape: 'glass' },
  { n: 8, name: 'The Star', floor: 8, shape: 'star' },
  { n: 9, name: 'The Echo', floor: 9, shape: 'tile' },
  { n: 10, name: 'The Story', floor: 10, shape: 'book' },
];

export function see(save, id) {
  if (!save.story.seen.includes(id)) save.story.seen.push(id);
}
