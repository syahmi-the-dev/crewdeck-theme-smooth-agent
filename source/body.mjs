// Soft shapes melted into one surface (a signed distance field turned into triangles): a skin that follows a skeleton, or a solid.
// In a skin every shape belongs to a bone; the skin follows the bones of the shapes nearest to it.
import { Bone, BufferAttribute, BufferGeometry, Skeleton, SkinnedMesh, Vector3 } from 'three'

export const V = (x, y, z) => new Vector3(x, y, z)
const smin = (a, b, k) => { if (!k) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4 }

export const ellipsoid = (c, r) => (x, y, z) => {
  const [px, py, pz] = [x - c.x, y - c.y, z - c.z]
  const k0 = Math.hypot(px / r.x, py / r.y, pz / r.z); const k1 = Math.hypot(px / r.x ** 2, py / r.y ** 2, pz / r.z ** 2)
  return k1 < 1e-9 ? -Math.min(r.x, r.y, r.z) : k0 * (k0 - 1) / k1
}
/** From a to b, thick ra to rb. */
export const limb = (a, b, ra, rb) => {
  const [bx, by, bz] = [b.x - a.x, b.y - a.y, b.z - a.z]; const l = bx * bx + by * by + bz * bz
  return (x, y, z) => {
    const [px, py, pz] = [x - a.x, y - a.y, z - a.z]
    const h = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / l))
    return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h)
  }
}
/** Thinner from front to back. */
export const flat = (f, k) => (x, y, z) => f(x, y, z / k) * (0.5 + k / 2)
/** Only the part where side(x, y, z) > 0. */
export const cut = (f, side) => (x, y, z) => Math.max(f(x, y, z), -side(x, y, z))

/** `list`: [name, place, parent] in order, a parent before its children. */
export function skeleton(list) {
  const bones = {}; const at = {}
  for (const [name, pos, parent] of list) { const o = new Bone(); o.name = name; at[name] = pos; bones[name] = o; if (parent) { bones[parent].add(o); o.position.copy(pos).sub(at[parent]) } else o.position.copy(pos) }
  return { bones, at }
}

