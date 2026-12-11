"""Bake Quaternius OBJ+MTL guns into one compact JS file.
usage: python3 -I obj2js.py <objdir> <out.js> name=File[,File2...] ...
Each entry: list of OBJ files merged (e.g. a gun plus a scope). Output per gun:
  { c: [hex colours], b: [minx,miny,minz,maxx,maxy,maxz], p: base64 Int16 xyz per vertex (non-indexed tris), m: base64 Uint8 material per tri }
"""
import sys, os, struct, base64, json

def read_mtl(path):
    mats, cur = {}, None
    if not os.path.exists(path): return mats
    for line in open(path):
        t = line.split()
        if not t: continue
        if t[0] == 'newmtl': cur = t[1]
        elif t[0] == 'Kd' and cur: mats[cur] = tuple(float(x) for x in t[1:4])
    return mats

def srgb(c):  # linear -> sRGB byte
    c = max(0.0, min(1.0, c))
    v = 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
    return int(round(v * 255))

def load(objdir, files):
    verts, tris, mats_out, mat_idx = [], [], [], {}
    for fn in files:
        path = os.path.join(objdir, fn + '.obj')
        kd = read_mtl(os.path.join(objdir, fn + '.mtl'))
        base = len(verts)
        cur = None
        for line in open(path):
            t = line.split()
            if not t: continue
            if t[0] == 'v': verts.append(tuple(float(x) for x in t[1:4]))
            elif t[0] == 'usemtl':
                name = t[1]
                col = kd.get(name, (0.3, 0.3, 0.3))
                hexc = (srgb(col[0]) << 16) | (srgb(col[1]) << 8) | srgb(col[2])
                if hexc not in mat_idx: mat_idx[hexc] = len(mats_out); mats_out.append(hexc)
                cur = mat_idx[hexc]
            elif t[0] == 'f':
                idx = [int(s.split('/')[0]) for s in t[1:]]
                idx = [base + i - 1 if i > 0 else len(verts) + i for i in idx]
                for k in range(1, len(idx) - 1):
                    tris.append((idx[0], idx[k], idx[k + 1], cur or 0))
    return verts, tris, mats_out

def bake(verts, tris, mats):
    used = [verts[i] for tr in tris for i in tr[:3]]
    mn = [min(v[a] for v in used) for a in range(3)]
    mx = [max(v[a] for v in used) for a in range(3)]
    q = bytearray()
    for tr in tris:
        for i in tr[:3]:
            for a in range(3):
                span = (mx[a] - mn[a]) or 1
                q += struct.pack('<h', int(round((verts[i][a] - mn[a]) / span * 65534 - 32767)))
    m = bytes(tr[3] for tr in tris)
    return {'c': mats, 'b': [round(x, 4) for x in mn + mx], 'p': base64.b64encode(bytes(q)).decode(), 'm': base64.b64encode(m).decode()}

def main():
    objdir, out = sys.argv[1], sys.argv[2]
    res = {}
    for arg in sys.argv[3:]:
        name, files = arg.split('=')
        v, t, c = load(objdir, files.split(','))
        res[name] = bake(v, t, c)
        print(name, len(t), 'tris', len(c), 'colours', file=sys.stderr)
    with open(out, 'w') as f:
        f.write('// Gun meshes baked from Quaternius "Ultimate Gun Pack" (CC0, quaternius.com / opengameart.org). Built by bombsite/obj2js.py.\n')
        f.write('window.BOMBSITE_GUNS = ' + json.dumps(res, separators=(',', ':')) + ';\n')

main()
