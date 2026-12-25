// What the two act out: small stories with a set-up, a snap, an answer and the way back to rest. `add(name, seconds, clock => pose)`:
// act.mjs has the words of the clock, people.mjs says what a pose and an arm pose are.
// Places: the chin is at y -0.13, the eyes at 0.34, the picture ends near y -1.1 and 1.1 and x -1 and 1. An arm pose is written for
// the right of the picture; for the left one x is turned round. On the head: chin 0, mouth 0.16, eyes 0.4.
import { clamp, ease, move, TAU } from './act.mjs'

const S = Math.sin; const lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t)
// ---------- arms ----------
const SIDE = { p: [0.6, -1.42, 0.06], f: [0, -1, 0.05], n: [-1, 0, 0], g: 'relax' }
/** Hands near the belly, just out of the picture. */
const LOW = { p: [0.4, -1.3, 0.34], f: [-0.4, -0.1, 0.9], n: [-0.8, 0, -0.5], g: 'relax' }
/** Fist on the hip. */
const HIP = { p: [0.62, -1.18, 0.05], f: [-0.7, -0.6, 0.2], n: [-0.2, 0, -1], pole: [1, -0.1, -0.5], g: 'fist' }
/** Upright in front, the hand round a stick, the thumb up. */
const hold = (x, y, z, more = {}) => ({ tip: 'grip', p: [x, y, z], f: [-0.55, 0.12, 0.8], n: [-0.8, 0.05, -0.55], g: 'hold', ...more })
const pinch = (x, y, z, more = {}) => ({ tip: 'pinch', p: [x, y, z], f: [-0.55, 0.55, 0.45], n: [-0.6, 0.0, -0.75], g: 'pinch', ...more })
/** Holds the side of something flat in front of him. */
const edge = (x, y, z, more = {}) => ({ tip: 'grip', p: [x, y, z], f: [-0.45, 0.35, 0.6], n: [-0.85, 0, 0.1], g: 'cup', ...more })
/** Fingers down, over keys. */
const keysAt = (x, y, z, more = {}) => ({ tip: 'index', p: [x, y, z], f: [-0.15, -0.6, 0.65], n: [0, -0.75, -0.65], pole: [1, -0.5, -0.4], g: 'claw', ...more })
const atEar = { on: 'head', tip: 'index', p: [0.3, 0.36, 0.05], f: [-0.45, 0.85, 0.05], n: [-0.6, -0.3, 0.55], pole: [1, -0.7, 0], g: 'point' }
const onChin = { on: 'head', tip: 'pinch', p: [0.05, 0.03, 0.3], f: [-0.65, 0.65, 0.1], n: [-0.35, -0.35, -0.85], pole: [0.8, -1, 0.1], g: 'pinch' }
const openUp = (x, y, z, more = {}) => ({ tip: 'palm', p: [x, y, z], f: [0.15, 0.1, 1], n: [0, 1, 0.1], g: 'flat', ...more })
/** A finger on the middle of the glasses, and a hand on their side. */
const push = { on: 'head', tip: 'index', p: [0.03, 0.36, 0.42], f: [-0.5, 0.8, 0.1], n: [-0.5, 0, -0.8], pole: [1, -0.8, 0.1], g: 'point' }
const atGlasses = pinch(0.235, 0.4, 0.3, { on: 'head', f: [-0.35, 0.8, -0.2], n: [-0.7, 0, -0.5] })

// ---------- things ----------
const shades = (k = 0, more = {}) => ({ shades: { shades: k, ...more } })
const goggles = shades
const inMouth = { on: 'head', at: [0.05, 0.158, 0.262], dir: [0.42, -0.1, 0.9] }
/** The cigar: `m` 0 in the mouth, 1 in the hand on the right, where it points along `dir`. */
const cigar = (m = 0, dir = [0.35, 0.75, 0.55]) => ({ cigar: { ...inMouth, to: { on: 'R', free: true, dir, at: dir.map(v => -v * 0.07) }, mix: m } })
const ember = k => ({ ember: { size: 0.75 + 0.7 * k } })
const smoke = (c, { on = 'world', x = 0, y = 0, z = 0, n = 2, up = 0.5, side = 0.1, size = 0.07, k = 1 } = {}) => Object.fromEntries([0, 1].map((i) => { const f = c.lap(n, i / 2); return [`wisp${i}`, { on, free: true, at: [x + side * f + 0.04 * S(f * 6 + i), y + up * f, z], turn: [0, 0, 0.5 * S(f * 4 + i * 2)], size: k * size * Math.min(1, f * 5, (1 - f) * 3) * (0.6 + 0.8 * f) }] }))
/** Clouds that swell and go: from time `a`, one after the other. */
const clouds = (c, a, { x = 0, y = 0, z = 0.4, long = 1.2, gap = 0.12, dx = 0.25, dy = 0.3, size = 0.16, n = 4, on = 'world' } = {}) => Object.fromEntries(Array.from({ length: n }, (_, i) => { const f = (c.t - a - i * gap) / long; const s = i % 2 ? 1 : -1; return f <= 0 || f >= 1 ? null : [`puff${i}`, { on, free: true, at: [x + s * dx * (0.3 + 0.35 * i) * ease(f * 1.6), y + dy * f + 0.05 * i, z], turn: [0, 0, s * f], size: size * Math.min(1, f * 7) * (1 - f) ** 0.6 * (0.7 + 0.8 * f) }] }).filter(Boolean))
const zeds = (c, x = 0.42, y = 0.75, n = 1) => Object.fromEntries([0, 1, 2].map((i) => { const f = c.lap(n, i / 3); return [`zed${i}`, { on: 'head', free: true, at: [x - 0.3 * f + 0.05 * S(f * 7), y + 0.3 * f, 0.2], turn: [0, 0, 0.25 * S(f * 7)], size: (0.55 + 0.75 * f) * Math.min(1, f * 6, (1 - f) * 5) }] }))
const bang = (c, a, b, x = -0.68, y = 0.36, z = 0.1) => { const k = c.pop(a, b, 0.25, 0.35, 0.2); return k <= 0.01 ? {} : { bang: { at: [x, y + 0.05 * c.hop(0.6), z], turn: [0, 0, 0.1 * c.wave(0.6)], size: k * (1 + 0.1 * c.hop(0.6)) } } }
const glint = (c, a, at = [0.17, 0.47, 0.4]) => { const k = 1 - Math.abs(c.t - a - 0.18) / 0.18; return k <= 0 ? {} : { ting: { on: 'head', at, turn: [0, 0, 2.2 * (c.t - a)], size: 1.5 * k } } }

export const MOVES = {}
const add = (name, seconds, tell) => { MOVES[name] = move(name, seconds, tell) }

