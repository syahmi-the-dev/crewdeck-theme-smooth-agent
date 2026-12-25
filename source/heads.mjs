// The two heads. Sizes in "face" places: the chin at y 0, the eyes at 0.4, the top of the skull at 0.8, the face towards +z.
import { BufferAttribute, BufferGeometry, Group, Matrix4, Mesh, SphereGeometry } from 'three'
import { ball, Bin, blend, both, bow, box, chip, clamp, cutout, cyl, detail, ell, limb, LINE, MATS, melt, open, patch, place, poly, ring, rope, shade, smax, smin, star, step, surface, thin, without } from './shapes.mjs'

export const FACES = {
  agent: { skin: '#f2ba92', warm: '#e0886a', dark: '#b06a4e', lip: '#b35c50', beard: '#86655c', hair: '#2b1d1b', shine: '#8a5f49', iris: '#3f7fb5', eye: [0.112, 0.402], eyeR: 0.056, mouthY: 0.16, mouthW: 0.088 },
  helper: { skin: '#eeb493', warm: '#dd7d62', dark: '#b06c52', lip: '#bd6c60', beard: '#cf9a80', hair: '#eceef4', shine: '#ffffff', iris: '#5d7f5a', eye: [0.118, 0.395], eyeR: 0.054, mouthY: 0.135, mouthW: 0.075 }
}

function skull(big) {
  if (big) {
    const base = melt(ell(0, 0.5, -0.06, 0.262, 0.3, 0.32), [0.12, ell(0, 0.34, 0.05, 0.206, 0.26, 0.215)],
      [0.07, both(bow([0.172, 0.215, -0.04], [0.139, 0.108, 0.1], [0.036, 0.046, 0.19], 0.043, 0.042, 0.04, 5))], // jaw
      [0.06, ell(0, 0.044, 0.194, 0.066, 0.046, 0.052)], // chin
      [0.07, both(ell(0.158, 0.315, 0.135, 0.062, 0.04, 0.07))], // cheekbones
      [0.05, limb([0.15, 0.468, 0.185], [-0.15, 0.468, 0.185], 0.034)]) // brow
    const cheeks = without(base, 0.09, both(ell(0.2, 0.205, 0.215, 0.05, 0.08, 0.06))); const eyes = without(cheeks, 0.05, both(ell(0.112, 0.402, 0.285, 0.066, 0.04, 0.062)))
    return melt(eyes, [0.035, limb([0, 0.45, 0.225], [0, 0.29, 0.292], 0.015, 0.02)], [0.022, ell(0, 0.262, 0.294, 0.025, 0.021, 0.03)], [0.022, both(ell(0.03, 0.251, 0.262, 0.018, 0.017, 0.024))],
      [0.05, ell(0, 0.155, 0.225, 0.07, 0.045, 0.035)], [0.02, both(ear(0.255, 0.35, -0.03, 0.026, 0.078, 0.05))])
  }
  const base = melt(ell(0, 0.5, -0.05, 0.275, 0.3, 0.31), [0.14, ell(0, 0.28, 0.04, 0.258, 0.26, 0.23)], [0.1, both(ell(0.16, 0.14, 0.08, 0.1, 0.09, 0.11))], [0.07, ell(0, 0.055, 0.17, 0.1, 0.06, 0.07)], [0.1, ell(0, -0.0, 0.05, 0.16, 0.07, 0.14)],
    [0.06, both(ell(0.15, 0.29, 0.175, 0.072, 0.055, 0.06))], [0.05, limb([0.14, 0.466, 0.19], [-0.14, 0.466, 0.19], 0.03)])
  const eyes = without(base, 0.05, both(ell(0.118, 0.395, 0.295, 0.064, 0.04, 0.06)))
  return melt(eyes, [0.04, limb([0, 0.44, 0.23], [0, 0.29, 0.3], 0.026, 0.042)], [0.03, ell(0, 0.262, 0.312, 0.05, 0.044, 0.046)], [0.025, both(ell(0.05, 0.25, 0.27, 0.03, 0.027, 0.03))], [0.02, both(ear(0.282, 0.35, -0.03, 0.03, 0.095, 0.06))])
}
const ear = (x, y, z, rx, ry, rz) => without((px, py, pz) => ell(x + 0.02, y, z, rx, ry, rz)(px + (pz - z) * 0.35, py, pz + (py - y) * 0.25), 0.02, ell(x + 0.045, y + 0.01, z + 0.012, rx * 0.8, ry * 0.62, rz * 0.6))

