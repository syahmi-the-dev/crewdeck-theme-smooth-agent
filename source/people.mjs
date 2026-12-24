// The two characters: suit and skeleton (body.mjs), head, hands and their gadgets. `pose(p)` puts one in a pose; moves.mjs says which.
// They share the gadgets and most moves, not the shape: LOOKS has the agent (slim) and the technician (short and round).
import { BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, Euler } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { bend, cut, ellipsoid, flat, limb, melt, shell, skeleton, skinned, V } from './body.mjs'

const NONE = 1e-4
const mats = new Map()
/** `glow`: how much of its own light; the name decides what Crewdeck does with it (outline, status colour). */
const mat = (name, color, { glow = 0, opacity = 1, double = false } = {}) => {
  const key = [name, color, glow, opacity, double].join()
  if (!mats.has(key)) mats.set(key, new MeshStandardMaterial({ name, color, roughness: 0.8, transparent: opacity < 1, opacity, ...(glow ? { emissive: new Color(color).multiplyScalar(glow) } : {}), ...(double ? { side: DoubleSide } : {}) }))
  return mats.get(key)
}
/** Hard edges made soft: the ink outline follows the normals, and would crack open at a hard edge. */
const soft = (g) => { g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = mergeVertices(g, 1e-4); m.computeVertexNormals(); return m }
const ball = new SphereGeometry(1, 14, 9); const small = new SphereGeometry(1, 8, 6)
const cyl = (a, b, h, n = 12) => soft(new CylinderGeometry(a, b, h, n)); const cone = (r, h, n = 10) => soft(new ConeGeometry(r, h, n))
/** Small flat things: no round edges. */
const chip = (w, h, d) => soft(new BoxGeometry(w, h, d))
/** A ball pressed flat, seen from the front. */
const disc = new SphereGeometry(1, 16, 4).rotateX(Math.PI / 2)
const stroke = (r, l) => new CapsuleGeometry(r, l, 1, 5)
const box = (w, h, d, r = 0.02) => { const g = new RoundedBoxGeometry(w, h, d, 1, r); g.deleteAttribute('uv'); return mergeVertices(g, 1e-4) }
const ring = (r, t, n = 24, arc) => new TorusGeometry(r, t, t < 0.012 ? 4 : t < 0.021 ? 5 : 7, n, arc)
/** Turned from an outline [radius, height]; it has to run upwards, or the shape is inside out. */
const lathe = (pts, n = 24) => soft(new LatheGeometry((pts[0][1] > pts.at(-1)[1] ? [...pts].reverse() : pts).map(([x, y]) => new Vector2(x, y)), n))
const shape = (draw, d = 0.03, b = 0.01, seg = 6) => { const s = new Shape(); draw(s); return soft(new ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: seg }).translate(0, 0, -d / 2)) }
const poly = pts => (s) => { pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath() }
const star = (n, R, r) => poly(Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n + Math.PI / 2; const q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q] }))
const tube = (pts, r, n = 14) => new TubeGeometry(new CatmullRomCurve3(pts.map(p => V(...p))), n, r, 6)
const M = (g, m, x = 0, y = 0, z = 0, r, s) => { const o = new Mesh(g, m); o.position.set(x, y, z); if (r) o.rotation.set(...r); if (s) o.scale.set(...(Array.isArray(s) ? s : [s, s, s])); return o }
const cap = (m, a, b, r) => { const d = b.clone().sub(a); const o = M(new CapsuleGeometry(r, d.length(), 2, 8), m); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o }
const G = (...items) => { const g = new Group(); if (items.length) g.add(...items); return g }
const place = (o, at, turn) => { o.position.set(...at); if (turn) o.rotation.set(...turn); return o }

export const LOOKS = {
  agent: {
    size: 1, U: 0.27, F: 0.25, T: 0.27, Sh: 0.28, hand: 1.25, chest: V(0, 0.86, 0), hips: V(0, 0.68, 0), neck: V(0, 1.22, 0), headAt: V(0, 1.27, 0.02), shoulder: [0.2, 1.1, 0], hip: [0.095, 0.63, 0], ankle: [0.13, 0.085, 0.01], reach: 1.35,
    colors: { suit: '#3a4568', trousers: '#2c3552', lapel: '#56648f', skin: '#e3a57c', shoe: '#262230', hair: '#2b2029', rim: '#d5def5' }, rim: 0.072,
    spots: { mouth: [0, 0.135, 0.29], ear: [0.31, 0.33, 0], eye: [0.125, 0.36, 0.34], chin: [0, 0.02, 0.24] },
    fit: a => a
  },
  helper: {
    size: 0.76, U: 0.2, F: 0.18, T: 0.13, Sh: 0.15, hand: 1.3, chest: V(0, 0.52, 0), hips: V(0, 0.36, 0), neck: V(0, 0.76, 0), headAt: V(0, 0.8, 0.03), shoulder: [0.27, 0.68, 0], hip: [0.14, 0.32, 0], ankle: [0.17, 0.08, 0.02], reach: 1.8,
    colors: { suit: '#f3ead6', trousers: '#5b4a55', lapel: '#ffffff', skin: '#f0b08c', shoe: '#33262b', hair: '#c9ced8', rim: '#eef2fb' }, rim: 0.088,
    spots: { mouth: [0, 0.09, 0.32], ear: [0.33, 0.24, 0], eye: [0.125, 0.27, 0.34], chin: [0, -0.03, 0.28] },
    fit: ([x, y, z]) => [x * 1.08, y * 0.68, z * 0.9 + 0.13]
  }
}