// ==================== the agent ====================
// ---------- idle ----------
/** A long draw, three rings, and a tap for the ash. */
add('Smoke', 7, (c) => {
  const up = c.on(0.5, 1.95, 0.6, 0.6); const draw = c.on(1.15, 1.8, 0.2, 0.2); const blow = c.on(2.75, 4.35, 0.35, 0.5); const tap = c.boing(5.7, 0.05, 4, 7)
  const rings = Object.fromEntries([0, 1, 2].map((i) => { const f = (c.t - 3.0 - i * 0.42) / 2.3; return f <= 0 || f >= 1 ? null : [`ring${i}`, { on: 'chest', at: [-0.1 - 0.62 * ease(f * 0.8 + 0.1), 0.24 + 0.55 * f + 0.02 * S(f * 9), 0.42], turn: [0.35, -0.7 + 0.3 * f, 0.1], size: (0.5 + 1.35 * f) * Math.min(1, f * 9, (1 - f) * 4) }] }).filter(Boolean))
  return {
    twist: 0.1 - 0.12 * blow, side: 0.03 - 0.05 * blow, bow: -0.05 * blow + 0.03 * draw, yaw: 0.1 - 0.05 * up - 0.42 * blow, nod: 0.03 + 0.06 * up - 0.24 * blow, roll: 0.05 - 0.13 * blow, y: 0.015 * draw, shrug: 0.25 * draw, brow: 0.5 * blow - 0.2 * draw,
    mouth: { smirk: 1 - up * 0.7 - blow, oh: 0.95 * blow * (0.8 + 0.2 * c.wave(0.42)) + 0.35 * draw },
    R: c.arm([0.5, pinch(0.1, 0.12, 0.62, { on: 'head', f: [-0.72, 0.6, -0.2], g: 'fine' }), 0.6, 0, 0.05], [1.95, pinch(0.5, -0.5 + tap, 0.48, { f: [-0.35, 0.7, 0.5], g: 'fine' }), 0.7, 0.08]), L: [[SIDE, 1]],
    things: { ...shades(), ...cigar(1, lerp([0.3, 0.8, 0.5], [0.42, -0.1, 0.9], up)), ...rings, ...smoke(c, { x: 0.58, y: -0.32, z: 0.5, n: 3, up: 0.5, k: 1 - c.on(0.3, 4.6, 0.3) }), ...glint(c, 5.0) }, parts: ember(draw)
  }
})
/** One cuff, the other cuff, the tie, and a look: perfect. */
add('Cuffs', 6.4, (c) => {
  const one = c.on(0.3, 1.9, 0.45); const two = c.on(2.1, 3.6, 0.45); const tie = c.on(3.8, 5.3, 0.45, 0.5); const tug = one * c.wave(0.32) * 0.03; const tug2 = two * c.wave(0.32) * 0.03; const sway = tie * S(Math.max(0, c.t - 4.0) * 9) * Math.exp(-Math.max(0, c.t - 4.0) * 0.7)
  const give = s => ({ p: [0.2, -0.62 + 0.02 * s, 0.5], f: [-0.95, 0.12, 0.2], n: [0, -0.3, -1], pole: [1, -0.4, -0.1], g: 'fist' }); const take = s => pinch(-0.02, -0.62 + s, 0.6, { f: [-0.8, 0.2, 0.0], n: [-0.1, -0.5, -0.85], pole: [1, -0.5, 0] })
  return {
    twist: 0.14 * one - 0.14 * two, yaw: -0.18 * one + 0.18 * two, nod: 0.2 * (one + two) - 0.12 * tie, roll: 0.09 * one - 0.09 * two + 0.1 * sway, side: 0.05 * two - 0.05 * one + 0.02 * sway, shrug: 0.2 * tie, tieSide: 0.12 * sway, brow: 0.5 * tie, mouth: { smirk: 0.6 + 0.6 * tie },
    L: c.arm([0.3, give(0), 0.5], [2.05, take(tug2), 0.5], [3.75, { p: [0.3, -0.72, 0.42], f: [-0.8, 0.1, 0.4], n: [-0.3, -0.2, -1], g: 'relax' }, 0.45], [5.35, SIDE, 0.7]), R: c.arm([0.3, take(tug), 0.5], [2.05, give(0), 0.5], [3.75, pinch(0.02 + 0.03 * sway, -0.36, 0.5, { f: [-0.7, 0.6, -0.1], n: [-0.4, -0.3, -0.9] }), 0.5], [5.35, SIDE, 0.7]),
    things: { ...shades(), ...glint(c, 5.0) }
  }
})
/** A coin walks over his knuckles, flies up, and he catches it without looking. */
add('CoinRoll', 5.4, (c) => {
  const toss = c.t > 2.9 && c.t < 4.1; const f = clamp((c.t - 2.9) / 1.2); const walk = c.on(0.2, 2.6, 0.2); const got = c.boing(4.1, 0.09, 3, 6); const wind = c.on(2.55, 2.85, 0.25, 0.08); const y = -0.36 - 0.09 * wind + 0.06 * c.on(2.86, 3.1, 0.08, 0.3) - got
  return {
    twist: 0.12, side: 0.03 * c.wave(2.7), tilt: 0.02 * c.wave(2.7), yaw: -0.06 - 0.3 * c.on(2.8, 4.6, 0.3, 0.5), nod: 0.1 * walk - 0.1 * c.on(2.8, 4.3, 0.2, 0.3), roll: 0.08 * c.on(3.0, 4.6, 0.3, 0.4), brow: 0.7 * c.on(4.1, 5.0, 0.12, 0.3), y: -0.02 * wind, mouth: { smirk: 0.7 + 0.5 * c.on(4.1, 5.1, 0.2, 0.3) }, L: [[HIP, 1]],
    R: [[{ tip: 'knuckle', p: [0.52, y, 0.5], f: [-0.85, 0.28, 0.3], n: [0.1, -0.9, 0.25], pole: [1, -0.8, 0], g: [1.0 - 0.2 * walk * c.wave(0.3), 1, 1.0 + 0.2 * walk * c.wave(0.3), 1, 0.9, 0.9, 0.9, 0.9, 0, 0.4, 0.4, 0.4] }, 1]],
    things: { ...shades(), coin: toss ? { at: [0.44 - 0.02 * f, -0.26 + 3.92 * f * (1 - f) - 0.03 * f, 0.55], turn: [f * 21, 0.4, 0], size: 1.25 } : { on: 'R', tip: 'knuckle', at: [0.055, 0.03, 0.055 - 0.11 * (walk > 0.5 ? Math.abs(((c.t * 0.9) % 2) - 1) : 0.5)], turn: [0, 0, c.t < 2.7 ? c.t * 5 : 0], size: 1.2 }, ...glint(c, 4.2) }
  }
})
/** Nods off behind the glasses, jerks awake; nobody saw that. */
add('NodOff', 6.6, (c) => {
  const d = c.t < 3.5 ? ease(c.t / 3.4) : 1 - ease((c.t - 3.5) / 0.1); const up = c.on(3.5, 4.5, 0.09, 0.4); const look = c.on(4.0, 5.2, 0.15, 0.3); const fix = c.on(5.05, 6.3, 0.2, 0.2); const sag = d * d
  return {
    y: -0.07 * sag + 0.05 * up + c.boing(3.55, 0.05, 3), squash: -0.03 * sag + 0.03 * up, side: 0.09 * sag, bow: 0.1 * sag - 0.05 * up, nod: 0.5 * sag - 0.12 * up + c.boing(3.55, -0.12, 3), roll: 0.26 * sag - 0.02, yaw: 0.12 * sag + look * 0.42 * S((c.t - 4.0) * 5.4) * (1 - fix), lids: 1.25, brow: 1.1 * up - 0.4 * sag, shrug: 0.5 * up,
    mouth: { smirk: 0.6 * (1 - sag) * (1 - up) + 0.4 * fix, oh: 0.35 * sag * (0.5 + 0.5 * c.wave(1.1)) + 0.4 * up }, L: [[SIDE, 1]],
    R: c.arm([4.7, push, 0.35, 0], [5.6, SIDE, 0.7]), things: { ...shades(c.t < 5.05 ? 0.95 * ease(c.t / 3.4) ** 2 : 0.95 * (1 - ease((c.t - 5.05) / 0.2))), ...glint(c, 5.6) }
  }
})
/** Combs the hair back; the front lock has other ideas; blows it up. */
add('Comb', 6, (c) => {
  const s = c.on(0.7, 2.9, 0.2, 0.3) * (0.5 - 0.5 * Math.cos((c.t - 0.7) / 2.2 * TAU * 2)); const blow = c.on(3.9, 4.6, 0.15, 0.3); const pleased = c.on(4.7, 5.6, 0.25, 0.4); const arm = c.on(0.3, 3.0, 0.4)
  return {
    twist: -0.1, yaw: -0.18 + 0.1 * s, nod: 0.02 - 0.14 * s + 0.08 * c.on(3.3, 3.9) - 0.08 * blow, roll: -0.12 * arm, side: 0.04 * s, shrugR: 0.5 * arm, brow: 0.4 + 0.6 * pleased, mouth: { smirk: 0.6 * (1 - blow) + 0.5 * pleased, oh: 0.8 * blow }, L: [[SIDE, 1]],
    R: c.arm([0.1, pinch(0.3 + 0.06 * s, 0.72 + 0.12 * S(s * 3.1), 0.33 - 0.3 * s, { on: 'head', f: [-0.6, 0.35, -0.3], n: [-0.5, -0.6, -0.3], pole: [1, -0.2, 0.2] }), 0.6, 0], [3.0, pinch(0.55, -0.6, 0.45), 0.6], [4.9, SIDE, 0.6]),
    things: { ...shades(), ...(c.t > 0.05 && c.t < 5.3 ? { comb: { on: 'R', free: true, dir: lerp([0, 0.95, 0.2], [-0.9, 0.12 + 0.2 * s, 0.3], arm), turn: [0, 0.3, 0], size: Math.min(1, c.t * 4, (5.3 - c.t) * 4) } } : {}), ...glint(c, 4.8) },
    parts: { lock: { turn: [-0.5 * s + 0.5 * c.pop(3.1, 4.0, 0.12, 0.5, 0.1) - 1.1 * c.pop(4.0, 4.4, 0.1, 0.3, 0.5) + c.boing(4.9, 0.3, 3), 0, 0] } }
  }
})
// ---------- thinking ----------
/** The watch throws the world into the air; he turns it with a finger. */
add('Hologram', 6.4, (c) => {
  const on = c.pop(0.7, 5.6, 0.35, 0.15, 0.25); const flick = c.on(2.3, 2.6, 0.12, 0.3) + c.on(3.9, 4.2, 0.12, 0.3); const turn = 2.1 * ease((c.t - 2.35) / 1.1) + 2.1 * ease((c.t - 3.95) / 1.1) + 0.35 * c.t
  const ready = { tip: 'index', p: [-0.2, 0.02, 0.62], f: [-0.8, 0.5, 0.1], n: [-0.3, -0.7, -0.5], pole: [1, -0.6, 0.1], g: 'point' }; const done = { ...ready, p: [-0.02, 0.1, 0.62], f: [-0.6, 0.75, 0.1] }
  return {
    twist: -0.1, side: -0.04, yaw: -0.28 * c.on(0.4, 5.7, 0.4), nod: 0.1 * c.on(0.4, 5.7, 0.4), roll: -0.1 + 0.12 * c.on(4.5, 5.5), brow: 0.4 + 0.5 * flick, mouth: { smirk: 0.5 + 0.5 * c.on(4.6, 5.6) },
    L: c.arm([0.1, { p: [0.36, -0.72, 0.5], f: [-0.9, 0.25, 0.2], n: [0, -1, 0.1], pole: [1, -0.6, 0], g: 'fist' }, 0.6], [5.7, SIDE, 0.65]), R: c.arm([0.9, onChin, 0.6, 0], [2.0, ready, 0.32], [2.35, done, 0.16, 0.2], [3.6, ready, 0.32], [3.95, done, 0.16, 0.2], [4.5, onChin, 0.5, 0], [5.7, SIDE, 0.6]),
    things: { ...shades(), globe: { at: [-0.5, 0.05 + 0.02 * c.wave(1.6), 0.5], turn: [0.3, -turn, 0.15], size: 1.15 * on }, ray: { at: [-0.42, -0.62, 0.5], dir: [-0.12, 1, 0], size: [on, 0.52 * Math.max(on, 0.01), on] } }
  }
})
/** An idea! No. */
add('Ponder', 6.2, (c) => {
  const idea = c.pop(2.5, 3.5, 0.14, 0.2, 0.15); const nah = c.on(3.6, 4.7, 0.25, 0.4); const tap = c.on(0.4, 2.4, 0.2, 0.1) * c.hop(0.42)
  return {
    twist: 0.14 - 0.1 * idea, tilt: -0.02 + 0.03 * c.wave(3.1), side: 0.04, yaw: 0.34 - 0.4 * idea - 0.28 * nah + nah * 0.16 * S((c.t - 3.7) * 11), nod: -0.1 - 0.1 * idea + 0.22 * nah, roll: 0.1 - 0.14 * idea, y: 0.05 * idea, shrug: 0.4 * idea, brow: 0.3 + 0.9 * idea - 0.8 * nah, mouth: { oh: 0.35 * idea, smirk: 0.5 * (1 - idea) * (1 - nah), down: nah * 0.6 },
    L: [[{ p: [0.12, -0.82, 0.45], f: [-0.95, 0.1, 0.1], n: [0, -0.2, -1], pole: [1, -0.5, 0], g: 'relax' }, 1]], R: c.arm([5.3, pinch(0.17, 0.05 + 0.02 * tap, 0.36, { on: 'head', f: [-0.55, 0.8, 0], n: [-0.6, -0.2, -0.7], g: 'fine' }), 0.6, 0], [2.45, { tip: 'pinch', p: [0.62, 0.12, 0.42], f: [0.05, 1, 0.1], n: [-0.4, 0, 0.9], pole: [0.8, -1, 0], g: 'fine' }, 0.2, 0.15], [3.6, pinch(0.55, -0.62, 0.5, { g: 'fine' }), 0.5]),
    things: { ...shades(0.35 * idea), ...cigar(1, lerp([0.55, 0.65, 0.5], [0.3, 0.9, 0.4], idea)), ...smoke(c, { x: 0.32, y: 0.42, z: 0.4, n: 2, up: 0.45, side: 0.12, k: 1 - c.on(2.1, 5.9, 0.3) }), ...(idea > 0.02 ? { ting: { at: [0.72, 0.6, 0.3], turn: [0, 0, c.t * 1.5], size: 1.9 * idea } } : {}) }, parts: ember(0.5 + 0.5 * c.wave(0.8))
  }
})
/** Takes the glasses off, breathes on them, wipes, checks them against the light. The eyes are blue, by the way. */
add('Polish', 7.2, (c) => {
  const off = c.on(0.55, 6.0, 0.3, 0.3); const huff = c.on(1.4, 1.95, 0.2, 0.15); const wipe = c.on(2.3, 4.0, 0.25, 0.2); const check = c.on(4.25, 5.35, 0.35, 0.3); const w = wipe * c.wave(0.36); const low = c.on(1.1, 4.1, 0.4, 0.4)
  return {
    twist: 0.06 * w, side: 0.02 * w, yaw: 0.1 * check - 0.04, nod: 0.24 * low - 0.16 * check, roll: 0.06 + 0.024 * w - 0.1 * check, lookY: -0.75 * low + 0.5 * check, lookX: 0.1 * check, squint: 0.7 * check, lids: 0.92 - 0.25 * huff, brow: 0.3 * off, browR: 0.6 * check, frown: 0.35 * check, mouth: { oh: 0.75 * huff, smirk: 0.5 * (1 - huff) + 0.4 * c.on(5.4, 6.6) }, blinks: [0.25, 0.77],
    R: c.arm([0.1, atGlasses, 0.45, 0], [0.75, pinch(0.32, -0.32, 0.6), 0.5], [2.1, pinch(0.32 - 0.02 * w, -0.44, 0.62), 0.4], [4.15, pinch(0.42, 0.28, 0.62), 0.45], [5.5, atGlasses, 0.5, 0], [6.3, SIDE, 0.6]),
    L: c.arm([1.6, pinch(0.05 + 0.1 * w, -0.42 - 0.02 * w, 0.68, { f: [-0.85, 0.3, 0.15], n: [-0.2, -0.6, -0.7], pole: [1, -0.6, 0.1] }), 0.55], [4.2, { ...LOW, g: 'fist' }, 0.5], [6.2, SIDE, 0.6]),
    things: { shades: { shades: 0, to: { on: 'R', free: true, at: [-0.27, 0.0, 0.03], turn: [0.05 + 0.3 * check, 0.12 + 0.1 * w, 0.05 * w], size: 1.16 }, mix: off }, ...(c.t > 1.7 && c.t < 4.6 ? { square: { on: 'L', free: true, at: [0, 0, 0.03], turn: [0, 0, 0.3 * w], size: Math.min(1, (c.t - 1.7) * 5, (4.6 - c.t) * 5) } } : {}), ...glint(c, 6.4) }
  }
})
/** Weighs up two chess moves; then he sees it. */
add('Chess', 5.8, (c) => {
  const x = c.keys([0.2, -0.14, 0.7, 0.05], [1.6, 0.36, 0.6, 0.1], [2.9, 0.1, 0.5, 0.1]); const down = c.on(3.7, 5.0, 0.16, 0.5); const near = c.on(3.1, 3.7, 0.4, 0.1)
  return {
    twist: 0.35 * x - 0.05, side: 0.12 * x, yaw: 0.6 * x - 0.02, nod: 0.12 + 0.12 * near - 0.1 * down, roll: -0.2 * x + 0.06, z: 0.12 * near, frown: 0.6 * near, brow: 0.7 * down, y: 0.03 * near + c.boing(3.8, -0.04, 3, 5), mouth: { smirk: 0.4 + 0.8 * down, down: 0.4 * near },
    L: [[onChin, 1]], R: [[pinch(0.3 + 0.75 * x, -0.42 + 0.12 * near - 0.12 * down + 0.05 * c.hop(1.4), 0.62, { f: [-0.5, 0.35, 0.5] }), 1]], things: { ...shades(), king: { on: 'R', free: true, at: [-0.04, 0.02, 0.05], turn: [0, 0.4 * x, 0.15 * c.wave(1.9) * (1 - down) - 0.3 * x], size: 1.15 }, ...glint(c, 4.0) }
  }
})
// ---------- running ----------
/** Cuts steel with his watch, as if it were cake. */
add('LaserWatch', 5, (c) => {
  const k = clamp((c.t - 0.8) / 2.7); const on = c.on(0.7, 3.5, 0.08, 0.08); const s = ease(k); const b = s * (1 - ease((c.t - 3.8) / 0.8)); const X = 0.12 - 0.42 * s; const Y = -0.36; const blow = c.on(3.8, 4.4, 0.2, 0.25); const from = [0.36 - 0.18 * s, -0.12, 0.66]; const till = [X, Y, 0.72]; const d = till.map((v, i) => v - from[i]); const l = Math.hypot(...d)
  return {
    twist: 0.06 - 0.12 * b, side: 0.03, bow: 0.05 + 0.02 * on, yaw: -0.02 - 0.18 * b, nod: 0.2 - 0.1 * blow, roll: 0.07, frown: 0.4 * on, x: 0.004 * on * c.shake(13), mouth: { smirk: 0.8 * (1 - blow), oh: 0.8 * blow }, brow: 0.6 * c.on(4.3, 4.8),
    L: [[edge(0.36, -0.5, 0.62), 1]], R: c.arm([4.5, { p: [0.5 - 0.18 * b, -0.17, 0.6], f: [-0.9, -0.15, 0.2], n: [0, -0.9, 0.3], pole: [1, 0.1, 0], g: 'fist' }, 0.5], [3.6, { p: [0.36, -0.02, 0.56], f: [-0.8, 0.5, 0.1], n: [-0.2, -0.6, -0.8], pole: [1, -0.4, 0], g: 'fist' }, 0.4]),
    things: { ...shades(), ...cigar(0), plate: { on: 'chest', at: [-0.1, -0.4, 0.66], turn: [-0.35, 0, 0], size: 1.12 }, ...(on > 0.1 ? { beamline: { at: from, dir: d, size: [1.2, l, 1.2] }, sparks: { at: till, turn: [0, 0, 7 * c.t], size: 0.9 + 0.5 * c.hop(0.13) }, ...smoke(c, { x: X, y: Y + 0.08, z: 0.7, n: 4, up: 0.4 }) } : {}) }, parts: { cut: { at: [0.19 - 0.19 * s, 0, 0], size: [Math.max(0.01, c.t < 4.5 ? s : 1 - ease((c.t - 4.5) / 0.4)), 1, 1] }, ...ember(0.4) }
  }
})
/** Two screens of light: pulls, throws, and one last tap. */
add('Swipe', 5.2, (c) => {
  const a = c.keys([0.5, 1, 0.5, 0.12], [2.2, 0, 0.35, 0.08]); const b = c.keys([1.3, 1, 0.45, 0.12], [4.4, 0, 0.35, 0.05]); const tap = c.on(3.3, 3.5, 0.1, 0.2) + c.on(3.75, 3.95, 0.1, 0.2); const flat = (x, y, z, f, n, g) => ({ tip: 'palm', p: [x, y, z], f, n, pole: [1, -0.7, 0], g })
  return {
    twist: 0.2 * a * (1 - b) - 0.18 * b, yaw: -0.3 * a * (1 - b) + 0.26 * b * (1 - 0.4 * tap), roll: 0.08 * b - 0.08 * a, side: 0.07 * b - 0.05 * a, nod: 0.02 + 0.06 * tap, z: 0.05 * tap, brow: 0.5 * tap, mouth: { smirk: 0.6 + 0.4 * tap },
    L: c.arm([0.1, flat(0.2, -0.3, 0.62, [-0.3, 0.9, 0.2], [0.2, -0.1, 1], 'flat'), 0.4], [0.5, flat(0.62, -0.18, 0.6, [-0.1, 0.95, 0.2], [0.3, -0.1, 1], 'open'), 0.45, 0.12], [2.2, flat(0.8, -0.55, 0.5, [0.5, 0.8, 0.2], [0.6, -0.1, 0.8], 'open'), 0.3, 0.1], [2.9, SIDE, 0.6]),
    R: c.arm([0.9, flat(0.18, -0.3, 0.64, [-0.3, 0.9, 0.2], [0.2, -0.1, 1], 'flat'), 0.4], [1.3, flat(0.62, -0.2, 0.6, [-0.1, 0.95, 0.2], [0.3, -0.1, 1], 'open'), 0.45, 0.12], [2.8, { tip: 'index', p: [0.52 - 0.06 * tap, -0.12 + 0.03 * tap, 0.72 - 0.1 * tap], f: [-0.4, 0.75, -0.2], n: [-0.3, -0.4, -0.8], pole: [1, -0.5, 0.2], g: 'point' }, 0.45], [4.3, SIDE, 0.6]),
    things: { ...shades(), ...cigar(0), paneA: { at: [-0.62 - (c.t > 2 ? 0.3 * (1 - a) : 0), 0.08 + 0.02 * c.wave(1.7), 0.42], turn: [0, 0.4, 0], size: a }, paneB: { at: [0.66, 0.08 - 0.02 * c.wave(1.7), 0.42], turn: [0, -0.4, 0], size: b * (1 + 0.06 * tap) } }, parts: ember(0.4)
  }
})
/** Click, click: whatever is in that case, it is bright. */
add('Briefcase', 6, (c) => {
  const o = c.pop(1.5, 5.0, 0.4, 0.12, 0.16); const click = c.boing(1.0, 0.03, 5, 9) + c.boing(1.25, 0.03, 5, 9); const reach = c.on(2.9, 3.9, 0.4, 0.4); const shut = c.boing(5.05, -0.05, 3, 6); const lock = { tip: 'index', p: [0.27, -0.62 + click, 0.8], f: [-0.2, -0.3, 0.8], n: [-0.5, -0.8, -0.2], g: 'cup' }
  return {
    y: 0.03 * o + shut, z: -0.1 * o, bow: 0.05 - 0.1 * o + 0.06 * reach, nod: 0.3 - 0.22 * o + 0.18 * reach, yaw: 0.06 * c.wave(3) * o, roll: 0.05 * o - 0.1 * reach, brow: 1.1 * c.on(1.55, 2.6, 0.12, 0.5) + 0.2 * o, shrug: 0.25 * c.on(1.55, 2.2, 0.12, 0.4), mouth: { smirk: 0.5 + 0.5 * reach, oh: 0.4 * c.on(1.6, 2.3, 0.12, 0.3) },
    L: c.arm([0.1, lock, 0.5], [1.45, edge(0.42, -0.68, 0.62), 0.35]), R: c.arm([0.1, lock, 0.5], [1.45, edge(0.42, -0.68, 0.62), 0.35], [2.8, { tip: 'palm', p: [0.12, -0.5, 0.52], f: [-0.4, -0.75, 0.3], n: [-0.6, -0.3, -0.5], pole: [1, 0.1, -0.2], g: 'cup' }, 0.45], [3.9, edge(0.42, -0.68, 0.62), 0.4]),
    things: { ...shades(0.8 * c.pop(1.6, 4.6, 0.15, 0.1)), case: { on: 'chest', at: [0, -0.72, 0.62], turn: [0.05, 0, 0.02 * c.shake(8) * c.on(0.9, 1.35, 0.1)], size: 1.05 }, ...glint(c, 5.3) }, parts: { caseLid: { turn: [-1.35 + 1.15 * o, 0, 0] }, caseGlow: { size: [o, o * (0.9 + 0.08 * c.wave(0.7)), 1] } }, wake: true
  }
})
/** The blue one or the yellow one? Snip. Still here. */
add('WireCut', 6.4, (c) => {
  const x = c.keys([0.3, 0, 0.3], [0.9, 1, 0.4, 0.1], [1.7, 0, 0.35, 0.1], [2.3, 1, 0.3, 0.1]); const cut = c.t > 3.3 && c.t < 6.1; const brace = c.on(2.8, 3.55, 0.35, 0.2); const calm = c.on(4.0, 5.6, 0.35, 0.4); const jolt = c.boing(3.32, 0.05, 6, 9); const at = hold(0.2 * x + 0.24, -0.62, 0.9, { g: 'cup' })
  return {
    bow: 0.06 - 0.08 * brace, yaw: -0.2 * (0.5 - x) * (1 - brace) + 0.4 * brace, nod: 0.24 - 0.2 * brace - 0.12 * calm, roll: 0.14 * brace - 0.06 * calm, side: -0.06 * brace, y: jolt - 0.03 * calm, shrug: 0.7 * brace + 0.1 - 0.1 * calm, frown: 0.8 * brace, brow: 0.8 * calm, lids: 1 - 0.95 * brace, mouth: { down: 0.8 * brace, smirk: calm, oh: 0.5 * c.on(3.75, 4.2, 0.15, 0.2) },
    L: [[edge(0.4, -0.5 + jolt, 0.6), 1]], R: c.arm([5.7, at, 0.5], [3.9, hold(0.6, -0.4, 0.55), 0.5]),
    things: { ...shades(), wires: { on: 'chest', at: [-0.08, -0.42, 0.64], turn: [-0.15, 0, 0], size: 1.2 }, snips: { on: 'R', tip: 'grip', free: true, dir: [-0.8, 0.55, 0.15], size: 1.35 }, ...glint(c, 4.6) }, parts: { digits: { size: cut ? 0 : (c.lap(12) < 0.7 ? 1 : 0.6) }, digitsOk: { size: cut ? 1.4 + c.boing(3.35, 0.6, 3) : 0 } }
  }
})
/** A glance, a storm of keys, and Enter with one finger. */
add('Typing', 4.8, (c) => {
  const work = c.on(0.3, 3.0, 0.2, 0.15); const enter = c.on(3.7, 4.2, 0.09, 0.3); const wind = c.on(3.1, 3.65, 0.35, 0.1); const k = (p, a) => 0.13 * work * c.hop(p, a)
  return {
    bow: 0.05 * work - 0.04 * wind + 0.05 * enter, nod: 0.16 * work - 0.1 * wind + 0.14 * enter, yaw: work * 0.12 * c.wave(1.2) + 0.12 * wind, roll: 0.03 * c.wave(0.48) * work + 0.1 * wind - 0.06 * enter, side: 0.02 * c.wave(0.48) * work, y: 0.012 * work * c.hop(0.24) - 0.03 * enter + c.boing(3.8, -0.03, 4, 6), shrugR: 0.6 * wind, brow: 0.3 + 0.6 * wind, mouth: { smirk: 0.6 + 0.5 * enter },
    L: [[keysAt(0.16 + 0.06 * c.wave(0.8), -0.56 + k(0.2, 0), 0.5), 1]], R: c.arm([4.35, keysAt(0.16 + 0.06 * c.wave(1.0, 0.3), -0.56 + k(0.22, 0.5), 0.5), 0.4], [3.05, { tip: 'index', p: [0.4, 0.0, 0.5], f: [-0.4, 0.75, 0.3], n: [-0.5, -0.4, 0.5], pole: [1, -0.4, 0], g: 'point' }, 0.45], [3.66, keysAt(0.2, -0.64, 0.54, { g: 'point' }), 0.13, 0.05]),
    things: { ...shades(), ...cigar(0), laptop: { on: 'chest', at: [0, -0.93, 0.66], size: 1.12 }, ...glint(c, 4.15) }, parts: { laptopLid: { turn: [0.16 + c.boing(3.8, 0.1, 4, 6), 0, 0] }, ...ember(0.4 + 0.5 * work) }
  }
})
/** Thumb on the glass. Red. He breathes on it. Green. */
add('PrintScan', 5.6, (c) => {
  const no = c.on(2.0, 2.7, 0.08, 0.2); const huff = c.on(2.75, 3.3, 0.2, 0.15); const ok = c.pop(4.3, 5.3, 0.14, 0.3, 0.2); const press = { tip: 'index', p: [-0.42, -0.24, 0.82], f: [-0.85, 0.25, -0.3], n: [-0.3, -0.3, -0.9], pole: [1, -0.6, 0.2], g: 'point' }
  return {
    twist: 0.1, yaw: 0.16, nod: 0.12 + 0.1 * huff - 0.14 * ok, roll: 0.06 - 0.14 * no + 0.04 * ok, bow: 0.03 + 0.05 * huff, x: 0.012 * no * c.shake(7), brow: 0.7 * no + 0.6 * ok, frown: 0.5 * huff, mouth: { smirk: Math.max(0, 0.5 * (1 - huff - no)) + 0.6 * ok, oh: 0.8 * huff, down: 0.5 * no },
    R: [[edge(0.72, -0.5, 0.6, { f: [-0.5, 0.2, 0.6] }), 1]], L: c.arm([0.3, press, 0.5], [2.65, { ...press, p: [-0.02, -0.28, 0.72], f: [-0.75, 0.55, -0.1] }, 0.3], [3.4, press, 0.3], [4.8, SIDE, 0.7]),
    things: { ...shades(), scanner: { on: 'chest', at: [0.48, -0.36, 0.68], turn: [-0.1, -0.25, -0.05], size: 1.12 + 0.05 * ok }, ...glint(c, 4.6) }, parts: { scanbar: { at: [0, 0.16 * S((c.t - 0.9) * 5.5), 0], size: (c.t > 0.8 && c.t < 2.0) || (c.t > 3.7 && c.t < 4.3) ? 1 : 0 }, print: { size: c.t < 4.3 || c.t > 5.4 ? 1 - 0.35 * no * (c.hop(0.25) > 0.5 ? 1 : 0) : 0 }, scanok: { size: ok } }
  }
})
// ---------- waiting ----------
/** The watch says there is time for one. */
add('Espresso', 6.4, (c) => {
  const w = c.on(0.5, 1.7, 0.4, 0.4); const sip = c.on(3.0, 4.2, 0.5, 0.5); const ah = c.on(4.5, 5.6, 0.25, 0.4); const low = pinch(0.47, -0.42, 0.52, { g: 'fine' })
  return {
    twist: 0.08 * w - 0.05 * sip, side: 0.04 - 0.06 * sip, yaw: -0.2 * w + 0.06 * sip, nod: 0.22 * w - 0.15 * sip - 0.06 * ah, roll: -0.05 * w + 0.07 * ah, y: 0.025 * ah, brow: 0.6 * w + 0.7 * sip, mouth: { smirk: 0.5 * (1 - sip) + 0.6 * ah, oh: 0.35 * sip },
    L: c.arm([0.4, { p: [0.28, -0.42, 0.5], f: [-0.92, 0.3, 0.1], n: [0.1, -0.6, -0.8], pole: [1, -0.5, 0], g: 'fist' }, 0.5], [1.75, SIDE, 0.65]), R: c.arm([2.85, pinch(0.2, 0.155, 0.38, { on: 'head', f: [-0.72, 0.45, -0.1], g: 'fine' }), 0.6, 0], [4.2, low, 0.6]),
    things: { ...shades(), cup: { on: 'R', free: true, at: [-0.13, 0.02, 0.02], turn: [0.25 * sip, 0, 0.62 * sip], size: 1.25 }, ...smoke(c, { x: 0.35, y: -0.26, z: 0.54, n: 3, up: 0.35, k: 1 - c.on(2.6, 4.8, 0.3) }) }
  }
})
/** An ordinary man with an ordinary newspaper. With holes. */
add('Newspaper', 6.8, (c) => {
  const hide = 1 - c.on(3.9, 5.7, 0.4, 0.35); const l = c.keys([0.2, 0, 0.1], [0.8, -1, 0.14], [1.7, 1, 0.16], [2.7, 0, 0.14]); const look = c.on(4.2, 5.5, 0.2, 0.2); const y = -0.32 + 0.47 * hide + 0.012 * c.wave(1.7)
  return {
    y: -0.03 * hide, side: 0.05 * look, yaw: 0.32 * look * S((c.t - 4.2) * 4.2), nod: 0.05 * hide, roll: 0.05 * look, brow: 0.7 * look, twist: 0.05 * l, mouth: { smirk: 0.4 }, L: [[edge(0.52, y - 0.06, 0.6), 1]], R: [[edge(0.52, y - 0.06, 0.6), 1]],
    things: { ...shades(), news: { at: [0, y - 0.03 * hide, 0.62], turn: [-0.12 + 0.14 * hide, 0.04 * l, 0.012 * c.wave(1.7)], size: 1.24 } }, parts: { newsEyes: { at: [0.026 * l, 0, 0], size: [1, c.t > 3.1 && c.t < 3.25 ? 0.15 : 1, 1] } }
  }
})
/** Fans the cards, turns one up. Always the ace. */
add('Cards', 5.4, (c) => {
  const fan = c.pop(0.5, 4.5, 0.35, 0.18, 0.3); const riff = c.on(2.0, 3.4, 0.2, 0.2) * c.wave(0.34); const pick = c.on(3.5, 4.4, 0.25, 0.3)
  return {
    twist: 0.08, yaw: 0.18 - 0.2 * pick, nod: 0.08 - 0.1 * pick, roll: 0.08 * c.wave(2.7) - 0.05 * pick, side: 0.04 * c.wave(2.7), brow: 0.8 * pick, browR: 0.3, mouth: { smirk: 0.6 + 0.5 * pick }, L: [[HIP, 1]], R: [[pinch(0.52, -0.42 + 0.03 * pick, 0.56, { f: [-0.4, 0.8, 0.3], n: [-0.8, 0, -0.55] }), 1]],
    things: { ...shades(), ...Object.fromEntries([0, 1, 2, 3].map(i => [`card${i}`, { on: 'R', free: true, at: [0, i === 1 ? 0.09 * pick : 0, 0.05 - 0.012 * i], turn: [0, 0.02, (i - 1.5) * (-0.42 * fan + 0.03 * riff) + 0.1], size: 1.35 }])), ...glint(c, 3.8) }
  }
})
/** "Take your time." The other side does not. */
add('Earpiece', 5.6, (c) => {
  const talk = c.on(0.7, 1.7, 0.12, 0.12) + c.on(4.2, 4.9, 0.12, 0.12); const pain = c.on(2.3, 3.6, 0.1, 0.35); const k = c.lap(12)
  return {
    twist: -0.06, side: 0.05 - 0.13 * pain, yaw: -0.16 - 0.14 * pain, roll: 0.12 - 0.34 * pain, nod: 0.05 + 0.04 * talk * c.wave(0.3), shrugR: 0.5 * pain, x: 0.006 * pain * c.shake(10), brow: 0.4 * talk, frown: 0.7 * pain, mouth: { open: 0.55 * talk * c.hop(0.2), smirk: 0.5 * (1 - pain), down: 0.7 * pain }, L: [[SIDE, 1]],
    R: c.arm([2.32, { ...atEar, p: [0.52, 0.42, 0.1], f: [-0.5, 0.8, 0.1] }, 0.12, 0.1], [3.7, atEar, 0.45, 0]), things: { ...shades(0.3 * pain), waves: { on: 'head', at: [0.37 + 0.12 * pain, 0.42, 0.08], turn: [0, 0, 0.3], size: pain > 0.1 ? pain * (0.9 + 0.35 * k) : 0.55 * (1 - talk) * (0.7 + 0.3 * k) } }
  }
})
// ---------- needs you ----------
/** Calm man, loud folder: right up to the glass. */
add('Dossier', 3.6, (c, big) => {
  const go = c.pop(0.45, 2.7, 0.24, 0.14, 0.4); const j = go * c.hop(0.36); const wind = c.on(0.05, 0.4, 0.3, 0.1)
  return {
    twist: 0.16 * wind - 0.2 * go, z: 0.22 * go, side: 0.05 * wind - 0.04 * go, yaw: 0.04, nod: 0.05 - 0.04 * go, roll: -0.08 * go, y: -0.03 * wind, brow: 0.9 * go, wake: true, mouth: { smirk: 0.4, open: 0.4 * go * c.hop(0.3) },
    R: c.arm([0.42, edge(0.72, -0.44, 0.78), 0.24, 0.1], [2.75, edge(0.55, -0.62, 0.42), 0.45]), L: c.arm([0.7, { tip: 'index', p: [0.2, -0.32 + 0.05 * j, 0.7], f: [-0.8, 0.35, 0.2], n: [-0.2, -0.6, -0.7], pole: [1, -0.5, 0], g: 'point' }, 0.35], [2.7, SIDE, 0.5]),
    things: { ...shades(big ? 0.7 * go : 0), folder: { on: 'chest', at: [0.45, -0.5 + 0.24 * go + 0.02 * j, 0.52 + 0.24 * go], turn: [0, -0.1, -0.1 + 0.05 * c.wave(0.36) * go], size: 0.75 + 0.55 * go + 0.06 * j } }
  }
})
/** Comes up to the glass, lowers the shades, knocks. */
add('Knock', 5, (c, big) => {
  const near = c.on(0.3, 4.0, 0.6, 0.5); const k = near * (c.on(1.7, 2.2, 0.08, 0.1) + c.on(2.7, 3.2, 0.08, 0.1)) * c.hop(0.17); const look = c.on(1.0, 3.9, 0.3, 0.3)
  return {
    z: 1.05 * near, y: -0.22 * near, bow: 0.05 * near, nod: -0.02 - 0.03 * k, roll: 0.12 * near * c.wave(2.5) - 0.04, side: 0.05 * near, lids: 1 + 0.3 * look, brow: 1.1 * look, lookY: 0.05, wake: true, mouth: { smirk: 0.3, open: 0.35 * c.on(3.2, 3.8, 0.1, 0.1) * c.hop(0.2) },
    R: c.arm([0.6, { tip: 'knuckle', p: [0.4, 0.1 - 0.03 * k, 0.6 + 0.09 * k], f: [-0.2, 0.75, 0.6], n: [-0.4, -0.6, 0.6], pole: [1, -0.8, 0], g: 'fist' }, 0.5], [4.0, SIDE, 0.6]), L: big ? c.arm([0.65, push, 0.35, 0], [1.5, SIDE, 0.5]) : [[SIDE, 1]],
    things: { ...shades(big ? look : 0), ...(k > 0.3 ? { waves: { at: [0.55, 0.36, 0.85], turn: [0, 0, 0.9], size: 0.8 * k } } : {}), ...bang(c, 0.95, 4.0, -0.62, 0.3, 0.5) }
  }
})
/** The red telephone. It is for you. */
add('RedPhone', 4, (c) => {
  const ring = c.on(0.2, 0.95, 0.06, 0.1); const s = ring * c.shake(12); const give = c.pop(1.6, 3.5, 0.3, 0.1, 0.4); const j = give * c.shake(5)
  return {
    twist: 0.1 * ring - 0.22 * give, z: 0.12 * give, side: -0.05 * give, yaw: 0.2 * ring - 0.04 * give, nod: 0.05 * ring, roll: 0.14 * c.on(1.0, 1.6, 0.2, 0.2) - 0.1 * give, brow: 0.7 * ring + 0.9 * give, wake: true, mouth: { smirk: 0.5, open: 0.5 * c.on(1.05, 1.55, 0.1, 0.1) * c.hop(0.2) + 0.35 * give * c.hop(0.3) },
    L: c.arm([1.7, openUp(0.62, -0.42, 0.6, { n: [0.1, 0.8, 0.5] }), 0.4], [3.5, SIDE, 0.5]), R: c.arm([0.95, hold(0.36, 0.26, 0.12, { on: 'head', f: [-0.4, 0.3, 0.7], n: [-0.95, 0.1, -0.2] }), 0.3, 0.05], [1.6, hold(0.6, -0.16, 0.78), 0.3, 0.12], [3.4, hold(0.6 + 0.01 * s, -0.42 + 0.02 * s, 0.5), 0.5]),
    things: { ...shades(0.6 * give), phone: { on: 'R', tip: 'grip', free: true, at: [0, 0, 0.04], turn: [0.1, -1.2 + 0.7 * give, -0.15 + 0.1 * s + 0.05 * j], size: 1.35 }, ...(ring + give > 0.4 ? { waves: { at: [0.78, 0.12 + 0.2 * give, 0.6], turn: [0, 0, 0.5], size: 0.65 + 0.35 * c.lap(12) } } : {}), ...bang(c, 1.8, 3.6, -0.66, 0.44) }
  }
})
/** Beacon: up it goes. */
add('Beacon', 3.6, (c, big) => {
  const up = c.pop(0.25, 3.0, 0.26, 0.12, 0.4); const p = up * c.hop(0.6)
  return {
    twist: -0.12 * up, side: -0.06 * up + 0.015 * c.wave(0.6), tilt: 0.03 * c.wave(1.2) * up, y: 0.03 * p, yaw: 0.05, nod: 0.02 - 0.05 * up, roll: -0.12 * up + 0.05 * c.wave(1.2), brow: 0.8 * up, shrugR: 0.6 * up, wake: true, lids: 1.12, mouth: { smirk: big ? 0.6 : 0, open: big ? 0 : 0.8 * p },
    R: c.arm([0.2, hold(0.62, 0.2 + 0.03 * p, 0.34, { pole: [1, -0.6, 0] }), 0.28, 0.1], [3.0, hold(0.55, -0.75, 0.45), 0.45]), L: [[HIP, 1]],
    things: { ...shades(big ? 0.25 * up : 0), beacon: { on: 'R', tip: 'grip', free: true, at: [0, 0.06, 0], turn: [0, 0, -0.1 + 0.06 * c.wave(0.6)], size: 1.2 }, ...bang(c, 0.5, 3.0, -0.64, 0.42) }, parts: { beam: { turn: [0.25, c.u * TAU * 5, 0], size: up } }
  }
})
// ---------- your turn ----------
/** Glasses down, a wink, and a finger gun; he blows the smoke off. */
add('Wink', 5, (c) => {
  const low = c.on(0.5, 4.2, 0.3, 0.35); const w = c.on(1.25, 1.75, 0.1, 0.14); const shot = c.boing(1.6, 0.16, 2.2, 5); const blow = c.on(2.9, 3.5, 0.2, 0.2); const aim = c.on(0.9, 2.5, 0.3, 0.3)
  return {
    twist: -0.1 * aim, tilt: 0.03 * aim, yaw: 0.04 + 0.1 * blow, nod: 0.05 - 0.3 * shot + 0.04 * blow, roll: 0.14 * aim - 0.08 * blow, side: 0.05 * aim, lidR: 1 - w, lids: 1.02, squint: 0.35 * aim, browR: -0.7 * w + 0.5 * low, browL: 0.8 * low, lookX: 0.05, mouth: { smirk: 1.1 * (1 - blow), grin: 0.7 * aim, oh: 0.7 * blow }, blinks: [0.9],
    L: c.arm([0.1, push, 0.4, 0], [0.9, SIDE, 0.5], [3.85, push, 0.35, 0], [4.45, SIDE, 0.5]),
    R: c.arm([0.7, { p: [0.62, -0.3 + shot, 0.55 - 0.3 * Math.abs(shot)], f: [-0.25, 0.15 + 2.2 * shot, 0.95], n: [-1, 0, -0.2], pole: [1, -0.8, 0], g: 'gun' }, 0.35, 0.1], [2.55, { on: 'head', tip: 'index', p: [0.08, 0.06, 0.42], f: [-0.45, 0.85, -0.1], n: [-0.6, -0.2, 0.6], pole: [1, -0.8, 0.1], g: 'gun' }, 0.35, 0], [3.65, SIDE, 0.6]),
    things: { ...shades(0.95 * low), ...(w > 0.05 ? { ting: { on: 'head', at: [0.26 + 0.1 * w, 0.52 + 0.05 * w, 0.35], turn: [0, 0, c.t * 3], size: 1.3 * w } } : {}), ...smoke(c, { x: 0.12, y: 0.12, z: 0.62, n: 3, up: 0.35, k: c.on(2.7, 3.7, 0.2) }), ...clouds(c, 1.62, { x: 0.55, y: -0.12, z: 1.0, long: 0.5, size: 0.06, n: 2, dx: 0.1, dy: 0.08 }) }
  }
})
/** Stirs, and: here is to you. */
add('Toast', 5.6, (c) => {
  const st = c.on(0.3, 1.5, 0.2, 0.2); const cheers = c.pop(1.8, 3.0, 0.3, 0.12, 0.35); const sip = c.on(3.3, 4.2, 0.45, 0.4)
  return {
    twist: -0.12 * cheers + 0.06 * st, z: 0.12 * cheers, tilt: 0.03 * cheers, yaw: 0.12 * st - 0.04 * sip, nod: 0.12 * st + 0.1 * c.on(2.0, 2.5, 0.2, 0.25) - 0.18 * sip, roll: 0.1 * cheers - 0.06 * sip, brow: 0.7 * cheers + 0.5 * sip, mouth: { smirk: 0.8 * (1 - sip), grin: 0.6 * cheers, oh: 0.3 * sip }, L: [[HIP, 1]],
    R: c.arm([1.75, pinch(0.56, -0.1, 0.78, { g: 'fine' }), 0.3, 0.12], [3.1, pinch(0.27, 0.04, 0.4, { on: 'head', g: 'fine' }), 0.5, 0], [4.3, pinch(0.5 + 0.025 * st * Math.cos(c.t * 11), -0.45, 0.55 + 0.025 * st * S(c.t * 11), { g: 'fine' }), 0.6]),
    things: { ...shades(0.7 * cheers), martini: { on: 'R', free: true, at: [-0.05, 0.1, 0.03], turn: [0, 0, 0.45 * sip - 0.12 * cheers + 0.05 * st * c.wave(0.5)], size: 1.2 }, ...glint(c, 2.15) }
  }
})
/** Sets the king down in front of you: your move. */
add('YourMove', 5, (c) => {
  const put = c.on(1.2, 4.2, 0.4, 0.5); const open = c.pop(2.1, 3.9, 0.3, 0.12, 0.4); const down = pinch(0.14, -0.38, 0.8, { f: [-0.45, -0.1, 0.6] }); const please = openUp(0.72, -0.4, 0.56, { f: [0.3, 0.2, 0.9], n: [0.1, 0.9, 0.4] }); const m = c.keys([1.1, 1, 0.45, 0], [4.45, 0, 0.55, 0])
  return {
    bow: 0.08 * c.on(1.0, 2.0, 0.4) - 0.05 * open, z: 0.1 * put, twist: 0.1 - 0.2 * open, yaw: 0.05, nod: 0.18 * c.on(0.9, 2.0, 0.4) - 0.04 * open, roll: -0.05 + 0.18 * open, side: 0.05 * open, shrug: 0.45 * open, brow: 0.9 * open, y: c.boing(1.6, -0.035, 4, 7), mouth: { smirk: 0.7 + 0.5 * open },
    R: c.arm([1.1, down, 0.45, 0], [2.0, please, 0.4, 0.1], [3.9, down, 0.45, 0], [4.45, pinch(0.42, -0.1, 0.6), 0.55, 0]), L: c.arm([2.0, please, 0.4, 0.1], [4.0, SIDE, 0.6]),
    things: { ...shades(0.8 * open), king: { at: lerp([0.4, -0.12, 0.66], [0.03, -0.55, 0.9], m), turn: [0, 0.3, 0.25 * (1 - put)], size: 1.2 + 0.25 * put }, ...glint(c, 2.4) }
  }
})
/** A flick of the wrist: the ace is for you. */
add('Ace', 4.8, (c) => {
  const f = ease((c.t - 1.15) / 0.5); const back = c.on(3.6, 9, 0.25); const wind = c.on(0.6, 1.1, 0.35, 0.08); const show = c.on(1.3, 3.7, 0.2, 0.3)
  return {
    twist: 0.22 * wind - 0.16 * show, side: 0.05 * wind - 0.05 * show, yaw: 0.1 * wind - 0.05, nod: 0.04, roll: -0.08 + 0.16 * show, brow: 0.7 * show, mouth: { smirk: 0.8, grin: 0.8 * show }, L: [[SIDE, 1]],
    R: c.arm([0.55, pinch(0.72, -0.25, 0.36, { f: [0.1, 0.8, 0.1], g: 'scissors' }), 0.45], [1.08, { p: [0.55, -0.32, 0.65], f: [-0.5, 0.2, 0.8], n: [-0.4, -0.9, 0.1], pole: [1, -0.6, 0], g: 'scissors' }, 0.14, 0.14], [2.4, { on: 'head', tip: 'index', p: [0.24, 0.62, 0.2], f: [-0.5, 0.75, 0], n: [-0.5, -0.4, 0.5], pole: [1, -0.7, 0], g: 'scissors' }, 0.35], [2.9, { p: [0.72, -0.05, 0.5], f: [0.3, 0.85, 0.3], n: [-0.5, -0.1, 0.8], pole: [1, -0.8, 0], g: 'scissors' }, 0.22, 0.12], [3.7, pinch(0.55, -0.4, 0.5, { g: 'scissors' }), 0.5]),
    things: { ...shades(0.6 * show), ace: c.t < 1.12 || c.t > 4.4 ? { on: 'R', free: true, at: [0, 0.14, 0.02], turn: [0, 0, -0.1 - 0.4 * wind], size: 0.62 * (c.t > 4.4 ? ease((c.t - 4.4) / 0.3) : 1) } : { at: lerp([0.6, -0.2, 0.6], [-0.36, -0.28, 1.15], f), turn: [0, f * TAU * 2, 0.16 + 0.05 * c.wave(1.2)], size: (0.62 + 0.55 * f) * (1 - back) }, ...glint(c, 3.1) }
  }
})
// ---------- wrong ----------
/** A gadget, a bang, and a hand that brushes some dust off. Nothing happened. */
add('Blast', 7, (c, big) => {
  const boom = c.t - 1.5; const on = c.t < 1.5; const jit = on ? c.shake(14) * ease(c.t / 1.5) : 0; const rec = boom > 0 ? Math.exp(-boom * 3) * Math.min(1, boom * 14) : 0; const after = c.t > 1.52 && c.t < 6.2; const still = c.on(1.7, 3.2, 0.1, 0.3); const dust = c.on(3.6, 5.0, 0.3, 0.3); const s = dust * c.wave(0.35); const care = Math.max(1 - ease((c.t - 1.5) / 0.12), ease((c.t - 5.8) / 0.9))
  const wide = { p: [0.78, -0.36, 0.42], f: [0.4, 0.9, 0.3], n: [-0.2, -0.1, 1], pole: [1, -0.8, 0], g: 'open' }
  return {
    bow: 0.08 * care - 0.16 * rec, lean: -0.12 * rec, z: -0.3 * rec, y: 0.05 * rec, nod: 0.18 * care - 0.22 * rec + 0.02 * still + 0.14 * dust, yaw: -0.28 * dust, roll: 0.1 * rec + 0.02 * s, side: 0.05 * dust, x: 0.012 * jit + 0.03 * rec * c.shake(9), shrug: 0.6 * rec, lids: 1 + 0.2 * still, brow: 0.2 + 0.8 * still, soot: after ? 1 - ease((c.t - 5.5) / 0.6) : 0, twitch: 2 * rec, wake: true,
    mouth: { smirk: on ? 0.7 : 0.7 * ease((c.t - 4.8) / 0.4), oh: 0.5 * rec, down: 0.5 * still },
    L: c.arm([1.5, wide, 0.14, 0.15], [3.2, SIDE, 0.6], [6.2, edge(0.2, -0.42, 0.62), 0.6]), R: c.arm([1.5, wide, 0.14, 0.15], [3.3, { tip: 'index', p: [-0.42 - 0.07 * s, -0.34, 0.36], f: [-0.85, 0.15 + 0.3 * s, -0.1], n: [0, -0.3, -1], pole: [1, -0.4, 0.2], g: 'flat' }, 0.5], [5.1, SIDE, 0.6], [6.2, edge(0.2, -0.42, 0.62), 0.6]),
    things: { ...(big ? shades(0.75 * c.on(1.5, 5.4, 0.1, 0.3), { crook: 0.16 * c.on(1.5, 5.4, 0.1, 0.3) }) : goggles(1 - c.on(3.3, 6.2, 0.3, 0.4))), ...(on || c.t > 6.5 ? { gadget: { on: 'chest', at: [0.01 * jit, -0.34, 0.68], turn: [0, 0, 0.07 * jit], size: on ? 1.25 + 0.12 * ease(c.t / 1.5) * c.hop(0.12) : 1.25 * ease((c.t - 6.5) / 0.4) } } : {}), ...(boom > 0 && boom < 0.5 ? { boom: { at: [0, -0.2, 0.85], turn: [0, 0, boom], size: 1.45 * Math.min(1, 0.4 + boom * 9) * (1 - ease((boom - 0.28) / 0.22)) } } : {}), ...(dust > 0.4 ? clouds(c, 3.8, { x: -0.62, y: -0.3, z: 0.5, long: 0.8, gap: 0.22, size: 0.07, dx: -0.2, dy: -0.05 }) : clouds(c, 1.7, { y: 0.1, z: 0.75, long: 1.9, dx: 0.55, dy: 0.6, size: 0.2 })) },
    parts: { gadgetLamp: { size: c.lap(20) < 0.5 ? 1.3 : 0.7 }, ...(big ? { lock: { turn: [-1.3 * c.on(1.52, 5.4, 0.08, 0.4), 0, 0.5 * c.on(1.52, 5.4, 0.08, 0.4)], size: 1 + 0.5 * c.on(1.52, 5.4, 0.08, 0.4) } } : {}) }
  }
})
/** The screen says no. Glasses off, a hand to the bridge of the nose. */
add('Facepalm', 6, (c) => {
  const err = c.pop(0.4, 5.3, 0.16, 0.25, 0.3); const s = c.on(1.7, 4.2, 0.4, 0.5); const peek = c.on(3.1, 3.7, 0.15, 0.2); const jump = c.on(0.45, 1.3, 0.12, 0.3)
  return {
    y: -0.04 * s, bow: 0.05 * s, side: 0.05 * s, shrug: 0.5 * c.on(1.1, 1.7, 0.4, 0.5) - 0.2 * s, twist: 0.08, yaw: -0.24 * c.on(0.4, 1.6, 0.2) + 0.14 * s - 0.16 * peek, nod: 0.04 + 0.32 * s - 0.1 * peek + 0.03 * s * c.wave(1.5), roll: 0.14 * s, frown: 0.6 * s, sad: 0.4 * s, brow: 0.7 * jump + 0.7 * peek, lids: 1 - 0.94 * s + 0.8 * peek, lookX: -0.8 * peek, lookY: 0.3 * peek, wake: true, mouth: { down: 0.9 * s, oh: 0.35 * jump },
    R: c.arm([0.95, atGlasses, 0.38, 0], [1.4, pinch(0.6, -0.5, 0.5), 0.45], [4.4, atGlasses, 0.5, 0], [5.15, SIDE, 0.6]), L: c.arm([1.5, { on: 'head', tip: 'pinch', p: [0.015, 0.425, 0.31], f: [-0.55, 0.75, -0.1], n: [-0.35, -0.2, -0.9], pole: [1, -0.9, 0.2], g: 'pinch' }, 0.45, 0], [4.2, SIDE, 0.6]),
    things: { shades: { shades: 0, to: { on: 'R', free: true, at: [-0.27, 0, 0.02], turn: [0.1, 0.15, -0.1], size: 1.16 }, mix: c.on(1.3, 4.9, 0.2, 0.2) }, paneX: { at: [-0.56, 0.36, 0.05], turn: [0, 0.35, 0.02 * c.shake(8) * c.on(0.4, 0.9, 0.05)], size: 1.1 * err * (c.t > 0.7 && c.lap(8) > 0.88 ? 0.93 : 1) } }
  }
})
/** Throws a smoke bomb to vanish. The smoke goes, he is still here. */
add('SmokeBomb', 6, (c) => {
  const thrown = c.on(0.7, 1.1, 0.12, 0.3); const bold = c.on(1.25, 3.0, 0.3, 0.3); const cough = c.on(3.1, 4.3, 0.12, 0.3); const k = cough * c.hop(0.3); const fan = c.on(4.2, 5.3, 0.3, 0.3)
  return {
    y: -0.06 * thrown + 0.05 * bold - 0.05 * k, bow: 0.1 * thrown - 0.06 * bold + 0.1 * k, twist: 0.25 * bold - 0.1 * fan, yaw: -0.3 * bold + 0.22 * fan, nod: 0.12 * thrown - 0.08 * bold + 0.22 * k, roll: 0.06 * bold + 0.08 * fan, side: -0.05 * bold, shrug: 0.5 * k, frown: 0.6 * cough, brow: 0.5 * bold + 0.7 * fan, lids: 1 - 0.7 * cough, mouth: { smirk: 0.8 * (1 - cough) * (1 - fan), open: 0.9 * k, down: 0.7 * fan },
    L: c.arm([1.2, { p: [0.3, 0.0, 0.62], f: [-0.8, 0.5, 0.1], n: [-0.2, -0.2, -1], pole: [1, 0, 0], g: 'flat' }, 0.35, 0.1], [2.9, { on: 'head', tip: 'knuckle', p: [0.02, 0.1, 0.42], f: [-0.8, 0.5, 0], n: [-0.3, -0.2, -0.9], pole: [1, -0.7, 0.1], g: 'fist' }, 0.25, 0], [4.3, SIDE, 0.6]),
    R: c.arm([0.65, { p: [0.5, -0.95, 0.6], f: [-0.1, -0.8, 0.5], n: [-0.5, -0.4, -0.6], g: 'open' }, 0.16, 0.05], [1.2, SIDE, 0.5], [4.1, { tip: 'palm', p: [0.5 + 0.16 * fan * c.wave(0.36), 0.12, 0.62], f: [-0.2, 0.95, 0.1], n: [-0.8, 0, -0.6], pole: [1, -0.7, 0], g: 'flat' }, 0.35], [5.3, hold(0.6, -0.1, 0.42), 0.5]),
    things: { ...shades(0.4 * cough), ...(c.t < 0.78 || c.t > 5.65 ? { pellet: { on: 'R', tip: 'grip', size: 1.2 * (c.t > 5.65 ? ease((c.t - 5.65) / 0.3) : 1) } } : {}), ...clouds(c, 0.95, { y: -0.72, z: 0.75, long: 3.3, gap: 0.08, dx: 0.62, dy: 0.95, size: 0.5 }) }
  }
})
/** The false moustache lets go on one side. */
add('Disguise', 6, (c) => {
  const see = c.on(1.7, 3.0, 0.25, 0.2); const ouch = c.on(4.05, 4.8, 0.06, 0.4); const s = c.t < 1.3 || c.t > 4.05 ? 0 : clamp(c.pop(1.3, 3.1, 0.16, 0.35, 0.2) + c.boing(1.4, 0.35, 2.4, 2.5) + 0.2 * c.on(3.5, 4.3, 0.1), 0, 1.4)
  return {
    twist: -0.08, yaw: 0.2 * c.on(0.2, 1.2, 0.4) - 0.1 * see - 0.24 * ouch, nod: 0.02 + 0.1 * see - 0.1 * ouch, roll: 0.05 * c.wave(3) + 0.1 * see - 0.12 * ouch, side: -0.04 * ouch, y: c.boing(4.08, 0.05, 4, 6), shrug: 0.5 * ouch, brow: 0.8 * see + 0.4 * c.on(0.2, 1.2), frown: 0.8 * ouch, lids: 1 - 0.8 * ouch, wake: true, mouth: { smirk: 0.7 * (1 - see) * (1 - ouch), down: 0.7 * see, open: 0.6 * ouch }, L: [[SIDE, 1]],
    R: c.arm([2.6, { on: 'head', tip: 'index', p: [0.13, 0.2, 0.34], f: [-0.7, 0.6, -0.1], n: [-0.4, -0.2, -0.9], pole: [1, -0.8, 0.1], g: 'point' }, 0.35, 0], [3.65, pinch(0.15, 0.2, 0.33, { on: 'head' }), 0.2, 0], [4.05, pinch(0.72, 0.05, 0.6), 0.14, 0.15], [5.1, SIDE, 0.6]),
    things: { ...shades(0.7 * see), ...(c.t < 4.08 ? { fake: { on: 'head', at: [-0.13 * (1 - Math.cos(1.25 * s)), 0.225 - 0.1 * s, 0.285], turn: [0, 0, -1.15 * s], size: 1.12 } } : c.t < 5.3 ? { fake: { on: 'R', free: true, at: [-0.05, -0.02, 0.04], turn: [0, 0, 1.2 + c.boing(4.1, 0.3, 2, 2)], size: 1.3 * (1 - ease((c.t - 5.1) / 0.2)) } } : c.t > 5.7 ? { fake: { on: 'head', at: [0, 0.225, 0.285], size: 1.12 * ease((c.t - 5.7) / 0.25) } } : {}) }
  }
})
// ---------- far away ----------
/** Nothing moves but the shiver of the ice. */
add('Frozen', 6, (c) => {
  const z = (c.on(1.6, 2.1, 0.04) + c.on(4.3, 4.6, 0.04)) * c.shake(14)
  return { still: true, turn: 0.1 + 0.01 * z, x: 0.007 * z, y: -0.05, side: 0.03, yaw: -0.16, nod: -0.02, roll: 0.14, lids: 1.25, wake: true, brow: 0.9, shrug: 0.4, mouth: { oh: 0.55 }, lookX: 0.5 * (c.on(2.6, 3.8, 0.12) - c.on(4.9, 5.6, 0.12)), R: [[{ p: [0.56, -0.28, 0.42], f: [0.1, 0.95, 0.2], n: [-0.4, 0, 0.9], g: 'open' }, 1]], L: [[{ p: [0.42, -0.6, 0.42], f: [-0.5, 0.6, 0.4], n: [-0.2, -0.2, 1], g: 'claw' }, 1]], things: { ...shades(0.55, { crook: 0.08 }), ice: { at: [0, 0, 0], turn: [0, 0.06, 0], size: 1 } } }
})
/** Still for so long that a spider moves in. */
add('Spider', 6.4, (c) => {
  const y = 0.72 - 0.74 * c.on(0.4, 4.6, 1.8, 1.2) + 0.03 * c.wave(1.3); const x = 0.42 + 0.05 * c.wave(2.1); const top = 1.4; const near = c.on(2.4, 4.4, 0.4, 0.3)
  return { still: true, roll: -0.07, nod: 0.07, yaw: 0.02, side: -0.02, lids: 1.1, wake: true, lookX: 0.8 * near, mouth: { down: 0.25 }, brow: 0.7 * near, L: [[SIDE, 1]], R: [[pinch(0.5, -0.7, 0.46, { g: 'fine' }), 1]], things: { ...shades(0.9), spider: { at: [x, y, 0.5], turn: [0, 0.3 * c.wave(2.1), 0.1 * c.wave(1.1)], size: 1.15 }, thread: { at: [x, y + 0.08, 0.5], dir: [(0.42 - x) * 0.8, top - y, 0], size: [1.4, Math.max(0.05, top - y - 0.08), 1.4] }, ...cigar(1, [0.3, 0.7, 0.5]) }, parts: ember(-0.6) }
})
/** Tips over like a statue, and catches himself. */
add('Statue', 6, (c, big) => {
  const d = c.t < 3.7 ? ease(c.t / 3.7) ** 2.4 : 1 - ease((c.t - 3.7) / 0.28); const up = c.on(3.7, 4.8, 0.08, 0.4); const arms = c.arm([3.7, { p: [0.84, -0.3, 0.3], f: [0.6, 0.75, 0.2], n: [-0.2, -0.3, 0.9], pole: [1, -0.7, 0], g: 'open' }, 0.14, 0.15], [4.8, SIDE, 0.7])
  return { still: true, tilt: 0.42 * d + c.boing(3.85, -0.13, 1.6, 3), x: 0.14 * d, roll: 0.05 + c.boing(3.85, 0.16, 1.6, 3), nod: 0.04 - 0.1 * up, lids: 0.55 + 0.75 * up, wake: true, brow: 1.2 * up, shrug: 0.8 * up, mouth: { oh: 0.8 * up, down: 0.2 * (1 - up) }, L: arms, R: arms, things: shades(big ? 0.5 * d + 0.7 * up : 0) }
})
// ---------- ended ----------
/** Asleep behind the glasses. */
add('Nap', 6.8, (c, big) => {
  const b = c.wave(3.4); const fold = (y, z) => [[{ p: [0.02, y, z], f: [-0.95, 0.05, 0.1], n: [0, -0.4, -1], pole: [1, -0.4, 0], g: 'relax' }, 1]]
  return { still: true, side: 0.07, bow: 0.05 + 0.012 * b, nod: 0.26 + 0.05 * b, roll: 0.3 + 0.015 * b, yaw: 0.1, y: -0.07 + 0.012 * b, breath: 1.6 * b, lids: 0, wake: true, brow: 0.2 + 0.15 * b, mouth: { oh: 0.28 + 0.2 * b, smirk: big ? 0.3 : 0 }, puff: 1.5 * b, L: fold(-0.98, 0.42), R: fold(-0.9, 0.5), things: { ...shades(big ? 0.55 : 0), ...zeds(c, -0.3, 0.62) } }
})
/** Hat on, brim down: good night. */
add('HatTip', 7, (c) => {
  const on = c.keys([0.1, 1, 0.75, 0.05], [6.0, 0, 0.7]); const low = c.on(1.8, 5.8, 0.5, 0.35); const tip = c.pop(1.1, 1.6, 0.25, 0.1, 0.25); const brim = (x, y) => pinch(x, y, 0.22, { on: 'head', f: [-0.5, 0.6, 0.1], pole: [1, -0.4, 0.1] })
  return { twist: 0.12 * low, side: 0.05 * low, yaw: 0.12 * low, nod: 0.05 + 0.2 * low + 0.12 * tip + 0.03 * low * c.wave(3.5), roll: 0.12 * low - 0.06 * tip, y: -0.04 * low, mouth: { smirk: 0.9 }, L: [[SIDE, 1]], R: c.arm([0.05, brim(0.42, 0.72), 0.75, 0], [1.75, SIDE, 0.7], [5.4, brim(0.42, 0.7), 0.55, 0], [6.05, SIDE, 0.7]), things: { ...shades(), hat: { on: 'head', at: [0.55 * (1 - on), 0.72 - 0.75 * (1 - on) - 0.05 * low, 0.02 + 0.03 * low + 0.3 * (1 - on)], turn: [0.1 + 0.24 * low + 0.1 * tip, 0, -0.6 * (1 - on) + 0.05], size: ease(on * 2.5) } } }
})
/** Slides down out of the picture; looks over the edge once. */
add('Sink', 7.4, (c, big) => {
  const peek = c.on(3.7, 5.4, 0.5, 0.35); const gone = c.t < 6.2 ? ease(c.t / 2.6) : 1 - ease((c.t - 6.2) / 1.1)
  return { y: -1.12 * gone + 0.55 * peek, side: 0.08 * gone * (1 - peek), roll: 0.14 * (1 - peek) * gone, nod: 0.1 * (1 - peek) * gone - 0.03, yaw: peek * 0.3 * S((c.t - 3.9) * 4), lids: 1.15, brow: 0.9 * peek, wake: true, mouth: { smirk: 0.4 }, L: [[SIDE, 1]], R: [[SIDE, 1]], things: shades(big ? 0.9 * peek : 0) }
})

