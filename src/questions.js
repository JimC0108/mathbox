// Question generators for Floor 1 (place value, addition, rounding, expanded form).
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const fmt = (n) => Number(n).toLocaleString('en-US');
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const PLACE = ['thousand', 'hundred', 'ten', 'one'];
const PLACE_SHORT = ['Th', 'H', 'T', 'O'];

let DATA = { competencies: {}, wordTemplates: ['Pip counted {a} gears and {b} springs. How many parts in all?'] };
export function setData(d) { if (d && d.wordTemplates) DATA = d; }
const comp = (k, fb) => DATA.competencies?.[k] || fb;

function digits4(forceZero) {
  const d = [R(1, 9), R(0, 9), R(0, 9), R(0, 9)];
  if (forceZero && Math.random() < 0.6) d[R(1, 3)] = 0;
  if (d[1] + d[2] + d[3] === 0) d[3] = R(1, 9);
  return d;
}
const num = (d) => d.reduce((s, x) => s * 10 + x, 0);
const expandedParts = (d) => d.map((x, i) => (x ? fmt(x * 10 ** (3 - i)) : null)).filter(Boolean).join(' + ');

// Third hints are worked examples with different numbers, never this question's answer.
function worked(answer, options) {
  const bad = new Set([answer, fmt(answer), String(answer)]);
  for (const text of options) {
    const nums = text.match(/\d[\d,]*/g) || [];
    const hit = nums.some((n) => {
      const raw = n.replace(/,/g, '');
      return bad.has(n) || bad.has(raw) || bad.has(fmt(Number(raw)));
    });
    if (!hit) return text;
  }
  return options[0];
}

