import { readFileSync } from 'node:fs';
import { generate, generatorNames, setData, clueQuestion, fmt } from '../src/questions.js';

const DATA = JSON.parse(readFileSync(new URL('../data/curriculum.json', import.meta.url), 'utf8'));
setData(DATA);

const TERM = /[123](?:st|nd|rd) Term/;

function mentions(text, answer) {
  if (Array.isArray(answer)) {
    const plain = answer.join(', ');
    const pretty = answer.map((n) => fmt(n)).join(', ');
    return text.includes(plain) || text.includes(pretty);
  }
  const forms = [String(answer)];
  if (typeof answer === 'number') forms.push(fmt(answer));
  return forms.some((form) => {
    if (typeof answer === 'string' && !/^\d/.test(form)) return text.includes(form);
    const esc = form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?<![\\d,])${esc}(?![\\d,])`).test(text);
  });
}

function secretOf(q) {
  if (q.kind === 'slider') return Number(String(q.labels[q.answer]).replace(/,/g, ''));
  return q.answer;
}
function assertHints(q) {
  if (!q.hints || q.hints.length !== 3) throw new Error(`hints ${q.hints && q.hints.length}`);
  const secret = secretOf(q);
  const checkSecret = typeof secret === 'string' || (typeof secret === 'number' && Number.isFinite(secret));
  q.hints.forEach((h, i) => {
    if (typeof h !== 'string' || h.length < 12) throw new Error(`short hint ${i}`);
    if (checkSecret && mentions(h, secret)) throw new Error(`hint ${i} reveals ${secret}: ${h}`);
  });
  if (!q.competency || !TERM.test(q.competency)) throw new Error(`competency "${q.competency}"`);
  if (typeof q.prompt !== 'string' || q.prompt.length < 8) throw new Error('prompt');
}

function finite(n, label) {
  if (typeof n !== 'number' || !Number.isFinite(n)) throw new Error(`${label} ${n}`);
}

export function runQuestionTests(check) {
  const names = generatorNames();
  const expected = ['pvCompose', 'expanded4', 'slider', 'round10', 'round100', 'round1000', 'roundDial', 'add3', 'countersAdd', 'missing', 'word4', 'subBar', 'expandedChoice', 'casket',
    'add4Regroup', 'sub4Regroup', 'skipSeq', 'cmpSymbol', 'cmpGreatest', 'order4', 'estSum', 'receiptTotal', 'twoStepWord', 'missingPattern',
    'mulFact', 'missingFactor', 'multiples', 'mulArray', 'mul2x1', 'mul3x1', 'isMultiple', 'factorPairs', 'chartProduct', 'mulWord'];
  check('generator list covers Floor 1 and the new floors', () => {
    expected.forEach((n) => { if (!names.includes(n)) throw new Error(`missing ${n}`); });
  });

  names.forEach((name) => {
    check(`${name} stays finite, hinted, and inside Grade 4 ranges`, () => {
      for (let i = 0; i < 40; i++) {
        const q = generate(name);
        assertHints(q);
        if (name === 'order4') {
          if (!Array.isArray(q.answer) || q.answer.length !== 4) throw new Error('order length');
          q.answer.forEach((n) => finite(n, 'order'));
          const sorted = q.answer.slice().sort((a, b) => (q.dir === 'asc' ? a - b : b - a));
          if (sorted.join() !== q.answer.join()) throw new Error('not ordered');
          if (q.start.join() === q.answer.join()) throw new Error('already solved');
          q.answer.forEach((n) => { if (n < 0 || n > 9999) throw new Error(`range ${n}`); });
          continue;
        }
        if (q.kind === 'slider') {
          finite(q.answer, 'slider');
          if (q.answer < 0 || q.answer >= q.labels.length) throw new Error('slider index');
          if (name === 'multiples' || name === 'skipSeq') {
            const value = Number(String(q.labels[q.answer]).replace(/,/g, ''));
            finite(value, 'label');
            if (name === 'multiples' && (value > 100 || value % q.step !== 0)) throw new Error(`multiple ${value}`);
          }
          continue;
        }
        if (q.kind === 'choice' || q.kind === 'subbar') {
          if (!q.choices.includes(q.answer)) throw new Error('answer not in choices');
          if (q.choices.length < 3) throw new Error('choices');
        }
        if (typeof q.answer === 'number') finite(q.answer, name);
        if (name === 'add4Regroup') {
          if (q.a < 1000 || q.a > 9999 || q.b < 100 || q.b > 999 || q.answer !== q.a + q.b || q.answer > 9999) throw new Error('add4');
        }
        if (name === 'sub4Regroup') {
          if (q.answer !== q.a - q.b || q.answer <= 0 || q.answer > 9999 || q.a < 1000) throw new Error('sub4');
        }
        if (name === 'mulFact' && (q.answer > 99 || q.answer !== q.a * q.b || q.a > 10 || q.b > 10)) throw new Error('fact');
        if (name === 'mul2x1' && (q.answer !== q.a * q.b || q.answer > 999 || q.a < 10 || q.b > 9)) throw new Error('mul2');
        if (name === 'mul3x1' && (q.answer !== q.a * q.b || q.answer > 9999 || q.chains > 1 || q.a < 100)) throw new Error('mul3');
        if (name === 'missingFactor' && (q.answer * q.b !== q.product || q.answer > 12 || q.b > 9)) throw new Error('factor');
        if (name === 'mulArray' && (q.answer < 4 || q.answer > 81 || q.rows * q.cols !== q.answer)) throw new Error('array');
        if (name === 'factorPairs') {
          if (q.n > 100 || q.n < 12) throw new Error('n');
          const [x, y] = q.answer.split(' × ').map(Number);
          if (x * y !== q.n) throw new Error(`pair ${q.answer} for ${q.n}`);
        }
        if (name === 'isMultiple' && (q.answer % q.step !== 0 || q.answer > 100)) throw new Error('isMultiple');
        if (name === 'chartProduct' && (q.answer !== q.a * q.b || q.a < 12 || q.a > 25 || q.b < 3 || q.b > 9)) throw new Error('chart');
        if (name === 'mulWord' && (q.answer !== q.a * q.b + q.c || q.answer > 999)) throw new Error('word');
        if (name === 'twoStepWord' && (q.answer !== q.a + q.b - q.c || q.answer > 9999 || q.answer < 0)) throw new Error('two');
        if (name === 'missingPattern' && (q.answer > 999 || q.answer % q.step !== 0)) throw new Error('pattern');
        if (name === 'receiptTotal') {
          if (q.answer !== q.numbers.reduce((s, n) => s + n, 0) || q.answer > 9999) throw new Error('tape');
        }
        if (name === 'cmpSymbol' && !['>', '<', '='].includes(q.answer)) throw new Error('sign');
        if (name === 'cmpGreatest' && q.answer !== Math.max(...q.choices)) throw new Error('greatest');
        if (name === 'estSum' && q.answer !== Math.round(q.a / 100) * 100 + Math.round(q.b / 100) * 100) throw new Error('estimate');
        if (['round10', 'round100', 'round1000', 'roundDial', 'casket'].includes(name) && !Number.isFinite(q.answer)) throw new Error('round');
      }
    });
  });

  check('clue questions use the saved code and do not print it in a hint', () => {
    const tape = clueQuestion('receiptTape', 163, [120, 35, 8]);
    if (tape.answer !== 163) throw new Error('tape answer');
    if (mentions(tape.hints.join(' '), 163)) throw new Error('tape hint leaked');
    const chart = clueQuestion('teethChart', 48, { a: 12, b: 4 });
    if (chart.answer !== 48 || mentions(chart.hints.join(' '), 48)) throw new Error('chart');
    const slip = clueQuestion('ledgerSlip', 4820, null);
    if (slip.answer !== 4820 || mentions(slip.hints.join(' '), 4820)) throw new Error('slip');
    if (!TERM.test(tape.competency) || !TERM.test(chart.competency)) throw new Error('clue term');
  });
}
