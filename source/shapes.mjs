// The clay: soft shapes melted into one surface (a signed distance field turned into triangles), ropes, turned and cut shapes,
// paint per corner, and `Bin`, which joins everything of one material into one mesh.
import { BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, Color, CylinderGeometry, DoubleSide, Euler, ExtrudeGeometry, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, Shape, SkinnedMesh, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three'

import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const V = (x, y, z) => new Vector3(x, y, z)
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const step = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }

// ---------- distance fields ----------
export const smin = (a, b, k) => { if (!k) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4 }
export const smax = (a, b, k) => -smin(-a, -b, k)
export const ell = (cx, cy, cz, rx, ry, rz) => (x, y, z) => {
  const [px, py, pz] = [x - cx, y - cy, z - cz]
  const k0 = Math.hypot(px / rx, py / ry, pz / rz); const k1 = Math.hypot(px / rx ** 2, py / ry ** 2, pz / rz ** 2)
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1
}
/** A rounded stick from a to b, thick ra to rb. */
export const limb = (a, b, ra, rb = ra) => {
  const [bx, by, bz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = bx * bx + by * by + bz * bz
  return (x, y, z) => { const [px, py, pz] = [x - a[0], y - a[1], z - a[2]]; const h = clamp((px * bx + py * by + pz * bz) / l); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h) }
}
/** A lock of hair, a moustache: sticks along a curve through three points. */
export const bow = (a, b, c, ra, rb, rc, n = 5) => {
  const at = t => [0, 1, 2].map(i => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * (2 * b[i] - (a[i] + c[i]) / 2) + t * t * c[i]); const r = t => (t < 0.5 ? ra + (rb - ra) * t * 2 : rb + (rc - rb) * (t * 2 - 1))
  const parts = Array.from({ length: n }, (_, i) => limb(at(i / n), at((i + 1) / n), r(i / n), r((i + 1) / n))); return (x, y, z) => { let d = 1e9; for (const p of parts) d = Math.min(d, p(x, y, z)); return d }
}
export const thin = (f, k) => (x, y, z) => f(x, y, z / k) * (0.5 + k / 2)
export const both = f => (x, y, z) => f(Math.abs(x), y, z)
/** Melted together; every further one may have its own softness: [k, shape]. */
export const melt = (first, ...more) => (x, y, z) => { let d = first(x, y, z); for (const [k, f] of more) d = smin(d, f(x, y, z), k); return d }
export const without = (f, k, ...holes) => (x, y, z) => { let d = f(x, y, z); for (const h of holes) d = smax(d, -h(x, y, z), k); return d }

