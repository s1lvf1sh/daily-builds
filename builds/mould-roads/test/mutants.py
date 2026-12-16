"""Mutation run: apply one small change at a time to src/engine.js and see whether the Node tests or the oracle notice.
Usage: python3 test/mutants.py   (about a few minutes). A mutant is KILLED if either check fails or times out."""
import subprocess, sys, os, tempfile, shutil
here = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(here, '..', 'src', 'engine.js')).read()
M = [
 ('jitter default', 'jitter = 0.28', 'jitter = 0.0'),
 ('jitter x sign', '(rnd() - 0.5) * 2 * jitter;\n      y[i]', '(rnd() - 0.5) * 3 * jitter;\n      y[i]'),
 ('odd row shift', '(r & 1) * 0.5', '(r & 1) * 0.4'),
 ('row height', 'Math.sqrt(3) / 2;\n    for', 'Math.sqrt(3) / 2.2;\n    for'),
 ('horizontal edge bound', 'if (c + 1 < W) edges', 'if (c + 2 < W) edges'),
 ('down edge row bound', 'if (r + 1 < H) {', 'if (r + 2 < H) {'),
 ('odd row parity', 'const odd = r & 1;', 'const odd = (r + 1) & 1;'),
 ('down-left bound', 'if (a >= 0 && a < W)', 'if (a >= 1 && a < W)'),
 ('down-right bound', 'if (b >= 0 && b < W && b !== a)', 'if (b >= 0 && b < W - 1 && b !== a)'),
 ('edge length', 'Math.hypot(x[i] - x[j], y[i] - y[j]); inc', 'Math.abs(x[i] - x[j]) + Math.abs(y[i] - y[j]); inc'),
 ('initial D', 'new Float64Array(m).fill(1)', 'new Float64Array(m).fill(2)'),
 ('default gamma', 'opts.gamma == null ? 1 : opts.gamma', 'opts.gamma == null ? 2 : opts.gamma'),
 ('default dt', 'opts.dt == null ? 0.5 : opts.dt', 'opts.dt == null ? 0.4 : opts.dt'),
 ('usable one end', '!sim.blocked[sim.g.edges[e][0]] && !sim.blocked[sim.g.edges[e][1]]', '!sim.blocked[sim.g.edges[e][0]]'),
 ('resetD', 'sim.D.fill(1); sim.k = 0;', 'sim.D.fill(1);'),
 ('resetD value', 'sim.D.fill(1); sim.k = 0;', 'sim.D.fill(0.5); sim.k = 0;'),
 ('component stop', 'if (!seen[j]) { seen[j] = 1; q.push(j); }', 'if (!seen[j] && j < g.n - 1) { seen[j] = 1; q.push(j); }'),
 ('same node guard', 'src === snk ||', 'false ||'),
 ('unreachable guard', 'if (!comp[snk]) return null;', ''),
 ('conductance floor', 'Math.max(sim.D[e], FLOOR) / g.len[e]', 'sim.D[e] / g.len[e]'),
 ('conductance length', 'Math.max(sim.D[e], FLOOR) / g.len[e]', 'Math.max(sim.D[e], FLOOR)'),
 ('diag sum', 'diag[g.edges[e][0]] += w[e]; diag[g.edges[e][1]] += w[e];', 'diag[g.edges[e][0]] += w[e];'),
 ('laplacian sign', 'out[a] -= w[e] * v[b]; out[b] -= w[e] * v[a];', 'out[a] -= w[e] * v[b]; out[b] += w[e] * v[a];'),
 ('source current', 'b[src] = 1; b[snk] = -1;', 'b[src] = 2; b[snk] = -1;'),
 ('sink current', 'b[src] = 1; b[snk] = -1;', 'b[src] = 1; b[snk] = -2;'),
 ('cg tolerance', 'if (resid < 1e-13) break;', 'if (resid < 1e-2) break;'),
 ('cg iteration cap', 'const maxIt = 6 * n;', 'const maxIt = 3;'),
 ('flow from potentials', 'Q[e] = w[e] * (p[g.edges[e][0]] - p[g.edges[e][1]])', 'Q[e] = (p[g.edges[e][0]] - p[g.edges[e][1]])'),
 ('flow sign convention only', 'Q[e] = w[e] * (p[g.edges[e][0]] - p[g.edges[e][1]])', 'Q[e] = w[e] * (p[g.edges[e][1]] - p[g.edges[e][0]])'),
 ('unusable flow zero', 'if (w[e]) Q[e]', 'if (true) Q[e]'),
 ('step unreachable code', 'if (!s) return -1;', 'if (!s) return 0;'),
 ('step blocked zero', 'if (!usable(sim, e)) { sim.D[e] = 0; continue; }', 'if (!usable(sim, e)) { continue; }'),
 ('step abs', 'sim.gamma === 1 ? Math.abs(s.Q[e])', 'sim.gamma === 1 ? s.Q[e]'),
 ('step pow', 'Math.pow(Math.abs(s.Q[e]), sim.gamma)', 'Math.pow(Math.abs(s.Q[e]), 1)'),
 ('step dt', 'sim.D[e] + sim.dt * (f - sim.D[e])', 'sim.D[e] + (f - sim.D[e])'),
 ('step floor', 'if (nd < FLOOR) nd = FLOOR;', ''),
 ('step change measure', 'ch = Math.max(ch, Math.abs(nd - sim.D[e]));', 'ch = Math.max(ch, nd);'),
 ('pair order', 'const f = foods.slice().sort((a, b) => a - b), out = [];', 'const f = foods.slice(), out = [];'),
 ('pair loop', 'for (let j = i + 1; j < f.length; j++) out.push', 'for (let j = i + 2; j < f.length; j++) out.push'),
 ('advance counter', 'sim.k++;\n    return stepPair', 'return stepPair'),
 ('advance wraps', 'ps[sim.k % ps.length]', 'ps[Math.min(sim.k, ps.length - 1)]'),
 ('advance no pairs', 'if (!ps.length) return -1;', ''),
 ('maxD usable', 'if (usable(sim, e) && sim.D[e] > mx) mx = sim.D[e];', 'if (sim.D[e] > mx) mx = sim.D[e];'),
 ('active default', 'if (frac == null) frac = 0.03;', 'if (frac == null) frac = 0.05;'),
 ('active boundary', 'sim.D[e] >= frac * mx', 'sim.D[e] > frac * mx'),
 ('active usable', 'if (usable(sim, e) && mx > 0 && sim.D[e] >= frac * mx)', 'if (mx > 0 && sim.D[e] >= frac * mx)'),
 ('dijkstra relax', 'if (dist[u] + l < dist[v]) dist[v] = dist[u] + l;', 'if (dist[u] + l < dist[v]) dist[v] = dist[u] + l * 1.01;'),
 ('dijkstra undirected', 'adj[a].push([b, g.len[e]]); adj[b].push([a, g.len[e]]);', 'adj[a].push([b, g.len[e]]);'),
 ('mst choice', 'if (d < best) { best = d; pick = b; }', 'if (d > best || pick < 0) { best = d; pick = b; }'),
 ('mst short', 'if (nodes.length < 2) return 0;', 'if (nodes.length < 3) return 0;'),
 ('metric length', 'for (const e of act) length += g.len[e];', 'length = act.length;'),
 ('metric ratio', 'ratio: mst > 0 ? length / mst : null', 'ratio: mst > 0 ? mst / length : null'),
 ('metric detour denominator', 'dist[foods[j]] / euclid(g, foods[i], foods[j])', 'dist[foods[j]]'),
 ('metric linked', 'if (dist[foods[j]] < Infinity) {', 'if (true) {'),
 ('metric max detour', 'if (dt > detourMax) detourMax = dt;', 'detourMax = dt;'),
 ('metric pairs', 'pairs++;', ''),
 ('nearest radius', 'maxDist == null ? 0.7 : maxDist', 'maxDist == null ? 3 : maxDist'),
 ('nearest compare', 'if (d < bd) { bd = d; best = i; }', 'if (d > bd || best < 0) { bd = d; best = i; }'),
 ('nearest cutoff', 'return bd <= (', 'return bd < (')
]
# Dropped as equivalent by construction: removing the `sim.blocked[src]` guard in solve(). A blocked source has no usable
# edge, so its component is just itself and the following `!comp[snk]` check returns null anyway.
only = os.environ.get('ONLY')
killed = 0; survived = []; ran = 0
tmp = tempfile.mkdtemp()
for k, (name, old, new) in enumerate(M):
    if only and str(k) != only: continue
    if src.count(old) != 1:
        print('SKIP (pattern not unique/found):', name, src.count(old)); continue
    ran += 1
    path = os.path.join(tmp, 'engine_%d.js' % k)
    open(path, 'w').write(src.replace(old, new))
    env = dict(os.environ, ENGINE=path)
    why = None
    try:
        r = subprocess.run(['node', '--test', os.path.join(here, 'engine.test.mjs')], env=env, capture_output=True, timeout=120)
        if r.returncode != 0: why = 'unit tests'
        else:
            cj = os.path.join(tmp, 'c%d.json' % k)
            d = subprocess.run(['node', os.path.join(here, 'dump.mjs'), cj, '400'], env=env, capture_output=True, timeout=120)
            if d.returncode != 0: why = 'dump crashed'
            else:
                o = subprocess.run([sys.executable, os.path.join(here, 'oracle.py'), cj], capture_output=True, timeout=120)
                if o.returncode != 0: why = 'oracle'
    except subprocess.TimeoutExpired:
        why = 'timeout'
    if why: killed += 1; print('killed by %-10s %s' % (why, name), flush=True)
    else: survived.append(name); print('SURVIVED            ', name, flush=True)
print('\n%d of %d mutants killed' % (killed, ran)); print('survivors:', survived)
shutil.rmtree(tmp)