// ==================== the gadget maker ====================
// His chin is at y -0.18, the eyes at 0.32. Goggles: 0 up on the forehead, 1 over the eyes.
const GRIPLOW = hold(0.52, -0.62, 0.52)
// ---------- thinking ----------
/** Twirls one end of the moustache; it springs back, longer than before. */
add('Moustache', 5.4, (c) => {
  const on = c.on(0.5, 3.4, 0.4, 0.2); const a = c.t * 11; const pull = c.on(2.5, 3.3, 0.6, 0.05); const go = c.boing(3.35, 1, 3.4, 3)
  return {
    twist: 0.08, side: 0.05 * on, tilt: 0.02 * c.wave(2.7), yaw: 0.14 * on, nod: -0.06 * on + 0.05 * go, roll: 0.1 * on + 0.05 * pull - 0.06 * go, lookX: 0.4 * on, lookY: 0.6 * on, brow: 0.3 + 0.5 * on + 0.8 * c.on(3.4, 4.2, 0.08), browL: -0.6 * on, lids: 1 + 0.25 * c.on(3.4, 4.2, 0.08), squint: 0.4 * on, twitch: 0.5 * on * S(a) + 2.4 * go, puff: 2 * pull + 3 * go, L: [[HIP, 1]],
    R: c.arm([0.4, pinch(0.23 + 0.02 * Math.cos(a) + 0.09 * pull, 0.2 + 0.02 * S(a), 0.27, { on: 'head', pole: [1, -0.7, 0.1] }), 0.45, 0], [3.33, pinch(0.62, 0.05, 0.5, { g: 'open' }), 0.12, 0.15], [4.2, SIDE, 0.7]), things: goggles(0)
  }
})
/** Three cogs turn over his head. One slips; he knocks it back into place. */
add('Cogs', 5.6, (c) => {
  const slip = c.t > 2.4 && c.t < 3.6; const run = c.t < 2.4 ? c.t : c.t < 3.6 ? 2.4 + 0.08 * S(c.t * 34) : c.t - 1.2; const w = run * TAU / 4.4; const show = c.pop(0.2, 5.2, 0.35, 0.15, 0.3); const hit = c.on(3.35, 3.7, 0.1, 0.25); const wind = c.on(2.9, 3.3, 0.3, 0.05)
  return {
    twist: -0.05, yaw: 0.14 * show, roll: -0.1 + 0.14 * hit, nod: -0.16 * show + 0.1 * wind, side: -0.04 + 0.05 * hit, lookY: 0.8 * show, lookX: 0.6 * show, brow: 0.3 + 0.7 * (slip ? 1 : 0) * (1 - hit), frown: 0.6 * wind, x: 0.004 * (slip ? c.shake(9) : 0), mouth: { smirk: 0.6 * (slip ? 0 : 1), down: slip ? 0.6 : 0 },
    L: [[{ ...onChin, p: [0.05, 0.0, 0.27] }, 1]], R: c.arm([2.8, hold(0.86, -0.1, 0.4, { g: 'fist' }), 0.4], [3.3, hold(0.7, 0.18, 0.42, { g: 'fist' }), 0.1, 0.1], [3.8, SIDE, 0.7]),
    things: { ...goggles(0), cogA: { at: [0.62, 0.48, 0.2], turn: [0, 0, w], size: 1.05 * show }, cogB: { at: [0.72, 0.09 + (slip ? -0.03 : 0), 0.2], turn: [0, 0, -w * 9 / 7 + 0.35], size: 1.05 * show }, cogC: { at: [0.32, 0.72, 0.1], turn: [0, 0, -w * 9 / 6], size: 1.05 * show }, ...(slip && c.t > 2.5 ? smoke(c, { x: 0.72, y: 0.2, z: 0.3, n: 5, up: 0.3 }) : {}) }
  }
})
/** An idea lights up; it flickers; he screws it in tighter. */
add('Bulb', 5.6, (c) => {
  const on = c.pop(1.2, 5.2, 0.16, 0.3, 0.2); const bad = c.t > 2.3 && c.t < 3.7; const lit = on * (bad ? (Math.floor(c.t * 11) % 3 ? 0.15 : 1) : 1); const fix = c.on(3.0, 3.9, 0.35, 0.3); const joy = c.on(3.8, 5.0, 0.12, 0.3)
  return {
    tilt: 0.02 * c.wave(2.8), yaw: 0.1 * on, nod: 0.08 * (1 - on) - 0.12 * on, roll: 0.1 - 0.14 * on, y: 0.05 * c.on(1.2, 2.2, 0.12) + 0.04 * joy, shrug: 0.5 * c.on(1.2, 2.0, 0.12), lookX: 0.6 * on, lookY: 0.7 * on, lids: 1 + 0.3 * c.on(1.2, 2.2, 0.1) + 0.25 * joy, brow: 0.9 * c.on(1.2, 2.3, 0.1) + 0.8 * joy, frown: 0.5 * (bad ? 1 : 0), mouth: { oh: 0.5 * c.on(1.2, 2.2, 0.1), grin: 0.8 * joy }, puff: 1.5 * joy,
    L: [[LOW, 1]], R: c.arm([0.1, pinch(0.17, 0.62, 0.3, { on: 'head', pole: [1, -0.4, 0.2], g: 'point' }), 0.5, 0], [1.2, { p: [0.72, -0.2, 0.42], f: [0.1, 1, 0.1], n: [-0.3, 0, 0.9], pole: [1, -0.8, 0], g: 'point' }, 0.18, 0.15], [2.8, { tip: 'pinch', p: [0.62, 0.36, 0.32], f: [-0.1, 0.9, 0.2], n: [-0.8, 0.2, 0.3 + 0.5 * fix * c.wave(0.35)], pole: [1, -0.8, 0], g: 'fine' }, 0.35, 0.03], [4.0, SIDE, 0.7]),
    things: { ...goggles(0), bulb: { at: [0.62, 0.44, 0.3], turn: [0, 0, -0.1 + 0.12 * fix * c.wave(0.35)], size: 1.15 * on }, rays: { at: [0.62, 0.46, 0.25], size: 1.15 * lit * (1 + 0.08 * c.wave(0.5)) } }
  }
})
/** Scratches his head with a spanner. That helps. */
add('Scratch', 5, (c) => {
  const on = c.on(0.6, 2.8, 0.35, 0.3); const s = on * c.wave(0.36); const aha = c.on(3.1, 4.3, 0.12, 0.35)
  return {
    twist: -0.08, side: 0.05 * on, yaw: -0.2 * on, roll: -0.14 * on + 0.03 * s, nod: 0.1 * on - 0.1 * aha, y: 0.05 * aha, lookX: -0.5 * on, lookY: 0.5 * on, brow: 0.9 * aha + 0.2 * on, browL: 0.6 * on, lids: 1 + 0.3 * aha - 0.15 * on, mouth: { down: 0.4 * on, grin: 0.9 * aha }, puff: 1.5 * aha, L: [[HIP, 1]],
    R: c.arm([0.4, hold(0.42 + 0.03 * s, 0.62 + 0.02 * s, 0.1, { on: 'head', f: [-0.5, 0.3, -0.2], n: [-0.6, -0.2, -0.6], pole: [1, -0.4, 0] }), 0.45, 0.04], [3.05, hold(0.68, -0.05, 0.5), 0.25, 0.14], [4.3, GRIPLOW, 0.5]),
    things: { ...goggles(0), spanner: { on: 'R', tip: 'grip', free: true, dir: lerp([0.15, 1, 0.1], [-0.75, 0.55, 0.05], on), turn: [0, 0, 0], size: 1.1 } }
  }
})
// ---------- planning ----------
/** Lets the plan roll down, finds the spot, and it snaps shut on him. */
add('Blueprint', 6, (c) => {
  const r = c.keys([0.4, 1, 0.5, 0.06], [5.0, 0, 0.13, 0.05]); const x = c.on(2.4, 5.0, 0.15, 0.1); const jump = c.on(5.03, 5.6, 0.07, 0.25); const y = 0.02 + 0.03 * jump
  return {
    y: 0.02 * jump, yaw: 0.1 * c.wave(2) * (1 - jump), nod: 0.2 * r - 0.1 * jump, roll: 0.06 * c.wave(3) * r, lookY: -0.6 * r, lookX: 0.6 * c.wave(2), lids: 1 + 0.35 * jump, brow: 1.1 * jump, frown: 0.25 * r, shrug: 0.5 * jump, mouth: { oh: 0.8 * jump },
    L: [[hold(0.56, y - 0.05, 0.62, { f: [-0.2, 0.4, 0.8] }), 1]], R: c.arm([2.0, { tip: 'index', p: [0.24 + 0.02 * c.wave(0.5), -0.34, 0.74], f: [-0.75, 0.35, 0.0], n: [-0.3, -0.5, -0.8], pole: [1, -0.4, 0], g: 'point' }, 0.4], [4.3, hold(0.56, y - 0.05, 0.62, { f: [-0.2, 0.4, 0.8] }), 0.45]),
    things: { ...goggles(0), plan: { at: [0, y, 0.64], turn: [0.03 * c.wave(1.5) * r, 0, 0.02 * c.wave(3)], size: 1.12 }, cross: { at: [0.22, y - 0.33, 0.72], size: 1.3 * x * r } }, parts: { sheet: { size: [1, Math.max(0.02, r), 1] } }
  }
})
/** The island in light: here. No, here! */
add('Map', 5.2, (c) => {
  const one = c.on(0.8, 2.5, 0.14, 0.2); const two = c.on(3.1, 4.8, 0.14, 0.25); const hm = c.on(2.1, 3.0, 0.3, 0.2); const px = c.keys([0.3, -0.2, 0.4], [2.7, 0.22, 0.35, 0.1]); const hitP = c.boing(0.92, 0.05, 4, 6) + c.boing(3.22, 0.05, 4, 6); const lift = 0.2 * (1 - one - two)
  return {
    bow: 0.06 + 0.04 * (one + two) * 0.5, yaw: 0.6 * px, nod: 0.22 - 0.08 * hm, roll: 0.1 * hm - 0.05, side: 0.12 * px, lookX: px * 2, lookY: -0.6, brow: 0.6 * hm + 0.3, browL: 0.5 * hm, y: -hitP * 0.5, mouth: { smirk: two, down: 0.6 * hm }, L: [[edge(0.56, -0.68, 0.6), 1]],
    R: [[pinch(px + 0.02, -0.28 + lift + hitP, 0.68, { f: [-0.4, -0.5, 0.5], n: [-0.5, -0.4, -0.7], pole: [1, -0.2, 0] }), 1]], things: { ...goggles(0), map: { at: [0, -0.62, 0.62], turn: [0.35, 0.5 * c.wave(5.2), 0], size: 1.15 }, pin: { at: [px, -0.52 + lift + hitP, 0.72], size: 1.05 } }
  }
})
/** Tick, tick, tick: all done, all day. */
add('Checklist', 5.6, (c) => {
  const at = [0.9, 1.9, 2.9]; const hit = at.reduce((s, a) => s + c.on(a, a + 0.16, 0.08, 0.14), 0); const n = at.filter(a => c.t > a).length; const proud = c.on(3.5, 4.9, 0.2, 0.3); const y = -0.24 - 0.17 * c.keys([0.2, 0, 0.3], [1.3, 1, 0.3], [2.3, 2, 0.3])
  return {
    twist: 0.12 - 0.2 * proud, yaw: -0.16 + 0.16 * proud, nod: 0.18 - 0.2 * proud + 0.05 * hit, roll: -0.08 + 0.16 * proud, z: 0.12 * proud, side: -0.05 + 0.08 * proud, lookX: -0.5 * (1 - proud), lookY: -0.6 * (1 - proud), brow: 0.8 * proud, frown: 0.3 * (1 - proud), puff: 1.5 * proud, mouth: { grin: 0.8 * proud, smirk: 0.3 * hit },
    L: [[edge(0.7, -0.52, 0.56), 1]], R: c.arm([0.1, pinch(-0.2 + 0.1 * hit, y + 0.05 * hit, 0.74, { f: [-0.8, 0.2, 0.0], n: [-0.3, -0.5, -0.8], pole: [1, -0.4, 0] }), 0.4], [3.4, pinch(0.6, 0.0, 0.5), 0.35, 0.12], [5.1, pinch(0.55, -0.5, 0.6), 0.4]),
    things: { ...goggles(0), clip: { on: 'chest', at: [-0.4, -0.38 + 0.05 * proud, 0.58 + 0.1 * proud], turn: [-0.1, 0.25, 0.06 - 0.05 * proud], size: 1.12 }, pencil: { on: 'R', free: true, dir: [0.5, 0.75, 0.35], size: 1.1 } }, parts: { ...Object.fromEntries([0, 1, 2].map(i => [`tick${i}`, { size: i < n && c.t < 5.3 ? 1.3 + 1.2 * Math.max(0, 1 - (c.t - at[i]) * 6) : 0 }])) }
  }
})
/** Measures; the tape flies back and he looks at his finger. */
add('Tape', 5, (c) => {
  const l = c.keys([0.4, 1, 0.9, 0.03], [3.0, 0, 0.12, 0.03]); const snap = c.on(3.08, 4.2, 0.07, 0.35); const read = c.on(1.5, 2.8, 0.3)
  return {
    yaw: -0.3 * read * 0.5 + 0.3 * snap, nod: 0.14 * read + 0.1 * snap, roll: 0.08 * read - 0.12 * snap, twist: -0.1 * l + 0.12 * snap, side: 0.07 * snap, y: c.boing(3.1, 0.05, 4, 6), lids: 1 + 0.35 * c.on(3.08, 3.5, 0.06) - 0.2 * read, squint: 0.6 * read, frown: 0.4 * read, brow: 1.0 * snap, sad: 0.6 * snap, lookX: 0.6 * snap - 0.4 * read, lookY: -0.4, mouth: { oh: 0.8 * snap }, shrug: 0.4 * snap,
    L: [[hold(0.52, -0.36, 0.62), 1]], R: c.arm([0.3, pinch(-0.34 + 0.86, -0.3, 0.66, { f: [-0.4, 0.4, 0.6] }), 0.95, 0.02], [3.1, { tip: 'pinch', p: [0.5 + 0.03 * snap * c.shake(8), 0.02, 0.6], f: [-0.2, 0.95, 0.1], n: [-0.5, 0, 0.8], pole: [1, -0.8, 0], g: 'open' }, 0.14, 0.15], [4.2, pinch(-0.2, -0.32, 0.68, { f: [-0.4, 0.4, 0.6] }), 0.6]),
    things: { ...goggles(0), tape: { at: [-0.5, -0.28, 0.66], turn: [0, 0.1, 0.03 * c.boing(3.1, 1)], size: 1.25 }, band: { at: [-0.42, -0.34, 0.68], turn: [0, 0, 0.03], size: [Math.max(0.02, 0.9 * l), 1.1, 1] } }
  }
})
// ---------- typing ----------
/** One finger, one key; then the storm. */
add('Keyboard', 5, (c) => {
  const peck = c.on(0.2, 2.2, 0.2); const mad = c.on(2.4, 4.3, 0.15, 0.2); const p = peck * c.hop(0.5); const k = a => 0.2 * mad * c.hop(0.2, a); const caps = Object.fromEntries([0, 1, 2].map((i) => { const f = (c.t - 2.7 - i * 0.45) / 0.9; return f <= 0 || f >= 1 ? null : [`cap${i}`, { at: [[-0.35, 0.35, 0.05][i] * (1 + f), -0.45 + 3.6 * f * (1 - f) - 0.4 * f, 0.7], turn: [f * 9, i, f * 7], size: 1.2 * Math.min(1, (1 - f) * 6) }] }).filter(Boolean))
  return {
    bow: 0.08 * mad, nod: 0.24 - 0.06 * mad, yaw: 0.1 * c.wave(1.2), roll: 0.07 * mad * c.wave(0.42), x: 0.008 * mad * c.shake(9), y: 0.02 * mad * c.hop(0.2), frown: 0.9 * mad, brow: 0.4 * peck, lookY: -0.7, lookX: 0.4 * c.wave(1), mouth: { down: 0.4 * peck, open: 0.4 * mad }, twitch: 0.5 * mad * c.wave(0.42), wake: true,
    L: c.arm([4.4, { ...LOW }, 0.4], [2.25, keysAt(0.18 + 0.06 * c.wave(0.8), -0.52 + k(0), 0.52), 0.3]), R: [[keysAt(0.1 + 0.12 * peck * c.wave(1) + 0.08 * mad * c.wave(0.9), -0.5 + 0.17 * p + k(0.5), 0.52, { g: mad > 0.5 ? 'claw' : 'point' }), 1]],
    things: { ...goggles(ease(c.t < 4.2 ? (c.t - 2.0) / 0.25 : 1 - (c.t - 4.4) / 0.3)), laptop: { on: 'chest', at: [0, -0.94, 0.66], turn: [0, 0, 0.015 * mad * c.shake(8)], size: 1.1 }, ...caps }, parts: { laptopLid: { turn: [0.15, 0, 0] } }
  }
})
/** Drives something by radio; leans into every bend; crash. */
add('Remote', 5.4, (c) => {
  const s = c.keys([0.1, 0.9, 0.5, 0.08], [1.2, -1, 0.45, 0.08], [2.3, 1, 0.4, 0.08], [3.2, 0, 0.3]) * (c.t < 3.5 ? 1 : 0.0) ; const crash = c.on(3.4, 4.7, 0.07, 0.4); const lean = c.t < 3.4 ? s : s * 0
  return {
    side: 0.16 * lean, tilt: 0.08 * lean, twist: -0.14 * lean, roll: 0.16 * lean, yaw: 0.2 * lean, nod: 0.1 - 0.02 * crash, y: c.boing(3.42, 0.06, 4, 5), lookX: 0.8 * lean, frown: 0.5 * (1 - crash), brow: 1.1 * crash, lids: 1 + 0.35 * crash, shrug: 0.7 * crash, sad: 0.5 * crash, mouth: { smirk: 0.7 * (1 - crash), oh: 0.8 * crash }, wake: true,
    L: [[edge(0.33, -0.52, 0.62, { f: [-0.35, 0.5, 0.5] }), 1]], R: [[edge(0.33, -0.52, 0.62, { f: [-0.35, 0.5, 0.5] }), 1]], things: { ...goggles(0), pad: { on: 'chest', at: [0, -0.46, 0.68], turn: [-0.35, 0, -0.25 * lean], size: 1.2 }, ...(crash > 0.05 ? clouds(c, 3.45, { x: 0.66, y: 0.42, z: 0.2, long: 1.2, gap: 0.08, size: 0.15, dx: 0.12, dy: 0.2 }) : {}) }, parts: { joyA: { turn: [0, 0, -0.5 * lean] }, joyB: { turn: [0.4 * lean, 0, 0] } }
  }
})
/** Plays keys of light like a piano. */
add('LightKeys', 5, (c) => {
  const s = c.wave(2.5); const end = c.on(3.7, 4.4, 0.12, 0.4); const y = a => 0.14 * c.hop(0.42, a) * (1 - end)
  return {
    side: 0.1 * s * (1 - end), tilt: 0.05 * s, twist: 0.1 * s, roll: -0.16 * s * (1 - end) + 0.1 * end, nod: -0.05 - 0.14 * end + 0.05 * c.hop(0.42), yaw: 0.2 * s, lids: 0.5 + 0.7 * end, squint: 0.5, brow: 0.6 + 0.5 * end, puff: 1 + s, y: 0.02 * c.hop(0.84) + 0.04 * end, mouth: { grin: 0.7 }, wake: true,
    L: c.arm([4.3, keysAt(0.24 - 0.14 * s, -0.42 + y(0), 0.62), 0.4], [3.6, { p: [0.72, 0.05, 0.45], f: [0.2, 0.9, 0.3], n: [-0.4, -0.3, 0.8], pole: [1, -0.6, 0], g: 'open' }, 0.22, 0.12]), R: c.arm([4.3, keysAt(0.24 + 0.14 * s, -0.42 + y(0.5), 0.62), 0.4], [3.6, { p: [0.72, 0.05, 0.45], f: [0.2, 0.9, 0.3], n: [-0.4, -0.3, 0.8], pole: [1, -0.6, 0], g: 'open' }, 0.22, 0.12]),
    things: { ...goggles(0), keys: { at: [0, -0.58, 0.66], turn: [-0.5, 0, 0], size: 1.25 } }
  }
})
// ---------- hammering ----------
/** Bang, bang, bang, and he holds it to his ear. */
add('Hammer', 4.8, (c) => {
  const blows = [0.75, 1.55, 2.35]; const up = blows.reduce((s, a) => s + c.on(a - 0.42, a - 0.06, 0.34, 0.07), 0); const hit = blows.reduce((s, a) => s + (c.t > a ? Math.exp(-(c.t - a) * 9) : 0), 0); const hear = c.on(3.0, 4.0, 0.35, 0.35)
  return {
    bow: 0.1 - 0.14 * up + 0.05 * hit, side: 0.09 * up - 0.05 * hit, twist: -0.12 * up + 0.05 * hit, y: 0.05 * up - 0.05 * hit, squash: 0.02 * up - 0.03 * hit, nod: 0.24 - 0.12 * up + 0.08 * hit - 0.1 * hear, yaw: -0.08 - 0.12 * hear, roll: 0.06 * up - 0.24 * hear, lids: 1 - 0.7 * Math.min(1, hit), frown: 0.6 * (1 - hear), brow: 0.8 * hear, lookY: -0.6 * (1 - hear), lookX: -0.5 * hear, twitch: 1.2 * hit, wake: true, mouth: { down: 0.3 * (1 - hear), smirk: 0.8 * hear },
    R: [[hold(0.4 + 0.2 * up + 0.12 * hear, -0.34 + 0.5 * up - 0.03 * hit - 0.25 * hear, 0.6 - 0.12 * up), 1]], L: [[edge(0.46, -0.62, 0.55), 1]],
    things: { ...goggles(1 - hear), hammer: { on: 'R', tip: 'grip', free: true, dir: lerp(lerp([-0.95, 0.05, 0.25], [0.35, 0.95, -0.05], Math.min(1, up)), [0.1, 1, 0.1], hear), turn: [0, 0, 0], size: 1.1 }, anvil: { at: [-0.1, -0.68, 0.64], size: 1.15 }, ...(hit > 0.25 ? { sparks: { at: [-0.1, -0.52, 0.8], turn: [0, 0, c.t * 5], size: 1.1 + 1.1 * hit } } : {}) }
  }
})
/** A fine line of solder, and he blows the smoke away. */
add('Solder', 5.2, (c) => {
  const on = c.on(0.7, 3.0, 0.25, 0.2); const x = c.keys([0.4, 0, 0.3], [0.9, 1, 1.9, 0.02], [4.6, 0, 0.5]); const blow = c.on(3.4, 4.1, 0.2, 0.25); const X = 0.12 - 0.26 * x; const Y = -0.34 - 0.06 * x
  return {
    bow: 0.12 * on, crane: 0.08 * on, nod: 0.26 - 0.06 * blow, yaw: -0.08 - 0.1 * x, roll: 0.1, side: 0.04, squint: 0.6, frown: 0.5 * on, lookY: -0.8, brow: 0.6 * c.on(4.0, 4.6), mouth: { oh: 0.9 * blow, smirk: 0.5 * c.on(4.1, 4.9) }, puff: 2 * blow,
    L: [[edge(0.44, -0.5, 0.58), 1]], R: c.arm([4.4, pinch(X + 0.18, Y + 0.22, 0.86, { f: [-0.7, 0.1, 0.0], n: [-0.4, -0.5, -0.7] }), 0.5], [3.15, pinch(0.6, -0.3, 0.6), 0.4]),
    things: { ...goggles(1), board: { on: 'chest', at: [-0.08, -0.4, 0.66], turn: [-0.45, 0, 0.04], size: 1.3 }, iron: { on: 'R', free: true, dir: [0.62, 0.72, 0.12], size: 1.05 }, ...(c.t < 4.2 && c.t > 0.8 ? smoke(c, { x: X - 0.25 * blow, y: Y + 0.08, z: 0.8, n: 4, up: 0.5, side: 0.1 - 0.5 * blow, size: 0.08 }) : {}), ...(on > 0.4 ? { ting: { at: [X, Y, 0.86], turn: [0, 0, c.t * 6], size: 0.7 + 0.5 * c.hop(0.2) } } : {}) }
  }
})
/** The drill shakes all of him. It goes through. */
add('Drill', 4.4, (c) => {
  const on = c.on(0.5, 2.7, 0.12, 0.08); const s = on * c.shake(14); const push1 = c.on(0.4, 2.6, 0.9, 0.05); const thru = c.on(2.65, 3.4, 0.08, 0.4)
  return {
    x: 0.012 * s - 0.08 * thru, y: 0.01 * on * c.shake(11), side: -0.09 * push1 - 0.12 * thru, twist: 0.12 * push1, bow: 0.05, nod: 0.14 + 0.02 * s, yaw: -0.24, roll: 0.03 * s - 0.06 * thru, frown: 0.9 * on, brow: 1.0 * thru, lids: 1 - 0.35 * on + 0.4 * thru, lookX: -0.4, twitch: 1.2 * s, wake: true, mouth: { down: 0.8 * on, oh: 0.8 * thru }, shrug: 0.3 * on,
    R: [[{ tip: 'grip', p: [0.42 - 0.05 * push1 - 0.16 * thru + 0.01 * s, -0.44, 0.62], f: [-0.75, 0.1, 0.5], n: [-0.5, 0, -0.7], g: 'hold' }, 1]], L: [[edge(0.72, -0.48, 0.56), 1]],
    things: { ...goggles(1), drill: { on: 'R', tip: 'grip', free: true, at: [0, 0.02, 0.02], turn: [0, 0, 0.02 * s], size: 1.35 }, plank: { at: [-0.5, -0.38, 0.62], size: 1 }, ...(on > 0.5 ? { sparks: { at: [-0.4, -0.24, 0.74], turn: [0, 0, c.t * 8], size: 1.0 + 0.6 * c.hop(0.11) } } : {}) }, parts: { bit: { turn: [on * c.t * 25, 0, 0] } }
  }
})
/** Pulls the pipe tight. And a bit more. Too much. */
add('Wrench', 5.6, (c) => {
  const pull = c.keys([0.3, 0.35, 0.3], [0.8, 1, 0.4, 0.05], [1.5, 0.3, 0.3], [1.9, 1.1, 0.45, 0.05], [4.7, 0, 0.5]); const burst = c.on(2.5, 4.2, 0.08, 0.3); const plug = c.on(3.3, 4.3, 0.2, 0.3); const strain = c.on(1.9, 2.5, 0.3, 0.05); const s = strain * c.shake(10)
  return {
    side: 0.14 * pull - 0.2 * burst * (1 - plug), twist: 0.08 * pull, y: -0.04 * pull, x: 0.01 * s, nod: 0.18 - 0.14 * burst, yaw: -0.06 + 0.12 * burst, roll: 0.1 * pull - 0.12 * burst + 0.02 * s, frown: 0.8 * strain + 0.5 * plug, lids: 1 - 0.5 * strain - 0.6 * burst * (1 - plug) + 0.2 * plug, brow: 0.8 * burst, lookY: -0.6, shrug: 0.4 * strain, twitch: s, wake: true, mouth: { down: 0.8 * strain, oh: 0.8 * burst * (1 - plug), smirk: plug },
    R: [[hold(0.52, -0.3 - 0.3 * pull, 0.72), 1]], L: c.arm([4.4, edge(0.6, -0.6, 0.6), 0.5], [3.15, { tip: 'palm', p: [0.12, -0.52, 0.86], f: [0.5, 0.7, 0], n: [-0.1, -0.3, -1], pole: [1, -0.4, 0], g: 'flat' }, 0.2]),
    things: { ...goggles(1), pipe: { at: [0, -0.68, 0.62], size: 1.1 }, spanner: { on: 'R', tip: 'grip', free: true, dir: [-0.75, -0.5 + 0.25 * pull, 0], size: 1.35 }, jet: { at: [-0.12, -0.6, 0.66], turn: [0.1, 0, 0.12 + 0.05 * c.shake(9)], size: [1.2 * burst * (1 - plug), 1.25 * burst * (1 - plug), 1] } }
  }
})
// ---------- searching ----------
/** One enormous eye looks round, and finds you. */
add('Loupe', 5.4, (c) => {
  const x = c.keys([0.2, -0.5, 0.7, 0.06], [1.5, 0.5, 0.8, 0.06], [2.9, 0, 0.5, 0.06]); const you = c.on(3.2, 4.6, 0.18, 0.4)
  return {
    twist: 0.3 * x, side: 0.1 * x, yaw: 0.4 * x, roll: 0.14 * x, nod: 0.06 + 0.05 * c.wave(1.35) * (1 - you), z: 0.35 * you, y: -0.05 * you, brow: 0.5 + 0.7 * you, browL: -0.6, lidL: 0.35, puff: you, mouth: { oh: 0.5 * you }, L: [[HIP, 1]], blinks: [0.1],
    R: [[hold(0.14, -0.2, 0.52, { on: 'head', f: [-0.8, 0.2, 0.3], n: [-0.3, 0, -0.9], pole: [1, -0.9, 0] }), 1]], things: { ...goggles(0), glass: { on: 'head', at: [0.13, 0.11, 0.48], turn: [0, 0, -0.05], size: 0.98 + 0.12 * you } }, parts: { bigEye: { at: [0.05 * x * (1 - you) + 0.03 * c.wave(1.35) * (1 - you), 0.03 * c.wave(2.7) * (1 - you), 0], size: 1 + 0.2 * you }, bigLid: { size: [1, 1.15 - 0.75 * you + 1.9 * c.on(3.9, 4.02, 0.07, 0.09), 1] } }
  }
})
/** Down with the goggles, on with the light. */
add('Nightsight', 5.4, (c) => {
  const down = c.keys([0.45, 1, 0.22, 0.08], [4.7, 0, 0.35]); const on = c.pop(0.95, 4.6, 0.1, 0.15, 0.1); const x = c.keys([1.1, -0.55, 0.6, 0.05], [2.2, 0.5, 0.9, 0.05], [3.4, -0.05, 0.3, 0.1], [4.6, 0, 0.4]); const got = c.on(3.5, 4.4, 0.12, 0.3)
  const flip = { on: 'head', tip: 'pinch', p: [0.3, 0.56 - 0.17 * down, 0.24], f: [-0.5, 0.75, -0.1], n: [-0.6, 0, -0.7], pole: [1, -0.7, 0.1], g: 'fine' }
  return {
    twist: 0.35 * x, side: 0.08 * x, yaw: 0.6 * x, roll: 0.08 * x - 0.08 * got, nod: 0.04 + 0.05 * c.wave(1.8) * on, crane: 0.1 * got, z: 0.12 * got, brow: 0.6 * got, mouth: { smirk: 0.3, oh: 0.6 * got }, R: c.arm([0.05, flip, 0.35, 0], [0.9, { ...flip, g: 'point' }, 0.2, 0], [1.3, SIDE, 0.6], [4.4, flip, 0.3, 0], [4.95, SIDE, 0.45]), L: [[HIP, 1]],
    things: { ...goggles(down), beams: { on: 'head', at: [0, 0.4, 0.34], turn: [0.12, 0, 0], size: on * lerp([0.02], [1.1], clamp(Math.abs(x) * 3 - 0.35))[0] } }
  }
})
/** Beep. Beep. Beepbeepbeep: behind you! */
add('Radar', 5.4, (c) => {
  const near = clamp((c.t - 0.6) / 2.2); const hot = c.on(2.6, 4.5, 0.15, 0.3); const beep = Math.max(0, S((c.t * 3 + near * near * 26) % TAU)); const x = 0.4 * S(c.t * 1.16) * (1 - hot)
  return {
    twist: 0.4 * x, yaw: 0.5 * x - 0.08 + 0.42 * hot * c.on(3.1, 4.0, 0.15, 0.2), nod: 0.22 - 0.2 * c.on(3.0, 4.2, 0.12), roll: 0.06 - 0.12 * hot, side: 0.12 * x, x: 0.005 * hot * c.shake(9), lookY: -0.6 * (1 - hot), brow: 0.2 + 0.9 * hot, lids: 1 + 0.35 * hot, shrug: 0.5 * hot, mouth: { oh: 0.8 * hot }, wake: hot > 0.2, L: [[HIP, 1]],
    R: [[edge(0.72, -0.5 + 0.02 * hot * c.shake(9), 0.6), 1]], things: { ...goggles(0), radar: { on: 'chest', at: [0.44, -0.36, 0.66], turn: [-0.15, -0.2, -0.06], size: 1.3 + 0.08 * hot * beep }, ...(hot > 0.4 ? { bang: { at: [-0.62, 0.34, 0.1], turn: [0, 0, 0.08 * c.wave(0.6)], size: 0.85 * hot } } : {}) }, parts: { sweep: { turn: [0, 0, -c.u * TAU * 3] }, blip: { at: [-0.06 * near, -0.05 * near, 0], size: 0.5 + 1.1 * beep } }
  }
})
/** Looks in his own toolbox; comes up with the wrong thing; there it is. */
add('Rummage', 5.6, (c) => {
  const dig = c.on(0.3, 1.7, 0.3, 0.2) + c.on(2.7, 3.7, 0.25, 0.2); const first = c.on(1.8, 2.7, 0.2, 0.2); const yes = c.on(3.85, 5.0, 0.18, 0.35); const w = dig * c.wave(0.3)
  return {
    bow: 0.18 * dig, y: -0.08 * dig + 0.04 * yes, side: 0.03 * w, nod: 0.3 * dig + 0.1 * first - 0.1 * yes, roll: 0.05 * w - 0.12 * first + 0.08 * yes, yaw: 0.06 * w + 0.12 * first + 0.08 * yes, lookY: -0.8 * dig, lookX: 0.6 * first + 0.4 * yes, frown: 0.4 * dig, brow: 0.6 * first + 0.9 * yes, lids: 1 - 0.3 * first + 0.2 * yes, mouth: { down: 0.8 * first, grin: 0.9 * yes }, puff: 1.5 * yes, twitch: 0.5 * w,
    L: [[{ tip: 'palm', p: [0.22 + 0.05 * w, -0.66 + 0.04 * c.hop(0.3) * dig, 0.56], f: [-0.2, -0.8, 0.3], n: [-0.6, -0.2, -0.5], g: 'claw' }, 1]], R: c.arm([4.95, { tip: 'grip', p: [0.2 - 0.05 * w, -0.68, 0.56], f: [-0.2, -0.8, 0.3], n: [-0.6, -0.2, -0.5], g: 'hold' }, 0.5], [1.75, hold(0.6, -0.12, 0.56), 0.28, 0.12], [2.55, { tip: 'grip', p: [0.2 - 0.05 * w, -0.68, 0.56], f: [-0.2, -0.8, 0.3], n: [-0.6, -0.2, -0.5], g: 'hold' }, 0.3], [3.8, hold(0.58, 0.05, 0.56), 0.25, 0.15]),
    things: { ...goggles(0), toolbox: { at: [0, -0.78, 0.68], turn: [0, 0, 0.012 * w], size: 1.2 }, hammer: { on: 'R', tip: 'grip', free: true, dir: [0.15, 1, 0.05], size: c.t > 1.5 && c.t < 2.75 ? 0.95 : 0 }, spanner: { on: 'R', tip: 'grip', free: true, dir: [0.12, 1, 0.05], size: c.t > 3.6 && c.t < 5.4 ? 1.25 : 0 }, ...(yes > 0.1 ? { ting: { at: [0.72, 0.62, 0.62], turn: [0, 0, c.t * 2], size: 1.1 * yes } } : {}) }, parts: { toolLid: { turn: [-1.7, 0, 0] } }
  }
})
// ---------- needs you ----------
/** May he? The red button. The finger creeps nearer by itself. */
add('Button', 4.4, (c) => {
  const go = c.keys([0.4, 0.75, 1.3, 0], [2.0, 0.1, 0.16, 0.1], [2.7, 1, 0.7, 0], [3.75, 0, 0.3]); const slap = c.on(1.95, 2.6, 0.08, 0.2); const plead = c.on(2.8, 3.7, 0.3, 0.3); const s = go * c.shake(7) * 0.004
  return {
    yaw: 0.08 * (1 - plead), nod: 0.2 * (1 - slap - plead) + 0.04, roll: 0.1 * go - 0.1 * slap + 0.08 * plead, side: 0.06 * go, z: 0.1 * plead, y: c.boing(1.98, 0.05, 4, 6), brow: 1.1 * plead + 0.8 * slap, sad: 0.8 * plead, lids: 1.05 + 0.3 * plead, lookY: -0.7 * go * (1 - plead), lookX: 0.3 * go * (1 - plead), shrug: 0.5 * plead, mouth: { oh: 0.5 * slap, open: 0.35 * plead * c.hop(0.3), smirk: 0.8 * go * (1 - plead) }, wake: true,
    L: [[edge(0.46, -0.7, 0.58), 1]], R: [[{ tip: 'index', p: [0.12 + 0.34 * (1 - go) + s, -0.36 + 0.2 * (1 - go), 0.72], f: [-0.45, -0.5, 0.35], n: [-0.4, -0.5, -0.7], pole: [1, 0.0, 0], g: 'point' }, 1]],
    things: { ...goggles(0), button: { at: [0, -0.68, 0.66], turn: [0.25, 0, 0], size: 1.45 }, ...bang(c, 0.4, 4.1, -0.68, 0.3) }, parts: { red: { size: 1 + 0.12 * c.hop(0.55) } }
  }
})
/** Both arms: over here! */
add('Wave', 3.6, (c) => {
  const h = c.hop(0.6); const s = c.wave(0.6)
  return { y: 0.06 * h - 0.02, squash: 0.05 * h - 0.03, tilt: 0.06 * s, side: 0.05 * s, roll: 0.08 * s, nod: -0.05, brow: 0.9, lids: 1.2, puff: 2 * h, mouth: { open: 0.4 + 0.5 * h }, wake: true, L: [[{ p: [0.74 + 0.07 * s, 0.12 + 0.16 * h, 0.3], f: [0.15 + 0.4 * s, 0.95, 0.15], n: [-0.2, -0.1, 1], pole: [1, -0.6, 0], g: 'open' }, 1]], R: [[hold(0.6 + 0.05 * s, -0.06 + 0.14 * h, 0.42), 1]], things: { ...goggles(0), folder: { on: 'R', tip: 'grip', free: true, at: [0, 0.22, 0.03], turn: [0, 0, 0.16 * s], size: 1.0 } } }
})
// ---------- done ----------
/** Pulls the string: hooray, in a small way. */
add('Popper', 5, (c) => {
  const pull = c.on(0.5, 1.2, 0.5, 0.05); const pop = c.t - 1.25; const joy = c.on(1.25, 3.9, 0.12, 0.5); const h = joy * c.hop(0.55)
  return {
    side: -0.06 * pull + 0.05 * c.wave(1.25) * joy, twist: 0.12 * pull - 0.08 * joy, y: -0.05 * pull + 0.06 * h, squash: -0.03 * pull + 0.03 * h, nod: 0.05 * pull - 0.14 * joy, roll: -0.08 * pull + 0.1 * c.wave(1.25) * joy, lids: 1 - 0.75 * pull + 0.1 * joy, squint: 0.8 * joy, brow: 0.9 * joy, frown: 0.6 * pull, puff: 2 * h, mouth: { grin: 1.1 * joy, down: 0.5 * pull }, wake: true,
    R: c.arm([4.0, hold(0.42, -0.42, 0.62), 0.6], [1.22, hold(0.62, -0.08 + 0.05 * h, 0.5), 0.12, 0.15]), L: c.arm([0.4, pinch(0.02 + 0.2 * pull, -0.6 - 0.06 * pull, 0.62), 0.4], [1.22, { p: [0.72, 0.0 + 0.14 * h, 0.35], f: [0.2, 0.95, 0.15], n: [-0.2, -0.1, 1], pole: [1, -0.6, 0], g: 'fist' }, 0.18, 0.12], [4.0, SIDE, 0.6]),
    things: { ...goggles(0), popper: { on: 'R', tip: 'grip', free: true, at: [0, -0.04, 0.02], turn: [0, 0, 0.4 * (1 - joy) + 0.15], size: 1.2 }, ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => { const f = pop / (2.1 + 0.15 * i); return f <= 0 || f >= 1 ? [`bit${i}`, { size: 0 }] : [`bit${i}`, { at: [0.5 - (0.25 + 0.21 * i) * (1 - Math.exp(-pop * 3.2)) + 0.05 * S(pop * 5 + i), 0.15 + (0.75 - 0.07 * (i % 3)) * (1 - Math.exp(-pop * 4)) - 0.5 * pop ** 1.35, 0.35 + 0.1 * (i % 3)], turn: [pop * 5 + i, pop * 4, i], size: 1.9 * Math.min(1, pop * 14, (1 - f) * 5) }] })) }
  }
})
/** It works! Goggles up, thumb up. */
add('ThumbUp', 4.6, (c) => {
  const flip = c.keys([0.55, 0, 0.2, 0.1], [4.2, 1, 0.3]); const up = c.pop(1.3, 3.8, 0.2, 0.16, 0.4)
  return {
    twist: -0.12 * up, side: -0.05 * up, tilt: 0.04 * up, z: 0.15 * up, nod: 0.12 * (1 - up) - 0.02, roll: 0.14 * up, yaw: 0.05, brow: 0.8 * up, squint: 0.7 * up, lidL: 1 - c.on(1.8, 2.15, 0.09, 0.12), y: c.boing(1.4, 0.05, 3, 5), puff: 2 * up, mouth: { grin: 1.1 * up, smirk: 0.4 * (1 - up) }, wake: true, L: c.arm([0.1, { on: 'head', tip: 'pinch', p: [0.3, 0.56 - 0.17 * flip, 0.24], f: [-0.5, 0.75, -0.1], n: [-0.6, 0, -0.7], pole: [1, -0.7, 0.1], g: 'fine' }, 0.35, 0], [0.95, HIP, 0.5], [4.0, SIDE, 0.5]),
    R: c.arm([1.2, { p: [0.62, -0.28, 0.6], f: [-0.75, 0.1, 0.35], n: [-0.45, 0, -0.8], pole: [1, -0.7, 0], g: 'up' }, 0.24, 0.14], [3.8, SIDE, 0.6]), things: { ...goggles(flip), ...(up > 0.3 ? { ting: { at: [0.78, 0.2, 0.62], turn: [0, 0, c.t * 1.6], size: 1.2 * up * c.on(1.5, 2.6, 0.12) } } : {}) }
  }
})
/** Straightens the bow tie; it spins like a propeller. */
add('BowTie', 4.8, (c) => {
  const spinT = clamp((c.t - 1.35) / 1.7); const on = c.on(1.3, 3.2, 0.1, 0.3); const f = c.on(0.4, 1.2, 0.35, 0.1); const s = f * c.wave(0.34); const y = on * 0.05 * ease((c.t - 1.4) / 0.5)
  return {
    y, squash: 0.03 * on, nod: 0.12 * f - 0.08 * on, roll: 0.05 * s + 0.08 * c.on(3.2, 4.3), lookY: -0.9 * on, brow: 1.0 * on + 0.5 * c.on(3.2, 4.3), lids: 1 + 0.3 * on, puff: 2.5 * on + 1, twitch: on * c.wave(0.2), shrug: 0.5 * on, mouth: { smirk: 0.4, oh: 0.6 * on, grin: c.on(3.2, 4.3) }, wake: true,
    L: c.arm([0.2, pinch(0.13, -0.4 - 0.01 * s, 0.52, { f: [-0.7, 0.6, 0] }), 0.4, 0], [1.25, { p: [0.62, -0.5, 0.45], f: [0.3, 0.8, 0.4], n: [0, -0.2, 1], pole: [1, -0.7, 0], g: 'open' }, 0.2, 0.12], [3.3, SIDE, 0.6]), R: c.arm([0.2, pinch(0.13, -0.4 + 0.01 * s, 0.52, { f: [-0.7, 0.6, 0] }), 0.4, 0], [1.25, { p: [0.62, -0.5, 0.45], f: [0.3, 0.8, 0.4], n: [0, -0.2, 1], pole: [1, -0.7, 0], g: 'open' }, 0.2, 0.12], [3.3, SIDE, 0.6]),
    tieSide: 0.12 * s + TAU * 6 * (1 - (1 - spinT) ** 2.2) * (c.t < 3.2 ? 1 : 0), things: goggles(0)
  }
})
/** A cup of tea after a good job. */
add('Tea', 5.6, (c) => {
  const up = c.pop(0.5, 1.5, 0.25, 0.12, 0.3); const sip = c.on(2.1, 3.3, 0.5, 0.5); const ah = c.on(3.6, 4.9, 0.25, 0.4); const low = pinch(0.44, -0.44, 0.56, { g: 'fine' })
  return {
    twist: -0.1 * up, z: 0.1 * up, side: -0.05 * sip, nod: 0.04 - 0.16 * sip - 0.08 * ah, roll: 0.1 * up - 0.05 * sip + 0.07 * ah, y: 0.04 * ah, brow: 0.8 * up + 0.6 * ah, lids: 1 - 0.9 * sip - 0.8 * ah, squint: 0.6 * up, puff: 2 * ah + up, mouth: { grin: 0.9 * up + 0.8 * ah, oh: 0.3 * sip }, L: [[HIP, 1]], wake: true,
    R: c.arm([0.4, pinch(0.55, -0.1, 0.72, { g: 'fine' }), 0.26, 0.12], [2.0, pinch(0.17, 0.12, 0.42, { on: 'head', f: [-0.72, 0.45, -0.1], g: 'fine' }), 0.55, 0], [3.3, low, 0.6]), things: { ...goggles(0), cup: { on: 'R', free: true, at: [-0.13, 0.02, 0.03], turn: [0.25 * sip, 0, 0.6 * sip], size: 1.35 }, ...smoke(c, { x: 0.31, y: -0.26, z: 0.6, n: 3, up: 0.35, k: c.on(4.0, 9, 0.4) + (1 - ease(c.t / 0.3)) }) }
  }
})
// ---------- wrong ----------
/** What is in the box? A boxing glove is in the box. */
add('Jack', 5.6, (c) => {
  const peek = c.on(0.4, 1.4, 0.5, 0.03); const out = c.t < 1.45 ? 0 : c.pop(1.45, 4.3, 0.09, 0.3, 0.4) + c.boing(1.55, 0.25, 3, 2.4); const hit = c.on(1.5, 3.6, 0.13, 0.6); const w = hit * S(c.t * 7) * Math.exp(-Math.max(0, c.t - 1.6) * 0.6)
  const y = -0.55 + 0.62 * clamp(out, 0, 1.3)
  return {
    bow: 0.14 * peek, crane: 0.05 * peek, lean: -0.14 * hit * Math.exp(-Math.max(0, c.t - 1.55) * 1.5), z: -0.3 * hit * Math.exp(-Math.max(0, c.t - 1.55) * 1.2), side: 0.08 * w, tilt: 0.06 * w, nod: 0.26 * peek - 0.26 * hit * Math.exp(-Math.max(0, c.t - 1.55)), roll: 0.24 * w, yaw: 0.2 * w, lids: 1 + 0.2 * peek - 0.62 * hit, lookX: 0.8 * hit * S(c.t * 9), lookY: -0.8 * peek + 0.5 * hit * Math.cos(c.t * 9), brow: 0.7 * peek + 0.4 * hit, sad: 0.7 * hit, twitch: 3 * w, mouth: { open: 0.8 * hit, oh: 0.3 * peek }, wake: true,
    L: c.arm([4.4, edge(0.28, -0.66, 0.62), 0.6], [1.5, { p: [0.74, -0.34, 0.4], f: [0.4, 0.85, 0.3], n: [-0.2, -0.2, 1], pole: [1, -0.7, 0], g: 'open' }, 0.14, 0.15], [2.7, SIDE, 0.7]), R: c.arm([4.4, edge(0.28, -0.66, 0.62), 0.6], [1.5, { p: [0.74, -0.34, 0.4], f: [0.4, 0.85, 0.3], n: [-0.2, -0.2, 1], pole: [1, -0.7, 0], g: 'open' }, 0.14, 0.15], [2.7, SIDE, 0.7]),
    things: { ...goggles(0), jack: { at: [0, -0.76, 0.66], turn: [0.1, 0, 0.03 * w], size: 1.25 }, glove: { at: [0.05 * S(c.t * 9) * out, y, 0.68], turn: [0, 0, 0.1 * S(c.t * 9) * out], size: out > 0.03 ? 1.15 : 0 }, ...(hit > 0.5 ? { ting: { at: [-0.52 * Math.cos(c.t * 4), 0.86 + 0.08 * S(c.t * 4), 0.3], turn: [0, 0, c.t * 3], size: 0.9 } } : {}) }, parts: { coil: { size: [1, Math.max(0.02, out * 1.0), 1] } }
  }
})
/** One wire too many: a shock runs through him, and the moustache stands on end. */
add('Zap', 5.4, (c) => {
  const z = c.on(0.9, 2.1, 0.04, 0.05); const s = z * c.shake(14); const after = c.on(2.15, 4.4, 0.1, 0.4); const cough = c.on(2.8, 3.1, 0.1, 0.15); const blink = z * (Math.floor(c.t * 14) % 2)
  return {
    x: 0.025 * s, y: 0.04 * z + 0.012 * z * c.shake(11), squash: 0.05 * z, roll: 0.06 * s + 0.12 * after, nod: 0.18 * (1 - z) * (1 - after) - 0.1 * z + 0.08 * after + 0.12 * cough, side: 0.05 * after, shrug: 0.9 * z, lids: 1 + 0.45 * z - 0.45 * after, brow: 1.4 * z, sad: 0.8 * after, puff: 6 * z + 3 * after, twitch: 3 * s, soot: after, mouth: { open: 1.1 * z, oh: 0.9 * cough, down: 0.6 * after }, wake: true,
    L: c.arm([0.9, { p: [0.72, -0.1 + 0.02 * s, 0.4], f: [0.2 + 0.2 * s, 0.95, 0.2], n: [-0.2, -0.1, 1], pole: [1, -0.5, 0], g: 'open' }, 0.08, 0.1], [2.15, { ...SIDE, p: [0.6, -1.2, 0.2] }, 0.5], [4.5, edge(0.24, -0.5, 0.62), 0.6]), R: c.arm([0.9, { p: [0.72, -0.1 - 0.02 * s, 0.4], f: [0.2 - 0.2 * s, 0.95, 0.2], n: [-0.2, -0.1, 1], pole: [1, -0.5, 0], g: 'open' }, 0.08, 0.1], [2.15, { ...SIDE, p: [0.6, -1.2, 0.2] }, 0.5], [4.5, edge(0.24, -0.5, 0.62), 0.6]),
    things: { ...goggles(0), ...(c.t < 0.95 || c.t > 4.7 ? { gadget: { at: [0, -0.42, 0.68], size: 1.25 * (c.t > 4.7 ? ease((c.t - 4.7) / 0.35) : 1) } } : {}), bolt: { at: [-0.62, 0.42 + 0.05 * blink, 0.35], turn: [0, 0, 0.3], size: z * (1.7 - 0.7 * blink) }, bolt2: { at: [0.64, 0.5 - 0.05 * blink, 0.35], turn: [0, 0, -0.5], size: z * (1 + 0.6 * blink) }, ...clouds(c, 2.2, { x: 0, y: 0.75, z: 0.2, long: 1.8, gap: 0.35, size: 0.13, dx: 0.12, dy: 0.25 }) }, parts: { gadgetLamp: { size: c.lap(18) < 0.5 ? 1.3 : 0.7 } }
  }
})
// ---------- stopped ----------
/** Lid down, hand on it, home time. */
add('PackUp', 6, (c) => {
  const shut = c.keys([1.0, 1, 0.3, 0.03], [5.3, 0, 0.5]); const pat = c.on(1.7, 2.3, 0.15) * c.hop(0.28); const yawn = c.on(2.8, 4.4, 0.5, 0.4)
  return {
    y: c.boing(1.28, -0.04, 4, 6) + 0.03 * yawn, bow: 0.06 - 0.1 * yawn, nod: 0.16 - 0.3 * yawn, roll: 0.05 - 0.1 * yawn, side: 0.04 * yawn, shrug: 0.4 * yawn, lids: 0.75 - 0.7 * yawn, brow: 0.7 * yawn, puff: 2 * yawn, mouth: { open: 1.1 * yawn }, wake: true, L: [[edge(0.52, -0.66, 0.58), 1]],
    R: c.arm([5.1, { tip: 'palm', p: [0.3, -0.42, 0.6], f: [-0.5, 0.2, 0.6], n: [0, -0.9, -0.3], g: 'flat' }, 0.4], [0.95, { tip: 'palm', p: [0.2, -0.6 + 0.08 * pat, 0.72], f: [-0.5, -0.1, 0.8], n: [0, -1, -0.1], g: 'flat' }, 0.3], [2.6, { on: 'head', tip: 'palm', p: [0.02, 0.1, 0.46], f: [-0.8, 0.5, 0], n: [-0.2, -0.2, -0.95], pole: [1, -0.7, 0.1], g: 'flat' }, 0.5, 0], [4.3, edge(0.52, -0.66, 0.58), 0.6]),
    things: { ...goggles(0), toolbox: { at: [0, -0.8, 0.66], size: 1.2 } }, parts: { toolLid: { turn: [-1.7 * (1 - shut), 0, 0] } }
  }
})