/** The surface of a field, as triangles ("surface nets": one corner per cell it goes through). `keep`: cells to leave out. */
export function surface(field, lo, hi, cell, keep) {
  const slope = (x, y, z, e = 0.004) => V(field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)).normalize()
  const N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cell) + 1); const id = (x, y, z) => x + N[0] * (y + N[1] * z)
  const grid = new Float32Array(N[0] * N[1] * N[2])
  for (let z = 0; z < N[2]; z++) for (let y = 0; y < N[1]; y++) for (let x = 0; x < N[0]; x++) grid[id(x, y, z)] = field(lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell)
  const point = new Int32Array(grid.length).fill(-1); const pos = []; const index = []
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i & 1, i >> 1 & 1, i >> 2 & 1]); const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]
  for (let z = 0; z < N[2] - 1; z++) for (let y = 0; y < N[1] - 1; y++) for (let x = 0; x < N[0] - 1; x++) {
    const v = corners.map(([a, c, e]) => grid[id(x + a, y + c, z + e)]); let k = 0; const s = [0, 0, 0]
    for (const [a, c] of edges) if (v[a] < 0 !== v[c] < 0) { const t = v[a] / (v[a] - v[c]); k++; for (let i = 0; i < 3; i++) s[i] += corners[a][i] + (corners[c][i] - corners[a][i]) * t }
    if (!k) continue
    const q = V(lo[0] + (x + s[0] / k) * cell, lo[1] + (y + s[1] / k) * cell, lo[2] + (z + s[2] / k) * cell)
    for (let i = 0; i < 2; i++) q.addScaledVector(slope(q.x, q.y, q.z), -clamp(field(q.x, q.y, q.z), -cell / 3, cell / 3))
    point[id(x, y, z)] = pos.length; pos.push(q)
  }
  const quad = (a, c, d, e, flip) => { if (a < 0 || c < 0 || d < 0 || e < 0) return; if (keep && ![a, c, d, e].some(i => keep(pos[i].x, pos[i].y, pos[i].z))) return; index.push(...(flip ? [a, d, c, a, e, d] : [a, c, d, a, d, e])) }
  for (let z = 1; z < N[2] - 1; z++) for (let y = 1; y < N[1] - 1; y++) for (let x = 1; x < N[0] - 1; x++) {
    const v = grid[id(x, y, z)] < 0
    if (v !== grid[id(x + 1, y, z)] < 0) quad(point[id(x, y - 1, z - 1)], point[id(x, y, z - 1)], point[id(x, y, z)], point[id(x, y - 1, z)], !v)
    if (v !== grid[id(x, y + 1, z)] < 0) quad(point[id(x - 1, y, z - 1)], point[id(x - 1, y, z)], point[id(x, y, z)], point[id(x, y, z - 1)], !v)
    if (v !== grid[id(x, y, z + 1)] < 0) quad(point[id(x - 1, y - 1, z)], point[id(x, y - 1, z)], point[id(x, y, z)], point[id(x - 1, y, z)], !v)
  }
  const used = new Map(); const ix = index.map((i) => { if (!used.has(i)) used.set(i, used.size); return used.get(i) }); const list = [...used.keys()].map(i => pos[i])
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(list.flatMap(q => q.toArray())), 3)); g.setIndex(ix)
  g.setAttribute('normal', new BufferAttribute(new Float32Array(list.flatMap(q => slope(q.x, q.y, q.z).toArray())), 3))
  g.userData.field = field; return g
}
/** How open the sky is at a corner of a field: 1 free, less in a fold. */
export const open = (field, far = 0.16) => (x, y, z, nx, ny, nz) => { let s = 0; for (const d of [far * 0.2, far * 0.5, far]) s += clamp(field(x + nx * d, y + ny * d, z + nz * d) / d); return s / 3 }

