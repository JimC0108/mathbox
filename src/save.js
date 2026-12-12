// Save v0.2. Reads a legacy v0.1 save, never deletes it, and writes mathbox.v0.2.save.
import { FLOOR1_MECH_IDS, V1_ITEMS, FLOOR_ITEMS, KEY_ITEMS, FRAGMENT_ITEMS, FLOOR1_STORY, floorByNumber, ROMAN } from './floors.js';

export const SAVE_KEY = 'mathbox.v0.2.save';
export const LEGACY_KEY = 'mathbox.v0.1.save';
export const BACKUP_KEY = 'mathbox.v0.1.backup';
export const SOUND_KEY = 'mathbox.sound';

const uniq = (arr) => [...new Set(arr)];

function makeCode() {
  let n = 0;
  let s = '';
  do {
    n = 1000 + Math.floor(Math.random() * 9000);
    s = String(n);
  } while (new Set(s).size < 3);
  return n;
}

export function emptyFloor() {
  return { box: 0, solved: [], items: [], used: [], code: null, done: false, parts: null };
}

export function emptySave() {
  return {
    v: 2,
    floor: 1,
    floors: { 1: emptyFloor(), 2: emptyFloor(), 3: emptyFloor() },
    keys: [],
    fragments: [],
    placed: [],
    story: { seen: [], skip: false },
  };
}

/** True when the player has done anything worth continuing (drives Play vs Continue on the title screen). */
export function hasProgress(save) {
  if (!save) return false;
  if (Number(save.floor) > 1) return true;
  if ((save.fragments && save.fragments.length) || (save.placed && save.placed.length) || (save.keys && save.keys.length)) return true;
  return Object.values(save.floors || {}).some((f) => f && (f.done || f.box > 0 || (f.solved && f.solved.length) || (f.items && f.items.length) || (f.used && f.used.length) || f.code != null));
}

/** Strings the title screen shows for this save. Does not mutate it. */
export function titleReadout(save) {
  const safe = save && save.floors ? save : emptySave();
  const n = safe.floor === 2 || safe.floor === 3 ? safe.floor : 1;
  const floor = floorByNumber(n) || floorByNumber(1);
  const roman = (floor && floor.numeral) || ROMAN[n - 1] || 'I';
  const count = Array.isArray(safe.fragments) ? safe.fragments.length : 0;
  return {
    label: hasProgress(safe) ? 'Continue' : 'Play',
    fragments: count,
    fragmentText: `${count} / 10 Fragments`,
    floor: n,
    floorText: `Floor ${roman} — ${floor ? floor.name : ''}`,
  };
}

function storageKeys(storage) {
  if (!storage || typeof storage.length !== 'number' || typeof storage.key !== 'function') return [];
  const keys = [];
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (typeof key === 'string') keys.push(key);
  }
  return keys;
}

/** Every persisted MathBox key except the sound preference. */
export function listProgressKeys(storage) {
  const keys = new Set([SAVE_KEY, LEGACY_KEY, BACKUP_KEY]);
  storageKeys(storage).forEach((key) => {
    if (key.startsWith('mathbox.') && key !== SOUND_KEY) keys.add(key);
  });
  return [...keys];
}

/**
 * Wipe saved progress and write a fresh v0.2 save.
 * Legacy and backup keys are removed so the next load cannot migrate them back.
 * The sound preference is left untouched.
 */
export function resetProgress(storage) {
  const save = emptySave();
  const errors = [];
  if (!storage || typeof storage.removeItem !== 'function') return { save, errors };
  listProgressKeys(storage).forEach((key) => {
    try { storage.removeItem(key); }
    catch (e) { errors.push(String(e && e.message || e)); }
  });
  try { storage.setItem(SAVE_KEY, JSON.stringify(save)); }
  catch (e) { errors.push(String(e && e.message || e)); }
  return { save, errors };
}

function addIds(solved, ids) {
  ids.forEach((id) => { if (!solved.includes(id)) solved.push(id); });
}

