// How a move is told. A move is a function of a clock `c` and returns a pose (people.mjs); this file gives the clock its words, and
// adds what a living body does by itself: breath, small drifts, blinks, and cloth and hair that follow a moment later.
export const TAU = Math.PI * 2
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x) }
const mix = (a, b, w) => (Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * w) : a + (b - a) * w)
/** 0 to 1 over `x` 0 to 1: `ant` first a little the other way, `over` a little too far, and it settles. */
function go(x, over = 0, ant = 0) {
  if (x <= 0) return 0
  let v = x >= 1 ? 1 : ease(x ** 0.86)
  if (ant && x < 0.4) v -= ant * Math.sin(Math.PI * x / 0.4) ** 2
  if (over && x > 0.62) { const s = x - 0.62; v += over * Math.sin(s * 5.6) * Math.exp(-s * 2.3) * Math.min(1, s * 5) }
  return v
}
class Clock {
  constructor(t, L) { this.t = ((t % L) + L) % L; this.L = L }
  get u() { return this.t / this.L }
  /** Up at a (in r seconds), down again at b (in r2 seconds). */
  on(a, b, r = 0.3, r2 = r) { return go((this.t - a) / r) * (1 - go((this.t - b) / r2)) }
  /** The same with a snap: too far, and back. */
  pop(a, b, r = 0.22, over = 0.16, r2 = 0.35) { return go((this.t - a) / r, over) * (1 - go((this.t - b) / r2)) }
  /** A spring that was hit at `a` and dies out. */
  boing(a, size, speed = 2.6, die = 4.2) { const s = this.t - a; return s < 0 ? 0 : size * Math.exp(-die * s) * Math.sin(TAU * speed * s) }
  /** A swing of about `period` seconds, a whole number of times in the move. */
  wave(period, at = 0) { return Math.sin(TAU * (Math.max(1, Math.round(this.L / period)) * this.u + at)) }
  hop(period, at = 0) { return Math.abs(Math.sin(Math.PI * (Math.max(1, Math.round(this.L / period)) * this.u + at))) }
  /** 0 to 1, again and again, `n` times in the move. */
  lap(n, at = 0) { return ((this.u * n + at) % 1 + 1) % 1 }
  shake(speed = 11) { return Math.sin(TAU * Math.round(speed * this.L) * this.u) }
  /** Weights of a row of keys [time, what, seconds it takes, too far, first back]; before the first one the last one still holds. */
  row(keys) {
    keys = [...keys].sort((a, b) => a[0] - b[0]); const n = keys.length; const out = [[keys[n - 1][1], 1]]
    for (const [at, what, long = 0.45, over = 0.07, ant = 0] of keys) out.push([what, go((this.t - at) / long, over, ant)])
    return out
  }
  /** A number (or list) that goes from key to key. */
  keys(...keys) { const r = this.row(keys); let v = r[0][0]; for (const [x, w] of r.slice(1)) v = mix(v, x, w); return v }
  arm(...keys) { return this.row(keys).filter(([, w], i) => i === 0 || w !== 0) }
}

/** A small own rhythm per move, so two never drift alike. */
const seed = (name) => { let h = 7; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 9973; return h / 9973 * TAU }
const HANG = Array.from({ length: 11 }, (_, i) => i * 0.06)
export function move(name, seconds, tell) {
  const f0 = seed(name)
  const at = (t, big) => tell(new Clock(t, seconds), big)
  const lie = p => (p.tilt ?? 0) + (p.side ?? 0) * 1.0 + (p.x ?? 0) * 1.1 + (p.twist ?? 0) * 0.3 + (p.turn ?? 0) * 0.35
  const lieH = p => lie(p) * 0.6 + (p.roll ?? 0) + (p.yaw ?? 0) * 0.5; const dip = p => (p.nod ?? 0) + (p.bow ?? 0) + (p.lean ?? 0) + (p.y ?? 0) * 0.9 + (p.squash ?? 0) * 1.2
  return [seconds, (u, big) => {
    const t = u * seconds; const c = new Clock(t, seconds); const p = { ...tell(c, big) }; const calm = p.still ? 0 : 1; const w = (n, k) => Math.sin(TAU * n * u + f0 * k)
    // cloth and hair answer to how the body moved in the last half second
    const past = HANG.map(d => at(t - d, big)); let [a, b, h] = [0, 0, 0]
    for (let i = 1; i < HANG.length; i++) { const k = Math.exp(-4.2 * HANG[i]) * Math.cos(10 * HANG[i]); a += (lie(past[i - 1]) - lie(past[i])) * k; b += (dip(past[i - 1]) - dip(past[i])) * k; h += (lieH(past[i - 1]) - lieH(past[i])) * k }
    p.dragTilt = clamp(-0.85 * a, -0.5, 0.5); p.dragBow = clamp(-0.9 * b, -0.5, 0.35); p.dragRoll = clamp(-0.8 * h, -0.6, 0.6); p.dragNod = clamp(-0.8 * b, -0.5, 0.5)
    const breaths = Math.max(1, Math.round(seconds / (p.pant ? 0.9 : 3.4))); p.breath = calm * (Math.sin(TAU * breaths * u + f0) + 0.18 * Math.sin(2 * TAU * breaths * u + f0)) * (p.pant ? 1.8 : 1) + (p.breath ?? 0)
    const add = (k, x) => { p[k] = (p[k] ?? 0) + calm * x }
    // the whole figure goes along, not only the head
    for (const [k, more] of [['side', 1.4], ['twist', 1.35], ['tilt', 1.2], ['roll', 1.12], ['bow', 1.25]]) if (p[k] && calm) p[k] *= more
    add('yaw', 0.016 * w(1, 1) + 0.011 * w(2, 2.3)); add('nod', 0.012 * w(1, 3.1) + 0.008 * w(3, 1.7)); add('roll', 0.012 * w(1, 4.4) + 0.008 * w(2, 0.6)); add('side', 0.007 * w(1, 2.2)); add('x', 0.005 * w(1, 5.2))
    if (!p.wake) { let shut = 0; for (const k of p.blinks ?? [0.31 + 0.05 * w(0, 3), 0.79]) { const d = Math.abs(t - k * seconds); shut = Math.max(shut, 1 - clamp((d - 0.03) / 0.075)) } p.lids = (p.lids ?? 1) * (1 - calm * shut) }
    return p
  }]
}