// ---------- other shapes ----------
/** Hard edges made soft, so the ink around it has no cracks. */
export const soft = (g) => { g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = mergeVertices(g, 1e-4); m.computeVertexNormals(); return m }
/** Gadgets are small in the picture: they get fewer corners (`detail.k` below 1). */
export const detail = { k: 1 }
const few = (n, least) => Math.max(Math.min(n, least), Math.round(n * detail.k))
export const ball = (n = 14) => { n = few(n, 6); return new SphereGeometry(1, n, Math.max(4, Math.round(n * 0.6))) }
export const cyl = (a, b, h, n = 14, open = false) => soft(new CylinderGeometry(a, b, h, few(n, 6), 1, open))
export const box = (w, h, d, r = 0.02) => { r = Math.min(r, w / 2.2, h / 2.2, d / 2.2); const [x, y] = [w / 2 - r, h / 2 - r]; return cutout(poly([[-x, -y], [x, -y], [x, y], [-x, y]]), d - 2 * r, r) }
export const chip = (w, h, d) => new BoxGeometry(w, h, d)
export const stick = (r, l, n = 7) => new CapsuleGeometry(r, l, detail.k < 1 ? 1 : 2, few(n, 5))
export const ring = (r, t, n = 24, arc = Math.PI * 2, m = 6) => new TorusGeometry(r, t, few(m, 4), few(n, 10), arc)
/** Turned from an outline [radius, height]. */
export const lathe = (pts, n = 22) => soft(new LatheGeometry((pts[0][1] > pts.at(-1)[1] ? [...pts].reverse() : pts).map(([x, y]) => new Vector2(Math.max(x, 1e-4), y)), few(n, Math.min(n, 10))))
export const poly = pts => (s) => { pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath() }
export const star = (n, R, r) => poly(Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n + Math.PI / 2; const q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q] }))
export const cutout = (draw, d = 0.03, b = 0.008, seg = 7) => { const s = new Shape(); draw(s); return soft(new ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: few(seg, 4) }).translate(0, 0, -d / 2)) }
/** A rope through points, as thick as `r` says (a number, or one per point); `flat` squeezes it along z. */
export function rope(pts, r, { sides = 6, per = 4, flat = 1 } = {}) {
  const P = pts.map(p => V(...p)); const R = Array.isArray(r) ? r : pts.map(() => r); const n = (P.length - 1) * per; const pos = []; const ix = []
  const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
  const at = (u) => { const i = Math.min(P.length - 2, Math.floor(u)); const t = u - i; const g = j => P[clamp(j, 0, P.length - 1)]; const h = j => R[clamp(j, 0, P.length - 1)]; return [V(...['x', 'y', 'z'].map(k => cat(g(i - 1)[k], g(i)[k], g(i + 1)[k], g(i + 2)[k], t))), Math.max(1e-4, cat(h(i - 1), h(i), h(i + 1), h(i + 2), t))] }
  let side = null
  for (let i = 0; i <= n; i++) {
    const u = i / per; const [p, w] = at(u); const d = at(Math.min(P.length - 1, u + 0.05))[0].sub(at(Math.max(0, u - 0.05))[0]).normalize()
    side ??= Math.abs(d.z) < 0.9 ? V(0, 0, 1) : V(1, 0, 0); side.addScaledVector(d, -side.dot(d)).normalize(); const o = d.clone().cross(side)
    for (let j = 0; j < sides; j++) { const a = j / sides * Math.PI * 2; const q = o.clone().multiplyScalar(Math.cos(a) * w).addScaledVector(side, Math.sin(a) * w); q.z *= flat; pos.push(p.x + q.x, p.y + q.y, p.z + q.z) }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const [a, b, c, d] = [i * sides + j, i * sides + (j + 1) % sides, (i + 1) * sides + j, (i + 1) * sides + (j + 1) % sides]; ix.push(a, c, b, b, c, d) }
  const [s, e] = [pos.length / 3, pos.length / 3 + 1]; pos.push(...P[0].toArray(), ...P.at(-1).toArray())
  for (let j = 0; j < sides; j++) { const k = (j + 1) % sides; ix.push(s, j, k, e, n * sides + k, n * sides + j) }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(ix); g.computeVertexNormals(); return g
}
/** A cushion that lies on a surface; `rows`: [y, left, right]. */
export function patch(field, rows, off, { thick = 0.03, n = 5, from = 0.7, round = 0.5 } = {}) {
  const front = (x, y) => { let z = from; while (z > -0.2 && field(x, y, z) > 0) z -= 0.004; return z }
  const p = []; const ix = []; const w = n + 1
  for (const back of [0, 1]) for (const [y, a, b] of rows) for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; p.push(x, y, front(x, y) + (back ? off - thick : i === 0 || i === n ? off - thick * round : off)) }
  const B = rows.length * w
  for (let j = 1; j < rows.length; j++) for (let i = 1; i <= n; i++) { const [q, r, s, t] = [(j - 1) * w + i - 1, (j - 1) * w + i, j * w + i - 1, j * w + i]; ix.push(q, s, r, r, s, t, B + q, B + r, B + s, B + r, B + t, B + s) }
  const edge = []; for (let i = 0; i <= n; i++) edge.push(i); for (let j = 1; j < rows.length; j++) edge.push(j * w + n); for (let i = n - 1; i >= 0; i--) edge.push((rows.length - 1) * w + i); for (let j = rows.length - 2; j > 0; j--) edge.push(j * w)
  edge.forEach((e, i) => { const f = edge[(i + 1) % edge.length]; ix.push(e, f, B + f, e, B + f, B + e) })
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); return soft(g)
}

// ---------- paint and joining ----------
const hex = new Map()
export const rgb = (c) => { if (Array.isArray(c)) return c; if (!hex.has(c)) hex.set(c, new Color(c).toArray()); return hex.get(c) }
export const blend = (a, b, t) => { a = rgb(a); b = rgb(b); return a.map((x, i) => x + (b[i] - x) * t) }
export const shade = (a, k) => rgb(a).map(x => x * k)
const S = (name, roughness, more = {}) => new MeshStandardMaterial({ name, roughness, metalness: 0, vertexColors: true, ...more })
const B = (name, more = {}) => new MeshBasicMaterial({ name, vertexColors: true, ...more })
export const MATS = {
  skin: S('Skin', 0.62), cloth: S('Cloth', 0.95), hair: S('Hair', 0.5), gloss: S('Gloss', 0.26), status: S('StatusColor', 0.6), type: S('TypeColor', 0.9, { color: '#c98a4b' }),
  lit: B('NoOutline-lit'), edge: B('NoOutline-edge'), glass: B('NoOutline-glass', { transparent: true, opacity: 0.3, side: DoubleSide, depthWrite: false }), haze: B('NoOutline-haze', { transparent: true, opacity: 0.6, side: DoubleSide, depthWrite: false })
}
MATS.status.color.set('#bef264')
export const INK = '#17131c'
export const LINE = 0.0125