/** Where the hair of the agent begins, by how far to the front. */
const line = z => (z > -0.02 ? 0.4 + 0.225 * step(z, -0.02, 0.13) : 0.4 + (z + 0.02) * 0.95)
function agentHair() {
  const cap = smax(0, 0, 0); const shell = (x, y, z) => Math.max(ell(0, 0.51, -0.065, 0.283, 0.312, 0.34)(x, y, z), (line(z) + 0.05 * step(Math.abs(x), 0.1, 0.2) * step(z, 0.05, 0.15) - y) * 0.75)
  // locks from the parting (left in the picture) up, over and back
  const locks = [[-0.182, -0.095, 0.05], [-0.115, -0.04, 0.016], [-0.045, 0.008, 0], [0.03, 0.03, 0], [0.1, 0.012, 0.012], [0.165, -0.055, 0.05]].map(([x, h, b]) => bow([x - 0.022, 0.64 - 0.55 * b, 0.215 - 1.2 * b - 0.3 * Math.abs(x)], [x * 1.12 + 0.035, 0.822 + h, 0.12 - 0.5 * b], [x * 1.25 + 0.045, 0.75 + h * 0.5, -0.2], 0.034, 0.062, 0.054, 5))
  const sides = both(bow([0.243, 0.47, 0.08], [0.254, 0.57, -0.05], [0.2, 0.6, -0.27], 0.022, 0.044, 0.06, 4)); const burn = both(limb([0.246, 0.43, 0.03], [0.243, 0.325, 0.042], 0.034, 0.02))
  const top = (x, y, z) => { let d = 1e9; for (const l of locks) d = smin(d, l(x, y, z), 0.018); return d }
  return melt(shell, [0.05, sides], [0.02, burn], [0.03, top])
}
const helperHair = () => { const tuft = (y, z, r, out) => ell(0.27 + out, y, z, r * 0.62, r, r); return both(melt(tuft(0.47, -0.02, 0.085, 0), [0.04, tuft(0.38, -0.12, 0.1, 0.012)], [0.04, tuft(0.52, -0.14, 0.095, -0.012)], [0.035, tuft(0.4, 0.045, 0.045, 0.0)], [0.03, ell(0.24, 0.33, -0.2, 0.09, 0.12, 0.1)], [0.025, bow([0.3, 0.5, -0.06], [0.35, 0.53, -0.09], [0.385, 0.6, -0.12], 0.04, 0.03, 0.008, 4)], [0.025, bow([0.31, 0.4, -0.1], [0.37, 0.41, -0.13], [0.41, 0.46, -0.16], 0.04, 0.03, 0.008, 4)])) }

