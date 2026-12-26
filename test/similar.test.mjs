import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rank, words } from '../tools/similar.mjs';
test('words drops filler and repeats', () => { assert.deepEqual(words('The tiles and the Tiles of an edge'), ['tile', 'edge']); });
test('a tile-editor idea finds Tile Shifter first', () => { assert.equal(rank('drag a dot on a tile edge so the tessellation still tiles the plane, Escher style')[0].slug, 'tile-shifter'); });
test('a time-zone idea finds Overlap or Meeting Window', () => { assert.ok(['overlap', 'meeting-window'].includes(rank('find a meeting time across time zones')[0].slug)); });
test('a nonsense idea finds nothing', () => { assert.deepEqual(rank('zzqx qqvv'), []); });
test('the check would have flagged Wobble Tiles against its own journal-free corpus', () => {
  const r = rank('reshape one tile by dragging edge dots so copies tile the plane with no gaps, Escher-style tessellation');
  assert.equal(r[0].slug, 'tile-shifter'); assert.ok(r[0].score / 12 >= 0.3);
});
