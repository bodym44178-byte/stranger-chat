import numpy as np, re, sys
sys.setrecursionlimit(200000)
sk = np.load('/tmp/skel.npy')
from scipy import ndimage
lbl, n = ndimage.label(sk, structure=np.ones((3,3)))
runs = []
for c in range(1, n+1):
    comp = set(map(tuple, np.argwhere(lbl == c)))
    if len(comp) < 20: continue
    start = min(comp, key=lambda p: (p[1], p[0]))
    visited = {start}; path = [start]
    def nbrs(p):
        y, x = p; out = []
        for dy in (-1,0,1):
            for dx in (-1,0,1):
                if dy==0 and dx==0: continue
                q = (y+dy, x+dx)
                if q in comp and q not in visited: out.append(q)
        out.sort(key=lambda q: abs(q[1]-x)+abs(q[0]-y)); return out
    stack = [(start, iter(nbrs(start)))]
    while stack:
        node, it = stack[-1]; nxt = None
        for q in it:
            if q not in visited: nxt = q; break
        if nxt is None:
            stack.pop()
            if stack: path.append(stack[-1][0])
            continue
        visited.add(nxt); path.append(nxt); stack.append((nxt, iter(nbrs(nxt))))
    cur = [path[0]]
    for p in path[1:]:
        if abs(p[0]-cur[-1][0]) + abs(p[1]-cur[-1][1]) > 3:
            if len(cur) > 40: runs.append(cur)
            cur = [p]
        else: cur.append(p)
    if len(cur) > 40: runs.append(cur)

def path_xy(r):
    return np.array([(x, y) for (y, x) in r], float)

def smooth(a, it=2):
    b = a.copy()
    for _ in range(it):
        c = b.copy(); c[1:-1] = (b[:-2] + 2*b[1:-1] + b[2:]) / 4.0; b = c
    return b

PTS = 15
# حدود الحروف: نسبة من عرض "stranger" (13..1260)
FR = [0, .10, .21, .30, .43, .57, .74, .86, 1.0]
X0, X1 = 13.0, 1260.0
letters = []   # 8 قوائم، كل واحدة 5 شرائح
qmark = []     # علامة الاستعهام: شرائحها
for li in range(8):
    a = X0 + (X1-X0)*FR[li]; b = X0 + (X1-X0)*FR[li+1]
    seg = []
    for r in runs:
        p = path_xy(r)
        m = (p[:,0] >= a) & (p[:,0] < b)
        if m.sum() < 5: continue
        idx = np.where(m)[0]
        # خد الجزء المتصل
        splits = np.split(idx, np.where(np.diff(idx) > 1)[0]+1)
        for sp in splits:
            if len(sp) >= 5: seg.append(p[sp])
    if not seg: seg = [path_xy(runs[0])]
    pts = np.vstack(seg)
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]
    if d[-1] < 1: d = np.arange(len(pts), dtype=float)
    t = np.linspace(0, d[-1], 5*PTS)
    xs = np.interp(t, d, pts[:,0]); ys = np.interp(t, d, pts[:,1])
    slices = [smooth(np.stack([xs[k*PTS:(k+1)*PTS], ys[k*PTS:(k+1)*PTS]], axis=1)) for k in range(5)]
    letters.append(slices)

# علامة الاستفهام = المكوّن اللي على اليمين
qr = [path_xy(r) for r in runs if path_xy(r)[:,0].min() > 1265]
if qr:
    q = np.vstack(qr)
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]
    t = np.linspace(0, d[-1], 2*PTS)
    qx = np.interp(t, d, q[:,0]); qy = np.interp(t, d, q[:,1])
    qmark = [smooth(np.stack([qx[k*PTS:(k+1)*PTS], qy[k*PTS:(k+1)*PTS]], axis=1)) for k in range(2)]

SCX = 246.9/1400.0; SCY = 80.0/454.0
def user(a):
    return np.stack([244 + a[:,0]*SCX, 8 + a[:,1]*SCY], axis=1)

TOP = 23.4
def U(fx, fy):
    px = fx*232/240.0; py = fy*116/120.0
    return (round(244 + px/232.0*246.9, 2), round(8 + (py - TOP)/75.2*80.0, 2))