/** Phase A v0.1 → v1 item migration. Returns null when the blob is not a v0.1 save. */
export function migrateLegacyToV1(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.box !== 'number' || !Number.isFinite(raw.box)) return null;
  const legacy = !Array.isArray(raw.items);
  let box = Math.max(0, raw.box | 0);
  let solved = Array.isArray(raw.solved) ? raw.solved.filter((x) => typeof x === 'string') : [];
  let done = !!raw.done;
  let items = legacy ? [] : raw.items.filter((x) => V1_ITEMS.includes(x));
  let used = legacy ? [] : (Array.isArray(raw.used) ? raw.used.filter((x) => V1_ITEMS.includes(x)) : []);
  let code = Number.isInteger(raw.code) ? raw.code : null;
  if (legacy && done) {
    addIds(solved, [...FLOOR1_MECH_IDS.b1, ...FLOOR1_MECH_IDS.b2, ...FLOOR1_MECH_IDS.b3]);
    box = 3;
    done = false;
    items = ['brassKey', 'ledgerSlip', 'copperGear'];
    used = ['brassKey', 'ledgerSlip'];
    if (!code) code = makeCode();
  } else if (legacy) {
    if (box >= 1) {
      addIds(solved, FLOOR1_MECH_IDS.b1);
      items.push('brassKey');
      if (solved.includes('b2m3') || box >= 2) used.push('brassKey');
    }
    if (box >= 2) {
      addIds(solved, FLOOR1_MECH_IDS.b2);
      items.push('ledgerSlip');
      if (!code) code = makeCode();
      if (solved.includes('b3m1')) used.push('ledgerSlip');
    }
    box = Math.min(2, box);
  } else {
    box = Math.min(3, box);
    if (done) {
      addIds(solved, [...FLOOR1_MECH_IDS.b1, ...FLOOR1_MECH_IDS.b2, ...FLOOR1_MECH_IDS.b3, ...FLOOR1_MECH_IDS.b4]);
      items.push('fragment1', 'floor2Key');
      if (!used.includes('copperGear') && items.includes('copperGear')) used.push('copperGear');
      if (!used.includes('brassKey')) used.push('brassKey');
      if (!used.includes('ledgerSlip')) used.push('ledgerSlip');
      box = 3;
    }
  }
  items = uniq(items);
  used = uniq(used.filter((id) => items.includes(id)));
  return { v: 1, box, solved, done, items, used, code };
}

export function v1ToV2(v1) {
  const save = emptySave();
  if (!v1) return save;
  const floorItems = v1.items.filter((id) => FLOOR_ITEMS[1].includes(id));
  const floor = {
    box: Math.max(0, Math.min(3, v1.box | 0)),
    solved: v1.solved.filter((id) => typeof id === 'string'),
    items: uniq(floorItems),
    used: uniq(v1.used.filter((id) => floorItems.includes(id) || FLOOR_ITEMS[1].includes(id))),
    code: Number.isInteger(v1.code) ? v1.code : null,
    done: !!v1.done,
    parts: null,
  };
  floor.used = floor.used.filter((id) => floor.items.includes(id));
  if (v1.done) {
    floor.done = true;
    floor.box = 3;
    save.fragments = [1];
    save.placed = [1];
    save.keys = ['floor2Key'];
    save.story.seen = [...FLOOR1_STORY];
    if (floor.items.includes('copperGear') && !floor.used.includes('copperGear')) floor.used.push('copperGear');
  }
  save.floors[1] = floor;
  save.floor = 1;
  return save;
}

function asStringList(value) {
  return Array.isArray(value) ? value.filter((x) => typeof x === 'string') : [];
}

