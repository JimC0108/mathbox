import { readFileSync } from 'node:fs';
import {
  LEGACY_KEY, SAVE_KEY, BACKUP_KEY, emptySave, loadGame, applyWrites, migrateLegacyToV1, v1ToV2, hasProgress,
  resetProgress, titleReadout,
} from '../src/save.js';
import { FLOOR1_MECH_IDS, FLOOR1_STORY } from '../src/floors.js';

function memory(seed = {}) {
  const data = { ...seed };
  return {
    data,
    get length() { return Object.keys(data).length; },
    key(i) { return Object.keys(data)[i] ?? null; },
    getItem(k) { return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
    setItem(k, v) { data[k] = String(v); },
    removeItem(k) { delete data[k]; },
  };
}

function hasAll(list, ids) {
  ids.forEach((id) => { if (!list.includes(id)) throw new Error(`missing ${id}`); });
}

export function runSaveTests(check) {
  check('legacy mid-run box 2 migrates onto Floor 1 and keeps v0.1', () => {
    const store = memory({ [LEGACY_KEY]: JSON.stringify({ box: 2, done: false, solved: [] }) });
    const raw = store.getItem(LEGACY_KEY);
    const { save, writes, migrated } = loadGame(store);
    if (!migrated) throw new Error('expected a migration');
    applyWrites(store, writes);
    const f = save.floors[1];
    if (f.box !== 2 || f.done) throw new Error(`box ${f.box} done ${f.done}`);
    hasAll(f.solved, [...FLOOR1_MECH_IDS.b1, ...FLOOR1_MECH_IDS.b2]);
    if (!f.items.includes('brassKey') || !f.items.includes('ledgerSlip')) throw new Error(f.items.join());
    if (!f.used.includes('brassKey')) throw new Error('key should be used once box 2 is open');
    if (!Number.isInteger(f.code) || f.code < 1000 || f.code > 9999) throw new Error(`code ${f.code}`);
    if (save.fragments.length || save.keys.length) throw new Error('fragment granted too early');
    if (store.getItem(LEGACY_KEY) !== raw) throw new Error('legacy save was changed');
    if (!store.getItem(SAVE_KEY)) throw new Error('v0.2 was not written');
    if (store.getItem(BACKUP_KEY) !== raw) throw new Error('backup missing');
    const again = loadGame(store);
    if (again.migrated) throw new Error('second boot migrated again');
    if (again.save.floors[1].box !== 2) throw new Error('v0.2 did not reload');
  });

  check('legacy done keeps Boxes 1–3 solved and leaves Box 4 ready', () => {
    const store = memory({ [LEGACY_KEY]: JSON.stringify({ box: 1, done: true }) });
    const { save } = loadGame(store);
    const f = save.floors[1];
    if (f.done) throw new Error('a finished v0.1 prologue is not a finished Floor 1');
    if (f.box !== 3) throw new Error(`box ${f.box}`);
    hasAll(f.solved, [...FLOOR1_MECH_IDS.b1, ...FLOOR1_MECH_IDS.b2, ...FLOOR1_MECH_IDS.b3]);
    ['brassKey', 'ledgerSlip', 'copperGear'].forEach((id) => {
      if (!f.items.includes(id)) throw new Error(id);
    });
    if (f.used.includes('copperGear')) throw new Error('gear should still be waiting for the casket slot');
    if (save.fragments.includes(1)) throw new Error('fragment 1 is Box 4\'s reward');
  });

  check('v1 mid-run keeps the brass key unused on the ledger', () => {
    const v1 = { v: 1, box: 1, solved: [...FLOOR1_MECH_IDS.b1], done: false, items: ['brassKey'], used: [], code: null };
    const store = memory({ [LEGACY_KEY]: JSON.stringify(v1) });
    const { save } = loadGame(store);
    const f = save.floors[1];
    if (f.box !== 1) throw new Error(`box ${f.box}`);
    if (f.items.join() !== 'brassKey') throw new Error(f.items.join());
    if (f.used.length) throw new Error('key was marked used');
    hasAll(f.solved, FLOOR1_MECH_IDS.b1);
    if (save.fragments.length) throw new Error('fragment');
  });

  check('v1 done seats Fragment I and keeps the Floor 2 key', () => {
    const solved = [...FLOOR1_MECH_IDS.b1, ...FLOOR1_MECH_IDS.b2, ...FLOOR1_MECH_IDS.b3, ...FLOOR1_MECH_IDS.b4];
    const v1 = {
      v: 1, box: 3, done: true, solved, code: 2468,
      items: ['brassKey', 'ledgerSlip', 'copperGear', 'fragment1', 'floor2Key'],
      used: ['brassKey', 'ledgerSlip', 'copperGear'],
    };
    const save = v1ToV2(migrateLegacyToV1(v1));
    const f = save.floors[1];
    if (!f.done || f.box !== 3) throw new Error('floor should be complete');
    if (f.items.includes('fragment1') || f.items.includes('floor2Key')) throw new Error('rewards stayed in the floor bag');
    if (save.fragments.join() !== '1' || save.placed.join() !== '1') throw new Error('fragment not placed');
    if (save.keys.join() !== 'floor2Key') throw new Error(save.keys.join());
    FLOOR1_STORY.forEach((id) => { if (!save.story.seen.includes(id)) throw new Error(`unseen ${id}`); });
    if (f.code !== 2468) throw new Error('code dropped');
  });

  check('corrupt JSON and a private store both fall back to an empty v2 save', () => {
    const corrupt = memory({ [SAVE_KEY]: '{not json', [LEGACY_KEY]: '{also bad' });
    const bad = loadGame(corrupt);
    if (bad.save.v !== 2 || bad.save.floor !== 1 || bad.save.floors[1].box !== 0) throw new Error('corrupt did not reset');
    if (corrupt.data[LEGACY_KEY] !== '{also bad') throw new Error('corrupt legacy was deleted');

    const angry = {
      getItem() { throw new Error('denied'); },
      setItem() { throw new Error('denied'); },
    };
    const priv = loadGame(angry);
    if (priv.save.v !== 2 || priv.save.fragments.length) throw new Error('private mode');
    const errors = applyWrites(angry, [{ key: SAVE_KEY, value: '{}' }, { key: LEGACY_KEY, remove: true }]);
    if (!errors.length) throw new Error('private write should fail softly');
    if (!emptySave().floors[2] || !emptySave().floors[3]) throw new Error('floors 2 and 3 missing');
  });

  check('title screen shows Play for a fresh save and Continue once anything is done', () => {
    if (hasProgress(emptySave())) throw new Error('fresh save should not count as progress');
    const a = emptySave(); a.floors[1].solved.push('b1.dial');
    if (!hasProgress(a)) throw new Error('solved mech is progress');
    const b = emptySave(); b.fragments.push(1);
    if (!hasProgress(b)) throw new Error('fragment is progress');
    const c = emptySave(); c.floors[1].box = 1;
    if (!hasProgress(c)) throw new Error('box advance is progress');
    if (hasProgress(null)) throw new Error('null save');
    const upstairs = emptySave(); upstairs.floor = 2;
    if (!hasProgress(upstairs)) throw new Error('a later floor is progress');
  });

  check('returning to the title keeps fragments, floor, and solved boxes', () => {
    const save = emptySave();
    save.floor = 3;
    save.fragments = [1, 2];
    save.placed = [1, 2];
    save.keys = ['floor2Key', 'floor3Key'];
    save.story.seen = ['p0.coldopen', 'f1.claim', 'f2.claim'];
    save.floors[3].box = 1;
    save.floors[3].solved = ['f3b1m1'];
    const before = JSON.stringify(save);
    const card = titleReadout(save);
    if (JSON.stringify(save) !== before) throw new Error('title return mutated the save');
    if (card.label !== 'Continue') throw new Error(card.label);
    if (card.fragmentText !== '2 / 10 Fragments') throw new Error(card.fragmentText);
    if (card.floorText !== 'Floor III — The Gear Gallery') throw new Error(card.floorText);
    if (save.floors[3].solved.join() !== 'f3b1m1') throw new Error('solved lamps were cleared');
    const fresh = titleReadout(emptySave());
    if (fresh.label !== 'Play' || fresh.fragmentText !== '0 / 10 Fragments') throw new Error(fresh.fragmentText);
    if (fresh.floorText !== 'Floor I — The Welcome Workshop') throw new Error(fresh.floorText);
  });

  check('reset progress wipes the save, legacy, and backup, and leaves sound', () => {
    const progressed = emptySave();
    progressed.floor = 3;
    progressed.fragments = [1, 2];
    progressed.placed = [1, 2];
    progressed.keys = ['floor2Key', 'floor3Key'];
    progressed.story.seen = ['p0.coldopen', 'p1.premise', 'f1.claim'];
    progressed.floors[1].done = true;
    progressed.floors[1].solved = ['b1m1'];
    progressed.floors[3].solved = ['f3b1m1'];
    const legacy = JSON.stringify({ box: 2, done: false, solved: [] });
    const store = memory({
      [SAVE_KEY]: JSON.stringify(progressed),
      [LEGACY_KEY]: legacy,
      [BACKUP_KEY]: legacy,
      'mathbox.sound': 'off',
      'mathbox.extra': 'stale',
      'other-app': 'keep',
    });
    const { save, errors } = resetProgress(store);
    if (errors.length) throw new Error(errors.join('; '));
    const card = titleReadout(save);
    if (card.label !== 'Play' || card.fragmentText !== '0 / 10 Fragments' || card.floorText !== 'Floor I — The Welcome Workshop') {
      throw new Error(`${card.label} ${card.floorText} ${card.fragmentText}`);
    }
    if (save.story.seen.length || save.floors[3].solved.length) throw new Error('in-memory save was not empty');
    if (store.getItem(LEGACY_KEY) != null || store.getItem(BACKUP_KEY) != null) throw new Error('legacy save survived');
    if (store.getItem('mathbox.extra') != null) throw new Error('extra mathbox key survived');
    if (store.getItem('mathbox.sound') !== 'off') throw new Error('sound preference was wiped');
    if (store.getItem('other-app') !== 'keep') throw new Error('unrelated key was wiped');
    const again = loadGame(store);
    if (again.migrated || hasProgress(again.save) || again.save.story.seen.length) throw new Error('progress came back after reset');
    if (titleReadout(again.save).label !== 'Play') throw new Error('reloaded title is not fresh');
  });
}
