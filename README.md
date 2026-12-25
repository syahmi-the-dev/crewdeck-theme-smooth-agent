# Smooth Agent

A Crew theme for [Crewdeck](https://github.com/syahmi-the-dev/Crewdeck): a secret agent who never loses his cool, in place of the
robots.

- **Main agents** are the agent: styled dark hair, a little stubble, black sunglasses, a tailored suit and now and then a cigar. His
  tie and pocket square have the colour of the status.
- **Subagents** are the old gadget maker of the service: bald, a big white moustache, brass goggles and pens in his waistcoat. The bow
  tie has the colour of the status, the waistcoat the colour of the kind of subagent.
- Both are seen from the chest up, so the face and the hands stay large in Crewdeck's small round pictures.
- 37 moves for the agent and 34 for the maker, each a small story: smoke rings, a globe of light out of the watch, a laser that cuts
  steel, the red telephone, a smoke bomb that goes off too early, a spider he must not wake; an idea that flickers, a drill that shakes
  all of him, a box with a boxing glove in it. No guns.

![The agent and the gadget maker](preview.png)

Original characters, made in code. The agent smokes; the maker drinks tea.

## Install

In Crewdeck: the robot button in the top bar → Add another one, paste the address of this repository, Install. Then choose Smooth
Agent for main agents, subagents, or both.

## Files

| File | What it is |
|---|---|
| `theme.json` | Name, licence, and which animation plays for which status |
| `captain.glb`, `helper.glb` | The agent and the gadget maker: 3D model, skeleton and animations |
| `source/` | The code that makes them. Crewdeck never reads or runs it. |

## Change it

```
npm install
npm run build
```

| In `source/` | What it has |
|---|---|
| `moves.mjs` | Every move, and at the end which moves go with which status |
| `act.mjs` | Timing: ease, snap, spring, blinks, breath, and the loop |
| `people.mjs` | Body, clothes, arms, hands and the skeleton |
| `heads.mjs` | Faces, hair, mouths, sunglasses and goggles |
| `props.mjs` | The gadgets |
| `shapes.mjs` | Soft shapes, painted shade and the dark line around everything |
| `build.mjs` | Writes the two `.glb` files and `theme.json` |

Commit what the build writes, because Crewdeck installs only those files.

Check a theme with Crewdeck's own rules, from a copy of Crewdeck: `node scripts/crew-theme.mjs <this folder>`.

## Licence

MIT, see [LICENSE](LICENSE).