def line_d(a, b):
    return 'M ' + ' L '.join(f'{round(a[0]+(b[0]-a[0])*i/(PTS-1),2)} {round(a[1]+(b[1]-a[1])*i/(PTS-1),2)}' for i in range(PTS))
def arc_d(p):
    return 'M ' + ' L '.join(f'{round(x,2)} {round(y,2)}' for x, y in p)

# ٨ ستيك مان: كل واحد واقف في نص حرفه
FIG = []
for i in range(8):
    cx = (FR[i] + FR[i+1]) / 2 * 240.0
    base = 104.0
    head = (cx, base-64.0, 6.2)
    body = ((cx, base-58.0), (cx, base-24.0))
    legs = [((cx, base-24.0), (cx-7.5, base)), ((cx, base-24.0), (cx+7.5, base))]
    arms = [((cx, base-48.0), (cx-8.5, base-32.0)), ((cx, base-48.0), (cx+8.5, base-32.0))]
    FIG.append({'head': head, 'strokes': [body] + legs + arms})

paths, css, heads = [], [], []
DUR = 8.0
for i in range(8):
    f = FIG[i]
    hx, hy, hr = f['head']
    u, v = U(hx, hy)
    r = round(hr*232/240.0/232.0*246.9, 2)
    a0 = 26 + i*7.0; b0 = a0 + 8.0
    heads.append(f'<circle class="head head-{i}" cx="{u}" cy="{v}" r="{r}" />')
    css.append(f""".head-{i} {{ animation: head-{i} {DUR}s cubic-bezier(.42,0,.3,1) infinite; }}
@keyframes head-{i} {{
  0%, {a0:.1f}% {{ opacity: 1; }}
  {a0+5:.1f}%, 100% {{ opacity: 0; }}
}}""")
    for k, (p1, p2) in enumerate(f['strokes']):
        start = line_d(U(*p1), U(*p2)); end = arc_d(user(letters[i][k]))
        idx = i*5 + k
        paths.append(f'<path class="arc arc-{idx}" d="{start}" />')
        css.append(f""".arc-{idx} {{ animation: arc-{idx} {DUR}s cubic-bezier(.42,0,.3,1) infinite, meet-weight {DUR}s cubic-bezier(.42,0,.3,1) infinite; }}
@keyframes arc-{idx} {{
  0%, {a0:.1f}% {{ d: path("{start}"); opacity: 0; }}
  {a0-6:.1f}% {{ d: path("{start}"); opacity: 1; }}
  {b0:.1f}% {{ d: path("{end}"); opacity: 1; }}
  96%, 100% {{ d: path("{end}"); opacity: 1; }}
}}""")

# عارضة الـ t كخط سادس لجسم رقم ١ (بتتحرك مع جسمه)
_tx0 = X0 + (X1-X0)*FR[1]; _tx1 = X0 + (X1-X0)*FR[2]
_ys, _xs = np.nonzero(sk)
_m = (_xs >= _tx0) & (_xs <= _tx1)
_rows = {}
for _y, _x in zip(_ys[_m], _xs[_m]):
    _rows.setdefault(int(_y), []).append(int(_x))
_by = max(_rows, key=lambda k: len(_rows[k]))
_cx = _rows[_by]
_cbx0 = 244 + min(_cx)*SCX; _cbx1 = 244 + max(_cx)*SCX; _cby = 8 + _by*SCY
_f = FIG[1]
_cx_art = (_f['strokes'][0][0][0])
_cb_start = line_d(U(_cx_art-7, 74), U(_cx_art+7, 74))
_cb_end = 'M ' + ' L '.join(f'{round(_cbx0 + (_cbx1-_cbx0)*i/(PTS-1),2)} {round(_cby,2)}' for i in range(PTS))
paths.append(f'<path class="arc arc-40" d="{_cb_start}" />')
css.append(f""".arc-40 {{ animation: arc-40 8s cubic-bezier(.42,0,.3,1) infinite, meet-weight 8s cubic-bezier(.42,0,.3,1) infinite; }}
@keyframes arc-40 {{
  0%, 33.0% {{ d: path("{_cb_start}"); opacity: 1; }}
  41.0% {{ d: path("{_cb_end}"); opacity: 1; }}
  96%, 100% {{ d: path("{_cb_end}"); opacity: 1; }}
}}""")
qpaths = []
for k, sl in enumerate(qmark):
    end = arc_d(user(sl))
    qpaths.append(f'<path class="qmark qmark-{k}" d="{end}" />')