export function sanitizeV2(raw) {
  if (!raw || typeof raw !== 'object' || raw.v !== 2) return null;
  const save = emptySave();
  const floor = Number(raw.floor);
  save.floor = floor === 2 || floor === 3 ? floor : 1;
  for (const n of [1, 2, 3]) {
    const src = raw.floors && (raw.floors[n] || raw.floors[String(n)]);
    const dst = save.floors[n];
    if (!src || typeof src !== 'object') continue;
    const allowed = FLOOR_ITEMS[n];
    dst.box = Math.max(0, Math.min(3, src.box | 0));
    dst.solved = asStringList(src.solved);
    dst.items = uniq(asStringList(src.items).filter((id) => allowed.includes(id)));
    dst.used = uniq(asStringList(src.used).filter((id) => dst.items.includes(id)));
    dst.code = Number.isInteger(src.code) ? src.code : null;
    dst.done = !!src.done;
    dst.parts = src.parts == null ? null : src.parts;
    if (dst.done) dst.box = 3;
  }
  save.keys = uniq(asStringList(raw.keys).filter((id) => KEY_ITEMS.includes(id)));
  save.fragments = uniq((Array.isArray(raw.fragments) ? raw.fragments : [])
    .map((n) => Number(n))
    .filter((n) => n === 1 || n === 2 || n === 3));
  save.placed = uniq((Array.isArray(raw.placed) ? raw.placed : [])
    .map((n) => Number(n))
    .filter((n) => save.fragments.includes(n)));
  const seen = raw.story && Array.isArray(raw.story.seen) ? raw.story.seen.filter((x) => typeof x === 'string') : [];
  save.story = { seen: uniq(seen), skip: !!(raw.story && raw.story.skip) };
  for (const n of [1, 2, 3]) {
    if (!save.floors[n].done) continue;
    if (!save.fragments.includes(n)) save.fragments.push(n);
    if (!save.placed.includes(n)) save.placed.push(n);
    const key = KEY_ITEMS[n - 1];
    if (key && !save.keys.includes(key)) save.keys.push(key);
  }
  return save;
}

function readJson(storage, key) {
  let text = null;
  try { text = storage.getItem(key); } catch (e) { return { error: e }; }
  if (text == null || text === '') return { missing: true };
  try { return { value: JSON.parse(text), text }; } catch (e) { return { corrupt: true, text }; }
}

/**
 * Pure load. `writes` is what the caller should persist.
 * The legacy key is never removed.
 */
export function loadGame(storage) {
  const writes = [];
  const fresh = () => ({ save: emptySave(), writes, migrated: false, corrupt: false });
  if (!storage || typeof storage.getItem !== 'function') return fresh();

  const current = readJson(storage, SAVE_KEY);
  if (current.error) return fresh();
  if (current.value) {
    const clean = sanitizeV2(current.value);
    if (clean) return { save: clean, writes, migrated: false, corrupt: false };
  }

  const legacy = readJson(storage, LEGACY_KEY);
  if (legacy.error) return { save: emptySave(), writes, migrated: false, corrupt: false, private: true };
  if (legacy.corrupt) return { save: emptySave(), writes, migrated: false, corrupt: true };
  if (legacy.missing) return fresh();

  const v1 = migrateLegacyToV1(legacy.value);
  const save = v1 ? v1ToV2(v1) : emptySave();
  let backup = null;
  try { backup = storage.getItem(BACKUP_KEY); } catch (e) { backup = 'skip'; }
  if (backup == null && legacy.text) writes.push({ key: BACKUP_KEY, value: legacy.text });
  try {
    writes.push({ key: SAVE_KEY, value: JSON.stringify(save) });
  } catch (e) { /* keep the in-memory save even if it cannot be serialised */ }
  return { save, writes, migrated: true, corrupt: !v1 };
}

export function applyWrites(storage, writes) {
  const errors = [];
  for (const w of writes || []) {
    if (!w || w.key === LEGACY_KEY) continue;
    try {
      if (w.remove) storage.removeItem(w.key);
      else storage.setItem(w.key, w.value);
    } catch (e) { errors.push(String(e && e.message || e)); }
  }
  return errors;
}

export function isFragmentId(id) {
  return Object.prototype.hasOwnProperty.call(FRAGMENT_ITEMS, id);
}

export function fragmentNumber(id) {
  return FRAGMENT_ITEMS[id] || 0;
}

export function isKeyId(id) {
  return KEY_ITEMS.includes(id);
}
