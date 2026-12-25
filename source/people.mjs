// The two characters as busts: suit, neck, arms and hands on a skeleton, the head (heads.mjs) and the gadgets (props.mjs).
// `pose(p)` puts one in a pose; act.mjs says what a pose is made of, moves.mjs which ones there are.
import { Bone, Euler, Group, Matrix4, Quaternion, Skeleton } from 'three'
import { ball, Bin, blend, both, box, chip, clamp, cutout, cyl, ell, INK, lathe, limb, LINE, MATS, melt, open, patch, place, poly, ring, rope, shade, smin, step, stick, surface, thin, V } from './shapes.mjs'
import { FACES, makeHead } from './heads.mjs'
import { makeProps } from './props.mjs'

export const NONE = 1e-4
const LOOK = {
  agent: { chin: -0.13, head: 1.16, neck: 0.128, sh: [0.555, -0.48, -0.03], U: 0.5, F: 0.47, sleeve: [0.152, 0.118, 0.108, 0.088], suit: '#33477a', lapel: '#22305a', shirt: '#ffffff', hand: 0.92 },
  helper: { chin: -0.18, head: 1.26, neck: 0.16, sh: [0.52, -0.5, -0.02], U: 0.48, F: 0.45, sleeve: [0.15, 0.125, 0.118, 0.1], suit: '#ffffff', lapel: '#ffffff', shirt: '#f6ead2', hand: 1.0 }
}
/** How far each finger bends (first, middle, ring, little) at the root and in the middle, how they spread, and the thumb: in, across, tip. */
export const GRIPS = {
  relax: [0.25, 0.35, 0.45, 0.55, 0.35, 0.45, 0.5, 0.55, 0.1, 0.1, 0.1, 0.25], open: [0.02, 0.0, 0.03, 0.06, 0.08, 0.05, 0.08, 0.12, 0.6, -0.35, -0.1, 0], flat: [0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.1, 0.2, 0.1],
  fist: [1.45, 1.5, 1.5, 1.5, 1.6, 1.6, 1.6, 1.6, 0, 0.55, 0.75, 0.7], point: [0.02, 1.45, 1.5, 1.5, 0.03, 1.6, 1.6, 1.6, 0, 0.55, 0.75, 0.7], hold: [0.95, 1.0, 1.05, 1.1, 1.05, 1.05, 1.05, 1.05, 0, 0.5, 0.35, 0.5],
  pinch: [0.8, 0.95, 1.05, 1.1, 0.7, 0.8, 0.8, 0.8, 0.1, 0.55, 0.05, 0.35], fine: [0.8, 0.45, 0.25, 0.1, 0.7, 0.5, 0.4, 0.3, 0.35, 0.55, 0.05, 0.35], scissors: [0.45, 0.55, 1.2, 1.3, 0.35, 0.3, 1.4, 1.4, -0.1, 0.35, 0.3, 0.3], up: [1.45, 1.5, 1.5, 1.5, 1.6, 1.6, 1.6, 1.6, 0, -0.75, -0.3, -0.25],
  gun: [0.02, 0.06, 1.5, 1.5, 0.03, 0.03, 1.6, 1.6, 0, -0.75, -0.3, -0.1], claw: [0.35, 0.4, 0.4, 0.45, 0.9, 0.95, 0.95, 1.0, 0.45, 0.1, 0, 0.5], cup: [0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.8, 0.85, 0.05, 0.4, 0.1, 0.3]
}

