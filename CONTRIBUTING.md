# Contributing to FRACTURE

Thanks for wanting to make the mountain deeper. This is a plain JavaScript game with no build step, so you can change a file, refresh the page and see it.

## Quick start

1. Fork and clone the repo.
2. Run `node serve.mjs 4720` and open http://127.0.0.1:4720.
3. Make your change, play it, and open a pull request.

## The easiest things to add

Most content lives in `js/content/` and only talks to the game through `API` (see [docs/CONTRACT.md](docs/CONTRACT.md)).

- **An item**: add one `ITEMS.push({...})` to `js/content/items.js`. Give it a trade-off. If it has a hook, write a plain `text` line that says exactly what it does.
- **A tool**: add one `TOOLS.push({...})` to `js/content/tools.js` using an existing `kind`. A new kind means a behaviour in `js/tools.js`.
- **A delver**: add one `CHARACTERS.push({...})` to `js/content/characters.js` with an unlock condition.
- **An enemy**: add `ENEMIES.<id>` and `ENEMY_AI.<id>` to `js/content/enemies.js`, and list the biomes it appears in. Telegraph every attack so it is fair.

## House rules

- Sentence case for all player-facing text. No em dashes.
- Damage in hooks and tools is always `API.base() × something`. The engine applies the player's multipliers, so flat numbers would stop mattering as the run scales.
- Keep hot paths cheap: `hit` and `tick` hooks run constantly. Do not use `shadowBlur`.
- No new dependencies and no build step. The game must keep running from a static file server and offline.
- One idea per pull request. Say how you tested it (for example, "played rooms 1 to 10 as the Delver").

## Balance changes

Tunables live in `js/data.js`. `tools/sim.js` is a fixed-step bot you can load in the console for quick balance checks. Explain the before and after in your pull request.

## Accounts and the database

The live game stores accounts in Supabase through the functions in `db/schema.sql`. You never need database access to work on the game: everything falls back to local saves when the cloud is unreachable. Schema changes need a maintainer to apply them, so open an issue first.

## Reporting bugs

Open an issue with what you did, what you expected and what happened. Include the browser and any red errors from the console.

## Code of conduct

Be kind, be specific, and assume good faith. Harassment of any kind gets you removed.
