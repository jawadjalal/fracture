# FRACTURE

A free, open-source browser roguelike. One endless arena, Brotato-style builds, Hades-style combat, and an incremental Forge that pushes your damage numbers into the sextillions and beyond.

**Play it:** https://jawadjalal.com/fracture

You are a delver breaking a mountain with a pickaxe. The pickaxe swings by itself; you move, dash and Shatter. Every hit fractures into homing crystal shards that split again and again. Clear a wave, take a reward, raid the shop, and go again. The arena starts small. Every boss breaks it open: it grows, shifts to a new map and gets deeper and stranger.

## What is in it

- **An endless arena** that expands every 5 waves across 10 maps (5 biomes, each with a random alternate), each with its own hazards.
- **340+ items in 10 rarities**: Common, Rare, Epic, Legendary, Mythic, Exalted, Celestial, Primordial, Fractured and Absolute. Luck and depth push the odds up.
- **Luck and money builds**: interest on unspent ore, bounties, jackpots, chests and a gamble shrine.
- **A deep Forge**: twelve rows of multiplicative upgrades plus Schematics, run-defining rules you pick as the Forge grows.
- **Auto tools** across 8 behaviours. Two of the same tool and tier fuse, up to IV.
- **Sets**: stack items of a tag to unlock set bonuses.
- **Level-ups, keystones and six veins of boons**, including duos.
- **Room mutators and elite affixes**: Blood moon, Gilded, Cursed, Glass, Volatile, Shielded, Arcane and more.
- **Delvers** with their own stats, tools and rules, each with a permanent level.
- **Three loops above the run**: Cinders for the Lodestone, Souls from Rebirth, and Cores from Super rebirth. Each loop multiplies the one below it.
- **Gloom**: 13 difficulty levels that stack, unlocked by beating the second boss.
- **Feats**, heirlooms and Grudge: every run, won or lost, makes the next one stronger.
- **Accounts with just a name and a password**, cloud saves and a global leaderboard. Everything also works offline.

## Controls

WASD move · The pickaxe swings by itself · Left click (or K) Shatter · Space or right click dash · Enter shop and next wave · E shrine · F Forge (between waves) · Tab inventory · Esc pause · M mute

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
