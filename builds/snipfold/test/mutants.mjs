// Mutation check: break the engine one way at a time; the engine tests must fail each time.
// Usage: node test/mutants.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const src = fs.readFileSync(new URL('../src/snip.js', import.meta.url), 'utf8');
const M = [
  ['fold sector', 'var sector = TAU / n;', 'var sector = TAU / (n + 1);'],
  ['fold mirror threshold', 'if (t > sector / 2) t = sector - t;', 'if (t > sector / 3) t = sector - t;'],
  ['fold no mirror', 'if (t > sector / 2) t = sector - t;', ''],
  ['fold negative angle', 'if (th < 0) th += TAU;', ''],
  ['fold radius', 'return [r * Math.cos(t), r * Math.sin(t)];', 'return [Math.cos(t), Math.sin(t)];'],
  ['fold floor', 'th - Math.floor(th / sector) * sector', 'th - Math.round(th / sector) * sector'],
  ['inPoly parity', 'c = !c;', 'c = true;'],
  ['inPoly compare', 'x < (xj - xi)', 'x <= (xj - xi)'],
  ['inPoly y test', '(yi > y) !== (yj > y)', '(yi >= y) !== (yj >= y)'],
  ['isCut any', 'if (inPoly(polys[k], f[0], f[1])) return true;', 'if (!inPoly(polys[k], f[0], f[1])) return true;'],
  ['isCut first only', 'for (var k = 0; k < polys.length; k++) if', 'for (var k = 0; k < Math.min(1, polys.length); k++) if'],
  ['clamp upper', 'if (th > a) th = a; else if (th < 0) th = 0;', 'if (th < 0) th = 0;'],
  ['clamp lower', 'if (th > a) th = a; else if (th < 0) th = 0;', 'if (th > a) th = a;'],
  ['clamp radius', 'if (r > 1) r = 1;', ''],
  ['clamp origin', 'if (r < 1e-12) return [0, 0];', ''],
  ['wedge angle', 'return Math.PI / n;', 'return Math.PI / (n + 1);'],
  ['area halve', 'return Math.abs(s) / 2;', 'return Math.abs(s);'],
  ['images count', 'for (var k = 0; k < n; k++) {\n      var c', 'for (var k = 0; k < n - 1; k++) {\n      var c'],
  ['images no mirror', 'out.push(poly.map(function (q) { return [q[0] * c + q[1] * s, q[0] * s - q[1] * c]; }));', ''],
  ['images rotation', 'TAU * k / n), s = Math.sin(TAU * k / n)', 'TAU * k / n), s = Math.sin(TAU * k / n + 0.01)'],
  ['raster centre', 'x = -1 + (2 * i + 1) / N', 'x = -1 + (2 * i) / N'],
  ['raster y centre', 'y = -1 + (2 * j + 1) / N', 'y = -1 + (2 * j) / N'],
  ['raster disc', 'if (x * x + y * y > 1) continue;', 'if (x * x + y * y > 1.1) continue;'],
  ['raster disc strict', 'if (x * x + y * y > 1) continue;', 'if (x * x + y * y >= 0.9) continue;'],
  ['raster values', 'isCut(polys, n, x, y) ? 2 : 1', 'isCut(polys, n, x, y) ? 1 : 2'],
  ['pieces left', 'if (px > 0 && g[p - 1] === 1 && !lab[p - 1])', 'if (false)'],
  ['pieces right', 'if (px < N - 1 && g[p + 1] === 1 && !lab[p + 1])', 'if (false)'],
  ['pieces up', 'if (py > 0 && g[p - N] === 1 && !lab[p - N])', 'if (false)'],
  ['pieces down', 'if (py < N - 1 && g[p + N] === 1 && !lab[p + N])', 'if (false)'],
  ['pieces wrap', 'if (px > 0 && g[p - 1]', 'if (g[p - 1]'],
  ['pieces speck rule', 'sizes[k] >= minPx', 'sizes[k] > minPx'],
  ['pieces speck rule 2', 'sizes[k] >= minPx', 'sizes[k] >= minPx + 1'],
  ['pieces count specks', 'else specks++;', 'else { big++; }'],
  ['min fraction default', "minFrac === undefined ? 0.001 : minFrac", "minFrac === undefined ? 0.01 : minFrac"],
  ['min fraction ignored', "minFrac === undefined ? 0.001 : minFrac", "0.001"],
  ['minPx ceil', 'Math.ceil((minFrac', 'Math.floor((minFrac'],
  ['analyse disc', 'if (g[i]) disc++;', 'if (g[i] === 1) disc++;'],
  ['analyse cut', 'if (g[i] === 2) cut++;', 'if (g[i] === 1) cut++;'],
  ['analyse N default', 'N = N || 300;', 'N = N || 10;'],
  ['svg radius', 'h * 0.98) + \'" fill="#000000"', 'h * 0.5) + \'" fill="#000000"'],
  ['svg images', 'images(p, n).forEach(function (im) {\n        s +=', 'images(p, 1).forEach(function (im) {\n        s +='],
  ['svg evenodd', 'fill-rule="evenodd" stroke="#ffffff"', 'fill-rule="nonzero" stroke="#ffffff"'],
  ['decode n low', 'if (n < 2 || n > 12) return null;', 'if (n > 12) return null;'],
  ['decode n high', 'if (n < 2 || n > 12) return null;', 'if (n < 2) return null;'],
  ['decode poly cap', 'parts.length > MAX_POLYS', 'parts.length > MAX_POLYS + 100'],
  ['decode vert cap', 'pts.length < 3 || pts.length > MAX_VERTS', 'pts.length < 3'],
  ['decode min verts', 'pts.length < 3 ||', 'pts.length < 2 ||'],
  ['decode finite', '!isFinite(x) || !isFinite(y)', 'false'],
  ['decode clamp', 'poly.push(clampToWedge(x, y, n));', 'poly.push([x, y]);'],
  ['decode xy len', 'xy.length !== 2', 'false'],
  ['encode precision', 'Math.round(q[0] * 1000) / 1000', 'Math.round(q[0] * 10) / 10'],
  ['surprise deterministic', 'var r = rng(seed), a', 'var r = rng(Math.random() * 1e9), a'],
  ['surprise area', 'if (polyArea(poly) > 1e-4) polys.push(poly);', 'polys.push(poly);'],
  ['surprise clamp', 'poly.push(clampToWedge(cx + rr * Math.cos(ang), cy + rr * Math.sin(ang), n));', 'poly.push([cx + rr * Math.cos(ang), cy + rr * Math.sin(ang)]);'],
];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-')); fs.mkdirSync(path.join(dir, 'src')); fs.mkdirSync(path.join(dir, 'test'));
for (const f of ['engine.test.mjs', 'cases.json']) fs.copyFileSync(new URL('./' + f, import.meta.url), path.join(dir, 'test', f));
let killed = 0; const survivors = [];
for (const [name, from, to] of M) {
  if (!src.includes(from)) { console.log('PATTERN NOT FOUND:', name); survivors.push(name + ' (pattern missing)'); continue; }
  fs.writeFileSync(path.join(dir, 'src', 'snip.js'), src.replace(from, to));
  const r = spawnSync('node', ['--test', path.join(dir, 'test', 'engine.test.mjs')], { encoding: 'utf8', timeout: 60000 });
  if (r.status !== 0) killed++; else { survivors.push(name); console.log('SURVIVED:', name); }
}
console.log(`${killed} of ${M.length} mutants killed`); if (survivors.length) console.log('survivors:', survivors.join('; '));
