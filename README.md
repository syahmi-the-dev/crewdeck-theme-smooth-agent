# Smooth Agent

A Crew theme for [Crewdeck](https://github.com/syahmi-the-dev/Crewdeck): a secret agent who never loses his cool, in place of the
robots.

- **Main agents** are the agent: slick hair, black sunglasses, a tailored suit and a cigar. His tie, pocket square and watch have
  the colour of the status.
- **Subagents** are his field technicians: short, round, with a grey moustache, a bowler hat and round dark glasses. The hat band and
  the bow tie have the colour of the status, the waistcoat the colour of the kind of subagent.
- 28 animations: smoke rings, a hologram out of the watch, a computer in a briefcase, a laser pen, glasses that scan, a plan hidden in
  the umbrella, a gadget that blows up in his hands, a grapple rope that worked more or less, a jetpack. No weapons.

![The agent and the technician](preview.png)

An original character. The agent smokes; the technicians don't.

## Install

In Crewdeck: the robot button in the top bar → Add another one, paste the address of this repository, Install. Then choose Smooth
Agent for main agents, subagents, or both.

## Files

| File | What it is |
|---|---|
| `theme.json` | Name, licence, and which animation plays for which status |
| `captain.glb`, `helper.glb` | The agent and the technician: 3D model, skeleton and animations |
| `source/` | The code that makes them. Crewdeck never reads or runs it. |

## Change it

```
npm install
npm run build
```

`source/build.mjs` has which move goes with which status, `source/moves.mjs` the moves, `source/people.mjs` the colours, shapes and
faces of both and their gadgets, `source/body.mjs` the soft shapes and the skeleton. The build writes the two `.glb` files and
`theme.json`; commit them, because Crewdeck installs only those.

Check a theme with Crewdeck's own rules, from a copy of Crewdeck: `node scripts/crew-theme.mjs <this folder>`.

## Licence

MIT, see [LICENSE](LICENSE).