const G = {
  pvCompose() {
    const d = digits4(true);
    const answer = num(d);
    const parts = d.map((x, i) => (x ? `${x} ${PLACE[i]}${x > 1 ? 's' : ''}` : null)).filter(Boolean);
    const said = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0];
    return {
      kind: 'dial', answer, prompt: `Set the dials to the number with ${said}.`,
      hints: [
        'Look at the drums from left to right: thousands, hundreds, tens, ones.',
        d.includes(0) ? 'A place that was not mentioned still needs a digit. Which digit means none?' : 'Check each drum against the label under it. Does it match the place you were told?',
        worked(answer, [
          'A different number: 2 thousands and 5 ones is 2005. The hundreds and tens drums show 0. Set yours the same way.',
          'A different number: 3 thousands and 4 ones is 3004. The hundreds and tens drums show 0. Set yours the same way.',
        ]),
      ],
      competency: comp('placeValue', 'Place value'),
    };
  },
  expanded4() {
    const d = digits4(true);
    const answer = num(d);
    const parts = expandedParts(d);
    return {
      kind: 'dial', answer, prompt: `Write this in standard form on the dials: ${parts}`,
      hints: [
        'Look at the thousands part of the sum first. It belongs on the left drum.',
        'If a place is missing from the sum, what should that drum show?',
        worked(answer, [
          'A different sum: 3,000 + 40 = 3040. Now write yours on the drums.',
          'A different sum: 5,000 + 200 + 6 = 5206. Now write yours on the drums.',
        ]),
      ],
      competency: comp('expanded', 'Expanded form'),
    };
  },
  slider() {
    const ds = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 0]).slice(0, 4);
    if (ds[0] === 0) [ds[0], ds[1]] = [ds[1], ds[0]];
    const idx = R(0, 3);
    return {
      kind: 'slider', answer: idx, number: fmt(num(ds)),
      prompt: `In ${fmt(num(ds))}, which place is the digit ${ds[idx]} in? Drag the brass token to that column.`,
      hints: [
        'Look at the right-most column of the track. That column is the ones place.',
        'What place do you land on if you step left once from the ones?',
        'In 3,582 the digit 5 is in the hundreds place. Step from the ones the same way: ones, tens, hundreds, thousands.',
      ],
      competency: comp('placeValue', 'Place value'), labels: PLACE_SHORT,
    };
  },
  round10() { return roundQ(10); },
  round100() { return roundQ(100); },
  round1000() { return roundQ(1000); },
  roundDial() {
    const p = 100;
    let n;
    do { n = R(1050, 9849); } while (n % p === 0);
    const answer = Math.round(n / p) * p;
    return {
      kind: 'dial', answer,
      prompt: `Round ${fmt(n)} to the nearest hundred and set the dials to your answer.`,
      hints: [
        'Look at the tens digit. It sits just to the right of the hundreds place.',
        'After you decide to round up or down, which digits to the right of the hundreds become zero?',
        worked(answer, [
          'A different number: 3,476 to the nearest hundred. The tens digit is 7, so it rounds up to 3,500. Set your dials to your own rounded number.',
          'A different number: 4,128 to the nearest hundred. The tens digit is 2, so it rounds down to 4,100. Set your dials to your own rounded number.',
        ]),
      ],
      competency: comp('rounding', 'Rounding'),
    };
  },
  add3() {
    let a;
    let b;
    do { a = R(115, 560); b = R(105, 430); } while (a + b > 999 || ((a % 10) + (b % 10) < 10 && (a % 100) + (b % 100) < 100));
    const answer = a + b;
    return {
      kind: 'dial', answer, prompt: `The drawer lock needs the sum: ${a} + ${b} = ?`,
      hints: [
        'Start with the ones drum, the right-most column.',
        'What happens when a column makes 10 or more?',
        worked(answer, [
          'A different sum: 27 + 15. Ones: 7 + 5 = 12, write 2 and carry 1. Tens: 2 + 1 + 1 = 4. The sum is 42. Add yours the same way, ones first.',
          'A different sum: 36 + 18. Ones: 6 + 8 = 14, write 4 and carry 1. Tens: 3 + 1 + 1 = 5. The sum is 54. Add yours the same way, ones first.',
        ]),
      ],
      competency: comp('addition', 'Addition'),
    };
  },
  countersAdd() {
    let a;
    let b;
    do { a = R(102, 760); b = R(14, 89); } while (a + b > 999 || (a % 10) + (b % 10) < 10);
    const answer = a + b;
    return {
      kind: 'counters', answer, prompt: `Show the answer with beads: ${a} + ${b} = ?`,
      hints: [
        'Look at the ones rod first. It is the rod on the right, marked O.',
        'What happens when you have 10 beads on one rod?',
        worked(answer, [
          'A different sum: 16 + 7. Ones: 6 + 7 = 13, so 3 beads on the ones rod and carry 1 ten. Tens: 1 + 1 = 2. The answer is 23. Now show yours with beads.',
          'A different sum: 25 + 8. Ones: 5 + 8 = 13, so 3 beads on the ones rod and carry 1 ten. Tens: 2 + 1 = 3. The answer is 33. Now show yours with beads.',
        ]),
      ],
      competency: comp('addition', 'Addition'),
    };
  },
  missing() {
    const total = R(4, 9) * 100;
    let a;
    do { a = R(120, total - 70); } while (a % 10 === 0);
    const ans = total - a;
    const opts = new Set([ans, ans + 10, ans > 150 ? ans - 100 : ans + 100]);
    if (opts.size < 3) opts.add(ans + 20);
    while (opts.size < 3) opts.add(ans + opts.size * 10);
    return {
      kind: 'choice', answer: ans, choices: shuffle([...opts].slice(0, 3)),
      prompt: `Which gear completes the machine? ${a} + ? = ${total}`,
      hints: [
        'Look at the first number in the sentence and the total on the right.',
        'What could you add to the first number to land exactly on the total?',
        worked(ans, [
          'A different sentence: 40 + ? = 100. Count up: 60 more. Check: 40 + 60 = 100. Now find the gear that fits your sentence.',
          'A different sentence: 250 + ? = 400. Count up: 150 more. Check: 250 + 150 = 400. Now find the gear that fits your sentence.',
        ]),
      ],
      competency: comp('missingAddend', 'Missing addend'),
    };
  },
  word4() {
    let a;
    let b;
    do { a = R(1200, 5800); b = R(1100, 4200); } while (a + b > 9999);
    const answer = a + b;
    const t = pick(DATA.wordTemplates).replace('{a}', fmt(a)).replace('{b}', fmt(b));
    return {
      kind: 'dial', answer, prompt: t,
      hints: [
        'This story puts two amounts together. The dials are where the total goes.',
        'Which place do you add first when you line the numbers up?',
        worked(answer, [
          'A different story: 1,200 maps and 340 charts make 1,540 papers. Add the ones, then the tens, and carry when a column reaches 10. Now add yours.',
          'A different story: 2,100 maps and 450 charts make 2,550 papers. Add the ones, then the tens, and carry when a column reaches 10. Now add yours.',
        ]),
      ],
      competency: comp('addition', 'Addition'),
    };
  },
  subBar() {
    let a;
    let b;
    do { a = R(120, 860); b = R(18, 95); } while ((a % 10) >= (b % 10) || a <= b);
    const ans = a - b;
    const ones = Math.abs((a % 10) - (b % 10));
    const tens = Math.abs(Math.floor((a % 100) / 10) - Math.floor((b % 100) / 10));
    const hundreds = Math.floor(a / 100) - Math.floor(b / 100);
    const forgotBorrow = hundreds * 100 + tens * 10 + ones;
    const choices = [ans];
    for (const c of [ans + 10, ans - 10, forgotBorrow, ans + 9, ans + 100, ans - 9]) {
      if (c > 0 && c < 1000 && !choices.includes(c)) choices.push(c);
      if (choices.length === 3) break;
    }
    let extra = 1;
    while (choices.length < 3 && extra < 12) {
      const c = ans + extra * 11;
      if (c > 0 && c < 1000 && !choices.includes(c)) choices.push(c);
      extra++;
    }
    return {
      kind: 'subbar', answer: ans, choices: shuffle(choices),
      prompt: `Slide the bar to the difference: ${a} - ${b} = ?`,
      hints: [
        'Look at the ones digits of both numbers first.',
        'If the top ones digit is smaller than the bottom one, what do you need to do?',
        worked(ans, [
          'A different subtraction: 42 - 17. Ones: 12 - 7 = 5 after regrouping. Tens: 3 - 1 = 2. The difference is 25. Slide to the difference for your pair.',
          'A different subtraction: 63 - 28. Ones: 13 - 8 = 5 after regrouping. Tens: 5 - 2 = 3. The difference is 35. Slide to the difference for your pair.',
        ]),
      ],
      competency: comp('subtraction', 'Subtraction'),
    };
  },
  expandedChoice() {
    const d = digits4(true);
    const answer = expandedParts(d);
    const bump = (idx, by) => {
      const x = d.slice();
      x[idx] = (x[idx] + by) % 10;
      if (idx === 0 && x[0] === 0) x[0] = 2;
      return expandedParts(x);
    };
    const choices = [answer];
    for (const alt of [bump(0, 1), bump(2, 1), bump(3, 2), bump(1, 1)]) {
      if (alt !== answer && !choices.includes(alt)) choices.push(alt);
      if (choices.length === 3) break;
    }
    return {
      kind: 'choice', answer, choices: shuffle(choices), long: true,
      prompt: `Which plate shows ${fmt(num(d))} in expanded form?`,
      hints: [
        'Look at the thousands digit of the number first.',
        'Which plate shows that digit times its place, plus the rest of the places?',
        worked(num(d), [
          'A different number: 2,045 is 2,000 + 40 + 5. A zero place is left out. Now match yours.',
          'A different number: 3,106 is 3,000 + 100 + 6. A zero place is left out. Now match yours.',
        ]),
      ],
      competency: comp('expanded', 'Expanded form'),
    };
  },
  casket() {
    let n;
    do { n = R(21, 97); } while (n % 10 === 0);
    const ans = Math.round(n / 10) * 10;
    const other = ans + (ans > n ? -10 : 10);
    let third = ans + 20;
    if (third > 100) third = ans - 20;
    if (third === other || third === ans) third = ans === 100 ? 70 : ans + 30;
    return {
      kind: 'choice', answer: ans, choices: shuffle([ans, other, third]),
      prompt: `One last check: round ${n} to the nearest ten.`,
      hints: [
        'Look at the ones digit of this number.',
        'Is that digit 5 or more, or 4 or less?',
        worked(ans, [
          'A different number: 34 rounds down to 30, and 36 rounds up to 40. Now choose the key for yours.',
          'A different number: 51 rounds down to 50, and 58 rounds up to 60. Now choose the key for yours.',
        ]),
      ],
      competency: comp('rounding', 'Rounding'),
    };
  },
};