/** `shapes`: { group, name (the bone), sdf }; `groups`: { name: [melt inside the group, melt into the ones before it] }. */
export function melt({ shapes, groups, lo, hi, cell }) {
  const sets = Object.entries(groups).map(([g, [m, join]]) => ({ m, join, list: shapes.filter(s => s.group === g).map(s => s.sdf) }))
  function field(x, y, z) {
    let d = 1e9
    for (const { m, join, list } of sets) {
      let e = 1e9
      for (const f of list) e = e === 1e9 ? f(x, y, z) : smin(e, f(x, y, z), m)
      d = d === 1e9 ? e : smin(d, e, join)
    }
    return d
  }
  const slope = (x, y, z, e = 0.006) => V(field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)).normalize()
  // "surface nets": one point per cell the surface goes through
  const N = [0, 1, 2].map(i => Math.ceil((hi.getComponent(i) - lo.getComponent(i)) / cell) + 1)
  const id = (x, y, z) => x + N[0] * (y + N[1] * z)
  const grid = new Float32Array(N[0] * N[1] * N[2])
  for (let z = 0; z < N[2]; z++) for (let y = 0; y < N[1]; y++) for (let x = 0; x < N[0]; x++) grid[id(x, y, z)] = field(lo.x + x * cell, lo.y + y * cell, lo.z + z * cell)
  const point = new Int32Array(grid.length).fill(-1); const pos = []; const index = []
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i & 1, i >> 1 & 1, i >> 2 & 1])
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]
  for (let z = 0; z < N[2] - 1; z++) for (let y = 0; y < N[1] - 1; y++) for (let x = 0; x < N[0] - 1; x++) {
    const v = corners.map(([a, c, e]) => grid[id(x + a, y + c, z + e)])
    let k = 0; const s = V(0, 0, 0)
    for (const [a, c] of edges) if (v[a] < 0 !== v[c] < 0) { const t = v[a] / (v[a] - v[c]); k++; s.x += corners[a][0] + (corners[c][0] - corners[a][0]) * t; s.y += corners[a][1] + (corners[c][1] - corners[a][1]) * t; s.z += corners[a][2] + (corners[c][2] - corners[a][2]) * t }
    if (!k) continue
    const q = V(lo.x + (x + s.x / k) * cell, lo.y + (y + s.y / k) * cell, lo.z + (z + s.z / k) * cell)
    for (let i = 0; i < 2; i++) q.addScaledVector(slope(q.x, q.y, q.z), -Math.max(-cell / 3, Math.min(cell / 3, field(q.x, q.y, q.z))))
    point[id(x, y, z)] = pos.length; pos.push(q)
  }
  const quad = (a, c, d, e, flip) => { if ([a, c, d, e].includes(-1)) return; index.push(...(flip ? [a, d, c, a, e, d] : [a, c, d, a, d, e])) }
  for (let z = 1; z < N[2] - 1; z++) for (let y = 1; y < N[1] - 1; y++) for (let x = 1; x < N[0] - 1; x++) {
    const v = grid[id(x, y, z)] < 0
    if (v !== grid[id(x + 1, y, z)] < 0) quad(point[id(x, y - 1, z - 1)], point[id(x, y, z - 1)], point[id(x, y, z)], point[id(x, y - 1, z)], !v)
    if (v !== grid[id(x, y + 1, z)] < 0) quad(point[id(x - 1, y, z - 1)], point[id(x - 1, y, z)], point[id(x, y, z)], point[id(x, y, z - 1)], !v)
    if (v !== grid[id(x, y, z + 1)] < 0) quad(point[id(x - 1, y - 1, z)], point[id(x, y - 1, z)], point[id(x, y, z)], point[id(x - 1, y, z)], !v)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(pos.flatMap(q => q.toArray())), 3)); geometry.setIndex(index)
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(pos.flatMap(q => slope(q.x, q.y, q.z).toArray())), 3))
  return { geometry, pos, field, slope }
}

/** Puts the skeleton into a melted surface. */
export function bend({ geometry, pos }, shapes, bones) {
  const order = Object.keys(bones); const own = shapes.map(s => order.indexOf(s.name))
  const J = new Uint16Array(pos.length * 4); const W = new Float32Array(pos.length * 4)
  pos.forEach((q, i) => {
    const w = new Map()
    shapes.forEach((s, k) => { const e = Math.exp(-30 * Math.max(s.sdf(q.x, q.y, q.z), -0.02)); w.set(own[k], Math.max(w.get(own[k]) ?? 0, e)) })
    const top = [...w].sort((a, d) => d[1] - a[1]).slice(0, 4); const sum = top.reduce((a, d) => a + d[1], 0)
    top.forEach(([k, e], t) => { J[i * 4 + t] = k; W[i * 4 + t] = e / sum })
  })
  geometry.setAttribute('skinIndex', new BufferAttribute(J, 4)); geometry.setAttribute('skinWeight', new BufferAttribute(W, 4))
}
let shared = null
export function skinned(geometry, material, bones, name) {
  const skin = new SkinnedMesh(geometry, material); skin.name = name
  const list = Object.values(bones); list[0].updateMatrixWorld(true)
  if (shared?.bones[0] !== list[0]) shared = new Skeleton(list)
  skin.bind(shared)
  return skin
}
/** The same surface, further out and inside out: seen only as an edge around the shape. */
export function shell(g, off) {
  const o = g.clone(); const p = o.attributes.position; const n = o.attributes.normal; const ix = [...o.index.array]
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * off, p.getY(i) + n.getY(i) * off, p.getZ(i) + n.getZ(i) * off)
  for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]
  o.setIndex(ix); return o
}