export function makePerson(kind) {
  const big = kind === 'agent'; const D = LOOK[kind]; const C = FACES[kind]; const sizeH = D.hand
  const scene = new Group(); scene.name = 'Scene'; const nodes = {}
  const named = (o, name, parent) => { o.name = name; nodes[name] = o; parent.add(o); return o }
  const all = named(new Group(), 'all', scene); all.position.set(0, -1.5, 0)
  const spots = {}; const order = []
  const bone = (name, at, parent) => { const o = new Bone(); named(o, name, parent ? nodes[parent] : all); spots[name] = V(...at); o.position.copy(spots[name]).sub(parent ? spots[parent] : V(0, -1.5, 0)); order.push(o); return o }
  bone('chest', [0, -0.95, 0]); bone('neck', [0, -0.26, -0.05], 'chest'); bone('head', [0, D.chin + 0.13, -0.04], 'neck')
  // ---- skeleton of the arms; they hang down while the suit is made ----
  const F0 = [[0.056, 0.15, 0.0225], [0.019, 0.168, 0.0235], [-0.018, 0.157, 0.0225], [-0.052, 0.126, 0.02]]
  for (const [S, s] of [['R', 1], ['L', -1]]) {
    const [x, y, z] = [D.sh[0] * s, D.sh[1], D.sh[2]]; const w = y - D.U - D.F
    bone(`clav${S}`, [0.16 * s, -0.36, -0.03], 'chest'); bone(`arm${S}`, [x, y, z], `clav${S}`); bone(`fore${S}`, [x, y - D.U, z], `arm${S}`); bone(`hand${S}`, [x, w, z], `fore${S}`)
    F0.forEach(([fz, l], i) => { bone(`f${i}a${S}`, [x, w - 0.172 * sizeH, z + fz * sizeH], `hand${S}`); bone(`f${i}b${S}`, [x, w - (0.172 + l * 0.52) * sizeH, z + fz * sizeH], `f${i}a${S}`) })
    bone(`ta${S}`, [x - 0.012 * s * sizeH, w - 0.045 * sizeH, z + 0.045 * sizeH], `hand${S}`); bone(`tb${S}`, [x - 0.04 * s * sizeH, w - 0.108 * sizeH, z + 0.1 * sizeH], `ta${S}`)
  }
  scene.updateMatrixWorld(true); const skeleton = new Skeleton(order); const id = name => order.indexOf(nodes[name]); const one = new Bin()

  // ---- the trunk: it runs on far below the picture ----
  const [sx, sy, sz] = D.sh
  const trunk = big
    ? melt(thin(limb([-0.24, -0.72, 0.0], [0.24, -0.72, 0.0], 0.29), 0.84), [0.14, thin(limb([-0.47, -0.48, -0.04], [0.47, -0.48, -0.04], 0.13), 0.95)], [0.12, both(limb([0.07, -0.22, -0.12], [0.46, -0.41, -0.06], 0.085, 0.115))], [0.3, thin(limb([-0.24, -1.25, 0], [0.24, -1.25, 0], 0.26, 0.26), 0.85)], [0.2, thin(limb([-0.28, -2.1, 0], [0.28, -2.1, 0], 0.3, 0.3), 0.85)])
    : melt(thin(limb([-0.22, -0.72, 0], [0.22, -0.72, 0], 0.28), 0.9), [0.14, thin(limb([-0.43, -0.5, -0.03], [0.43, -0.5, -0.03], 0.13), 0.95)], [0.12, both(limb([0.08, -0.26, -0.1], [0.42, -0.43, -0.06], 0.09, 0.115))], [0.25, ell(0, -1.12, 0.05, 0.54, 0.46, 0.42)], [0.2, thin(limb([-0.24, -2.1, 0], [0.24, -2.1, 0], 0.34, 0.34), 0.85)])
  const sleeveHint = both(limb([sx, sy, sz], [sx, sy - D.U, sz], D.sleeve[0], D.sleeve[1])); const headHint = limb([0, D.chin + 0.04, 0.08], [0, D.chin + 0.5, 0], 0.2, 0.32)
  const body = (x, y, z) => Math.min(trunk(x, y, z), sleeveHint(x, y, z), headHint(x, y, z)); const see = open(body, 0.26)
  const cloth = color => (x, y, z, nx, ny, nz) => shade(color, (0.42 + 0.58 * see(x, y, z, nx, ny, nz)) * (0.7 + 0.3 * step(y, -1.35, -0.6)))
  const wrap = (x, y) => { const k = step(Math.abs(x), 0.2, sx - 0.02) * step(y, -0.9, -0.6); return k < 0.01 ? [[id('chest'), 1]] : [[id('chest'), 1 - k], [id(x > 0 ? 'clavR' : 'clavL'), k]] }
  const LO = [-0.8, -1.8, -0.5]; const HI = [0.8, 0.0, 0.55]; const dn = -0.06
  one.add(big ? 'cloth' : 'type', surface(trunk, LO, HI, 0.079), cloth(big ? D.suit : '#ffffff'), { skin: wrap, coarse: surface(trunk, LO, HI, 0.12) })
  // ---- sleeves: two parts and a round elbow ----
  const [r0, r1, r2, r3] = D.sleeve; const sleeveC = big ? D.suit : D.shirt
  for (const [S, s] of [['R', 1], ['L', -1]]) {
    const [x, y, z] = [sx * s, sy, sz]; const el = y - D.U; const w = el - D.F
    const side = c => (px, py, pz, nx, ny, nz) => shade(c, (0.8 + 0.2 * clamp(0.5 + 0.5 * nx * s + 0.35 * nz)) * (0.88 + 0.12 * Math.sin(py * 38 + nx * 2 + nz * 3) * step(Math.abs(py - el), 0.16, 0.02)))
    one.add('cloth', lathe([[0, 0.1], [r0 * 0.5, 0.088], [r0 * 0.86, 0.045], [r0, -0.04], [(r0 + r1) / 2, -D.U * 0.5], [r1, -D.U + 0.03], [r1 * 0.85, -D.U - 0.05], [0, -D.U - 0.07]], 13), side(sleeveC), { at: [x, y, z], skin: id(`arm${S}`) })
    const end = big ? 0.035 : 0.1
    one.add('cloth', lathe([[0, 0.085], [r2 * 0.8, 0.065], [r2 * 1.03, 0.0], [r2 * 1.02, -0.08], [(r2 + r3) / 2, -D.F * 0.6], [r3, -D.F + end], [r3 * 0.8, -D.F + end + 0.002], [0, -D.F + end + 0.01]], 13), side(sleeveC), { at: [x, el, z], skin: id(`fore${S}`) })
    if (big) { one.add('cloth', lathe([[0, 0.03], [0.072, 0.03], [0.074, -0.022], [0.06, -0.022], [0, -0.01]], 14), '#f4f6ff', { at: [x, w + 0.02, z], skin: id(`fore${S}`), line: 0.009 }); one.add('gloss', ball(8), '#f2c14b', { at: [x + s * 0.076, w + 0.012, z + 0.0], size: 0.014, skin: id(`fore${S}`), line: 0.005 }) } else {
      one.add('cloth', ring(r3 * 0.98, 0.022, 16), D.shirt, { at: [x, w + end, z], turn: [Math.PI / 2, 0, 0], skin: id(`fore${S}`) }); one.add('skin', cyl(0.06, 0.05, 0.14, 12), shade(C.skin, 0.9), { at: [x, w + 0.04, z], skin: id(`fore${S}`), ink: '#3a1d1a' })
    }
    // ---- hands ----
    const k = sizeH; const H = (px, py, pz) => [x + px * s * k, w + py * k, z + pz * k]; const skinC = (px, py, pz, nx) => blend(C.skin, C.warm, 0.18 + 0.12 * clamp(-nx * s)); const L = { ink: '#4a2620', line: 0.009 }
    const palm = melt(limb([0, 0.02, 0], [0, -0.06, 0.0], 0.034, 0.03), [0.05, limb([0, -0.1, 0.045], [0, -0.15, 0.05], 0.027, 0.024)], [0.05, limb([0, -0.1, 0.0], [0, -0.16, 0.0], 0.029, 0.025)], [0.05, limb([0, -0.09, -0.035], [0, -0.15, -0.045], 0.025, 0.022)], [0.04, limb([-0.012, -0.045, 0.03], [-0.022, -0.09, 0.066], 0.026, 0.024)])
    one.add('skin', surface(palm, [-0.08, -0.22, -0.11], [0.08, 0.06, 0.13], 0.024), skinC, { coarse: surface(palm, [-0.08, -0.22, -0.11], [0.08, 0.06, 0.13], 0.032), matrix: place([x, w, z], [0, 0, 0], [s * k, k, k]), skin: id(`hand${S}`), ...L })
    F0.forEach(([fz, l, r], i) => { const a = -0.172; const m = a - l * 0.52; const e = a - l + r; one.add('skin', limbMesh(H(0, a + 0.012, fz), H(-0.002, m, fz), r * k * 1.03, r * k), skinC, { skin: id(`f${i}a${S}`), ...L }); one.add('skin', limbMesh(H(-0.002, m, fz), H(-0.008, e, fz), r * k, r * k * 0.86), skinC, { skin: id(`f${i}b${S}`), ...L }) })
    one.add('skin', limbMesh(H(-0.012, -0.045, 0.045), H(-0.04, -0.108, 0.1), 0.029 * k, 0.025 * k), skinC, { skin: id(`ta${S}`), ...L }); one.add('skin', limbMesh(H(-0.04, -0.108, 0.1), H(-0.062, -0.16, 0.135), 0.025 * k, 0.021 * k), skinC, { skin: id(`tb${S}`), ...L })
    if (S === 'L' && big) { one.add('gloss', ring(0.078, 0.014, 18), '#3a2b28', { at: [x, w + 0.055, z], turn: [Math.PI / 2, 0, 0], skin: id(`fore${S}`), line: 0.006 }); one.add('gloss', cyl(0.048, 0.048, 0.026, 16), '#e8c35a', { at: [x + s * 0.086, w + 0.055, z], turn: [0, 0, Math.PI / 2], skin: id(`fore${S}`), line: 0.006 }); one.add('status', cyl(0.036, 0.036, 0.01, 14), '#ffffff', { at: [x + s * 0.1, w + 0.055, z], turn: [0, 0, Math.PI / 2], skin: id(`fore${S}`), line: 0 }) }
  }
  // ---- neck, collar, shirt, lapels ----
  const nk = D.neck; const neckF = big ? melt(limb([0, -0.42, -0.06], [0, 0.12, -0.05], nk + 0.012, nk - 0.006), [0.04, both(limb([0.03, -0.33, 0.05], [0.105, 0.08, -0.05], 0.02, 0.025))]) : limb([0, -0.42, -0.05], [0, 0.12, -0.04], nk + 0.01, nk)
  const seeN = open((x, y, z) => Math.min(neckF(x, y, z), headHint(x, y, z), limb([-0.1, D.chin + 0.03, 0.12], [0.1, D.chin + 0.03, 0.12], 0.06)(x, y, z)), 0.2)
  one.add('skin', surface(neckF, [-0.25, -0.5, -0.3], [0.25, 0.14, 0.2], 0.048), (x, y, z, nx, ny, nz) => { const k = seeN(x, y, z, nx, ny, nz); return shade(blend(C.skin, C.dark, 0.7 * (1 - k)), 0.68 + 0.3 * k) }, { skin: (x, y) => { const k = step(y, -0.28, 0.02); return [[id('neck'), 1 - k], [id('head'), k]] }, ink: '#3a1d1a' })
  const ch = id('chest'); const rows = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)); const onto = { skin: ch }
  const top = -0.21; const shadow = c => (x, y, z, nx, ny, nz) => shade(c, 0.62 + 0.38 * step(D.chin - y, 0.12, 0.42))
  // collar: a band, and two wings that fold over it
  const colB = nk + 0.022; one.add('cloth', lathe([[colB - 0.012, 0.0], [colB + 0.012, 0.0], [colB + 0.004, 0.075], [colB - 0.01, 0.075]], 20), shade('#dfe5f5', 0.8), { at: [0, -0.285 + dn, -0.055], turn: [0.24, 0, 0], ...onto, line: 0 })
  for (const s of [1, -1]) { const wing = cutout(poly([[0.004, 0.0], [0.045, 0.07], [0.15, 0.085], [0.17, 0.02], [0.1, -0.085 - 0.03 * big]].map(([x, y]) => [x * s, y])), 0.016, 0.008); one.add('cloth', wing, (x, y) => shade('#ffffff', 0.8 + 0.2 * step(y, -0.2, -0.34)), { at: [0, -0.268 + dn, nk + 0.028], turn: [-0.42, s * 0.42, 0], ...onto, line: 0.008 }) }
  if (big) {
    one.add('cloth', patch(trunk, rows(8, (t) => { const y = -0.3 - 0.62 * t; const w = 0.2 * (1 - t) ** 0.8 + 0.012; return [y, -w, w] }), 0.02), (x, y) => shade('#ffffff', (0.66 + 0.34 * step(D.chin - y, 0.16, 0.5)) * (0.86 + 0.14 * step(Math.abs(x), 0.02, 0.1))), { ...onto, line: 0 })
    for (const s of [1, -1]) { // lapels with a notch
      const inner = y => 0.178 * clamp((y + 0.99) / 0.69) ** 0.9; const outer = y => (y > -0.46 ? 0.215 : y > -0.475 ? 0.33 : 0.33 - 0.33 * clamp((-0.475 - y) / 0.53) ** 1.25)
      const ys = [-0.3, -0.36, -0.42, -0.459, -0.461, -0.476, -0.53, -0.61, -0.7, -0.79, -0.88, -0.96, -0.995]
      one.add('cloth', patch(trunk, ys.map((y) => { const [a, b] = [s * inner(y), s * Math.max(inner(y) + 0.012, outer(y))]; return [y, Math.min(a, b), Math.max(a, b)] }), 0.036, { n: 4, thick: 0.04 }), (x, y, z, nx) => shade(D.lapel, 0.85 + 0.5 * step(-nx * s, -0.4, 0.8)), { ...onto, line: 0.01, ink: '#0f1224' })
    }
    one.add('cloth', patch(trunk, rows(4, t => [-1.0 - 0.9 * t, -0.004, 0.004]), 0.006, { n: 1 }), '#131a33', { ...onto, line: 0 }); for (const y of [-1.06, -1.24]) { const z = zAt(trunk, 0.035, y); one.add('gloss', cyl(0.026, 0.026, 0.014, 12), '#151a2e', { at: [0.03, y, z + 0.008], turn: [Math.PI / 2, 0, 0], ...onto, line: 0.005 }) }
    // pocket square
    one.add('cloth', patch(trunk, [[-0.732, 0.27, 0.42], [-0.76, 0.272, 0.422]], 0.014, { n: 3 }), shade(D.lapel, 1.1), { ...onto, line: 0.006 }); one.add('status', patch(trunk, [[-0.66, 0.325, 0.337], [-0.69, 0.3, 0.372], [-0.71, 0.292, 0.405], [-0.74, 0.29, 0.405]], 0.012, { n: 4 }), '#ffffff', { ...onto, line: 0.007 })
  } else {
    // the apron: a bib with straps and a pocket of tools, over a cream shirt
    one.add('cloth', patch(trunk, rows(6, (t) => { const y = -0.3 - 0.42 * t; const w = 0.2 - 0.12 * t; return [y, -w, w] }), 0.02, { n: 8 }), (x, y, z, nx, ny, nz) => shade(D.shirt, 0.62 + 0.38 * step(D.chin - y, 0.16, 0.5)), { ...onto, line: 0 })
    const cz = (x, y) => zAt(trunk, x, y); for (const y of [-0.8, -0.95, -1.1]) one.add('gloss', cyl(0.024, 0.024, 0.014, 12), '#e0b04a', { at: [0, y, cz(0, y) + 0.006], turn: [Math.PI / 2, 0, 0], ...onto, line: 0.006 })
    one.add('type', patch(trunk, rows(3, t => [-0.76 - 0.22 * t, 0.2, 0.41]), 0.022, { n: 4 }), '#d9d9d9', { ...onto, line: 0.01 }); const pz = cz(0.3, -0.76)
    one.add('gloss', stick(0.017, 0.16), '#ff7a3d', { at: [0.26, -0.71, pz + 0.02], ...onto, line: 0.007 }).add('gloss', stick(0.012, 0.18), '#c9d1de', { at: [0.315, -0.7, pz + 0.02], turn: [0, 0, -0.1], ...onto, line: 0.007 }).add('gloss', stick(0.02, 0.06), '#3c4a6b', { at: [0.365, -0.72, pz + 0.01], turn: [0, 0, -0.2], ...onto, line: 0.007 })
    for (const s of [1, -1]) one.add('cloth', patch(trunk, rows(8, t => { const y = -0.29 - 0.43 * t; const x = s * (0.205 - 0.14 * t ** 1.2); return [y, Math.min(x, x + s * 0.055 * (1 - 0.5 * t)), Math.max(x, x + s * 0.055 * (1 - 0.5 * t))] }), 0.03, { n: 3 }), '#6d4a3a', { ...onto, line: 0.008 })
  }
  const zTie = zAt(trunk, 0, -0.39); const tie = named(new Group(), 'tie', nodes.chest); const T = big ? [0, -0.378, zTie + 0.055] : [0, -0.405, zTie + 0.125]; tie.position.set(...T).sub(spots.chest); const tb = new Bin()
  if (big) {
    tb.add('status', lathe([[0, 0.045], [0.034, 0.043], [0.042, 0.03], [0.024, -0.036], [0, -0.042]], 10), (x, y) => blend('#ffffff', '#9a9a9a', step(y, 0.0, -0.045)), { size: [1.05, 1, 0.75], line: 0.009 })
    const f = (y) => { const t = -y; return zAt(trunk, 0, T[1] + y) - zTie - 0.018 }; const w = t => 0.021 + 0.05 * t ** 0.8; const g = []; for (let i = 0; i <= 7; i++) { const t = i / 7; const y = -0.035 - 0.6 * t; g.push([y, -w(t), w(t)]) } g.push([-0.7, -0.008, 0.008])
    const flatField = (x, y, z) => z - f(y) + 1.6 * x * x; tb.add('status', patch(flatField, g, 0.012, { thick: 0.02, n: 4, from: 0.4 }), (x, y) => shade('#ffffff', (0.62 + 0.38 * step(y, -0.03, -0.14)) * (0.9 + 0.1 * step(Math.abs(x), 0, 0.03))), { line: 0.01 })
  } else { for (const s of [1, -1]) tb.add('status', cutout((q) => { q.moveTo(0, 0.02); q.quadraticCurveTo(s * 0.06, 0.07, s * 0.125, 0.068); q.quadraticCurveTo(s * 0.142, 0, s * 0.125, -0.068); q.quadraticCurveTo(s * 0.06, -0.07, 0, -0.02); q.closePath() }, 0.03, 0.014), (x, y) => shade('#ffffff', 0.6 + 0.4 * step(Math.abs(x), 0.02, 0.07)), { line: 0.011 }); tb.add('status', ball(10), '#e8e8e8', { at: [0, 0, 0.012], size: [0.034, 0.036, 0.03], line: 0.009 }) }
  tb.into(tie, 'tiemesh'); one.into(scene, 'body', skeleton)

  // ---- head ----
  const face = named(new Group(), 'face', nodes.head); face.scale.setScalar(D.head); face.position.set(0, D.chin, 0).sub(spots.head); const made = makeHead(kind, named, face); const eyeZ = made.front(0, C.eye[1])
  const things = makeProps({ kind, named, all, face, eyeZ, C })

  // ---- posing ----
  const rest = Object.fromEntries(Object.entries(nodes).map(([k, o]) => [k, o.position.clone()])); const E = new Euler(); const eq = (x, y, z, o = 'YXZ') => new Quaternion().setFromEuler(E.set(x, y, z, o)); const inv = o => o.getWorldQuaternion(new Quaternion()).invert()
  const worldOf = { chest: () => nodes.chest, head: () => nodes.face, world: () => null }
  const offset = { chest: spots.chest }
  /** A place in the space of the picture (`world`), of the resting chest, or of the face, to where it is now. */
  const spot = (on, p) => { if (on === 'world') return V(...p); if (on === 'head') return nodes.face.localToWorld(V(...p)); return nodes.chest.localToWorld(V(...p).sub(offset.chest)) }
  const turnOf = on => (on === 'world' ? new Quaternion() : (on === 'head' ? nodes.face : nodes.chest).getWorldQuaternion(new Quaternion()))
  const TIPS = { wrist: [0, 0, 0], pinch: [-0.062, -0.235, 0.055], palm: [-0.05, -0.12, 0.0], index: [-0.008, -0.325, 0.056], grip: [-0.052, -0.165, 0.005], knuckle: [0, -0.2, 0] }
  function resolve(S, q) {
    const s = S === 'R' ? 1 : -1; const on = q.on ?? 'chest'; const m = p => [p[0] * s, p[1], p[2]]
    const f = V(...m(q.f)).normalize(); const n = V(...m(q.n)); n.addScaledVector(f, -n.dot(f)).normalize(); const Y = f.clone().negate(); const X = n.clone().multiplyScalar(-s); const quat = turnOf(on).multiply(new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(X, Y, X.clone().cross(Y))))
    const tip = V(...m(TIPS[q.tip ?? 'wrist'])).multiplyScalar(sizeH).applyQuaternion(quat); const pole = V(...m(q.pole ?? [0.75, -1, -0.25])).normalize().applyQuaternion(turnOf('chest'))
    return { at: spot(on, m(q.p)).sub(tip), quat, pole, g: Array.isArray(q.g) ? q.g : GRIPS[q.g ?? 'relax'] }
  }
  /** From one place to another as a hand goes: round the shoulder, not in a straight line. */
  const swing = (o, a, b, t) => { const [u, v] = [a.clone().sub(o), b.clone().sub(o)]; const [lu, lv] = [u.length(), v.length()]; u.divideScalar(lu); v.divideScalar(lv); const w = Math.acos(clamp(u.dot(v), -1, 1)); const d = w < 1e-3 || w > 3 ? u.clone().lerp(v, t).normalize() : u.clone().multiplyScalar(Math.sin((1 - t) * w) / Math.sin(w)).addScaledVector(v, Math.sin(t * w) / Math.sin(w)); return o.clone().addScaledVector(d, lu + (lv - lu) * t) }
  const REST = { p: [0.6, -1.42, 0.06], f: [0, -1, 0.05], n: [-1, 0, 0], g: 'relax' }
  const basis = (y, z) => { const Y = y.clone().normalize(); const X = Y.clone().cross(z).normalize(); return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(X, Y, X.clone().cross(Y))) }

  function pose(p) {
    const g = (k, d = 0) => p[k] ?? d; const N = nodes
    N.all.position.set(g('x'), -1.5 + g('y'), g('z')); N.all.quaternion.copy(eq(g('lean'), g('turn'), -g('tilt'))); const sq = g('squash'); N.all.scale.set(1 - sq * 0.4, 1 + sq, 1 - sq * 0.4)
    N.chest.quaternion.copy(eq(g('bow'), g('twist'), -g('side'))); const br = g('breath'); N.chest.position.copy(rest.chest).add(V(0, 0.006 * br, 0)); N.chest.scale.set(1 + 0.006 * br, 1, 1 + 0.022 * br)
    N.neck.quaternion.copy(eq(g('nod') * 0.35 + g('crane'), g('yaw') * 0.35, -g('roll') * 0.4)); N.head.quaternion.copy(eq(g('nod') * 0.65 - g('crane'), g('yaw') * 0.65, -g('roll') * 0.6)); N.neck.position.copy(rest.neck).add(V(0, 0.008 * br - 0.03 * g('shrug'), 0))
    scene.updateMatrixWorld(true)
    const hands = {}
    for (const [S, s] of [['R', 1], ['L', -1]]) {
      const list = (p[S] ?? [[REST, 1]]).map(([q, w]) => [q, w]); const sh0 = N[`arm${S}`].parent.localToWorld(rest[`arm${S}`].clone())
      let h = resolve(S, list[0][0]); for (const [q, w] of list.slice(1)) { if (w === 0) continue; const o = resolve(S, q); h = { at: swing(sh0, h.at, o.at, w), quat: h.quat.clone().slerp(o.quat, w), pole: h.pole.clone().lerp(o.pole, clamp(w)).normalize(), g: h.g.map((x, i) => x + (o.g[i] - x) * w) } }
      const lift = clamp((h.at.y - sh0.y + 0.55) / 0.9) * 0.2 + 0.16 * g('shrug') + 0.16 * g(`shrug${S}`); const clav = N[`clav${S}`]; clav.quaternion.copy(eq(0, 0, s * lift)); clav.updateMatrixWorld(true)
      const arm = N[`arm${S}`]; const from = arm.getWorldPosition(V(0, 0, 0)); const k = N.all.scale.y; const [U, Fo] = [D.U * k, D.F * k]; const d = h.at.clone().sub(from); let l = d.length(); const max = (U + Fo) * 0.999; const min = Math.abs(U - Fo) + 0.12; if (l > max) { d.multiplyScalar(max / l); l = max } if (l < min) { d.multiplyScalar(min / l); l = min }
      const dir = d.clone().divideScalar(l); const a = (l * l + U * U - Fo * Fo) / (2 * l); const pole = h.pole.clone().addScaledVector(dir, -h.pole.dot(dir)).normalize(); const elbow = from.clone().addScaledVector(dir, a).addScaledVector(pole, Math.sqrt(Math.max(0, U * U - a * a))); const wrist = from.clone().add(d)
      arm.quaternion.copy(inv(arm.parent).multiply(basis(from.clone().sub(elbow), pole))); arm.updateMatrixWorld(true); const fore = N[`fore${S}`]
      // half of the turn of the hand is in the forearm
      const up = elbow.clone().sub(wrist).normalize(); const hz = V(0, 0, 1).applyQuaternion(h.quat); let z = hz.addScaledVector(up, -hz.dot(up)); if (z.length() < 0.15) z = pole.clone(); fore.quaternion.copy(inv(arm).multiply(basis(up, z.normalize()))); fore.updateMatrixWorld(true)
      const hand = N[`hand${S}`]; hand.quaternion.copy(inv(fore).multiply(h.quat)); hand.updateMatrixWorld(true); hands[S] = { at: wrist, quat: h.quat }
      const q = h.g; for (let i = 0; i < 4; i++) { const spread = q[8] * [0.35, 0.08, -0.14, -0.36][i]; N[`f${i}a${S}`].quaternion.copy(eq(-spread, 0, -s * q[i], 'XYZ')); N[`f${i}b${S}`].quaternion.copy(eq(0, 0, -s * q[4 + i])) }
      N[`ta${S}`].quaternion.copy(eq(q[9] * 0.9, -s * q[10] * 0.9, -s * q[9] * 0.5, 'XYZ')); N[`tb${S}`].quaternion.copy(eq(q[11], 0, -s * q[11] * 0.7, 'XYZ'))
    }
    // face
    for (const [S, s] of [['R', 1], ['L', -1]]) {
      const o = g(`lid${S}`, 1) * g('lids', 1); const sm = g('squint'); N[`lidU${S}`].rotation.x = 0.98 - 1.36 * clamp(o, 0, 1.45) - 0.0; N[`lidD${S}`].rotation.x = -0.34 * -1 * 1 - 0.34 + 0.42 - 0.62 * sm * clamp(o); N[`lidD${S}`].rotation.x = 0.44 - 0.5 * sm - 0.0
      N[`look${S}`].rotation.set(-0.5 * g('lookY') * 0.8 + 0.02, 0.62 * g('lookX'), 0)
      const b = N[`brow${S}`]; const raise = g('brow') + g(`brow${S}`); b.position.copy(rest[`brow${S}`]).add(V(-s * 0.01 * g('frown'), 0.028 * raise - 0.016 * g('frown'), 0.004)); b.rotation.set(0, 0, s * (0.1 * raise - 0.34 * g('frown') + 0.3 * g('sad')) * -1)
    }
    const M = N.mouth; M.userData.looks.forEach((k, i) => { M.morphTargetInfluences[i] = clamp(p.mouth?.[k] ?? 0, 0, 1.2) })
    if (N.lock) { N.lock.rotation.set(g('dragNod') * 0.9, 0, -g('dragRoll') * 1.4 - 0.1 * g('ruffle')) } if (N.tache) N.tache.rotation.set(0.0, 0, 0.12 * g('twitch')); if (N.tache) N.tache.scale.set(1 + 0.04 * g('puff'), 1 + 0.1 * g('puff'), 1)
    N.tie.rotation.set(-g('dragBow') * 0.5 - g('tieUp') * 1.2, 0, g('dragTilt') + g('tieSide')); N.soot.scale.setScalar(g('soot') || NONE)
    // gadgets
    const T = { ...p.things }; if (big) { T.shades ??= { shades: 0 } } else { T.shades ??= { shades: 0 } }
    for (const [name, o] of Object.entries(things)) {
      const t = T[name]; if (!t || t.size === 0) { o.scale.setScalar(NONE); o.position.set(0, -0.6, 0); o.quaternion.identity(); continue }
      placeThing(o, t, hands)
    }
    if (p.parts) for (const [name, f] of Object.entries(p.parts)) { const o = nodes[name]; if (!o) throw new Error(`no part ${name}`); if (f.at) o.position.copy(rest[name]).add(V(...f.at)); if (f.turn) o.rotation.set(...f.turn); if (f.size != null) { const z = [].concat(f.size); o.scale.set(z[0] || NONE, (z[1] ?? z[0]) || NONE, (z[2] ?? z[0]) || NONE) } }
    for (const name of posed) if (!p.parts?.[name]) { const o = nodes[name]; o.position.copy(rest[name]); o.rotation.set(0, 0, 0); o.scale.setScalar(o.userData.hide ? NONE : 1) }
    if (p.parts) Object.keys(p.parts).forEach(k => posed.add(k))
    scene.updateMatrixWorld(true)
  }
  const posed = new Set(Object.keys(nodes).filter(k => nodes[k].userData.part))
  /** { on: 'R' | 'L' (the hand) | 'head' | 'chest' | 'world', at, turn, size, tip, free: does not turn along }, `shades`: 0 on the nose .. 1 at its tip, `to` + `mix`: on the way to another place. */
  const FIT = big ? { p: [0, C.eye[1] + 0.004, eyeZ + 0.052], r: 0 } : { p: [0, 0.575, 0.262], r: -0.42 }
  const DOWNFIT = big ? { p: [0, C.eye[1] - 0.108, eyeZ + 0.094], r: 0.16 } : { p: [0, C.eye[1] + 0.004, eyeZ + 0.045], r: 0 }
  function where(t, hands) {
    if (t.shades != null) { const k = t.shades; const p = FIT.p.map((x, i) => x + (DOWNFIT.p[i] - x) * k); return { at: spot('head', p), quat: turnOf('head').multiply(eq(FIT.r + (DOWNFIT.r - FIT.r) * k + (t.tip ?? 0), 0, t.crook ?? 0)), size: D.head } }
    const on = t.on ?? 'world'; const turn = eq(...(t.turn ?? [0, 0, 0]), t.order ?? 'YXZ'); if (t.dir) turn.premultiply(new Quaternion().setFromUnitVectors(V(0, 1, 0), V(...t.dir).normalize()))
    if (on === 'R' || on === 'L') { const h = hands[on]; const s = on === 'R' ? 1 : -1; const tip = V(...TIPS[t.tip ?? 'pinch']).multiply(V(s, 1, 1)).multiplyScalar(sizeH).applyQuaternion(h.quat); const off = V(...(t.at ?? [0, 0, 0])); if (!t.free) off.applyQuaternion(h.quat); return { at: h.at.clone().add(tip).add(off), quat: t.free ? turn : h.quat.clone().multiply(turn), size: t.size ?? 1 } }
    return { at: spot(on, t.at ?? [0, 0, 0]), quat: t.free ? turn : turnOf(on).multiply(turn), size: t.size ?? 1 }
  }
  function placeThing(o, t, hands) {
    let w = where(t, hands); if (t.to && t.mix > 0) { const e = where(t.to, hands); const k = t.mix; const z = x => (Array.isArray(x) ? x : [x, x, x]); w = { at: w.at.clone().lerp(e.at, k), quat: w.quat.clone().slerp(e.quat, k), size: z(w.size).map((x, i) => x + (z(e.size)[i] - x) * k) } }
    const m = new Matrix4().compose(w.at, w.quat, Array.isArray(w.size) ? V(...w.size.map(x => Math.max(x, NONE))) : V(1, 1, 1).multiplyScalar(Math.max(w.size, NONE))); m.premultiply(all.matrixWorld.clone().invert()); m.decompose(o.position, o.quaternion, o.scale)
  }
  let triangles = 0; let objects = 0; scene.traverse((o) => { if (o.isMesh) { triangles += o.geometry.index.count / 3; objects++ } })
  return { scene, nodes, pose, triangles, objects, kind, count: () => { const m = {}; scene.traverse((o) => { if (o.isMesh) m[o.name] = o.geometry.index.count / 3 }); return m } }
}
const zAt = (f, x, y) => { let z = 0.8; while (z > -0.2 && f(x, y, z) > 0) z -= 0.004; return z }
/** A stick with round ends from a to b, thick ra to rb. */
function limbMesh(a, b, ra, rb) { const d = V(...b).sub(V(...a)); const l = d.length(); const n = 2; const pts = []; for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + i / n * Math.PI / 2; pts.push([Math.cos(t) * ra, Math.sin(t) * ra]) } for (let i = 0; i <= n; i++) { const t = i / n * Math.PI / 2; pts.push([Math.cos(t) * rb, l + Math.sin(t) * rb]) } const g = lathe(pts, 6); g.applyMatrix4(new Matrix4().compose(V(...a), new Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); return g }