function roundQ(p) {
  const place = p === 10 ? 'ten' : p === 100 ? 'hundred' : 'thousand';
  const look = p === 10 ? 'ones' : p === 100 ? 'tens' : 'hundreds';
  const lo = p === 1000 ? 1500 : 1012;
  const hi = p === 1000 ? 9499 : 9880;
  let n;
  do { n = R(lo, hi); } while (n % p === 0);
  const r = Math.round(n / p) * p;
  const other = r > n ? r - p : r + p;
  const q = p === 10 ? 100 : p === 100 ? 1000 : 100;
  let third = Math.round(n / q) * q;
  const choices = [r];
  for (const c of [other, third, r + 2 * p, r - 2 * p, r + p * 3]) {
    if (c > 0 && c !== r && !choices.includes(c)) choices.push(c);
    if (choices.length === 3) break;
  }
  const examples = p === 1000
    ? [
      'A different number: 2,600 rounds up to 3,000, and 2,499 rounds down to 2,000. Now choose the key for yours.',
      'A different number: 6,501 rounds up to 7,000, and 6,499 rounds down to 6,000. Now choose the key for yours.',
    ]
    : p === 100
      ? [
        'A different number: 350 rounds up to 400, and 349 rounds down to 300. Now choose the key for yours.',
        'A different number: 850 rounds up to 900, and 840 rounds down to 800. Now choose the key for yours.',
      ]
      : [
        'A different number: 64 rounds down to 60, and 66 rounds up to 70. Now choose the key for yours.',
        'A different number: 24 rounds down to 20, and 28 rounds up to 30. Now choose the key for yours.',
      ];
  return {
    kind: 'choice', answer: r, choices: shuffle(choices),
    prompt: `Round ${fmt(n)} to the nearest ${place}. Press the right key.`,
    hints: [
      `Look at the ${look} digit. It is the digit just to the right of the ${place}s place.`,
      'If that digit is 5 or more, which way do you round? If it is 4 or less, which way?',
      worked(r, examples),
    ],
    competency: comp('rounding', 'Rounding'),
  };
}

export function generate(name) { return G[name](); }