/** The same surface, further out and inside out: seen only as a line around the shape. */
function around(g, off) {
  const o = new BufferGeometry(); o.setAttribute('position', g.attributes.position.clone()); o.setIndex([...g.index.array])
  let m = o; if (g.userData.field) m.setAttribute('normal', g.attributes.normal.clone()); else { m = mergeVertices(o, 1e-4); m.computeVertexNormals() }
  const p = m.attributes.position; const n = m.attributes.normal; const ix = [...m.index.array]
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * off, p.getY(i) + n.getY(i) * off, p.getZ(i) + n.getZ(i) * off)
  for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]
  m.setIndex(ix); return m
}
const E = new Euler(); const Q = new Quaternion()
export const place = (at = [0, 0, 0], turn = [0, 0, 0], size = 1) => new Matrix4().compose(V(...at), turn.isQuaternion ? turn : Q.setFromEuler(E.set(...turn)).clone(), Array.isArray(size) ? V(...size) : V(size, size, size))
/** The matrix that puts a thing standing on y between two points. */
export const between = (a, b) => { const d = V(...b).sub(V(...a)); return place(V(...a).addScaledVector(d, 0.5).toArray(), new Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())) }

/** Collects shapes; `mesh()` gives one mesh per material. `paint`: a colour, or a function of place and normal. */
export class Bin {
  constructor() { this.m = new Map() }
  /** `line`: the ink around it (0 = none). `skin`: [bone index, weight] list per corner, or one bone for all. */
  add(mat, geometry, paint = '#ffffff', { at, turn, size, matrix, line = ['lit', 'glass', 'haze'].includes(mat) ? 0 : LINE, ink = INK, skin, coarse } = {}) {
    let g = geometry.clone(); g.userData.field = geometry.userData.field; if (!g.index) g = mergeVertices(g, 1e-5); g.deleteAttribute('uv')
    const m = matrix ?? (at || turn || size ? place(at, turn, size) : null); const f = g.userData.field; if (m) { g.applyMatrix4(m); if (m.determinant() < 0) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]] } }
    const put = (key, q, color) => {
      const { position: p, normal: n } = q.attributes; const c = new Float32Array(p.count * 3)
      for (let i = 0; i < p.count; i++) c.set(typeof color === 'function' ? rgb(color(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i))) : rgb(color), i * 3)
      q.setAttribute('color', new BufferAttribute(c, 3))
      if (skin != null) { const J = new Uint8Array(p.count * 4); const W = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { const w = typeof skin === 'function' ? skin(p.getX(i), p.getY(i), p.getZ(i)) : [[skin, 1]]; w.forEach(([b, k], j) => { J[i * 4 + j] = b; W[i * 4 + j] = k }) } q.setAttribute('skinIndex', new BufferAttribute(J, 4)); q.setAttribute('skinWeight', new BufferAttribute(W, 4)) }
      const clean = new BufferGeometry(); for (const k of ['position', 'normal', 'color', 'skinIndex', 'skinWeight']) if (q.attributes[k]) clean.setAttribute(k, q.attributes[k]); clean.setIndex([...q.index.array])
      if (!this.m.has(key)) this.m.set(key, []); this.m.get(key).push(clean)
    }
    if (line) { const src = coarse ? (m ? coarse.clone().applyMatrix4(m) : coarse) : g; if (coarse && m && m.determinant() < 0) { const x = src.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]] } if (!coarse && f) src.userData.field = f; const o = around(src, line); if (!o.attributes.normal) o.computeVertexNormals(); put('edge', o, ink) }
    put(mat, g, paint); return this
  }
  into(parent, name, skeleton) {
    const out = []
    for (const [key, list] of this.m) { const g = mergeGeometries(list); const o = skeleton ? new SkinnedMesh(g, MATS[key]) : new Mesh(g, MATS[key]); o.name = `${name}_${key}`; parent.add(o); if (skeleton) o.bind(skeleton); out.push(o) }
    return out
  }
}
