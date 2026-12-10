// Question generators for the Prologue (place value + addition). Random numbers each play.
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

const G = {
  pvCompose() {
    const d = digits4(true);
    const parts = d.map((x, i) => x ? `${x} ${PLACE[i]}${x > 1 ? 's' : ''}` : null).filter(Boolean);
    const said = parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1) : parts[0];
    return { kind: 'dial', answer: num(d), prompt: `Set the dials to the number with ${said}.`,
      hints: ['Each drum is one place: thousands, hundreds, tens, ones, from left to right.',
        d.includes(0) ? 'A place that is not mentioned still needs a digit. Which digit means "none"?' : 'Check each drum against its label under it.'],
      competency: comp('placeValue', 'Place value') };
  },
  expanded4() {
    const d = digits4(true);
    const parts = d.map((x, i) => x ? fmt(x * 10 ** (3 - i)) : null).filter(Boolean);
    return { kind: 'dial', answer: num(d), prompt: `Write this in standard form on the dials: ${parts.join(' + ')}`,
      hints: ['Each part of the sum gives the digit for one place.', 'If a place is missing from the sum, its drum shows 0.'],
      competency: comp('expanded', 'Expanded form') };
  },
  slider() {
    const ds = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 0]).slice(0, 4);
    if (ds[0] === 0) [ds[0], ds[1]] = [ds[1], ds[0]];
    const idx = R(0, 3);
    return { kind: 'slider', answer: idx, number: fmt(num(ds)), prompt: `In ${fmt(num(ds))}, which place is the digit ${ds[idx]} in? Drag the brass token to that column.`,
      hints: ['Start at the right-most digit: that is the ones place.', 'Move left one digit at a time: ones, tens, hundreds, thousands.'],
      competency: comp('placeValue', 'Place value'), labels: PLACE_SHORT };
  },
  round10() { return roundQ(10); },
  round100() { return roundQ(100); },
  add3() {
    let a, b;
    do { a = R(115, 560); b = R(105, 430); } while (a + b > 999 || ((a % 10) + (b % 10) < 10 && (a % 100) + (b % 100) < 100));
    return { kind: 'dial', answer: a + b, prompt: `The drawer lock needs the sum: ${a} + ${b} = ?`,
      hints: ['Add the ones first, then the tens, then the hundreds.', 'When a column makes 10 or more, regroup: carry 1 to the next place.'],
      competency: comp('addition', 'Addition') };
  },
  countersAdd() {
    let a, b;
    do { a = R(102, 760); b = R(14, 89); } while (a + b > 999 || (a % 10) + (b % 10) < 10);
    return { kind: 'counters', answer: a + b, prompt: `Show the answer with beads: ${a} + ${b} = ?`,
      hints: ['Add the ones, then the tens, then the hundreds. Each rod holds one place.', 'Ten ones make one ten. Did you carry it over to the tens rod?'],
      competency: comp('addition', 'Addition') };
  },
  missing() {
    const total = R(4, 9) * 100;
    let a; do { a = R(120, total - 70); } while (a % 10 === 0);
    const ans = total - a;
    const opts = new Set([ans, ans + 10, ans > 150 ? ans - 100 : ans + 100]);
    if (opts.size < 3) opts.add(ans + 20);
    return { kind: 'choice', answer: ans, choices: shuffle([...opts].slice(0, 3)), prompt: `Which gear completes the machine? ${a} + ? = ${total}`,
      hints: [`Count up from ${a}: first to the next ten, then to the next hundred.`, 'Check by adding your gear to the first number. Does it make exactly the total?'],
      competency: comp('missingAddend', 'Missing addend') };
  },
  word4() {
    let a, b; do { a = R(1200, 5800); b = R(1100, 4200); } while (a + b > 9999);
    const t = pick(DATA.wordTemplates).replace('{a}', fmt(a)).replace('{b}', fmt(b));
    return { kind: 'dial', answer: a + b, prompt: t,
      hints: ['This is an addition story: put the two amounts together.', 'Line up the places and add from the ones. Remember to regroup.'],
      competency: comp('addition', 'Addition') };
  },
};

function roundQ(p) {
  let n; do { n = R(1012, 9880); } while (n % p === 0);
  const r = Math.round(n / p) * p;
  const other = r > n ? r - p : r + p;
  const q = p === 10 ? 100 : 10;
  let third = Math.round(n / q) * q;
  if (third === r || third === other) third = r + 2 * p;
  return { kind: 'choice', answer: r, choices: shuffle([r, other, third]), prompt: `Round ${fmt(n)} to the nearest ${p === 10 ? 'ten' : 'hundred'}. Press the right key.`,
    hints: [`Look at the digit just to the right of the ${p === 10 ? 'tens' : 'hundreds'} place.`, 'If that digit is 5 or more, round up. If it is 4 or less, round down.'],
    competency: comp('rounding', 'Rounding') };
}

export function generate(name) { return G[name](); }
