# FRACTURE content contract

FRACTURE is Brotato fused with Hades. You fight in Hades-style rooms with a manual pickaxe, a dash and a Shatter. Brotato-style auto tools fire around you, and between rooms there is a shop full of items with stat trade-offs. On top sits an incremental Forge that multiplies damage into huge numbers.

Everything is plain browser JavaScript with classic `<script>` tags, so there are no modules, no imports and no build step. Every file shares one global scope. Content files only **push data into global arrays**, and the engine reads those arrays.

Load order in `index.html`:
`num.js, stats.js, data.js, content/*.js, audio.js, ui.js, tools.js, game.js, api.js, light.js, net.js, main.js`

Content files load **before** the engine. So never call engine functions at load time; call them only inside hooks and behaviour functions, which run during play.

## Primary stats (js/stats.js)

`maxHp regen lifesteal dmg melee shard elemental engineering atkSpeed crit critDmg range armor dodge speed luck harvest ore xp`

Every `stats` object in content is a partial map of these keys to numbers. Percent stats are written as whole numbers (`dmg: 8` means +8%). Negatives are allowed and encouraged, because trade-offs make items interesting.

## The engine API: `API` (global, available during play)

```
API.player                 -> { x, y, r, hp, maxHp, aim, vx, vy, dead }
API.enemies()              -> array of live, targetable enemies { x, y, r, hp, maxHp, boss, elite, type, frozen, burnT }
API.stats                  -> derived combat stats (read only)
API.P                      -> primary stats after everything (read only)
API.room                   -> current room number (1, 2, 3, ...)
API.time                   -> game seconds since the page loaded (scaled by slow-mo; it does not reset between runs)
API.base()                 -> player base damage (scales with the run)
API.toolMult(def)          -> damage multiplier for a tool from its def.scale and the primary stats
API.damage(e, base, src, opts)   src: 'tool' | 'shard' | 'blast' | 'burn' | 'bolt' | 'strike'. opts: { crit:true, show:true }. Returns dealt damage.
API.shards(x, y, n, dmg, opts)   homing fracture shards. opts: { color, exclude, angle, burn, chill }
API.heal(v)
API.ore(mult)              -> grants mult × (room ore scale) ore at the player
API.burn(e, dps)   API.chill(e, n)   API.chain(fromEnemy, dmg, count)   API.bolt(e, dmg)
API.blast(x, y, r, dmg, color)   damages every enemy in the radius, with a ring effect
API.nearest(x, y, maxDist, exclude) -> enemy or null
API.inRadius(x, y, r)      -> enemies within r
API.burst(x, y, n, color, speed, kind)   kind: 'spark' | 'debris' | 'dot'
API.ring(x, y, r0, r1, dur, color, width)
API.label(x, y, text, color)
API.light(x, y, radius, color, intensity)   call from draw code only: adds a light for this frame
API.sfx(name)              'hit' | 'shard' | 'zap' | 'blast' | 'kill' | 'pick' | 'coin' | 'freeze' | 'volley'
API.rand(a, b)   API.pick(arr)   API.TAU
API.oreHeld()              -> unspent ore right now
API.addOre(v)              -> add ore directly (v is a raw amount; scale it with API.oreScale())
API.spendOre(v)            -> true if paid
API.oreScale()             -> how much ore is worth at this wave (multiply flat ore by this)
API.luck()                 -> the Luck stat
API.chance(p)              -> a roll at probability p, improved by Luck (Luck 100 doubles it)
API.dropChest(x, y, tier)  -> drop a chest (0 wooden, 1 gilded, 2 mythic, 3 fractured)
API.wave()                 -> current wave number
```

Damage is always `API.base() × something`. `API.damage` then applies every multiplier the player has (Forge, stats, boons, keystones), which is what grows with the run. Never use flat damage numbers, and never multiply by your own copy of those multipliers.

## Hooks

Items, characters and set tiers may carry `hooks: { ... }`. Each hook gets `api` as its first argument, plus `stacks` (how many copies are owned) as its last:

