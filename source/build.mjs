// npm run build: makes captain.glb (the agent), helper.glb (the technician) and theme.json.
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { AnimationClip, Box3, NumberKeyframeTrack, QuaternionKeyframeTrack, Vector3, VectorKeyframeTrack } from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { makePerson } from './people.mjs'
import { AGENT, HELPER, MOVES } from './moves.mjs'

// The exporter was written for browsers: this is the one browser part it needs.
globalThis.FileReader ??= class { readAsArrayBuffer(blob) { blob.arrayBuffer().then((r) => { this.result = r; this.onloadend?.() }) } }
const FPS = 30
const out = name => fileURLToPath(new URL(`../${name}`, import.meta.url))

/** Leaves out the pictures that the ones around them already say. */
function thinOut(times, list, size, near) {
  const n = times.length; const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const todo = [[0, n - 1]]
  while (todo.length) {
    const [a, b] = todo.pop(); let worst = near; let at = -1
    for (let i = a + 1; i < b; i++) { const t = (times[i] - times[a]) / (times[b] - times[a]); for (let j = 0; j < size; j++) { const e = Math.abs(list[a * size + j] + (list[b * size + j] - list[a * size + j]) * t - list[i * size + j]); if (e > worst) { worst = e; at = i } } }
    if (at > 0) { keep[at] = 1; todo.push([a, at], [at, b]) }
  }
  const T = []; const L = []; for (let i = 0; i < n; i++) if (keep[i]) { T.push(times[i]); L.push(...list.slice(i * size, i * size + size)) } return [T, L]
}
function bake(person, big, name, [seconds, move]) {
  const n = Math.round(seconds * FPS); const times = Array.from({ length: n + 1 }, (_, i) => i * seconds / n)
  const nodes = Object.entries(person.nodes); const seen = nodes.map(() => ({ p: [], q: [], s: [], m: [] }))
  for (let i = 0; i <= n; i++) {
    person.pose(move((i % n) / n, big))
    nodes.forEach(([, o], k) => {
      const q = o.quaternion.toArray(); const last = seen[k].q.slice(-4) // the short way round
      if (last.length && q.reduce((a, x, j) => a + x * last[j], 0) < 0) q.forEach((x, j) => { q[j] = -x })
      seen[k].p.push(...o.position.toArray()); seen[k].q.push(...q); seen[k].s.push(...o.scale.toArray()); if (o.morphTargetInfluences) seen[k].m.push(...o.morphTargetInfluences)
    })
  }
  const tracks = []
  nodes.forEach(([key, o], k) => {
    const r = person.rest[key]
    const track = (T, path, list, rest, near) => { const size = rest.length; if (!list.some((x, i) => Math.abs(x - rest[i % size]) > 2e-4)) return; tracks.push(new T(`${o.name}.${path}`, ...thinOut(times, list, size, near))) }
    track(VectorKeyframeTrack, 'position', seen[k].p, r.p, 0.0007); track(QuaternionKeyframeTrack, 'quaternion', seen[k].q, r.q, /^(f|t[ab])[0-3RL]/.test(key) ? 0.008 : 0.0009); track(VectorKeyframeTrack, 'scale', seen[k].s, r.s, 0.002)
    if (r.m) track(NumberKeyframeTrack, 'morphTargetInfluences', seen[k].m, r.m, 0.01)
  })
  return new AnimationClip(name, seconds, tracks)
}

async function build(file, kind, plays) {
  const person = makePerson(kind); const big = kind === 'agent'
  person.pose({})
  person.rest = Object.fromEntries(Object.entries(person.nodes).map(([k, o]) => [k, { p: o.position.toArray(), q: o.quaternion.toArray(), s: o.scale.toArray(), m: o.morphTargetInfluences?.slice() }]))
  // Crewdeck fits the resting model into the circle; this undoes it, so one step here is one step there.
  const box = new Box3().setFromObject(person.scene, true); const size = box.getSize(new Vector3()); const mid = box.getCenter(new Vector3()); const fit = Math.min(1.95 / size.y, 1.75 / size.x)
  const SEE = big ? { k: 1.05, y: -0.03 } : { k: 1.1, y: 0.03 }
  const view = { zoom: +(SEE.k / fit).toFixed(4), x: +(mid.x * SEE.k).toFixed(4), y: +(mid.y * SEE.k + SEE.y).toFixed(4) }
  const names = [...new Set(Object.values(plays).flat())]
  const animations = names.map((name) => { if (!MOVES[name]) throw new Error(`no move ${name}`); return bake(person, big, name, MOVES[name]) })
  person.pose({})
  const glb = await new GLTFExporter().parseAsync(person.scene, { binary: true, animations, onlyVisible: false })
  writeFileSync(out(file), Buffer.from(glb))
  console.log(`${file}: ${(glb.byteLength / 1048576).toFixed(2)} MB, ${person.triangles} triangles, ${person.objects} drawn objects, ${animations.length} animations, view ${JSON.stringify(view)}, depth ${mid.z.toFixed(3)}`)
  if (process.env.COUNT) console.log(Object.entries(person.count()).sort((a, b) => b[1] - a[1]).slice(0, 24).map(x => x.join(' ')).join(', '))
  return view
}

const view = await build('captain.glb', 'agent', AGENT); const helperView = await build('helper.glb', 'helper', HELPER)
writeFileSync(out('theme.json'), JSON.stringify({
  format: 1, name: 'Smooth Agent', author: 'syahmi-the-dev', licence: 'MIT', description: 'A secret agent who never loses his cool, with an old gadget maker as subagent.',
  captain: 'captain.glb', helper: 'helper.glb', style: process.env.STYLE ?? 'as made', view, helperView, once: [], animations: AGENT, helperAnimations: HELPER
}, null, 2) + '\n')
