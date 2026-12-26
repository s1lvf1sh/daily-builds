// Enforces PLAYBOOK section 1: every build dated on or after CUTOFF must have a `## Duplicate check`
// section in its Origin note that names a real earlier build, matches what tools/similar.mjs finds,
// and does not describe a near-identical idea. Run: node --test test/duplicate-check.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { rank, words } from '../tools/similar.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const CUTOFF = '2026-12-27';   // builds before this date are exempt
const TOO_SIMILAR = 0.75;      // share of the idea's words found in one earlier build
const index = JSON.parse(readFileSync(root + 'builds.json', 'utf8'));
const all = [...index.earlier, ...index.daily];
const slugOf = (e) => e.slug || (e.url || '').replace(/\/$/, '').split('/').pop();
const keyOf = (t) => String(t).toLowerCase().replace(/\[\[|\]\]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// Returns a list of problems (empty when the note passes).
export function checkNote(text, self, titles, rankFn) {
  const out = [];
  const m = text.match(/^## Duplicate check\s*\n([\s\S]*?)(?=^## |\s*$(?![\s\S]))/m);
  if (!m) return ['no "## Duplicate check" section'];
  const body = m[1];
  const idea = (body.match(/\*\*Idea sentence:\*\*\s*(.+)/) || [])[1];
  const closest = (body.match(/\*\*Closest earlier build:\*\*\s*(.+)/) || [])[1];
  if (!idea || words(idea).length < 4) out.push('missing or too short "**Idea sentence:**" (at least 4 key words)');
  if (!closest) out.push('missing "**Closest earlier build:**" line');
  if (!idea || !closest) return out;
  const named = titles.filter((t) => keyOf(t) !== keyOf(self) && keyOf(closest).includes(keyOf(t)));
  if (!named.length) out.push(`"Closest earlier build" names no existing build (other than ${self})`);
  const ranked = rankFn(idea).filter((r) => keyOf(r.title) !== keyOf(self));
  const q = words(idea).length;
  if (ranked.length && !named.some((t) => ranked.slice(0, 3).some((r) => keyOf(r.title) === keyOf(t)))) out.push(`named build is not in the tool's top 3 for the idea sentence (top: ${ranked.slice(0, 3).map((r) => r.title).join(', ')})`);
  if (ranked.length && ranked[0].score / q >= TOO_SIMILAR) out.push(`idea is too close to "${ranked[0].title}" (${ranked[0].score} of ${q} words); choose a different idea`);
  return out;
}

test('every build from the cutoff date has a valid Duplicate check in its Origin note', () => {
  const titles = all.map((e) => e.title);
  for (const e of index.daily) {
    if (e.date < CUTOFF) continue;
    const f = `${root}journal/${slugOf(e)}/${e.title} - Origin & Decisions.md`;
    assert.ok(existsSync(f), `${e.title}: origin note not found`);
    const problems = checkNote(readFileSync(f, 'utf8'), e.title, titles, (idea) => rank(idea, root));
    assert.deepEqual(problems, [], `${e.title}: ${problems.join('; ')}`);
  }
});

// The rule can fail: these run against made-up notes, not the repository.
const T = ['Tile Shifter', 'Overlap', 'Ripple Tank'], R = (idea) => rank(idea, root);
const note = (idea, closest) => `## Why\nx\n\n## Duplicate check\n\n- **Idea sentence:** ${idea}\n- **Closest earlier build:** ${closest}\n\n## Options\ny\n`;
test('rule: missing section, missing lines and bogus names are rejected', () => {
  assert.match(checkNote('## Why\nnothing', 'New', T, R)[0], /no "## Duplicate check"/);
  assert.ok(checkNote(note('tile', 'Tile Shifter'), 'New', T, R).some((p) => /too short/.test(p)));
  assert.ok(checkNote('## Duplicate check\n- **Idea sentence:** a bird flock you steer with the mouse\n', 'New', T, R).some((p) => /Closest/.test(p)));
  assert.ok(checkNote(note('a bird flock you steer with the mouse', 'Nothing Like It'), 'New', T, R).some((p) => /names no existing build/.test(p)));
  assert.ok(checkNote(note('a bird flock you steer with the mouse', 'Overlap'), 'New', T, R).some((p) => /not in the tool's top 3/.test(p)));
});
test('rule: a near-identical idea is rejected, a distinct honest one passes', () => {
  assert.ok(checkNote(note('a tile editor where you drag edge dots so the tessellation tiles the plane, Escher style', 'Tile Shifter'), 'New', T, R).some((p) => /too close/.test(p)));
  const honest = checkNote(note('a flock of birds you steer with the mouse', 'Ripple Tank'), 'New', T, R);
  assert.deepEqual(honest, [], honest.join('; '));
});
test('rule: a build cannot name itself as the closest', () => {
  assert.ok(checkNote(note('a tile editor where you drag edge dots', 'Wobble Tiles'), 'Wobble Tiles', [...T, 'Wobble Tiles'], R).some((p) => /names no existing build/.test(p)));
});