```
kill(api, e, stacks)            an enemy died
hit(api, e, dmg, src, stacks)   strike, shatter or tool hit landed (not called for shards; keep it cheap)
roomStart(api, stacks)          combat begins in a room
roomClear(api, stacks)          room cleared
dash(api, stacks)               player dashed
hurt(api, dmg, stacks)          player took damage
tick(api, dt, stacks)           every frame in combat (use sparingly; keep your own timers on a closure or object)
strike(api, stacks)             player swung the pickaxe
shatter(api, stacks)            player used Shatter
```

## Items: `js/content/items.js`

```js
ITEMS.push({
  id: 'lucky_coin',          // snake_case, unique
  name: 'Lucky Coin',        // sentence case, 1 to 3 words
  tier: 1,                   // 1 Common, 2 Rare, 3 Epic, 4 Legendary
  tags: ['luck', 'ore'],     // used to weight shops toward a build
  stats: { luck: 8, ore: 5, dmg: -2 },
  max: 1,                    // optional: the most copies you can own
  text: 'Kills have a 5% chance to drop extra ore.',   // optional: describes hooks in plain words
  hooks: { kill(api, e, stacks) { if (Math.random() < 0.05 * stacks) api.ore(0.4); } },  // optional
});
```

## Tools (auto weapons): `js/content/tools.js` (data) + `js/tools.js` (runtime)

The player holds up to 6 tools. Tools have tiers I to IV, and two copies of the same tool and tier combine into the next tier.

```js
TOOLS.push({
  id: 'drill_drone', name: 'Drill Drone', color: '#9be37a',
  tags: ['engineering', 'melee'],
  kind: 'orbit',            // one of: orbit bolt lob beam turret aura nova boomerang
  cd: 1.2,                  // seconds between attacks at tier I (orbit/aura: seconds between damage ticks)
  dmg: 0.8,                 // × API.base() at tier I
  range: 260,               // px
  scale: { melee: 1, engineering: 1 },   // which primary % stats boost it (engineering is +4% per point)
  count: 1, pierce: 0, burn: 0, chill: 0, chain: 0, shards: 0,  // optional extras, used by the runtime
  desc: t => `Circles you, grinding foes for ${t.dmg} base damage.`,   // t = { dmg, cd, range, count } at the current tier
});
```

Tier scaling (applied by the runtime): damage ×`[1, 1.8, 3.2, 6]` and cooldown ×`[1, 0.9, 0.8, 0.7]`.

## Characters: `js/content/characters.js`

```js
CHARACTERS.push({
  id: 'prospector', name: 'The Prospector', color: '#f2c14e',
  line: 'Digs for profit. Fights when it has to.',
  perks: ['+8 Harvesting', 'Ore gain +25%', 'Damage -10%'],   // shown on the select screen, plain words
  stats: { harvest: 8, ore: 25, dmg: -10 },
  tools: ['pick_drone'],          // starting tools (ids from TOOLS)
  hooks: { ... },                 // optional, same as items
  unlock: { text: 'Reach room 10', test: save => save.deepest >= 10 },   // or omit for unlocked at start
});
```

## Enemies: `js/content/enemies.js`

```js
ENEMIES.burrower = { name: 'Burrower', hp: 30, r: 14, speed: 120, dmg: 9, ore: 1.5, cost: 1.5, color: '#c08a4a', contact: true, biomes: [0, 2] };
ENEMY_AI.burrower = {
  update(e, dt, api) { /* set e.mvx, e.mvy in -1..1 for movement; use e.t and e.state for timers; call api.fireBullet(x, y, angle, speed, dmg, radius, color) or api.teleCircle(x, y, r, dur, onFire) */ },
  draw(ctx, e, api) { /* draw at 0,0 (already translated to e.x, e.y); body colour is api.bodyFill(e), ink outline is '#07070b' */ },
};
```

`hp` is the room-1 value; the engine scales it. `cost` is its wave-budget weight. `biomes` lists the biome indexes 0 to 4 it appears in.

## House rules
- Sentence case everywhere. No em dashes in any text the player sees.
- Numbers in text use plain words: "+8% Damage", "×2 ore".
- Never touch a file you were not assigned.
