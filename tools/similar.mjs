// Duplicate check for a new idea. Usage: node tools/similar.mjs "one sentence describing the idea" [more words...]
// Ranks every earlier build by how many of the idea's key words appear in its title, blurb and journal notes.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const STOP = new Set('a an and are as at be by can for from in into is it its of on or that the then this to with your you one where while there their them they new tool build builds make makes made small use used using each every also which what when who how than more most other any not no but if so up out over'.split(' '));
export const stem = (w) => (w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.endsWith('s') && !w.endsWith('ss') && w.length > 3 ? w.slice(0, -1) : w).replace(/(ing|ed|er)$/, (m, g, i, str) => (str.length - m.length >= 4 ? '' : m));
export const words = (t) => [...new Set((t.toLowerCase().match(/[a-z][a-z-]{2,}/g) || []).flatMap((w) => w.split('-')).filter((w) => w.length > 2 && !STOP.has(w)).map(stem))];
export function corpus(dir = root) {
  const b = JSON.parse(readFileSync(join(dir, 'builds.json'), 'utf8')), out = [];
  for (const e of [...(b.earlier || []), ...(b.daily || [])]) {
    const slug = e.slug || (e.url || '').replace(/\/$/, '').split('/').pop();
    let text = `${e.title} ${e.title} ${e.blurb || ''}`;
    const jd = join(dir, 'journal', slug);
    if (slug && existsSync(jd)) for (const f of readdirSync(jd)) if (/Origin|Hub|^[^-]*\.md$/.test(f) || !f.includes(' - ')) text += ' ' + readFileSync(join(jd, f), 'utf8').replace(/^---[\s\S]*?---/, '');
    out.push({ title: e.title, slug, date: e.date, words: new Set(words(text)) });
  }
  return out;
}
export function rank(idea, dir = root) {
  const q = words(idea);
  return corpus(dir).map((c) => { const hit = q.filter((w) => c.words.has(w)); return { title: c.title, slug: c.slug, date: c.date, score: hit.length, of: q.length, hit }; }).filter((r) => r.score > 0).sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const idea = process.argv.slice(2).join(' ');
  if (!idea.trim()) { console.log('Usage: node tools/similar.mjs "one sentence describing the idea"'); process.exit(2); }
  const q = words(idea), r = rank(idea);
  console.log(`Idea words (${q.length}): ${q.join(', ')}\n`);
  for (const x of r.slice(0, 8)) console.log(`${String(x.score).padStart(2)}/${x.of}  ${x.title} (${x.date || 'earlier'})  matched: ${x.hit.join(', ')}`);
  const top = r[0];
  console.log(top && top.score / q.length >= 0.4 ? `\nCLOSE: "${top.title}" shares ${top.score} of ${q.length} words. Read it. If it already does the core thing, choose another idea.` : '\nNo close match by words. Still read the top results and name the closest in your Origin note; words can miss a repeat.');
}
