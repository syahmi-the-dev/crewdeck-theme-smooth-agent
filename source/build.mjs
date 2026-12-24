// npm run build: makes captain.glb (the agent), helper.glb (the technician) and theme.json.
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { AnimationClip, QuaternionKeyframeTrack, VectorKeyframeTrack } from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { makePerson } from './people.mjs'
import { MOVES } from './moves.mjs'

// The exporter was written for browsers: this is the one browser part it needs.
globalThis.FileReader ??= class { readAsArrayBuffer(blob) { blob.arrayBuffer().then((r) => { this.result = r; this.onloadend?.() }) } }
const FPS = 24
const out = name => fileURLToPath(new URL(`../${name}`, import.meta.url))

function bake(person, big, name, [seconds, move]) {
  const n = Math.round(seconds * FPS); const times = Array.from({ length: n + 1 }, (_, i) => i * seconds / n)
  const nodes = Object.entries(person.nodes); const seen = nodes.map(() => ({ p: [], q: [], s: [] }))
  for (let i = 0; i <= n; i++) {
    person.pose(move((i % n) / n, big))
    nodes.forEach(([, o], k) => {
      const q = o.quaternion.toArray(); const last = seen[k].q.slice(-4) // the short way round
      if (last.length && q.reduce((a, x, j) => a + x * last[j], 0) < 0) q.forEach((x, j) => { q[j] = -x })
      seen[k].p.push(...o.position.toArray()); seen[k].q.push(...q); seen[k].s.push(...o.scale.toArray())
    })
  }
  const tracks = []
  const moves = (list, rest, size) => list.some((x, i) => Math.abs(x - rest[i % size]) > 2e-4)
  nodes.forEach(([key, o], k) => {
    const r = person.rest[key]
    const track = (T, path, list, rest, size) => { if (!moves(list, rest, size)) return; const still = !moves(list, list, size); tracks.push(new T(`${o.name}.${path}`, still ? [0, times.at(-1)] : times, still ? [...list.slice(0, size), ...list.slice(0, size)] : list)) }
    track(VectorKeyframeTrack, 'position', seen[k].p, r.p, 3); track(QuaternionKeyframeTrack, 'quaternion', seen[k].q, r.q, 4); track(VectorKeyframeTrack, 'scale', seen[k].s, r.s, 3)
  })
  return new AnimationClip(name, seconds, tracks)
}

async function build(file, kind, plays) {
  const person = makePerson(kind); const big = kind === 'agent'
  person.pose({})
  person.rest = Object.fromEntries(Object.entries(person.nodes).map(([k, o]) => [k, { p: o.position.toArray(), q: o.quaternion.toArray(), s: o.scale.toArray() }]))
  const names = [...new Set(Object.values(plays).flat())]
  const animations = names.map(name => bake(person, big, name, MOVES[name]))
  person.pose({})
  const glb = await new GLTFExporter().parseAsync(person.scene, { binary: true, animations, onlyVisible: false })
  writeFileSync(out(file), Buffer.from(glb))
  console.log(`${file}: ${(glb.byteLength / 1048576).toFixed(1)} MB, ${person.triangles} triangles, ${person.objects} drawn objects, ${animations.length} animations`)
}

const animations = {
  idle: ['Smoke', 'Lean', 'Cuffs'], thinking: ['Hologram', 'Ponder'], running_tool: ['Laptop', 'Laser', 'AirKeys'], waiting_subagent: ['Espresso', 'Earpiece'],
  needs_approval: ['Folder', 'Siren'], your_turn: ['Wink', 'ForYou'], failed: ['Blast', 'Dangle'], unresponsive: ['Frozen'], ended: ['Nap'],
  planning: ['Blueprint', 'Map'], typing: ['Laptop', 'AirKeys'], hammering: ['Laser'], searching: ['Scanner', 'Loupe'], completed: ['Fireworks', 'Jetpack'], stopped: ['Nap']
}
const helperAnimations = { ...animations, idle: ['Tea', 'Twirl', 'Moustache'], hammering: ['Laser', 'Hammer'] }
await build('captain.glb', 'agent', animations)
await build('helper.glb', 'helper', helperAnimations)
writeFileSync(out('theme.json'), JSON.stringify({
  format: 1, name: 'Smooth Agent', author: 'syahmi-the-dev', licence: 'MIT', description: 'A secret agent who never loses his cool, with gadget technicians as subagents.',
  captain: 'captain.glb', helper: 'helper.glb', style: 'cartoon', view: { zoom: 0.99, x: 0, y: -0.03 }, helperView: { zoom: 0.88, x: 0, y: -0.1 },
  once: [], animations, helperAnimations
}, null, 2) + '\n')