export const AGENT = {
  idle: ['Smoke', 'Cuffs', 'CoinRoll', 'NodOff', 'Comb'], thinking: ['Hologram', 'Ponder', 'Polish', 'Chess'], running_tool: ['LaserWatch', 'Swipe', 'Briefcase', 'WireCut', 'Typing', 'PrintScan'], waiting_subagent: ['Espresso', 'Newspaper', 'Cards', 'Earpiece'],
  needs_approval: ['Dossier', 'Knock', 'RedPhone', 'Beacon'], your_turn: ['Wink', 'Toast', 'YourMove', 'Ace'], failed: ['Blast', 'Facepalm', 'SmokeBomb', 'Disguise'], unresponsive: ['Frozen', 'Spider', 'Statue'], ended: ['Nap', 'HatTip', 'Sink'],
  planning: ['Hologram', 'Chess', 'Swipe'], typing: ['Typing', 'Swipe', 'PrintScan'], hammering: ['LaserWatch', 'WireCut', 'Briefcase'], searching: ['Newspaper', 'PrintScan', 'Hologram'], completed: ['Toast', 'Ace', 'Wink'], stopped: ['Nap', 'HatTip', 'Sink']
}
export const HELPER = {
  idle: ['Tea', 'Moustache', 'Nap'], thinking: ['Moustache', 'Cogs', 'Bulb', 'Scratch'], planning: ['Blueprint', 'Map', 'Checklist', 'Tape'], typing: ['Keyboard', 'Remote', 'LightKeys'], hammering: ['Hammer', 'Solder', 'Drill', 'Wrench'], searching: ['Loupe', 'Nightsight', 'Radar', 'Rummage'],
  needs_approval: ['Button', 'Wave', 'Beacon', 'Knock'], completed: ['Popper', 'ThumbUp', 'BowTie', 'Tea'], failed: ['Blast', 'Jack', 'Zap'], stopped: ['Nap', 'PackUp', 'Sink'],
  running_tool: ['Hammer', 'Keyboard', 'Wrench', 'Drill'], waiting_subagent: ['Tea', 'Moustache', 'Scratch'], your_turn: ['ThumbUp', 'Popper', 'BowTie'], unresponsive: ['Statue', 'Nap'], ended: ['Nap', 'PackUp', 'Sink']
}