qcss = """.qmark { animation: qmark 8s cubic-bezier(.42,0,.3,1) infinite; }
@keyframes qmark { 0%, 84% { opacity: 0; } 90%, 96% { opacity: 1; } 100% { opacity: 0; } }"""

html_new = f'''        <div class="meet" aria-hidden="true">
          <svg class="meet-stage" viewBox="244 8 246.9 80" role="presentation">
            {chr(10).join("            " + h for h in heads)}
            {chr(10).join("            " + p for p in paths)}
            {chr(10).join("            " + q for q in qpaths)}
          </svg>
          <img class="meet-word word-on-dark" src="/brand-word-dark.svg" alt="" width="232" height="75">
          <img class="meet-word word-on-light" src="/brand-word-light.svg" alt="" width="232" height="75">
        </div>'''
p = 'public/index.html'; s = open(p).read()
def block_end(s, start_tag):
    i = s.index(start_tag); j = i + len(start_tag); depth = 1; pos = j
    pat = re.compile(r'<div\b|</div>')
    while True:
        m = pat.search(s, pos)
        if not m: raise SystemExit('unbalanced div')
        if m.group(0) == '</div>':
            depth -= 1
            if depth == 0: return i, m.end()
        else:
            depth += 1
        pos = m.end()
if '        <div class="meet-static"' in s:
    st, en = block_end(s, '        <div class="meet-static" aria-hidden="true">')
elif '        <div class="meet"' in s:
    st, en = block_end(s, '        <div class="meet" aria-hidden="true">')
else:
    raise SystemExit('no meet block')
s = s[:st] + html_new + s[en:]
open(p,'w').write(s)

base = '''/* شاشة البحث: ٨ ستيك مان، كل واحد جسمه بيتني ويبقى حرف من stranger? */
.meet { position: relative; width: 232px; height: 122px; margin-bottom: 2px; }
.meet-stage { position: absolute; left: 0; top: 23.4px; width: 232px; height: 75.2px; overflow: visible; color: var(--accent-2); }
.meet-stage .head, .meet-stage .arc, .meet-stage .qmark { fill: none; stroke: currentColor; stroke-width: 2.84; stroke-linecap: round; stroke-linejoin: round; }

@keyframes meet-head { 0%, 95% { opacity: 1; transform: scale(1); } 99%, 100% { opacity: 0; transform: scale(.6); } }
@keyframes meet-weight { 0%, 26% { stroke-width: 2.84; } 88%, 100% { stroke-width: 6.2; } }
.qmark { stroke: var(--accent); stroke-width: 6.2; }
''' + '\n'.join(css) + qcss + '''

.meet-word { position: absolute; left: 0; top: 23.4px; width: 232px; height: 75.2px; opacity: 0; }
.meet-word.word-on-light { display: none; }
html[data-theme='light'] .meet-word.word-on-dark { display: none; }
html[data-theme='light'] .meet-word.word-on-light { display: block; }

'''
tail = '''
@media (prefers-reduced-motion: reduce) {
  .meet-stage { display: none; }
  .meet-word { opacity: 1 !important; animation: none !important; }
}
'''
p2 = 'public/styles.css'; c = open(p2).read()
if '/* شاشة البحث: ستيك مان بسيط' in c:
    st = c.index('/* شاشة البحث: ستيك مان بسيط')
    en = c.index('/* بحث ثابت: كلمة stranger? بس')
    c = c[:st] + base + tail + '\n' + c[en:]
elif '/* شاشة البحث: ٨ ستيك مان' in c:
    st = c.index('/* شاشة البحث: ٨ ستيك مان')
    c = c[:st] + base + tail + '\n'
else:
    c = c + '\n' + base + tail + '\n'
# شيل بلوك البحث الثابت القديم
if '/* بحث ثابت: كلمة stranger? بس' in c:
    a = c.index('/* بحث ثابت: كلمة stranger? بس')
    c = c[:a]
c = c.replace('.meet-static { display: flex', '.meet-static { display: none')
open(p2,'w').write(c)
print('ok paths', len(paths), 'q', len(qpaths), 'css', len(c))