/** Lips and mouth: one sheet of corners whose shapes (flat, smirk, grin, open, "o", down) are mixed. */
function mouth(field, C) {
  const cols = 14; const base = { w: C.mouthW, l: 0, r: 0, up: 0.016, low: 0.021, gap: 0.008, drop: 0, curve: 0.004, x: 0, bite: 0.45 }
  const looks = { smirk: { r: 0.034, l: 0.004, w: C.mouthW * 1.12, x: 0.012, curve: -0.005 }, grin: { r: 0.032, l: 0.02, w: C.mouthW * 1.28, gap: 0.03, curve: -0.014, up: 0.01, low: 0.013 }, open: { w: C.mouthW * 0.86, gap: 0.052, drop: 0.018, low: 0.015 }, oh: { w: C.mouthW * 0.45, gap: 0.05, drop: 0.012, up: 0.015, low: 0.018, bite: 0.03 }, down: { l: -0.018, r: -0.018, curve: 0.014, w: C.mouthW * 0.95 } }
  const front = (x, y) => { let z = 0.5; while (z > 0 && field(x, y, z) > 0) z -= 0.002; return z }
  const sheet = (o) => {
    const p = []
    for (let i = 0; i <= cols; i++) {
      const t = i / cols * 2 - 1; const e = Math.sqrt(Math.max(0, 1 - t * t)); const x = o.x + t * o.w; const mid = C.mouthY + (t < 0 ? o.l : o.r) * Math.abs(t) ** 1.6 + o.curve * (1 - t * t) - o.drop * 0.4
      const dip = 0.004 * Math.exp(-((t / 0.16) ** 2)); const a = mid + o.gap * 0.45 * e; const b = mid - o.gap * 0.55 * e - o.drop * 0.3 * e
      const rows = [[a + (o.up * e) - dip, 0.002], [a + o.up * 0.45 * e, 0.012], [a + 0.001, 0.011], [a - 0.0005, 0.003], [a - (a - b) * o.bite, 0.002], [a - (a - b) * (o.bite + 0.01), -0.002], [b + 0.0005, 0.002], [b - 0.0008, 0.011], [b - o.low * 0.5 * e, 0.014], [b - o.low * e, 0.002]]
      const z = front(x, mid) - 0.004 * t ** 8
      for (const [y, off] of rows) p.push(x, y, z + off * (0.25 + 0.75 * e) + 0.0035 * e + 0.001)
    }
    return p
  }
  const R = 10; const at = sheet(base); const ix = []; for (let i = 0; i < cols; i++) for (let j = 0; j < R - 1; j++) { const [a, b, c, d] = [i * R + j, i * R + j + 1, (i + 1) * R + j, (i + 1) * R + j + 1]; ix.push(a, b, c, b, d, c) }
  const paint = [blend(C.lip, C.skin, 0.35), C.lip, '#5a2520', '#fffaf2', '#f4ece2', '#4a1720', '#5a1c26', C.lip, blend(C.lip, '#ffffff', 0.12), blend(C.lip, C.skin, 0.35)].map(c => blend(c, c, 0))
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3)); g.setIndex(ix); g.computeVertexNormals()
  const col = new Float32Array(at.length); for (let i = 0; i <= cols; i++) for (let j = 0; j < R; j++) col.set(paint[j], (i * R + j) * 3); g.setAttribute('color', new BufferAttribute(col, 3))
  g.morphTargetsRelative = true; g.morphAttributes.position = Object.values(looks).map(l => new BufferAttribute(new Float32Array(sheet({ ...base, ...l }).map((x, i) => x - at[i])), 3))
  const o = new Mesh(g, MATS.skin); o.name = 'mouth'; o.morphTargetInfluences = Object.keys(looks).map(() => 0); o.userData.looks = Object.keys(looks); return o
}

