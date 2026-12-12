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
function mentions(text, answer) {
  if (Array.isArray(answer)) {
    return text.includes(answer.join(', ')) || text.includes(answer.map((n) => fmt(n)).join(', '));
  }
  const forms = [String(answer)];
  if (typeof answer === 'number' && Number.isFinite(answer)) forms.push(fmt(answer));
  return forms.some((form) => {
    if (!form) return false;
    if (typeof answer === 'string' && !/^\d/.test(form)) return text.includes(form);
    const esc = form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?<![\\d,])${esc}(?![\\d,])`).test(text);
  });
}
function worked(answer, options) {
  for (const text of options) if (!mentions(text, answer)) return text;
  return 'Follow those steps with your own numbers. A worked example uses different numbers, so yours will come out differently.';
}
function regroups(a, b) {
  let carry = 0;
  let any = false;
  while (a || b || carry) {
    const s = (a % 10) + (b % 10) + carry;
    if (s >= 10) any = true;
    carry = Math.floor(s / 10);
    a = Math.floor(a / 10);
    b = Math.floor(b / 10);
  }
  return any;
}
function borrows(a, b) {
  let borrow = 0;
  let any = false;
  while (a || b) {
    const top = (a % 10) - borrow;
    const bot = b % 10;
    if (top < bot) { any = true; borrow = 1; } else borrow = 0;
    a = Math.floor(a / 10);
    b = Math.floor(b / 10);
  }
  return any;
}
function carryChains(a, b) {
  let carry = 0;
  let chains = 0;
  let inChain = false;
  let n = a;
  let steps = 0;
  while ((n > 0 || carry) && steps < 8) {
    const p = (n % 10) * b + carry;
    if (p >= 10) {
      if (!inChain) { chains += 1; inChain = true; }
      carry = Math.floor(p / 10);
    } else { inChain = false; carry = 0; }
    n = Math.floor(n / 10);
    steps += 1;
  }
  return chains;
}
function factorPair(n) {
  const pairs = [];
  for (let i = 2; i * i <= n; i++) if (n % i === 0) pairs.push([i, n / i]);
  return pairs.length ? pick(pairs) : null;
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
  add4Regroup() {
    let a;
    let b;
    do {
      a = R(1200, 7600);
      b = R(180, 980);
    } while (a + b > 9999 || !regroups(a, b));
    const answer = a + b;
    return {
      kind: 'dial', answer, a, b,
      prompt: `Set the dials to the sum: ${fmt(a)} + ${fmt(b)} = ?`,
      hints: [
        'Line the numbers up by place. Start with the ones, on the right.',
        'When a column makes 10 or more, write the leftover digit and carry 1 to the next place.',
        worked(answer, [
          'A different sum: 1,286 + 147. Ones: 6 + 7 = 13, write 3 carry 1. Tens: 8 + 4 + 1 = 13, write 3 carry 1. Hundreds: 2 + 1 + 1 = 4. Thousands: 1. The sum is 1,433. Add yours the same way.',
          'A different sum: 2,470 + 360. Ones: 0 + 0 = 0. Tens: 7 + 6 = 13, write 3 carry 1. Hundreds: 4 + 3 + 1 = 8. The sum is 2,830. Add yours the same way.',
        ]),
      ],
      competency: comp('addRegroup', 'Addition with regrouping'),
    };
  },
  sub4Regroup() {
    let a;
    let b;
    do {
      a = R(1400, 9800);
      b = R(180, Math.min(4200, a - 40));
    } while (a - b <= 0 || a - b > 9999 || !borrows(a, b));
    const answer = a - b;
    return {
      kind: 'dial', answer, a, b,
      prompt: `Set the dials to the difference: ${fmt(a)} − ${fmt(b)} = ?`,
      hints: [
        'Look at the ones digits first. Subtract the bottom digit from the top digit.',
        'If a top digit is smaller than the bottom digit, regroup 1 from the next place and add 10.',
        worked(answer, [
          'A different subtraction: 4,203 − 158. Ones need a regroup: 13 − 8 = 5. Tens: 9 − 5 = 4 after regrouping. The difference is 4,045. Subtract yours the same way.',
          'A different subtraction: 3,010 − 246. Ones: 10 − 6 = 4 after regrouping. Tens: 0 becomes 10, then 10 − 4 = 6. The difference is 2,764. Subtract yours the same way.',
        ]),
      ],
      competency: comp('subRegroup', 'Subtraction with regrouping'),
    };
  },
  skipSeq() {
    const step = pick([2, 5, 10, 25, 50, 100]);
    const start = step * R(3, 18);
    const seq = [0, 1, 2, 3].map((i) => start + i * step);
    const correct = seq[2];
    const labels = [];
    const pool = [correct, correct + step, correct - step, correct + 2 * step, correct - 2 * step, correct + step * 3].filter((n) => n > 0 && n !== correct);
    labels.push(String(correct));
    for (const n of shuffle(pool)) {
      if (!labels.includes(String(n))) labels.push(String(n));
      if (labels.length === 4) break;
    }
    while (labels.length < 4) labels.push(String(correct + (labels.length + 3) * step));
    const shown = shuffle(labels);
    return {
      kind: 'slider', answer: shown.indexOf(String(correct)), number: `${fmt(seq[0])}, ${fmt(seq[1])}, ?, ${fmt(seq[3])}`,
      labels: shown, step, correct,
      prompt: `This pattern counts by ${step}: ${fmt(seq[0])}, ${fmt(seq[1])}, ?, ${fmt(seq[3])}. Drag the token to the missing number.`,
      hints: [
        'Find the jump from the first number to the second. The missing number uses that same jump.',
        'Count on from the second number by the same amount, then check that one more jump reaches the last number.',
        worked(correct, [
          'A different pattern counts by 10: 30, 40, ?, 60. The jump is 10, so the missing number is 50. Find the jump in yours.',
          'A different pattern counts by 5: 15, 20, ?, 30. The jump is 5, so the missing number is 25. Find the jump in yours.',
        ]),
      ],
      competency: comp('pattern', 'Number patterns'),
    };
  },
  cmpSymbol() {
    const forms = Math.random() < 0.45;
    let left;
    let right;
    let leftText;
    let rightText;
    let answer;
    if (forms) {
      const d = digits4(true);
      const n = num(d);
      const shown = n + pick([-100, -10, 10, 100, 0]);
      left = n;
      right = shown;
      leftText = expandedParts(d);
      rightText = fmt(shown);
    } else {
      left = R(100, 9999);
      const roll = Math.random();
      right = roll < 0.18 ? left : left + pick([-300, -40, -7, 8, 50, 400]);
      if (right < 0) right = left + 25;
      leftText = fmt(left);
      rightText = fmt(right);
    }
    answer = left > right ? '>' : left < right ? '<' : '=';
    return {
      kind: 'choice', answer, choices: shuffle(['>', '<', '=']), a: left, b: right,
      prompt: `Which sign is true? ${leftText}  __  ${rightText}`,
      hints: [
        'Compare the thousands first. If they match, look at the hundreds, then the tens.',
        'The open side of the sign faces the number that is worth more. An equals sign means both sides show the same value.',
        worked(answer, [
          'A different pair: 2,040 and 2,400. Two thousand forty is smaller, so the true sign is <. Compare yours the same way.',
          'A different pair: 3,000 + 50 and 3,050. Both sides are worth the same, so the true sign is =. Compare yours the same way.',
        ]),
      ],
      competency: comp('compare', 'Comparing numbers'),
    };
  },
  cmpGreatest() {
    const nums = new Set();
    while (nums.size < 4) nums.add(R(100, 9999));
    const choices = [...nums];
    const answer = Math.max(...choices);
    return {
      kind: 'choice', answer, choices: shuffle(choices.slice()),
      prompt: `Which number is the greatest? ${shuffle(choices.slice()).map(fmt).join(', ')}`,
      hints: [
        'The greatest number is the one worth the most, not the one that is written first.',
        'Compare the thousands digits. If those match, compare the hundreds.',
        worked(answer, [
          'A different set: 1,809, 1,890, 1,098, 1,900. The greatest is 1,900 because 1 thousand and 9 hundreds beats the rest. Now choose yours.',
          'A different set: 4,250, 4,520, 4,205, 4,502. The greatest is 4,520. Now choose yours.',
        ]),
      ],
      competency: comp('compare', 'Comparing numbers'),
    };
  },
  order4() {
    const nums = new Set();
    while (nums.size < 4) nums.add(R(100, 9999));
    const values = [...nums];
    const dir = Math.random() < 0.5 ? 'asc' : 'desc';
    const answer = values.slice().sort((a, b) => (dir === 'asc' ? a - b : b - a));
    let start = shuffle(values.slice());
    let guard = 0;
    while (start.join() === answer.join() && guard < 8) { start = shuffle(values.slice()); guard += 1; }
    if (start.join() === answer.join()) [start[0], start[1]] = [start[1], start[0]];
    const word = dir === 'asc' ? 'smallest to greatest' : 'greatest to smallest';
    return {
      kind: 'order', answer, start, dir,
      prompt: `Put these numbers in order from ${word}: ${start.map(fmt).join(', ')}`,
      hints: [
        dir === 'asc'
          ? 'Start with the smallest number. Compare thousands, then hundreds.'
          : 'Start with the greatest number. Compare thousands, then hundreds.',
        'When two numbers share the same thousands digit, the hundreds digit decides which comes first.',
        worked(answer[0], [
          'A different list, smallest to greatest: 420, 2,400, 2,040, 4,002 becomes 420, 2,040, 2,400, 4,002. Order yours the way the question asks.',
          'A different list, greatest to smallest: 890, 980, 809, 908 becomes 980, 908, 890, 809. Order yours the way the question asks.',
        ]),
      ],
      competency: comp('order', 'Ordering numbers'),
    };
  },
  estSum() {
    let a;
    let b;
    let estimate;
    do {
      a = R(240, 8700);
      b = R(180, 6400);
      estimate = Math.round(a / 100) * 100 + Math.round(b / 100) * 100;
    } while (estimate === a + b || estimate <= 0 || estimate > 20000);
    const choices = [estimate];
    for (const c of [estimate + 100, estimate - 100, estimate + 200, estimate - 200, a + b]) {
      if (c > 0 && c !== estimate && !choices.includes(c)) choices.push(c);
      if (choices.length === 3) break;
    }
    return {
      kind: 'choice', answer: estimate, choices: shuffle(choices), a, b,
      prompt: `Round each addend to the nearest hundred. Which is the best estimate of ${fmt(a)} + ${fmt(b)}?`,
      hints: [
        'Look at the tens digit of each number. That digit tells you whether the hundreds round up or down.',
        'Round both numbers first. Then add the two rounded numbers. The exact sum is a different question.',
        worked(estimate, [
          'A different pair: 360 + 280. 360 rounds to 400 and 280 rounds to 300. The estimate is 700. Round yours, then add.',
          'A different pair: 1,240 + 380. 1,240 rounds to 1,200 and 380 rounds to 400. The estimate is 1,600. Round yours, then add.',
        ]),
      ],
      competency: comp('estimate', 'Estimating sums'),
    };
  },
  receiptTotal() {
    let nums;
    let answer;
    do {
      nums = [R(80, 900), R(40, 700), R(25, 500)];
      answer = nums[0] + nums[1] + nums[2];
    } while (answer > 9999 || (nums[0] % 10) + (nums[1] % 10) + (nums[2] % 10) < 10);
    return {
      kind: 'dial', answer, numbers: nums,
      prompt: `The receipt tape shows ${nums.map(fmt).join(', ')}. Set the dials to the total.`,
      hints: [
        'This tape has three numbers. Add two of them first, then add the third.',
        'Start each addition in the ones place, and carry when a column makes 10 or more.',
        worked(answer, [
          'A different tape: 120, 35, and 8. 120 + 35 = 155, and 155 + 8 = 163. Add the three numbers on yours.',
          'A different tape: 200, 46, and 17. 200 + 46 = 246, and 246 + 17 = 263. Add the three numbers on yours.',
        ]),
      ],
      competency: comp('addRegroup', 'Addition with regrouping'),
    };
  },
  twoStepWord() {
    let start;
    let add;
    let sub;
    let answer;
    do {
      start = R(1800, 7200);
      add = R(140, 1600);
      sub = R(80, 900);
      answer = start + add - sub;
    } while (answer < 100 || answer > 9999 || (!regroups(start, add) && !borrows(start + add, sub)));
    const stories = (DATA.twoStepTemplates && DATA.twoStepTemplates.length)
      ? DATA.twoStepTemplates
      : ['The counting room had {start} beads. Pip added {add} beads, then lent {sub}. How many beads are left?'];
    const prompt = pick(stories)
      .replace('{start}', fmt(start))
      .replace('{add}', fmt(add))
      .replace('{sub}', fmt(sub));
    return {
      kind: 'dial', answer, a: start, b: add, c: sub, prompt,
      hints: [
        'This story has two steps. First put the added amount together with the starting amount.',
        'After you have the bigger total, take away the amount that left. Ones place first.',
        worked(answer, [
          'A different story: start with 200, add 50, then take away 30. 200 + 50 = 250, and 250 − 30 = 220. Do your two steps in that order.',
          'A different story: start with 400, add 80, then take away 25. 400 + 80 = 480, and 480 − 25 = 455. Do your two steps in that order.',
        ]),
      ],
      competency: comp('twoStep', 'Two-step word problems'),
    };
  },
  missingPattern() {
    const step = pick([2, 5, 10, 25]);
    let start;
    let answer;
    do {
      start = step * R(2, 12);
      answer = start + 2 * step;
    } while (answer > 999);
    const seq = [start, start + step, answer, start + 3 * step];
    return {
      kind: 'dial', answer, step,
      prompt: `The pattern counts by ${step}: ${fmt(seq[0])}, ${fmt(seq[1])}, ?, ${fmt(seq[3])}. Set the dials to the missing number.`,
      hints: [
        'The jump from the first number to the second is the count this pattern uses.',
        'Add that same jump to the second number. Check that one more jump reaches the last number.',
        worked(answer, [
          'A different pattern counts by 10: 40, 50, ?, 70. The missing number is 60. Find the jump in yours, then set the dials.',
          'A different pattern counts by 5: 15, 20, ?, 30. The missing number is 25. Find the jump in yours, then set the dials.',
        ]),
      ],
      competency: comp('pattern', 'Number patterns'),
    };
  },
  mulFact() {
    let a;
    let b;
    let answer;
    do {
      a = R(2, 10);
      b = R(2, 10);
      answer = a * b;
    } while (answer > 99 || answer < 12);
    return {
      kind: 'dial', answer, a, b,
      prompt: `Set the dials to the product: ${a} × ${b} = ?`,
      hints: [
        'A product is what you get when you multiply the two factors.',
        `${a} × ${b} means ${a} groups of ${b}. You can also think of ${b} groups of ${a}.`,
        worked(answer, [
          'A different fact: 4 × 6 means 4 groups of 6. That product is 24. Multiply yours the same way.',
          'A different fact: 3 × 8 means 3 groups of 8. That product is 24. Multiply yours the same way.',
        ]),
      ],
      competency: comp('multiply', 'Multiplication'),
    };
  },
  missingFactor() {
    const b = R(2, 9);
    const answer = R(2, 9);
    const product = answer * b;
    const choices = new Set([answer]);
    for (const c of [answer + 1, answer - 1, answer + 2, b, answer + 3]) {
      if (c >= 2 && c <= 12 && c * b !== product) choices.add(c);
      if (choices.size === 3) break;
    }
    let extra = 2;
    while (choices.size < 3) {
      if (extra !== answer) choices.add(extra);
      extra += 1;
    }
    return {
      kind: 'choice', answer, choices: shuffle([...choices].slice(0, 3)), b, product,
      prompt: `Which gear completes the sentence? ? × ${b} = ${product}`,
      hints: [
        'The product is the number on the right. One factor is already written.',
        'Ask: what number of groups of the known factor makes the product?',
        worked(answer, [
          'A different sentence: ? × 4 = 20. 5 groups of 4 make 20, so the missing factor is 5. Find the gear for yours.',
          'A different sentence: ? × 6 = 18. 3 groups of 6 make 18, so the missing factor is 3. Find the gear for yours.',
        ]),
      ],
      competency: comp('missingFactor', 'Missing factor'),
    };
  },
  multiples() {
    const step = R(2, 10);
    const prev = step * R(2, 8);
    const correct = prev + step;
    const pool = [correct + step, correct - step, correct + 2 * step, prev, correct + 3 * step].filter((n) => n > 0 && n <= 100 && n !== correct);
    const labels = [String(correct)];
    for (const n of shuffle(pool)) {
      if (!labels.includes(String(n))) labels.push(String(n));
      if (labels.length === 4) break;
    }
    while (labels.length < 4) labels.push(String(correct + labels.length * step + 1));
    const shown = shuffle(labels);
    return {
      kind: 'slider', answer: shown.indexOf(String(correct)), number: `next after ${prev}`,
      labels: shown, step, correct,
      prompt: `Drag the token to the next multiple of ${step} after ${prev}.`,
      hints: [
        `A multiple of ${step} is what you get by counting in jumps of ${step}.`,
        `Start at ${prev} and count on one jump of ${step}.`,
        worked(correct, [
          'A different question: the next multiple of 5 after 20 is 25. Count one jump from yours.',
          'A different question: the next multiple of 4 after 12 is 16. Count one jump from yours.',
        ]),
      ],
      competency: comp('multiples', 'Multiples'),
    };
  },
  mulArray() {
    let rows;
    let cols;
    let answer;
    do {
      rows = R(2, 8);
      cols = R(2, 8);
      answer = rows * cols;
    } while (answer > 64);
    return {
      kind: 'array', answer, rows, cols,
      prompt: `Build an array with ${answer} dots. Add or remove rows and columns, then press Try it.`,
      hints: [
        'An array is equal rows with the same number of dots in each row.',
        'Try a small number of rows. If the total is too small, add a column or another row.',
        worked(answer, [
          'A different array: 3 rows of 4 dots makes 12. Change the rows and columns until the dots match your total.',
          'A different array: 2 rows of 6 dots makes 12. Change the rows and columns until the dots match your total.',
        ]),
      ],
      competency: comp('array', 'Multiplication arrays'),
    };
  },
  mul2x1() {
    let a;
    let b;
    let answer;
    do {
      a = R(12, 99);
      b = R(2, 9);
      answer = a * b;
    } while (answer > 999 || carryChains(a, b) < 1);
    return {
      kind: 'dial', answer, a, b,
      prompt: `Set the dials to the product: ${a} × ${b} = ?`,
      hints: [
        'Multiply the ones digit of the bigger number by the one-digit factor first.',
        'If that product is 10 or more, write the ones digit and carry the tens into the next column.',
        worked(answer, [
          'A different product: 24 × 3. Ones: 4 × 3 = 12, write 2 carry 1. Tens: 2 × 3 = 6, plus 1 is 7. The product is 72. Multiply yours the same way.',
          'A different product: 16 × 4. Ones: 6 × 4 = 24, write 4 carry 2. Tens: 1 × 4 = 4, plus 2 is 6. The product is 64. Multiply yours the same way.',
        ]),
      ],
      competency: comp('multiply', 'Multiplication'),
    };
  },
  mul3x1() {
    let a;
    let b;
    let answer;
    let chains;
    do {
      a = R(120, 980);
      b = R(2, 9);
      answer = a * b;
      chains = carryChains(a, b);
    } while (answer > 9999 || chains > 1);
    return {
      kind: 'dial', answer, a, b, chains,
      prompt: `Set the dials to the product: ${fmt(a)} × ${b} = ?`,
      hints: [
        'Multiply one place at a time, starting with the ones.',
        'When a place makes 10 or more, write the leftover digit and carry the rest to the next place.',
        worked(answer, [
          'A different product: 121 × 3. Ones: 1 × 3 = 3. Tens: 2 × 3 = 6. Hundreds: 1 × 3 = 3. The product is 363. Multiply yours place by place.',
          'A different product: 212 × 4. Ones: 2 × 4 = 8. Tens: 1 × 4 = 4. Hundreds: 2 × 4 = 8. The product is 848. Multiply yours place by place.',
        ]),
      ],
      competency: comp('multiply', 'Multiplication'),
    };
  },
  isMultiple() {
    const step = R(2, 10);
    const answer = step * R(2, Math.floor(100 / step));
    const choices = [answer];
    let guard = 0;
    while (choices.length < 3 && guard < 40) {
      const c = R(2, 100);
      if (c % step !== 0 && !choices.includes(c)) choices.push(c);
      guard += 1;
    }
    return {
      kind: 'choice', answer, choices: shuffle(choices), step,
      prompt: `Which number is a multiple of ${step}?`,
      hints: [
        `A multiple of ${step} can be split into equal groups of ${step} with none left over.`,
        `You can also count by ${step} and see which choice you land on.`,
        worked(answer, [
          'A different question: multiples of 5 include 10, 15, and 20. 12 is not a multiple of 5. Choose the multiple for yours.',
          'A different question: multiples of 4 include 8, 12, and 16. 10 is not a multiple of 4. Choose the multiple for yours.',
        ]),
      ],
      competency: comp('multiples', 'Multiples'),
    };
  },
  factorPairs() {
    let n;
    let pair;
    do {
      n = R(12, 100);
      pair = factorPair(n);
    } while (!pair);
    const answer = `${pair[0]} × ${pair[1]}`;
    const wrong = [];
    const candidates = [[2, n], [3, n], [4, n], [5, n], [6, n], [pair[0] + 1, pair[1]], [pair[0], pair[1] + 1]];
    for (const [x, y] of shuffle(candidates)) {
      if (x < 2 || y < 2 || x > 20 || y > 20) continue;
      const label = `${Math.min(x, y)} × ${Math.max(x, y)}`;
      if (x * y !== n && label !== answer && !wrong.includes(label)) wrong.push(label);
      if (wrong.length === 2) break;
    }
    let k = 2;
    while (wrong.length < 2) {
      const label = `${k} × ${k + 3}`;
      if (k * (k + 3) !== n && !wrong.includes(label)) wrong.push(label);
      k += 1;
    }
    return {
      kind: 'choice', answer, choices: shuffle([answer, ...wrong]), n, pair,
      prompt: `Which pair multiplies to ${n}?`,
      hints: [
        'A factor pair is two whole numbers whose product is the target.',
        'Try the first number in a pair. Ask what you would multiply it by to reach the target.',
        worked(n, [
          'A different target: 24. 4 × 6 = 24, so 4 × 6 is a factor pair. Test each pair for yours.',
          'A different target: 36. 6 × 6 = 36, so 6 × 6 is a factor pair. Test each pair for yours.',
        ]),
      ],
      competency: comp('factors', 'Factors'),
    };
  },
  chartProduct() {
    const a = R(12, 25);
    const b = R(3, 9);
    const answer = a * b;
    return {
      kind: 'dial', answer, a, b,
      prompt: `The teeth chart says ${a} rows of ${b} teeth. Set the dials to the product.`,
      hints: [
        'The chart tells you how many rows, and how many teeth are in each row.',
        'Multiply the number of rows by the teeth in one row. Start with the ones digit of the bigger factor.',
        worked(answer, [
          'A different chart: 10 rows of 4 teeth. 10 × 4 = 40. Multiply the two numbers on yours.',
          'A different chart: 12 rows of 3 teeth. 12 × 3 = 36. Multiply the two numbers on yours.',
        ]),
      ],
      competency: comp('multiply', 'Multiplication'),
    };
  },
  mulWord() {
    let groups;
    let each;
    let extra;
    let answer;
    do {
      groups = R(2, 9);
      each = R(6, 40);
      extra = R(4, 30);
      answer = groups * each + extra;
    } while (answer > 999 || carryChains(each, groups) > 2);
    const stories = (DATA.mulTemplates && DATA.mulTemplates.length)
      ? DATA.mulTemplates
      : ['Pip packs {groups} tins with {each} gears in each tin, then finds {extra} loose gears. How many gears is that?'];
    const prompt = pick(stories)
      .replace('{groups}', String(groups))
      .replace('{each}', String(each))
      .replace('{extra}', String(extra));
    return {
      kind: 'dial', answer, a: groups, b: each, c: extra, prompt,
      hints: [
        'First find how many gears are in all the equal groups. That is a multiplication.',
        'After you have that product, add the loose amount. Ones place first.',
        worked(answer, [
          'A different story: 3 tins of 10, plus 4 loose. 3 × 10 = 30, and 30 + 4 = 34. Multiply first, then add yours.',
          'A different story: 2 tins of 12, plus 5 loose. 2 × 12 = 24, and 24 + 5 = 29. Multiply first, then add yours.',
        ]),
      ],
      competency: comp('twoStepMul', 'Multiplication word problems'),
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

export function generate(name) {
  const fn = G[name];
  if (!fn) throw new Error(`Unknown question: ${name}`);
  return fn();
}
export function generatorNames() { return Object.keys(G); }

export function clueQuestion(kind, code, parts) {
  const answer = Number(code);
  if (kind === 'receiptTape') {
    const nums = Array.isArray(parts) ? parts.map(Number) : [];
    return {
      kind: 'dial', answer, numbers: nums,
      prompt: `The receipt tape shows ${nums.map(fmt).join(', ')}. Set the dials to the total.`,
      hints: [
        'This tape has three numbers. Add two of them first, then add the third.',
        'Start each addition in the ones place, and carry when a column makes 10 or more.',
        worked(answer, [
          'A different tape: 120, 35, and 8. 120 + 35 = 155, and 155 + 8 = 163. Add the three numbers on yours.',
          'A different tape: 200, 46, and 17. 200 + 46 = 246, and 246 + 17 = 263. Add the three numbers on yours.',
        ]),
      ],
      competency: comp('addRegroup', 'Addition with regrouping'),
    };
  }
  if (kind === 'teethChart') {
    const a = Number(parts && parts.a);
    const b = Number(parts && parts.b);
    return {
      kind: 'dial', answer, a, b,
      prompt: `The teeth chart says ${a} rows of ${b} teeth. Set the dials to the product.`,
      hints: [
        'The chart tells you how many rows, and how many teeth are in each row.',
        'Multiply the number of rows by the teeth in one row. Start with the ones.',
        worked(answer, [
          'A different chart: 10 rows of 4 teeth. 10 × 4 = 40. Multiply the two numbers on yours.',
          'A different chart: 12 rows of 3 teeth. 12 × 3 = 36. Multiply the two numbers on yours.',
        ]),
      ],
      competency: comp('multiply', 'Multiplication'),
    };
  }
  const example = answer === 2468 ? '1357' : '2468';
  return {
    kind: 'dial', answer,
    prompt: 'The Strongbox dial is locked. Set the four drums to the code on the ledger slip, then press Try it.',
    hints: [
      'Open your bag and look at the ledger slip. The code is printed on it.',
      'The left drum is the first digit. The right drum is the last digit. What order are they written on the slip?',
      worked(answer, [
        `A different lock used the code ${example}. Its drums showed ${String(example).split('').join(', then ')}. Read your slip and set your own four digits.`,
      ]),
    ],
    competency: comp('clue', 'Use the clue from the Apprentice Ledger'),
  };
}