export function makePerson(kind) {
  const D = LOOKS[kind]; const big = kind === 'agent'; const { U, F, T, Sh } = D; const C = D.colors
  // ---- skeleton; the arms are held out while the suit is made, so they don't melt into the body ----
  const arm = {}; const limbs = []
  for (const [S, s] of [['R', 1], ['L', -1]]) {
    const d = V(s, -0.42, 0).normalize(); const t = V(0, -1, 0); t.addScaledVector(d, -t.dot(d)).normalize()
    const shoulder = V(D.shoulder[0] * s, D.shoulder[1], D.shoulder[2]); const elbow = shoulder.clone().addScaledVector(d, U); const wrist = elbow.clone().addScaledVector(d, F)
    const thumb = d.clone().cross(t).multiplyScalar(-s)
    const grip = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(thumb.clone().cross(t.clone().negate()), thumb, t.clone().negate()))
    const at = (a, p, h) => V(0, 0, 0).addScaledVector(d, a * D.hand).addScaledVector(t, p * D.hand).addScaledVector(thumb, h * D.hand)
    const hip = V(D.hip[0] * s, D.hip[1], 0); const knee = hip.clone().add(V(0, -T, 0)); const ankle = knee.clone().add(V(0, -Sh, 0))
    arm[S] = { s, d, t, thumb, grip, at, shoulder, elbow, wrist, hip, knee, ankle, frame: new Matrix4().makeBasis(d, t, d.clone().cross(t)) }
    limbs.push([`arm${S}`, shoulder, 'chest'], [`fore${S}`, elbow, `arm${S}`], [`hand${S}`, wrist, `fore${S}`], [`thigh${S}`, hip, 'hips'], [`shin${S}`, knee, `thigh${S}`])
  }
  const { bones, at } = skeleton([['root', V(0, 0, 0)], ['hips', D.hips, 'root'], ['chest', D.chest, 'hips'], ['neck', D.neck, 'chest'], ['head', D.headAt, 'neck'], ...limbs])

  const scene = new Group(); scene.name = 'Scene'; const all = new Group(); all.name = 'all'; scene.add(all); all.add(bones.root)
  const nodes = { all, ...bones }
  const named = (o, name, parent) => { o.name = name; nodes[name] = o; parent.add(o); return o }

  // ---- clothes ----
  const rimM = mat('NoOutline-rim', C.rim, { glow: 0.55 })
  const cell = big ? 0.039 : 0.041
  const worn = []; const melts = {}
  function garment(name, shapes, groups, lo, hi, m) {
    const made = melt({ shapes, groups, lo, hi, cell }); bend(made, shapes, bones)
    all.add(skinned(made.geometry, m, bones, name))
    shapes.forEach(s => worn.push({ ...s, group: name + s.group })); for (const [g, v] of Object.entries(groups)) melts[name + g] = v
    return made
  }
  const list = () => { const a = []; return Object.assign(a, { add: (group, name, sdf) => a.push({ group, name, sdf }) }) }
  const sleeves = (a) => { for (const S of ['R', 'L']) { const q = arm[S]; a.add(`arm${S}`, `arm${S}`, limb(q.shoulder, q.elbow, big ? 0.082 : 0.095, big ? 0.07 : 0.082)); a.add(`arm${S}`, `fore${S}`, limb(q.elbow, q.wrist.clone().addScaledVector(q.d, -0.02), big ? 0.07 : 0.082, big ? 0.062 : 0.07)) } }
  const arms = { armR: [0.03, big ? 0.07 : 0.02], armL: [0.03, big ? 0.07 : 0.02] }; const reachX = arm.R.wrist.x + 0.12
  let torso
  if (big) {
    const a = list(); const k = 0.76
    a.add('body', 'chest', flat(limb(V(-0.12, 1.07, 0), V(0.12, 1.07, 0), 0.125, 0.125), k)); a.add('body', 'chest', flat(limb(V(0, 1.0, 0), V(0, 0.84, 0), 0.215, 0.165), k))
    a.add('hem', 'hips', cut(flat(limb(V(0, 0.8, 0), V(0, 0.54, 0), 0.165, 0.225), k), (x, y) => y - 0.55 - 0.05 * Math.max(0, 1 - Math.abs(x) * 9)))
    sleeves(a); torso = garment('Jacket', a, { body: [0.1, 0], hem: [0, 0.06], ...arms }, V(-reachX, 0.45, -0.3), V(reachX, 1.3, 0.3), mat('Suit', C.suit))
  } else {
    const a = list()
    a.add('body', 'chest', ellipsoid(V(0, 0.6, 0), V(0.3, 0.22, 0.24))); a.add('body', 'chest', ellipsoid(V(0, 0.46, 0.04), V(0.33, 0.22, 0.31))); a.add('body', 'hips', cut(ellipsoid(V(0, 0.36, 0.02), V(0.33, 0.2, 0.29)), (x, y) => y - 0.25))
    torso = garment('Waistcoat', a, { body: [0.08, 0] }, V(-0.5, 0.1, -0.42), V(0.5, 0.95, 0.46), mat('TypeColor', '#c98a4b'))
    const b = list(); sleeves(b); garment('Sleeves', b, arms, V(-reachX, 0.3, -0.2), V(reachX, 0.9, 0.2), mat('Shirt', C.suit))
  }
  {
    const a = list(); const [top, low] = big ? [0.1, 0.075] : [0.125, 0.1]
    a.add('hip', 'hips', ellipsoid(V(0, D.hips.y - 0.03, 0), big ? V(0.19, 0.12, 0.14) : V(0.3, 0.13, 0.26)))
    for (const S of ['R', 'L']) { const q = arm[S]; a.add(`leg${S}`, `thigh${S}`, limb(q.hip, q.knee, top, (top + low) / 2)); a.add(`leg${S}`, `shin${S}`, cut(limb(q.knee, q.ankle, (top + low) / 2, low), (x, y) => y - q.ankle.y + 0.01)) }
    garment('Trousers', a, { hip: [0, 0], legR: [0.03, 0.03], legL: [0.03, 0.03] }, V(-0.45, 0, -0.4), V(0.45, D.hips.y + 0.16, 0.4), mat('Trousers', C.trousers))
  }
  { // a pale edge around him, or a dark suit would be lost on a dark page; not between the legs
    const made = melt({ shapes: worn, groups: melts, lo: V(-reachX, 0, -0.44), hi: V(reachX, D.shoulder[1] + 0.25, 0.48), cell: 0.05 }); bend(made, worn, bones)
    const g = shell(made.geometry, D.rim); const { position: p, normal: n } = made.geometry.attributes; const low = i => p.getY(i) < D.hip[1] - 0.02 && p.getX(i) * n.getX(i) < 0; const ix = [...g.index.array]; const keep = []
    const under = i => n.getY(i) < -0.45 && p.getY(i) > 0.12 && Math.abs(p.getX(i)) < D.shoulder[0] + 0.08 // the hem
    for (let i = 0; i < ix.length; i += 3) { const t = ix.slice(i, i + 3); if (!t.some(low) && !t.some(under)) keep.push(...t) }
    g.setIndex(keep); all.add(skinned(g, rimM, bones, 'Edge'))
  }
  for (const [S, s] of [['R', 1], ['L', -1]]) {
    const shoe = named(new Group(), `foot${S}`, all); const m = mat('Shoe', C.shoe); const k = big ? 1 : 1.05
    const body = M(ball, m, 0, -0.01, 0.075 * k, null, [0.085 * k, 0.062, 0.165 * k]); const sole = shell(ball, 0.0); { const q = sole.attributes.position; for (let i = 0; i < q.count; i++) q.setXYZ(i, q.getX(i) * (0.085 * k + D.rim), q.getY(i) * (0.062 + D.rim), q.getZ(i) * (0.165 * k + D.rim)) } const rimS = M(sole, rimM); rimS.position.copy(body.position)
    shoe.add(body, rimS, M(ball, rimM, 0.03 * s, 0.03, 0.15 * k, [0.5, 0, 0], [0.018, 0.012, 0.035]))
  }

  // ---- shirt, tie, lapels: patches that lie on the chest ----
  const front = (f, x, y, from = 0.6) => { let z = from; while (z > -0.1 && f(x, y, z) > 0) z -= 0.003; return z }
  /** `rows`: [y, left, right]; a closed, thin cushion on the surface. */
  function patch(rows, off, m, { field = torso.field, base = D.chest, thick = 0.02, n = 6, parent = bones.chest, pivot } = {}) {
    const p = []; const ix = []; const w = n + 1; const o = pivot ?? base
    for (const side of [0, 1]) for (const [y, a, b] of rows) for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; const edge = i === 0 || i === n; p.push(x - o.x, y - o.y, front(field, x, y) + (side ? off - thick : edge ? off - thick * 0.4 : off) - o.z) }
    const back = rows.length * w
    for (let j = 1; j < rows.length; j++) for (let i = 1; i <= n; i++) { const [q, r, s, t] = [(j - 1) * w + i - 1, (j - 1) * w + i, j * w + i - 1, j * w + i]; ix.push(q, s, r, r, s, t, back + q, back + r, back + s, back + r, back + t, back + s) }
    const edge = []; for (let i = 0; i <= n; i++) edge.push(i); for (let j = 1; j < rows.length; j++) edge.push(j * w + n); for (let i = n - 1; i >= 0; i--) edge.push((rows.length - 1) * w + i); for (let j = rows.length - 2; j > 0; j--) edge.push(j * w)
    edge.forEach((e, i) => { const f = edge[(i + 1) % edge.length]; ix.push(e, f, back + f, e, back + f, back + e) })
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix)
    const mesh = M(soft(g), m); parent.add(mesh); return mesh
  }
  const rows = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)))
  const statusM = mat('StatusColor', '#facc15', { double: true }); const whiteM = mat('Shirt', '#fbfcff'); const gold = mat('Gold', '#f2c14b')
  const ink = mat('NoOutline-ink', '#1a161d'); const shine = mat('NoOutline-shine', '#ffffff', { glow: 0.4 })
  const tie = named(new Group(), 'tie', bones.chest)
  if (big) {
    patch(rows(6, (t) => { const y = 1.2 - 0.3 * t; return [y, -0.115 * (1 - t) - 0.002, 0.115 * (1 - t) + 0.002] }), 0.012, whiteM)
    for (const s of [1, -1]) patch(rows(8, (t) => { const y = 1.205 - 0.35 * t; const inner = 0.1 * (1 - t / 0.88); const wide = t < 0.42 ? 0.045 + 0.075 * t : (0.055 + 0.03) * (1 - (t - 0.42) / 0.62); const [a, b] = [s * Math.max(inner, -0.005), s * (Math.max(inner, -0.005) + Math.max(0.012, wide))]; return [y, Math.min(a, b), Math.max(a, b)] }), 0.026, mat('Lapel', C.lapel), { n: 3 })
    const pivot = V(0, 1.17, front(torso.field, 0, 1.17)); tie.position.copy(pivot).sub(D.chest)
    patch([[1.185, -0.04, 0.04], [1.135, -0.026, 0.026]], 0.055, statusM, { parent: bones.chest, thick: 0.04, n: 3 })
    patch(rows(6, t => [1.14 - 0.31 * t, -0.028 - 0.026 * t, 0.028 + 0.026 * t]).concat([[0.795, -0.006, 0.006]]), 0.05, statusM, { parent: tie, pivot, thick: 0.022, n: 3 })
    patch([[1.03, 0.115, 0.14], [1.005, 0.1, 0.175], [0.975, 0.1, 0.175]], 0.03, statusM, { n: 3 })
    for (const y of [0.8, 0.74]) bones.chest.add(M(disc, gold, 0, y - D.chest.y, front(torso.field, 0, y) + 0.008, null, [0.014, 0.014, 0.008]))
  } else {
    patch(rows(6, (t) => { const y = 0.8 - 0.22 * t; return [y, -0.13 * (1 - t) - 0.002, 0.13 * (1 - t) + 0.002] }), 0.014, whiteM)
    const y0 = 0.725; tie.position.set(0, y0 - D.chest.y, front(torso.field, 0, y0) + 0.05)
    for (const s of [1, -1]) tie.add(M(shape(poly([[0, 0.02], [s * 0.13, 0.075], [s * 0.13, -0.075], [0, -0.02]]), 0.03, 0.012), statusM))
    tie.add(M(ball, statusM, 0, 0, 0.015, null, [0.034, 0.036, 0.03]))
    for (const y of [0.53, 0.43, 0.34]) bones.chest.add(M(disc, mat('NoOutline-gold', '#f2c14b'), 0, y - D.chest.y, front(torso.field, 0, y) + 0.012, null, [0.026, 0.026, 0.012]))
    const chain = [[0.02, 0.43], [0.09, 0.375], [0.17, 0.37], [0.22, 0.41]].map(([x, y]) => [x, y - D.chest.y, front(torso.field, x, y) + 0.015]); bones.chest.add(M(tube(chain, 0.011), mat('NoOutline-gold', '#f2c14b')))
  }

  // ---- hands: one mesh per gesture ----
  const skinM = mat('Skin', C.skin)
  for (const S of ['R', 'L']) {
    const { at: P, frame, s, d } = arm[S]; const r = D.hand; const hand = bones[`hand${S}`]
    const palm = (c, [a, p, h]) => { const o = M(small, skinM); o.position.copy(c); o.quaternion.setFromRotationMatrix(frame); o.scale.set(a * r, p * r, h * r); return o }
    const curled = () => [palm(P(0.075, 0.03, 0), [0.075, 0.062, 0.078]), ...[-0.052, 0, 0.052].map(i => cap(skinM, P(0.12, 0.0, i), P(0.105, 0.085, i), 0.031 * r))]
    const closed = () => cap(skinM, P(0.06, 0.06, 0.075), P(0.125, 0.1, 0.05), 0.029 * r)
    const forms = {
      open: [palm(P(0.07, 0, 0), [0.075, 0.042, 0.075]), ...[-1, 0, 1].map(i => cap(skinM, P(0.1, 0, i * 0.046), P(0.2 - Math.abs(i) * 0.018, 0.01, i * 0.062), 0.03 * r)), cap(skinM, P(0.03, 0.005, 0.05), P(0.1, 0.02, 0.12), 0.029 * r)],
      fist: [...curled(), closed()],
      point: [...curled().slice(0, 3), cap(skinM, P(0.11, 0, 0.055), P(0.25, 0, 0.06), 0.033 * r), closed()],
      up: [...curled(), cap(skinM, P(0.05, 0.02, 0.06), P(0.04, 0.015, 0.2), 0.036 * r)]
    }
    for (const [k, items] of Object.entries(forms)) named(G(...items), `${k}${S}`, hand)
    const cuff = M(cyl(big ? 0.068 : 0.078, big ? 0.068 : 0.078, 0.04), whiteM); cuff.quaternion.setFromUnitVectors(V(0, 1, 0), d); cuff.position.copy(d).multiplyScalar(-0.012); hand.add(cuff)
    if (S === 'L') { // the watch
      const w = named(new Group(), 'watch', hand); w.quaternion.setFromRotationMatrix(frame); w.position.copy(P(-0.05, 0, 0)); const k = big ? 1 : 1.12; w.scale.setScalar(k)
      w.add(M(ring(0.074, 0.02), mat('Strap', '#4b3a35'), 0, 0, 0, [0, Math.PI / 2, 0]), M(cyl(0.062, 0.062, 0.03, 16), gold, 0, -0.088, 0), M(cyl(0.047, 0.047, 0.012, 14), statusM, 0, -0.107, 0))
      const glow = named(new Group(), 'watchGlow', w); glow.position.set(0, -0.12, 0); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; glow.add(M(stroke(0.014, 0.07), mat('NoOutline-alarm', '#ff3b30', { glow: 0.5 }), Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14, [Math.PI / 2, 0, a + Math.PI / 2, 'YXZ'])) }
      glow.children.forEach((c, i) => { const a = i * Math.PI / 4; c.quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.cos(a), 0, Math.sin(a))) })
    }
  }

  // ---- head ----
  const H = []; const h = (group, name, sdf) => H.push({ group, name, sdf })
  if (big) {
    h('head', '', ellipsoid(V(0, 0.42, -0.01), V(0.285, 0.29, 0.285))); h('head', '', ellipsoid(V(0, 0.22, 0.045), V(0.215, 0.2, 0.215))); h('head', '', ellipsoid(V(0, 0.055, 0.12), V(0.105, 0.075, 0.09)))
    h('neck', '', limb(V(0, -0.1, -0.02), V(0, 0.12, -0.02), 0.088, 0.1)); for (const s of [1, -1]) h('ear', '', ellipsoid(V(s * 0.285, 0.325, -0.02), V(0.05, 0.085, 0.055)))
  } else {
    h('head', '', ellipsoid(V(0, 0.33, -0.01), V(0.3, 0.27, 0.28))); h('head', '', ellipsoid(V(0, 0.14, 0.03), V(0.3, 0.2, 0.26)))
    h('neck', '', limb(V(0, -0.12, -0.02), V(0, 0.02, -0.02), 0.15, 0.16)); for (const s of [1, -1]) h('ear', '', ellipsoid(V(s * 0.31, 0.24, -0.02), V(0.055, 0.085, 0.06)))
  }
  const skull = melt({ shapes: H, groups: { head: [0.12, 0], neck: [0, 0.03], ear: [0, 0.03] }, lo: V(-0.42, -0.24, -0.4), hi: V(0.42, 0.8, 0.42), cell: big ? 0.043 : 0.046 })
  const head = named(new Group(), 'face', bones.head); const F1 = (x, y) => front(skull.field, x, y)
  head.add(M(skull.geometry, skinM))
  const eyeAt = big ? [0.122, 0.36] : [0.125, 0.27]
  const soot = named(new Group(), 'soot', head) // smudges of ash here and there
  for (const [x, y, w, l, r] of big ? [[-0.15, 0.2, 0.05, 0.028, 0.5], [-0.11, 0.165, 0.035, 0.018, 0.2], [0.16, 0.225, 0.045, 0.022, -0.6], [0.05, 0.53, 0.07, 0.028, 0.15], [-0.1, 0.52, 0.03, 0.018, -0.4], [0.05, 0.05, 0.035, 0.016, 0.1]] : [[-0.21, 0.13, 0.05, 0.03, 0.5], [0.22, 0.14, 0.055, 0.026, -0.5], [0.06, 0.4, 0.07, 0.024, 0.1], [-0.12, 0.39, 0.035, 0.018, -0.3], [0.05, 0.0, 0.04, 0.02, 0.1]]) {
    const z = F1(x, y); const n = skull.slope(x, y, z); const o = M(small, mat('NoOutline-ash', '#77717a'), x, y, z, null, [w, l, 0.012]); o.quaternion.setFromUnitVectors(V(0, 0, 1), n).multiply(new Quaternion().setFromAxisAngle(V(0, 0, 1), r)); soot.add(o)
  }
  /** The pale edge around the head: a rounder shape than the head itself, or it would show in every fold. */
  const edge = (parent, more = []) => {
    const round = big ? [ellipsoid(V(0, 0.435, -0.03), V(0.315, 0.32, 0.32)), ellipsoid(V(0, 0.22, 0.045), V(0.22, 0.2, 0.215)), ellipsoid(V(0, 0.055, 0.1), V(0.11, 0.08, 0.09))] : [ellipsoid(V(0, 0.33, -0.01), V(0.33, 0.28, 0.28)), ellipsoid(V(0, 0.16, 0.02), V(0.325, 0.22, 0.26))]
    const o = melt({ shapes: [...round, ...more].map(sdf => ({ group: 'a', sdf })), groups: { a: [0.1, 0] }, lo: V(-0.46, -0.24, -0.46), hi: V(0.46, 0.96, 0.46), cell: 0.065 }); parent.add(M(shell(o.geometry, D.rim), rimM))
  }
  // hair
  const hairM = mat('Hair', C.hair); const hair = named(new Group(), 'hair', head)
  const solid = (shapes, groups, lo, hi, m, c = 0.046) => { const o = melt({ shapes, groups, lo, hi, cell: c }); return { mesh: M(o.geometry, m), field: o.field, shapes } }
  if (big) {
    const side = (x, y, z) => (y - 0.5) * 0.8 - (z - 0.15 + 0.12 * x) * 0.66
    const mop = solid([{ group: 'a', sdf: cut(ellipsoid(V(0, 0.435, -0.035), V(0.318, 0.325, 0.32)), side) }, { group: 'b', sdf: limb(V(-0.15, 0.66, 0.14), V(0.13, 0.735, 0.13), 0.065, 0.1) }, { group: 'b', sdf: limb(V(0.13, 0.735, 0.13), V(0.15, 0.7, -0.12), 0.1, 0.09) }, ...[1, -1].map(s => ({ group: 'a', sdf: limb(V(s * 0.29, 0.4, 0.03), V(s * 0.268, 0.29, 0.05), 0.035, 0.022) }))], { a: [0.02, 0], b: [0.04, 0.06] }, V(-0.42, 0.1, -0.44), V(0.42, 0.95, 0.42), hairM)
    hair.add(mop.mesh); const f = mop.field
    edge(hair, mop.shapes.filter(q => q.group === 'b').map(q => q.sdf))
    const onHair = (x, y) => [x, y, front(f, x, y) + 0.004]
    for (const line of [[[-0.12, 0.685], [-0.03, 0.735], [0.08, 0.785]], [[-0.02, 0.665], [0.06, 0.7], [0.14, 0.735]]]) hair.add(M(tube(line.map(([x, y]) => onHair(x, y)), 0.012), mat('NoOutline-hairshine', '#93a7d6')))
  } else {
    for (const s of [1, -1]) hair.add(M(ball, hairM, s * 0.29, 0.31, -0.06, null, [0.055, 0.1, 0.12]), M(ball, hairM, s * 0.285, 0.21, 0.05, null, [0.035, 0.075, 0.045]))
  }
  if (!big) edge(head)
  const spikes = named(new Group(), 'spikes', head)
  for (const [x, z, l] of [[-0.75, 0.05, 0.2], [-0.42, 0.2, 0.26], [-0.1, 0.05, 0.3], [0.22, 0.2, 0.26], [0.55, 0.05, 0.24], [0.85, 0, 0.18], [0, -0.45, 0.24], [0.5, -0.5, 0.2], [-0.5, -0.5, 0.2]]) { const d = V(Math.sin(x), Math.cos(x), z).normalize(); const o = M(cone(0.1, l, 7), mat('Burnt', '#2a2126')); o.quaternion.setFromUnitVectors(V(0, 1, 0), d); o.position.set(0, big ? 0.43 : 0.33, -0.03).addScaledVector(d, 0.27 + l / 2 - 0.03); spikes.add(o) }
  if (big) edge(spikes)
  if (big) spikes.add(M(ball, mat('Burnt', '#2a2126'), 0, 0.5, -0.05, null, [0.295, 0.25, 0.285]))
  // eyes, brows
  for (const [S, s] of [['R', 1], ['L', -1]]) {
    const [x, y] = [s * eyeAt[0], eyeAt[1]]; const z = F1(x, y)
    const eye = named(new Group(), `eye${S}`, head); eye.position.set(x, y, z - 0.012); eye.rotation.y = s * 0.2
    eye.add(M(disc, mat('NoOutline-white', '#ffffff'), 0, 0, 0, null, [0.078, 0.07, 0.04]), M(ring(0.077, 0.011, 24), ink, 0, 0, 0.006, null, [1, 0.9, 1]))
    const look = named(new Group(), `look${S}`, eye); look.add(M(disc, mat('NoOutline-iris', '#5b3a22'), 0, 0, 0.034, null, [0.036, 0.038, 0.014]), M(disc, ink, 0, 0, 0.041, null, [0.021, 0.022, 0.012]), M(small, shine, -0.012, 0.013, 0.05, null, [0.009, 0.009, 0.006]))
    const lid = named(new Group(), `lid${S}`, eye); lid.add(M(new SphereGeometry(1, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2), mat('NoOutline-lid', new Color(C.skin).multiplyScalar(0.86).getHexString().replace(/^/, '#'), { double: true }), 0, 0, 0, null, [0.083, 0.078, 0.052]), M(ring(0.082, 0.009, 20), ink, 0, 0, 0, [Math.PI / 2, 0, 0], [1, 0.64, 1]))
    const shut = named(new Group(), `shut${S}`, head); shut.position.set(x, y, z + 0.012); shut.rotation.y = s * 0.2; shut.add(M(ring(0.07, 0.014, 16, Math.PI * 0.8), ink, 0, -0.045, 0, [0, 0, Math.PI * 0.1]))
    const brow = named(new Group(), `brow${S}`, head); const by = y + (big ? 0.125 : 0.112); brow.position.set(x * 1.03, by, F1(x, by) + 0.012); brow.rotation.y = s * 0.3
    brow.add(M(tube([[-s * 0.075, -0.012, 0.004], [s * 0.01, 0.02, 0.008], [s * 0.085, -0.008, -0.012]], big ? 0.02 : 0.026, 10), big ? mat('NoOutline-brow', C.hair) : hairM))
  }
  // sunglasses: the agent's are square, the technician's round
  const lens = big
    ? shape((s) => { s.moveTo(-0.102, 0.07); s.lineTo(0.108, 0.078); s.quadraticCurveTo(0.122, 0.0, 0.085, -0.07); s.quadraticCurveTo(0.0, -0.105, -0.07, -0.062); s.quadraticCurveTo(-0.105, -0.01, -0.102, 0.07) }, 0.02, 0.012)
    : cyl(0.098, 0.098, 0.03, 26).rotateX(Math.PI / 2)
  function glasses() {
    const o = new Group(); const m = mat('Shades', '#17161c'); const z = F1(eyeAt[0], eyeAt[1]) + 0.05
    for (const s of [1, -1]) {
      const g = place(new Group(), [s * eyeAt[0], 0, z], [0, s * 0.16, 0]); const l = lens.clone(); if (s < 0) { l.scale(-1, 1, 1); const ix = l.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; l.computeVertexNormals() }
      g.add(M(l, m)); if (!big) g.add(M(ring(0.1, 0.015, 26), gold, 0, 0, 0.008))
      for (const [x, w] of [[-0.035, 0.02], [0.004, 0.009]]) g.add(M(shape(poly([[x - w, -0.035], [x + w, -0.035], [x + w + 0.035, 0.045], [x - w + 0.035, 0.045]]), 0.002, 0), mat('NoOutline-glint', '#a9c4f5', { glow: 0.3 }), 0, 0, big ? 0.026 : 0.021))
      const end = [s * (big ? 0.225 : 0.22), 0.02, z - 0.045]; const ear = [s * (big ? 0.3 : 0.315), 0.02, 0.0]
      o.add(g, M(tube([end, [(end[0] + ear[0]) / 2 + s * 0.02, 0.02, z * 0.55], ear], 0.016, 6), m))
    }
    o.add(M(tube([[-0.035, 0.03, z], [0, 0.042, z + 0.008], [0.035, 0.03, z]], 0.016, 6), m)); return o
  }
  const shades = named(glasses(), 'shades', head); shades.position.set(0, eyeAt[1], 0)
  const ting = named(new Group(), 'ting', head); ting.position.set(eyeAt[0] + 0.09, eyeAt[1] + 0.075, 0.42); ting.add(M(shape(star(4, 0.17, 0.035), 0.01, 0.004), shine))
  // nose, mouth, moustache
  if (big) {
    head.add(M(shape((s) => { s.moveTo(-0.018, 0.1); s.lineTo(0.02, 0.1); s.lineTo(0.05, -0.01); s.quadraticCurveTo(0.04, -0.035, 0, -0.035); s.quadraticCurveTo(-0.045, -0.035, -0.042, -0.005); s.closePath() }, 0.045, 0.012), skinM, 0, 0.255, F1(0, 0.255) + 0.02, [-0.18, 0, 0]))
  } else {
    head.add(M(ball, mat('Nose', '#ee9179'), 0, 0.185, F1(0, 0.185) + 0.035, null, [0.07, 0.062, 0.062]))
    const tache = named(new Group(), 'tache', head); tache.position.set(0, 0.115, F1(0, 0.115) + 0.02)
    for (const s of [1, -1]) tache.add(M(ball, hairM, s * 0.075, -0.005, 0.005, [0, s * 0.35, -s * 0.22], [0.105, 0.052, 0.045]), M(ball, hairM, s * 0.175, 0.012, -0.045, [0, s * 0.7, s * 0.6], [0.06, 0.03, 0.03]))
  }
  const my = big ? 0.135 : 0.05; const onFace = (x, y) => [x, y, F1(x, y) + 0.006]
  const mouth = (name, ...items) => named(G(...items), `mouth-${name}`, head); const lip = 0.0125
  mouth('smirk', M(tube([[-0.075, my - 0.008], [-0.02, my - 0.018], [0.045, my - 0.006], [0.095, my + 0.035]].map(a => onFace(...a)), lip), ink), M(tube([[0.09, my + 0.015], [0.108, my + 0.036], [0.106, my + 0.055]].map(a => onFace(...a)), lip * 0.8, 6), ink))
  mouth('flat', M(tube([[-0.06, my], [0, my], [0.06, my + 0.004]].map(a => onFace(...a)), lip), ink))
  mouth('o', M(disc, ink, ...onFace(0.01, my), null, [0.04, 0.045, 0.02]), M(disc, mat('NoOutline-mouth', '#8c1330'), 0.01, my - 0.006, F1(0.01, my) + 0.02, null, [0.024, 0.026, 0.01]))
  mouth('grin', M(shape((s) => { s.moveTo(-0.07, 0.012); s.quadraticCurveTo(0.03, 0.0, 0.105, 0.05); s.quadraticCurveTo(0.08, -0.05, 0.01, -0.05); s.quadraticCurveTo(-0.05, -0.045, -0.07, 0.012) }, 0.012, 0.008), ink, 0, my, F1(0.02, my) + 0.006, [0.1, 0, 0]), M(shape((s) => { s.moveTo(-0.055, 0.006); s.quadraticCurveTo(0.03, -0.004, 0.092, 0.036); s.quadraticCurveTo(0.07, -0.022, 0.01, -0.024); s.closePath() }, 0.004, 0), shine, 0, my, F1(0.02, my) + 0.024, [0.1, 0, 0]))
  // cigar: along +Y, the end for the mouth at 0
  const smokeM = mat('Smoke', '#dfe6f2')
  const cigar = () => { const o = new Group(); o.add(M(cyl(0.032, 0.036, 0.24, 10), mat('Cigar', '#94572f'), 0, 0.12, 0), M(cyl(0.039, 0.039, 0.035, 10), gold, 0, 0.075, 0), M(cyl(0.036, 0.034, 0.04, 10), mat('Ash', '#c4c6cf'), 0, 0.255, 0)); return o }
  const mouthCigar = named(cigar(), 'cigar', head); mouthCigar.position.set(-0.07, my - 0.012, F1(-0.07, my) - 0.02); mouthCigar.quaternion.setFromUnitVectors(V(0, 1, 0), V(-0.9, -0.03, 0.43).normalize())
  const emberM = mat('Ember', '#ff6a1f', { glow: 0.7 })
  const ember = named(new Group(), 'ember', mouthCigar); ember.position.y = 0.285; ember.add(M(ball, emberM, 0, 0, 0, null, [0.034, 0.024, 0.034]))

  // hats
  const hat = named(new Group(), 'hat', head)
  const crown = big
    ? lathe([[0, 0.27], [0.13, 0.285], [0.205, 0.26], [0.23, 0.16], [0.26, 0.0], [0.3, -0.005], [0.42, 0.01], [0.445, 0.0], [0.42, -0.02], [0.29, -0.04], [0, -0.04]], 22)
    : lathe([[0, 0.27], [0.12, 0.262], [0.2, 0.228], [0.255, 0.16], [0.28, 0.07], [0.285, 0.005], [0.33, -0.01], [0.4, 0.02], [0.43, 0.018], [0.42, -0.012], [0.35, -0.045], [0.27, -0.045], [0, -0.045]], 22)
  const hatEdge = shell(crown, D.rim); { // the upper side of the brim would hide the band
    const { position: p, normal: n } = crown.attributes; const top = i => n.getY(i) > 0.25 && p.getY(i) < 0.1; const ix = [...hatEdge.index.array]; const keep = []; for (let i = 0; i < ix.length; i += 3) { const t = ix.slice(i, i + 3); if (!t.some(top) && (big || !t.some(i => Math.hypot(p.getX(i), p.getZ(i)) > 0.31))) keep.push(...t) } hatEdge.setIndex(keep)
  }
  hat.position.set(0, big ? 0.62 : 0.46, -0.02); hat.add(M(crown, mat('Hat', big ? '#465177' : '#484a60')), M(hatEdge, rimM), big ? M(lathe([[0.235, 0.1], [0.262, 0.1], [0.285, 0.01], [0.25, 0.01]], 22), statusM) : M(lathe([[0.25, 0.135], [0.292, 0.135], [0.318, 0.015], [0.27, 0.015]], 22), statusM))

  // ---- gadgets ----
  const prop = (name, ...items) => { const o = named(G(...items), name, all); o.userData.thing = true; return o }
  const steel = mat('Steel', '#a3adbf'); const dark = mat('Dark', '#454e66'); const leather = mat('Leather', '#8b5436'); const paper = mat('Paper', '#fffdf5'); const red = mat('Red', '#ff3b30', { glow: 0.2 }); const redFlat = mat('NoOutline-red', '#ff3126', { glow: 0.3 })
  const holo = mat('NoOutline-holo', '#22c4ee', { opacity: 0.34, glow: 0.3, double: true }); const holoL = mat('NoOutline-hololine', '#12a8dc', { glow: 0.45 }); const screen = mat('NoOutline-screen', '#7ee8ff', { glow: 0.45 }); const spark = mat('NoOutline-spark', '#ffd43b', { glow: 0.5 })
  const cigarH = prop('cigarH', cigar()); const emberH = named(new Group(), 'emberH', cigarH); emberH.position.y = 0.285; emberH.add(M(ball, emberM, 0, 0, 0, null, [0.034, 0.024, 0.034]))
  for (let i = 0; i < 3; i++) prop(`ring${i}`, M(new TorusGeometry(0.1, 0.03, 7, 18), smokeM))
  for (let i = 0; i < 4; i++) prop(`puff${i}`, M(small, smokeM), M(small, smokeM, 0.75, -0.2, 0, null, 0.7), M(small, smokeM, -0.7, -0.25, 0, null, 0.62))
  for (let i = 0; i < 3; i++) prop(`wisp${i}`, M(tube([[0.1, -1.3, 0], [0.55, -0.6, 0], [-0.45, 0.1, 0], [0.4, 0.8, 0], [0, 1.4, 0]], 0.36, 20), mat('NoOutline-smoke', '#a9b4ca', { glow: 0.12 })))
  // the briefcase on its folding stand; a computer inside
  const kit = prop('kit', M(box(0.6, 0.1, 0.4, 0.03), leather, 0, 0.72, 0), M(box(0.52, 0.02, 0.32, 0.008), dark, 0, 0.775, 0), ...[0, 1, 2].flatMap(r => [0, 1, 2, 3, 4].map(c => M(chip(0.06, 0.015, 0.06), mat('NoOutline-key', '#cfd8ea'), -0.16 + c * 0.08, 0.79, -0.09 + r * 0.08))), ...[[-0.2, 0.14], [0.2, 0.14], [0, -0.16]].map(([x, z]) => cap(steel, V(x * 0.4, 0.67, z * 0.4), V(x * 1.3, 0.02, z * 1.3), 0.02)))
  const lid = named(new Group(), 'kitLid', kit); lid.position.set(0, 0.77, 0.19); lid.rotation.x = 0.35; lid.add(M(box(0.6, 0.38, 0.05, 0.025), leather, 0, 0.19, 0), M(chip(0.5, 0.29, 0.012), screen, 0, 0.19, -0.03), M(disc, statusM, 0, 0.19, 0.026, null, [0.085, 0.085, 0.014]), ...[1, -1].map(s => M(box(0.05, 0.07, 0.02, 0.008), gold, s * 0.19, 0.33, 0.028)))
  for (let i = 0; i < 3; i++) prop(`code${i}`, M(chip(0.13 - i * 0.03, 0.035, 0.012), holoL), M(chip(0.05, 0.035, 0.012), mat('NoOutline-code2', '#ff9f1c', { glow: 0.4 }), 0.12, 0, 0))
  prop('briefcase', M(box(0.56, 0.42, 0.18, 0.04), leather), M(box(0.57, 0.02, 0.185, 0.008), mat('NoOutline-seam', '#5e3622'), 0, 0.06, 0), M(disc, statusM, 0, -0.06, 0.09, null, [0.07, 0.07, 0.014]), ...[1, -1].map(s => M(box(0.06, 0.08, 0.02, 0.008), gold, s * 0.17, 0.06, 0.095)), M(ring(0.075, 0.018, 12, Math.PI), dark, 0, 0.21, 0))
  prop('cup', M(lathe([[0, -0.07], [0.05, -0.07], [0.075, -0.03], [0.085, 0.07], [0.07, 0.07], [0.062, 0.045], [0, 0.045]], 18), whiteM), M(ring(0.04, 0.014, 14), whiteM, 0.1, 0.005, 0), M(cyl(0.064, 0.064, 0.012, 16), mat('NoOutline-coffee', '#5a3219'), 0, 0.05, 0))
  prop('saucer', M(lathe([[0, -0.012], [0.09, -0.012], [0.15, 0.015], [0.14, 0.024], [0.08, 0.0], [0, 0.0]], 22), whiteM))
  // umbrella, folded: the grip at 0, the point down at -0.86
  prop('umbrella', M(cyl(0.018, 0.018, 0.24, 8), gold, 0, -0.12, 0), M(tube([[0, -0.02, 0], [0, 0.07, 0], [0.035, 0.12, 0], [0.09, 0.115, 0], [0.11, 0.06, 0]], 0.026, 14), leather), M(lathe([[0, 0], [0.045, -0.02], [0.078, -0.1], [0.06, -0.3], [0.02, -0.56], [0, -0.57]], 12), mat('Canopy', '#5b6ba3'), 0, -0.2, 0), M(cyl(0.05, 0.05, 0.035, 12), statusM, 0, -0.52, 0, null, [1.05, 1, 1.05]), M(cyl(0.014, 0.01, 0.13, 8), gold, 0, -0.8, 0))
  const plan = prop('plan'); const sheet = named(new Group(), 'sheet', plan); const lineM = mat('NoOutline-lines', '#eaf4ff')
  sheet.add(M(box(0.84, 0.6, 0.02, 0.008), mat('Blueprint', '#2f6fe4'), 0, -0.3, 0), ...[[-0.2, -0.3, 0.3, 0.012], [-0.2, -0.46, 0.3, 0.012], [0.21, -0.17, 0.26, 0.012]].map(([x, y, w, a]) => M(chip(w, a, 0.01), lineM, x, y, 0.014)), ...[[-0.35, -0.38], [-0.05, -0.38]].map(([x, y]) => M(chip(0.012, 0.17, 0.01), lineM, x, y, 0.014)), M(ring(0.09, 0.009, 22), lineM, 0.2, -0.36, 0.014), M(ring(0.04, 0.008, 16), lineM, 0.2, -0.36, 0.014), M(ring(0.05, 0.009, 16), lineM, -0.25, -0.15, 0.014))
  prop('cross', ...[0.8, -0.8].map(a => M(stroke(0.02, 0.12), redFlat, 0, 0, 0, [0, 0, a])))
  // holograms
  prop('globe', M(new SphereGeometry(0.25, 14, 8), holo), M(ring(0.255, 0.009, 22), holoL, 0, 0, 0, [Math.PI / 2, 0, 0]), ...[0, 1, 2].map(i => M(ring(0.255, 0.009, 22), holoL, 0, 0, 0, [0, i * Math.PI / 3, 0])), ...[0.14, -0.14].map(y => M(ring(0.21, 0.007, 20), holoL, 0, y, 0, [Math.PI / 2, 0, 0])), M(ball, redFlat, 0.12, 0.1, 0.2, null, 0.035))
  prop('ray', M(new ConeGeometry(0.22, 0.4, 16, 1, true).rotateX(Math.PI).translate(0, 0.2, 0), holo))
  prop('keys', M(chip(0.74, 0.34, 0.006), mat('NoOutline-pane', '#22c4ee', { opacity: 0.24, glow: 0.2 })), M(chip(0.76, 0.014, 0.014), holoL, 0, 0.17, 0), M(chip(0.76, 0.014, 0.014), holoL, 0, -0.17, 0), ...[0, 1, 2].flatMap(r => [0, 1, 2, 3, 4, 5].map(c => M(chip(0.08, 0.065, 0.014), holoL, -0.275 + c * 0.11, 0.1 - r * 0.1, 0.004))))
  prop('lit0', M(box(0.095, 0.08, 0.02, 0.008), mat('NoOutline-lit', '#ffb020', { glow: 0.5 })))
  const hill = [[-0.18, 0.05, 0.13, 0.2], [0.0, -0.1, 0.1, 0.13], [0.2, 0.06, 0.15, 0.26], [0.05, 0.14, 0.09, 0.12]]
  prop('map', M(cyl(0.44, 0.44, 0.02, 30), holo), M(ring(0.45, 0.014, 34), holoL, 0, 0, 0, [Math.PI / 2, 0, 0]), M(ring(0.28, 0.007, 28), holoL, 0, 0.014, 0, [Math.PI / 2, 0, 0]), ...hill.flatMap(([x, z, r, a]) => [M(cone(r, a, 7), holoL, x, a / 2, z), M(cone(r * 0.42, a * 0.42, 7), lineM, x, a * 0.8 + 0.002, z)]))
  prop('pin', M(ball, red, 0, 0.17, 0, null, 0.065), M(cone(0.045, 0.14, 8), red, 0, 0.07, 0, [Math.PI, 0, 0]), M(small, shine, -0.02, 0.19, 0.055, null, 0.018))
  // laser pen: the beam comes out of the low end
  prop('laser', M(cyl(0.026, 0.026, 0.24, 10), steel, 0, 0.0, 0), M(cyl(0.032, 0.032, 0.03, 10), statusM, 0, 0.07, 0), M(cone(0.026, 0.06, 10), gold, 0, -0.15, 0, [Math.PI, 0, 0]))
  prop('beam', M(new CylinderGeometry(0.014, 0.014, 1, 8).translate(0, -0.5, 0), mat('NoOutline-beamcore', '#ff2b2b', { glow: 0.8 })), M(new CylinderGeometry(0.034, 0.034, 1, 8, 1, true).translate(0, -0.5, 0), mat('NoOutline-beam', '#ff5a4d', { opacity: 0.4, glow: 0.5 })))
  prop('bench', M(box(0.6, 0.07, 0.38, 0.02), steel, 0, 0.62, 0), M(box(0.16, 0.5, 0.16, 0.03), dark, 0, 0.33, 0), M(box(0.4, 0.09, 0.3, 0.03), dark, 0, 0.05, 0))
  prop('seam', M(chip(1, 0.016, 0.034), mat('NoOutline-hot', '#ff8a1f', { glow: 0.7 })))
  prop('sparks', ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = 0.05 + i * 0.435; return M(stroke(0.017, 0.1), spark, Math.cos(a) * (0.2 + 0.06 * (i % 2)), Math.sin(a) * (0.2 + 0.06 * (i % 2)), 0, [0, 0, a - Math.PI / 2]) }), M(shape(star(6, 0.09, 0.045), 0.02, 0.005), shine))
  prop('hammer', M(new CapsuleGeometry(0.032, 0.42, 4, 8), leather, 0, 0.12, 0), M(box(0.34, 0.17, 0.17, 0.03), steel, 0, 0.4, 0))
  prop('spanner', M(box(0.06, 0.36, 0.035, 0.012), steel), ...[1, -1].map(s => M(shape((q) => { const a0 = 0.6; for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + a0 + i / 12 * (Math.PI * 2 - a0 * 2); q[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 0.09, Math.sin(a) * 0.09) } q.lineTo(0.03, 0.0); q.lineTo(-0.03, 0.0); q.closePath() }, 0.03, 0.008), steel, 0, s * 0.22, 0, [0, 0, s > 0 ? 0.25 : Math.PI + 0.25])))
  // scanner: comes out of the glasses, so it is fixed to the head
  const beam = named(new Group(), 'scan', head); beam.position.set(0, eyeAt[1], big ? 0.34 : 0.33); const far = big ? 0.78 : 0.7
  beam.add(M(new ConeGeometry(0.36, far, 22, 1, true).rotateX(-Math.PI / 2).translate(0, 0, far / 2), mat('NoOutline-scan', '#1fd0ff', { opacity: 0.38, glow: 0.5, double: true })))
  const bar = named(new Group(), 'scanBar', beam); bar.position.z = far; bar.add(M(ring(0.355, 0.018, 28), holoL), M(box(0.7, 0.024, 0.02, 0.008), redFlat)); beam.add(M(box(big ? 0.4 : 0.38, 0.035, 0.03, 0.012), redFlat, 0, 0, 0.055))
  const loupe = prop('glass', M(new CapsuleGeometry(0.03, 0.2, 4, 8), leather, 0, -0.02, 0), M(ring(0.19, 0.032, 30), gold, 0, 0.3, 0), M(cyl(0.178, 0.178, 0.012, 26).rotateX(Math.PI / 2), mat('NoOutline-lens', '#eaf6ff'), 0, 0.3, 0.0))
  const bigEye = named(new Group(), 'bigEye', loupe); bigEye.position.set(0, 0.3, 0.01); bigEye.add(M(disc, mat('NoOutline-iris', '#5b3a22'), 0, 0, 0.005, null, [0.085, 0.09, 0.014]), M(disc, ink, 0, 0, 0.012, null, [0.05, 0.054, 0.014]), M(small, shine, -0.03, 0.035, 0.024, null, [0.022, 0.022, 0.008]))
  loupe.add(M(cyl(0.18, 0.18, 0.014, 26).rotateX(Math.PI / 2).translate(0, 0, 0), mat('NoOutline-lid', new Color(C.skin).multiplyScalar(0.86).getHexString().replace(/^/, '#'), { double: true }), 0, 0.395, 0.03, null, [0.84, 0.44, 1]))
  { const o = glasses(); const c = new Group(); o.position.z = -(F1(eyeAt[0], eyeAt[1]) + 0.05); c.add(o); prop('shadesH', c) }
  // things that call
  const mark = (k = 1) => [M(lathe([[0, 0.17], [0.05, 0.165], [0.062, 0.14], [0.032, -0.05], [0, -0.055]], 12), red, 0, 0.04, 0, null, k), M(ball, red, 0, -0.1 * k, 0, null, 0.047 * k)]
  prop('folder', M(shape(poly([[-0.25, -0.31], [0.25, -0.31], [0.25, 0.27], [0.06, 0.27], [0.02, 0.33], [-0.21, 0.33], [-0.25, 0.27]]), 0.05, 0.014), mat('Manila', '#ffd166')), M(chip(0.42, 0.5, 0.012), paper, 0, -0.03, 0.04), ...mark(1.5).map((m) => { m.position.z = 0.1; m.position.y -= 0.03; m.scale.z *= 0.45; return m }), M(chip(0.3, 0.02, 0.012), mat('NoOutline-line2', '#c9ccd6'), 0, 0.17 + 0.03, -0.2))
  prop('bang', ...mark(1.7))
  prop('rays', ...Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 + 0.3; const l = i % 2 ? 0.1 : 0.16; return M(stroke(0.02, l), redFlat, Math.cos(a) * (0.5 + l / 2), Math.sin(a) * (0.5 + l / 2), 0, [0, 0, a - Math.PI / 2]) }))
  prop('lamp', M(cyl(0.035, 0.035, 0.12, 10), dark, 0, 0, 0), M(cyl(0.12, 0.13, 0.05, 18), dark, 0, 0.09, 0), M(lathe([[0, 0.2], [0.06, 0.19], [0.095, 0.14], [0.1, 0.0], [0, 0.0]], 18), statusM, 0, 0.115, 0), M(disc, shine, -0.04, 0.24, 0.075, null, [0.016, 0.032, 0.012]))
  const light = prop('light'); for (const s of [1, -1]) light.add(M(new ConeGeometry(0.2, 0.62, 14, 1, true).rotateZ(s * Math.PI / 2).translate(s * 0.36, 0, 0), mat('NoOutline-light', '#ff5b45', { opacity: 0.55, glow: 0.5, double: true })))
  prop('phone', M(tube([[0, -0.16, 0], [0, -0.09, -0.045], [0, 0.09, -0.045], [0, 0.16, 0]], 0.034), red), ...[1, -1].map(s => M(cyl(0.062, 0.055, 0.06, 14).rotateX(Math.PI / 2), red, 0, s * 0.17, 0.02)))
  prop('waves', ...[0, 1, 2].map(i => M(ring(0.1 + i * 0.085, 0.02, 14, 1.3), mat('NoOutline-wave', '#ff9f1c', { glow: 0.35 }), 0, 0, 0, [0, 0, -0.65])))
  prop('star0', M(shape(star(5, 0.12, 0.052), 0.03), mat('Star', '#ffd43b')))
  // trouble
  prop('gadget', M(box(0.26, 0.2, 0.12, 0.03), dark), M(disc, redFlat, 0.07, 0.03, 0.062, null, [0.034, 0.034, 0.014]), M(chip(0.09, 0.07, 0.012), screen, -0.055, 0.025, 0.062), cap(steel, V(0.08, 0.1, 0), V(0.12, 0.26, 0), 0.012), M(ball, red, 0.12, 0.28, 0, null, 0.026))
  prop('boom', M(shape(star(11, 0.62, 0.4), 0.05), mat('Boom', '#ff7a1a', { glow: 0.4 })), M(shape(star(11, 0.42, 0.27), 0.04), mat('NoOutline-boom2', '#ffd43b', { glow: 0.5 }), 0, 0, 0.06), M(shape(star(9, 0.22, 0.14), 0.03), shine, 0, 0, 0.1))
  for (let i = 0; i < 4; i++) prop(`bit${i}`, M(box(0.07, 0.05, 0.05, 0.012), i % 2 ? steel : dark), M(small, spark, 0.02, 0, 0.028, null, 0.016))
  prop('rope', M(new CylinderGeometry(0.02, 0.02, 1.6, 8).translate(0, 0.8, 0), mat('Rope', '#e2c48d')), M(ring(0.06, 0.02, 14), mat('Rope', '#e2c48d'), 0, 0, 0, [Math.PI / 2, 0, 0], [2.2, 1.4, 1]))
  prop('ice', M(box(0.98, 1.98, 0.86, 0.09), mat('NoOutline-ice', '#7cc9f5', { opacity: 0.5, glow: 0.12 }), 0, 0.99, 0), ...[[-0.42, 0.5, 0.35], [-0.3, 0.42, 0.22], [0.36, 1.35, 0.3]].map(([x, y, l]) => M(stroke(0.02, l), shine, x, y, 0.44, [0, 0, -0.5])))
  prop('snow', M(ball, whiteM, 0, 0, 0, null, [0.5, 0.09, 0.42]), M(ball, whiteM, -0.3, -0.05, 0.3, null, [0.17, 0.13, 0.12]), M(ball, whiteM, 0.27, -0.04, 0.32, null, [0.2, 0.1, 0.11]), ...[[-0.4, 0.2], [-0.05, 0.26], [0.13, 0.17], [0.42, 0.24]].map(([x, l]) => M(cone(0.05, l, 8), whiteM, x, -0.04 - l / 2, 0.41, [Math.PI, 0, 0])))
  prop('drift', M(ball, whiteM, -0.3, 0, 0.36, null, [0.3, 0.1, 0.16]), M(ball, whiteM, 0.32, 0, 0.34, null, [0.28, 0.12, 0.17]))
  const zG = shape(poly([[-1, 1], [1, 1], [1, 0.55], [-0.35, -0.55], [1, -0.55], [1, -1], [-1, -1], [-1, -0.55], [0.35, 0.55], [-1, 0.55]].map(([x, y]) => [x * 0.09, y * 0.1])), 0.03)
  for (let i = 0; i < 3; i++) prop(`zed${i}`, M(zG, whiteM))
  // done
  const hues = ['#ff5a5f', '#ffd43b', '#2dd4bf']
  hues.forEach((c, i) => prop(`burst${i}`, ...Array.from({ length: 12 }, (_, n) => { const a = n * Math.PI / 6; const r = n % 2 ? 0.25 : 0.33; return M(stroke(0.022, n % 2 ? 0.1 : 0.17), mat(`NoOutline-burst`, c, { glow: 0.5 }), Math.cos(a) * r, Math.sin(a) * r, 0, [0, 0, a - Math.PI / 2]) }), M(small, mat('NoOutline-burst', c, { glow: 0.5 }), 0, 0, 0, null, 0.06)))
  const jet = named(new Group(), 'jet', bones.chest); const jy = big ? 0.2 : 0.16; const jx = big ? 0.33 : 0.41
  for (const s of [1, -1]) {
    const x = s * jx; const z = big ? -0.25 : -0.36; jet.add(M(new CapsuleGeometry(0.1, 0.3, 5, 12), steel, x, jy, z), M(cyl(0.104, 0.104, 0.05, 14), statusM, x, jy + 0.08, z, null, [1.03, 1, 1.03]), M(cyl(0.05, 0.085, 0.09, 12), dark, x, jy - 0.27, z))
    const fl = named(new Group(), `flame${s > 0 ? 'R' : 'L'}`, jet); fl.position.set(x, jy - 0.3, z)
    fl.add(M(lathe([[0, 0], [0.07, -0.02], [0.09, -0.1], [0.05, -0.27], [0, -0.4]], 10), mat('Fire', '#ff6a13', { glow: 0.5 })), M(lathe([[0, 0], [0.04, -0.03], [0.05, -0.09], [0, -0.24]], 8), mat('NoOutline-fire2', '#ffe14d', { glow: 0.6 }), 0, -0.01, 0.05))
  }

  // ---- things of one node drawn as few objects: same kind of material = one mesh, the colours in the points ----
  const kindOf = (m) => { const special = ['StatusColor', 'TypeColor'].includes(m.name); return [special ? m.name : m.name.startsWith('NoOutline') ? 'NoOutline' : 'Ink', m.emissive.getHexString(), m.opacity, m.side].join('|') }
  const isNode = new Set(Object.values(nodes)); const joined = new Map(); let objects = 0; let triangles = 0
  scene.updateMatrixWorld(true)
  for (const node of isNode) {
    const own = new Map(); const gather = (o) => { for (const c of o.children) { if (isNode.has(c) || c.isSkinnedMesh || c.isBone) continue; if (c.isMesh) { const k = kindOf(c.material); own.set(k, [...(own.get(k) ?? []), c]) } gather(c) } }; gather(node)
    const inverse = node.matrixWorld.clone().invert(); const result = []
    for (const [k, meshes] of own) {
      const first = meshes[0].material; const parts = meshes.map((m) => {
        const src = m.geometry.clone(); const g = new BufferGeometry(); for (const n of ['position', 'normal']) g.setAttribute(n, src.attributes[n].clone()); g.setIndex([...src.index.array])
        g.applyMatrix4(inverse.clone().multiply(m.matrixWorld)); const c = m.material.color; const col = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < col.length; i += 3) c.toArray(col, i)
        g.setAttribute('color', new BufferAttribute(col, 3)); return g
      })
      const plain = /Status|Type/.test(k); const g = mergeGeometries(parts); if (plain) g.deleteAttribute('color')
      if (!joined.has(k)) { const m = first.clone(); if (!plain) { m.color.set('#ffffff'); m.vertexColors = true; m.name = k.split('|')[0] } joined.set(k, m) }
      result.push(new Mesh(g, joined.get(k)))
    }
    for (const c of [...node.children]) if (!isNode.has(c) && !c.isSkinnedMesh) node.remove(c)
    result.forEach((m, i) => { m.name = `${node.name}-${i}`; node.add(m) })
  }
  scene.traverse((o) => { if (o.isMesh) { objects++; triangles += o.geometry.index.count / 3 } })

  // ---- pose ----
  const q1 = new Quaternion(); const e1 = new Euler(); const m1 = new Matrix4()
  const spots = Object.fromEntries(Object.entries(nodes).map(([k, o]) => [k, [o.position.clone(), o.quaternion.clone()]]))
  const world = o => o.getWorldQuaternion(new Quaternion())
  const inner = (k, to) => { if (D.spots[k]) return D.spots[k].map((v, i) => v + to[i] * (big ? 1 : 0.85)); return to }
  /** Turns a bone so that `rest` (its direction in the resting pose) points at `dir` (in the world), with the least twist. */
  const aim = (o, rest, dir) => { o.quaternion.setFromUnitVectors(rest, dir.clone().applyQuaternion(world(o.parent).invert())); o.updateMatrixWorld(true) }
  /** Two bones from `from` to `target`; the joint bends towards `pole`. */
  function bones2(names, rest, target, pole, a, b, most) {
    const [o1, o2, end] = names.map(n => bones[n]); o1.updateMatrixWorld(true); const from = o1.getWorldPosition(new Vector3())
    const d = target.clone().sub(from); const long = Math.max((a + b) * 0.3, d.length()); d.normalize()
    const k = Math.max(1, Math.min(most, long / ((a + b) * 0.985))); const [A, B] = [a * k, b * k]; const l = Math.min(long, (A + B) * 0.985) // rubber: a limb that is too short gets longer
    o2.position.copy(spots[names[1]][0]).multiplyScalar(k); if (end) end.position.copy(spots[names[2]][0]).multiplyScalar(k)
    pole.addScaledVector(d, -pole.dot(d)).normalize(); const c = Math.acos(Math.max(-1, Math.min(1, (A * A + l * l - B * B) / (2 * A * l))))
    const d1 = d.clone().multiplyScalar(Math.cos(c)).addScaledVector(pole, Math.sin(c)); aim(o1, rest, d1); aim(o2, rest, d.clone().multiplyScalar(l).addScaledVector(d1, -A).normalize())
  }
  /**
   * An arm. `to`: where the palm goes: in the room, or with `on` ('head', 'mouth', 'ear', 'eye', 'chin') from there, x to its own side.
   * `from`, `till`, `t`: on its way between two such arms.
   * `point` = the fingers, `thumb` = the thumb, `out` = the elbow, `form` = open, fist, point or up (a thumb).
   */
  function reach(S, p) {
    const { s, d, frame, at: P } = arm[S]; const flip = ([x, y, z]) => V(x * s, y, z); const hand = bones[`hand${S}`]
    const plan = (q) => {
      if (!q.from) { const { to, on, out = [1, -0.3, -0.5], point = [0, -1, 0.1], thumb = [0, 0, 1], form = 'open' } = q; return { place: on ? head.localToWorld(flip(inner(on, to))) : all.localToWorld(flip(D.fit(to))), out: V(...out).normalize(), point: V(...point).normalize(), thumb: V(...thumb).normalize(), form } }
      const [a, b] = [plan(q.from), plan(q.till)]; return { form: q.t < 0.5 ? a.form : b.form, ...Object.fromEntries(['place', 'out', 'point', 'thumb'].map(k => [k, a[k].lerp(b[k], q.t)])) }
    }
    const { place, out, point, thumb, form } = plan(p)
    const base = world(all); const dir = flip(point.toArray()).normalize(); const th = flip(thumb.toArray()); th.addScaledVector(dir, -th.dot(dir)).normalize(); const pt = th.clone().cross(dir).multiplyScalar(-s)
    m1.makeBasis(dir, pt, dir.clone().cross(pt)).multiply(frame.clone().transpose()); const turned = q1.setFromRotationMatrix(m1).clone().premultiply(base)
    const scale = all.scale.y; const wrist = place.sub((form === 'open' || form === 'none' ? P(0.09, 0, 0) : P(0.085, 0.045, 0)).multiplyScalar(scale).applyQuaternion(turned))
    bones2([`arm${S}`, `fore${S}`, `hand${S}`], d, wrist, flip(out.toArray()).applyQuaternion(base), U, F, D.reach)
    hand.quaternion.copy(world(hand.parent).invert().multiply(turned)); hand.updateMatrixWorld(true)
    for (const f of ['open', 'fist', 'point', 'up']) nodes[`${f}${S}`].scale.setScalar(f === form ? 1 : NONE)
  }
  function pose(p) {
    const g = (k, d = 0) => p[k] ?? d; const show = (n, on, size = 1) => nodes[n].scale.setScalar(on ? size : NONE)
    all.position.set(g('x'), g('y') * D.size, g('z')); all.rotation.set(g('lean'), g('turn', 0.25), -g('tilt')); const sq = g('squash'); all.scale.set(1 - sq * 0.5, 1 + sq, 1 - sq * 0.5)
    bones.hips.position.copy(spots.hips[0]).add(V(g('hipX'), g('hipY'), g('hipZ')).multiplyScalar(D.size)); bones.hips.rotation.set(g('hipLean'), g('hipTurn'), -g('hipTilt'))
    bones.chest.rotation.set(g('bow'), g('twist'), -g('bend')); const br = 1 + g('breath') * 0.016; bones.chest.scale.set(br, 1, br)
    bones.neck.rotation.set(0, 0, 0); bones.head.position.copy(spots.head[0]).add(V(g('headX'), g('headY'), g('headZ'))); all.updateMatrixWorld(true)
    q1.setFromEuler(e1.set(g('nod'), g('yaw', -0.12), -g('roll'), 'YXZ')); bones.head.quaternion.copy(world(bones.neck).invert().multiply(world(all)).multiply(q1)); bones.head.updateMatrixWorld(true)
    // face
    const slide = g('slide'); shades.position.set(0, eyeAt[1] - 0.1 * slide, 0.035 * slide); shades.rotation.set(0.16 * slide, 0, g('crook')); shades.scale.setScalar(g('off') ? NONE : 1)
    const ti = g('ting'); ting.scale.setScalar(Math.max(NONE, ti)); ting.rotation.z = ti * 0.9
    const mth = g('mouth', 'smirk'); for (const m of ['smirk', 'flat', 'o', 'grin']) show(`mouth-${m}`, m === mth, m === 'o' ? g('mouthSize', 1) : 1)
    for (const S of ['R', 'L']) {
      const shut = g(`shut${S}`, g('shut')) > 0.5; show(`eye${S}`, !shut); show(`shut${S}`, shut); nodes[`look${S}`].position.set(g('lookX') * 0.028, g('lookY') * 0.024, 0); nodes[`lid${S}`].rotation.x = 0.12 - g('open', 0.35) * 1.25
      const b = nodes[`brow${S}`]; b.position.y = spots[`brow${S}`][0].y + 0.05 * g(`brow${S}`, g('brow')); b.rotation.z = (S === 'R' ? 1 : -1) * 0.35 * g(`arch${S}`)
    }
    show('cigar', big && g('cigar', 1)); show('ember', g('lit', 1), 1 + 0.25 * g('draw')); show('emberH', g('lit', 1), 1 + 0.35 * g('draw')); show('soot', g('soot') > 0.5); show('spikes', g('spikes') > 0.5); show('hair', !(big && g('spikes') > 0.5)); const press = big && g('hat', null); if (press) hair.scale.set(0.95, 0.7, 0.9); hair.position.y = press ? 0.1 : 0 // a hat presses the hair down
   
    const ht = g('hat', big ? null : {}); show('hat', !!ht); if (ht) { const [hx, hy, hz] = ht.at ?? [0, 0, 0]; hat.position.copy(spots.hat[0]).add(V(hx, hy, hz)); hat.rotation.set(ht.nod ?? -0.04, 0, -(ht.tilt ?? (big ? 0.1 : 0.08))) }
    const sc = g('scan'); show('scan', sc > 0.02, Math.max(sc, NONE)); beam.rotation.set(g('scanY'), g('scanX'), 0); bar.rotation.z = g('scanBar')
    if (nodes.tache) { nodes.tache.rotation.z = -0.12 * g('twitch'); nodes.tache.scale.setScalar(1) }
    if (big) tie.rotation.set(-0.1 * Math.max(0, g('bow') * 3) - g('tie'), 0, g('tieSide')); else tie.rotation.z = 0.1 * g('twitch')
    const jt = g('jet'); show('jet', jt > 0); for (const S of ['R', 'L']) nodes[`flame${S}`].scale.set(1 + 0.1 * g('flick'), Math.max(NONE, jt * (1 + 0.25 * g('flick') * (S === 'R' ? 1 : -1))), 1)
    const wg = g('watch'); show('watchGlow', wg > 0.05, Math.max(wg, NONE)); lid.rotation.x = 0.35 + g('lid'); sheet.scale.set(1, Math.max(0.02, g('unroll', 1)), 1); bigEye.position.set(0.035 * g('eyeX'), 0.3 + 0.03 * g('eyeY'), 0.01)
    // feet stay where they are put, the legs follow the body
    all.updateMatrixWorld(true)
    for (const [S, s] of [['R', 1], ['L', -1]]) {
      const f = g(`foot${S}`, {}); const [x, y, z] = f.at ?? [0, 0, 0]; const foot = nodes[`foot${S}`]
      foot.position.set(s * D.ankle[0] + s * x * D.size, D.ankle[1] + y * D.size, D.ankle[2] + z * D.size); foot.rotation.set(-(f.up ?? 0), s * (f.out ?? 0.3), 0, 'YXZ')
      bones2([`thigh${S}`, `shin${S}`], V(0, -1, 0), all.localToWorld(foot.position.clone()), V(s * (f.knee ?? 0.35), 0.1, 1).applyQuaternion(world(all)), T, Sh, 1.5)
    }
    // standing at ease: one hand in the pocket
    reach('R', p.R ?? { to: [0.36, 0.62, 0.08] }); reach('L', p.L ?? { to: [0.25, 0.66, 0.1], point: [-0.35, -1, 0.1], out: [1, 0, -0.6], form: 'none' })
    all.updateMatrixWorld(true)
    for (const [k, n] of Object.entries(nodes)) {
      if (!n.userData.thing) continue
      const o = p.things?.[k]; const s = o?.size ?? 1
      if (!o) { n.scale.setScalar(NONE); n.position.set(0, D.fit([0, 0.8, 0])[1], 0); n.rotation.set(0, 0, 0); continue }
      n.scale.set(...(Array.isArray(s) ? s : [s, s, s]).map(v => Math.max(NONE, v * D.size)))
      const turn = new Quaternion().setFromEuler(e1.set(...(o.turn ?? [0, 0, 0]), 'YXZ')); const off = V(...(o.at ?? [0, 0, 0]))
      if (o.in) {
        const { grip, at: P } = arm[o.in]; const hand = bones[`hand${o.in}`]; const free = o.dir || o.free; const own = world(all).invert().multiply(world(hand)).multiply(grip)
        n.position.copy(all.worldToLocal(hand.localToWorld(P(0.085, 0.055, 0)))).add(off.multiplyScalar(D.size).applyQuaternion(free ? new Quaternion() : own))
        if (o.dir) n.quaternion.setFromUnitVectors(V(0, 1, 0), V(...o.dir).normalize()).multiply(turn); else n.quaternion.copy(free ? turn : own.multiply(turn))
      } else if (o.on) { n.position.copy(all.worldToLocal(head.localToWorld(V(...inner(o.on, o.at))))); n.quaternion.copy(o.free ? turn : world(all).invert().multiply(world(head)).multiply(turn)) } else { n.position.set(...D.fit(o.at)); n.quaternion.copy(turn) }
    }
    scene.updateMatrixWorld(true)
  }
  return { scene, nodes, pose, triangles, objects }
}