/** The agent's sunglasses, or the maker's brass goggles; the middle between the lenses at 0. */
export function eyewear(big) {
  const b = new Bin(); detail.k = big ? 0.75 : 0.62
  if (big) {
    const lens = s => (q) => { q.moveTo(-0.079 * s, 0.05); q.quadraticCurveTo(0, 0.062, 0.09 * s, 0.055); q.quadraticCurveTo(0.098 * s, 0.0, 0.068 * s, -0.056); q.quadraticCurveTo(0.0, -0.083, -0.052 * s, -0.05); q.quadraticCurveTo(-0.082 * s, -0.012, -0.079 * s, 0.05) }
    for (const s of [1, -1]) {
      const m = place([s * 0.108, 0, 0], [0, s * 0.2, 0]); b.add('cloth', cutout(lens(s), 0.014, 0.011, 8), (x, y) => blend('#0d0c12', '#2c3350', step(y, 0.0, -0.09)), { matrix: m, line: 0.007 })
      const f = place([s * 0.108, 0, 0.0], [0, s * 0.2, 0]); for (const [x, w] of [[-0.03, 0.013], [0.004, 0.005]]) b.add('lit', cutout(poly([[x - w, -0.03], [x + w, -0.03], [x + w + 0.03, 0.036], [x - w + 0.03, 0.036]]), 0.001, 0), '#8fa9d8', { matrix: f.clone().multiply(place([0, 0, 0.0195])) })
      b.add('gloss', rope([[s * 0.198, 0.04, -0.018], [s * 0.238, 0.038, -0.09], [s * 0.262, 0.02, -0.28], [s * 0.268, -0.02, -0.33]], [0.013, 0.011, 0.01, 0.007], { per: 2, sides: 5 }), '#131218', { line: 0.004 })
    }
    b.add('gloss', rope([[-0.036, 0.032, 0.012], [0, 0.04, 0.017], [0.036, 0.032, 0.012]], 0.0105), '#131218', { line: 0.004 })
  } else {
    for (const s of [1, -1]) {
      const at = [s * 0.112, 0, 0.0]; const t = [0, s * 0.2, 0]; const m = place(at, t)
      b.add('gloss', ring(0.083, 0.019, 22), (x, y) => blend('#c48a2c', '#f6cf6a', step(y, -0.08, 0.09)), { matrix: m, line: 0.01 }); b.add('cloth', cyl(0.092, 0.1, 0.06, 18, true), '#4a332b', { matrix: m.clone().multiply(place([0, 0, -0.032], [Math.PI / 2, 0, 0])), line: 0.008 })
      b.add('gloss', new SphereGeometry(1, 18, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), (x, y) => blend('#1c6f78', '#7fe0dc', step(y, -0.07, 0.08)), { matrix: m.clone().multiply(place([0, 0, 0.0], [0, 0, 0], [0.079, 0.079, 0.026])), line: 0 })
      b.add('lit', cutout(poly([[-0.045, -0.02], [-0.022, -0.02], [0.012, 0.045], [-0.011, 0.045]]), 0.001, 0), '#e9ffff', { matrix: m.clone().multiply(place([0.0, 0, 0.0265])) })
      b.add('cloth', rope([[s * 0.2, 0, -0.05], [s * 0.285, 0.0, -0.16], [s * 0.25, 0, -0.42], [0, 0, -0.62]], 0.024, { per: 2, sides: 5 }), '#5b4036', { line: 0.008 })
    }
    b.add('gloss', rope([[-0.035, 0, 0.0], [0, 0.008, 0.008], [0.035, 0, 0.0]], 0.018), '#c48a2c', { line: 0.008 })
  }
  detail.k = 1; return b
}

