# FRACTURE

A free, open-source browser roguelike. Hades-style rooms, Brotato-style builds, and an incremental Forge that pushes your damage numbers into the sextillions and beyond.

**Play it:** https://jawadjalal.com/fracture

You are a delver breaking a mountain with a pickaxe. Every hit fractures into homing crystal shards that split again and again. Clear a room, pick a door, take a boon, raid the Broker's cart, fuse your tools, and go deeper.

## What is in it

- **20 delvers**, each with its own stats, starting tool and one rule that changes how you play. Most are unlocked by playing.
- **Hades combat**: a three-hit pickaxe chain, a dash with i-frames (dodge a hit mid-dash for a Flawless ×4 strike), and Shatter.
- **Brotato builds**: up to 6 auto tools across 8 behaviours (orbit, bolt, lob, beam, turret, aura, nova, boomerang). Two of the same tool and tier fuse into the next tier, up to IV.
- **160 items** with stat trade-offs and on-kill, on-hit and on-hurt effects, sold in a cart after every room. You can lock offers and reroll. Six items of the same tag unlock a dramatic set bonus.
- **19 primary stats**: damage, melee, shard, elemental, engineering, attack speed, crit, armor, dodge, luck, harvesting and more.
- **Level-ups**: pick one of four stat cards. Every fifth level you pick a keystone that bends the whole run.
- **6 veins of boons** (Ember, Frost, Storm, Blood, Void, Crystal), with 39 boons including duos.
- **The Forge**: in-run multiplicative levels, which is the incremental core.
- **Meta**: the Lodestone tree (three rings), permanent vein mastery, and Pressure pacts for more cinders.
- **25 rooms across 5 biomes** with a boss every fifth room, then endless depths with an accelerating wall.
- **20 enemy types** and 5 bosses with pattern state machines.
- **Accounts with just a name and a password**, cloud saves and a global leaderboard. Everything also works offline.

## Controls

WASD move · Left click (or J) strike · Right click (or K) Shatter · Space dash · E open the cart · F Forge (between rooms) · Tab inventory · Esc pause · M mute

## Run it locally

No build step and no dependencies. You only need Node to serve the files.

```bash
node serve.mjs 4720
```

Then open http://127.0.0.1:4720. Opening `index.html` straight from disk also works.

Dev keys: press backquote, then N skips the room, O adds ore and G toggles god mode.

## How the code is laid out

| File | What it holds |
|---|---|
| `tools/bot.js` | A playtest bot for balance checks |
| `js/data.js` | Tunable numbers: boons, Forge, Lodestone, keystones, pacts, enemies, bosses, biomes, scaling curves |
| `js/stats.js` | The primary stat sheet every item, tool and card writes to |
| `js/content/items.js`, `items2.js` | 160 items |
| `js/content/sets.js` | 10 tag set bonuses |
| `js/content/tools.js` | 24 auto tools |
| `js/content/characters.js`, `characters2.js` | 20 delvers |
| `js/content/enemies.js` | Enemy types with their AI and drawing |
| `js/api.js` | `API`: the only surface content files should touch |
| `js/tools.js` | The tool runtime: behaviours, projectiles, drawing |
| `js/game.js` | The engine: combat, shards, rooms, bosses, rendering |
| `js/light.js` | Lighting, props, particles, post effects |
| `js/ui.js` | HUD and every screen |
| `js/audio.js` | Synthesised sound and music, with no asset files |
| `js/net.js` | Accounts, cloud saves, leaderboard |
| `db/schema.sql` | The Postgres schema and functions behind accounts |

Read [docs/CONTRACT.md](docs/CONTRACT.md) before adding content. Most contributions are a single `ITEMS.push`, `TOOLS.push`, `CHARACTERS.push` or enemy, written against the API, with no engine changes.

## Contributing

New items, tools, delvers, enemies, bosses, balance passes, art and sound are all welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).