export function makeHead(kind, named, head) {
  const big = kind === 'agent'; const C = FACES[kind]; const field = skull(big); const hair = big ? agentHair() : helperHair(); const all = (x, y, z) => Math.min(field(x, y, z), hair(x, y, z), limb([0, -0.3, -0.05], [0, 0.1, -0.05], 0.12)(x, y, z))
  const front = (x, y) => { let z = 0.55; while (z > 0 && field(x, y, z) > 0) z -= 0.002; return z }
  const see = open(all, 0.15); const near = (x, y, cx, cy, rx, ry) => Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2))
  const skin = (x, y, z, nx, ny, nz) => {
    const ax = Math.abs(x); let c = C.skin
    c = blend(c, C.warm, 0.34 * near(ax, y, 0.15, 0.27, 0.07, 0.06) * step(z, 0.05, 0.15) + 0.3 * near(ax, y, 0, 0.26, big ? 0.04 : 0.06, 0.035) * step(z, 0.25, 0.3) + 0.5 * step(ax, big ? 0.262 : 0.285, big ? 0.29 : 0.32))
    if (big) { const jaw = step(y, 0.235, 0.13) * step(z, -0.12, 0.02) + 0.55 * near(x, y, 0, 0.2, 0.07, 0.018) * step(z, 0.1, 0.2); c = blend(c, C.beard, 0.34 * clamp(jaw) * (1 - 0.6 * near(x, y, 0, C.mouthY, 0.06, 0.035))) } // a shadow of beard
    c = blend(c, C.dark, 0.5 * near(ax, y, C.eye[0], 0.445, 0.065, 0.03) + 0.6 * near(x, y, 0, 0.232, 0.05, 0.016) * step(-ny, 0.1, 0.6) + 0.4 * near(ax, y, 0.034, 0.33, 0.014, 0.07) * step(z, 0.2, 0.24) + 0.3 * near(ax, y, C.eye[0], 0.345, 0.05, 0.012) * (big ? 0.6 : 1.4))
    const k = see(x, y, z, nx, ny, nz); return shade(blend(c, C.dark, 0.75 * (1 - k)), 0.8 + 0.2 * k)
  }
  const b = new Bin(); const cover = big ? (x, y, z) => !(y > 0.7 || (z < 0.02 && y > 0.45) || z < -0.2) : (x, y, z) => z > -0.28
  const LO = [-0.4, -0.12, -0.45]; const HI = [0.4, 0.95, 0.42]
  b.add('skin', surface(field, LO, HI, big ? 0.0275 : 0.033, cover), skin, { coarse: surface(field, LO, HI, big ? 0.041 : 0.048, cover), ink: '#3a1d1a' })
  const hs = open(hair, 0.09)
  if (big) b.add('hair', surface(hair, LO, HI, 0.031, (x, y, z) => z > -0.3), (x, y, z, nx, ny, nz) => { const k = hs(x, y, z, nx, ny, nz); return blend(shade(C.hair, 0.35 + 0.65 * k * k), C.shine, 0.62 * step(k, 0.72, 1) * step(ny * 0.8 + nz * 0.35 - nx * 0.35, 0.35, 0.95) * step(y, 0.62, 0.8)) }, { coarse: surface(hair, LO, HI, 0.052, (x, y, z) => z > -0.3) })
  else b.add('hair', surface(hair, [-0.5, 0.1, -0.4], [0.5, 0.75, 0.2], 0.03), (x, y, z, nx, ny, nz) => shade(blend(C.hair, '#8b94ab', 0.8 * (1 - hs(x, y, z, nx, ny, nz))), 1), { coarse: surface(hair, [-0.5, 0.1, -0.4], [0.5, 0.75, 0.2], 0.037) })
  b.into(head, 'headmesh')
  if (big) { const l = named(new Group(), 'lock', head); l.position.set(-0.03, 0.655, 0.21); new Bin().add('hair', rope([[0.0, 0.02, -0.02], [0.028, 0.02, 0.03], [0.066, -0.02, 0.045], [0.088, -0.068, 0.028]], [0.024, 0.022, 0.014, 0.003]), (x, y) => blend(C.hair, C.shine, 0.35 * step(y, 0, 0.03)), { line: 0.007 }).into(l, 'lockmesh') }
  // eyes: a ball between two lids that turn on the line through its corners, so the slit is an almond
  for (const [S, s] of [['R', 1], ['L', -1]]) {
    const r = C.eyeR; const eye = named(new Group(), `eye${S}`, head); eye.position.set(s * C.eye[0], C.eye[1], front(s * C.eye[0], C.eye[1]) - r * 0.62); eye.rotation.set(-0.05, s * 0.16, s * 0.07); eye.scale.set(1.16, 1, 1)
    new Bin().add('gloss', ball(12), (x, y, z) => blend('#ffffff', '#c9b6b0', 0.7 * step(y / r, 0.15, 0.7)), { size: r, line: 0 }).into(eye, `ball${S}`)
    const look = named(new Group(), `look${S}`, eye); const capOf = (a) => new SphereGeometry(1, 14, 3, 0, Math.PI * 2, 0, a).rotateX(Math.PI / 2)
    new Bin().add('gloss', capOf(0.62), (x, y) => blend(blend(C.iris, '#10131c', 0.55), C.iris, step(y / r, 0.35, -0.5)), { size: r * 1.012, line: 0 }).add('gloss', capOf(0.31), '#0b0a0e', { size: r * 1.03, line: 0 }).add('lit', ball(6), '#ffffff', { at: [-0.012, 0.016, Math.sqrt((r * 1.03) ** 2 - 0.0004)], size: [0.0085, 0.0085, 0.002] }).into(look, `iris${S}`)
    const lid = (name, up) => { const o = named(new Group(), `${name}${S}`, eye); const g = new SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2); if (!up) g.rotateX(Math.PI); const q = r * 1.075; const n = new Bin().add('skin', g, (x, y) => (up ? blend(C.skin, C.dark, 0.35) : blend(C.skin, C.dark, 0.22)), { size: q, line: 0 }); const edge = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * i / 8; return [Math.cos(a) * q, 0, Math.sin(a) * q] }); n.add('lit', rope(edge, up ? [0.003, 0.006, 0.0085, 0.0095, 0.0095, 0.0095, 0.0085, 0.006, 0.003] : 0.0028, { sides: 4, per: 1 }), up ? '#1b1013' : '#8a4d3d'); n.into(o, `${name}mesh${S}`); return o }
    lid('lidU', true); lid('lidD', false)
    const brow = named(new Group(), `brow${S}`, head); const by = C.eye[1] + (big ? 0.088 : 0.09); brow.position.set(s * C.eye[0], by, front(s * C.eye[0], by)); const f = (x, y) => front(s * C.eye[0] + x, by + y) - brow.position.z
    const pts = [[-0.072, -0.012], [-0.03, 0.002], [0.025, 0.014], [0.088, -0.006]].map(([x, y]) => [s * x, y, f(s * x, y) + 0.004])
    new Bin().add('hair', rope(pts, big ? [0.013, 0.0175, 0.0155, 0.004] : [0.02, 0.028, 0.026, 0.008], { per: 3 }), big ? shade(C.hair, 0.72) : '#dfe2ea', { line: big ? 0 : 0.007 }).into(brow, `browmesh${S}`)
  }
  const lips = mouth(field, C); named(lips, 'mouth', head)
  if (!big) { const t = named(new Group(), 'tache', head); t.position.set(0, 0.198, front(0, 0.198) + 0.004); const n = new Bin(); for (const s of [1, -1]) n.add('hair', rope([[s * 0.002, 0.008, 0.014], [s * 0.06, 0.0, 0.026], [s * 0.125, -0.036, -0.012], [s * 0.185, -0.03, -0.05], [s * 0.218, 0.022, -0.06], [s * 0.202, 0.052, -0.05]], [0.026, 0.045, 0.037, 0.024, 0.013, 0.004], { per: 3, sides: 8 }), (x, y) => blend('#aab2c6', '#ffffff', step(y, -0.05, 0.02)), { line: 0.01 }); n.into(t, 'tachemesh') }
  // soot of a bang
  const soot = named(new Group(), 'soot', head); { const n = new Bin(); for (const [x, y, w, h, a] of [[-0.13, 0.25, 0.06, 0.03, 0.5], [0.15, 0.22, 0.05, 0.032, -0.5], [0.06, 0.56, 0.075, 0.03, 0.15], [-0.1, 0.55, 0.04, 0.02, -0.3], [0.03, 0.07, 0.045, 0.02, 0.1], [0.0, 0.29, 0.03, 0.02, 0]]) n.add('cloth', ball(7), '#3b3338', { at: [x, y, front(x, y)], turn: [-0.2, Math.atan2(x, 0.25), a], size: [w, h, 0.009], line: 0 }); n.into(soot, 'sootmesh') }
  return { front, C }
}
