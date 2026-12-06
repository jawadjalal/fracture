// FRACTURE playable characters ("delvers"), part three.
// Plain browser script: no modules, no imports. CHARACTERS is a global array from data.js.
// Loads after characters2.js. Each delver is built around the split between the three inputs:
// the pickaxe auto-attacks the nearest foe (the strike hook fires on every swing), Shatter is the
// manual burst, and dash is the escape. Every damage number here is api.base() times a number.
// Hook state lives in closures, so it is reset on roomStart (module-level objects survive between runs).

// Engine fields used below, outside docs/CONTRACT.md: player.autoT (the auto-attack timer, the
// pickaxe swings when it is 0) and player.shatterCdT (the Shatter cooldown, in seconds).

// ---------- Unlocked by play ----------

CHARACTERS.push({
  id: 'mallet', name: 'The Mallet', color: '#8a4b2e',
  line: 'One swing, and the room knows about it.',
  perks: ['+20% Damage', '-30% Attack Speed', 'Each pickaxe hit deals 0.6× base damage more to the same foe'],
  stats: { dmg: 20, atkSpeed: -30 },
  tools: ['gyro_mace'],
  hooks: {
    // Only Strike hits (src 'strike'); nohook stops this extra hit from firing the hit hook again.
    hit(api, e, dmg, src) {
      if (src === 'strike') api.damage(e, api.base() * 0.6, 'strike', { nohook: true });
    },
  },
  unlock: { text: 'Defeat 3 bosses', test: save => (save.bosses || 0) >= 3 },
});

CHARACTERS.push({
  id: 'quiet_hand', name: 'The Quiet Hand', color: '#8fb8a8',
  line: 'Never swings unless told. Shatter comes back quickly.',
  perks: ['No auto attack', 'Shatter recharges twice as fast', '+8% Crit Chance'],
  stats: { crit: 8 },
  tools: ['tide_needle'],
  hooks: {
    // The pickaxe only auto-attacks when autoT runs out, so holding it at 1 keeps it silent.
    // Manual swings (left click is Shatter, the strike key still works) are not affected.
    // The extra decrement halves the Shatter cooldown wait, on top of the normal per-frame count-down.
    tick(api, dt) {
      const p = api.player;
      if (!p || p.dead) return;
      p.autoT = 1;
      if (p.shatterCdT > 0) p.shatterCdT = Math.max(0, p.shatterCdT - dt);
    },
  },
  unlock: { text: 'Get 1000 kills', test: save => (save.kills || 0) >= 1000 },
});

CHARACTERS.push({
  id: 'dancer', name: 'The Dancer', color: '#f0a8d0',
  line: 'Never stands where the blow lands.',
  perks: ['+10% Speed', '-10% Damage', 'Each dash leaves a blast behind for 0.9× base damage'],
  stats: { speed: 10, dmg: -10 },
  tools: ['ember_wisp'],
  hooks: {
    // The dash hook fires before the player moves, so the blast goes where the dash started.
    dash(api) {
      const p = api.player;
      api.blast(p.x, p.y, 75, api.base() * 0.9, '#f0a8d0');
    },
  },
  unlock: { text: 'Reach room 20', test: save => (save.deepest || 0) >= 20 },
});

CHARACTERS.push({
  id: 'tally', name: 'The Tally', color: '#d8b26e',
  line: 'Counts every kill, and throws a little of each one back.',
  perks: ['+6 Luck', '-5% Damage', 'Every 8th kill throws four shards at the foe that fell for 0.5× base damage'],
  stats: { luck: 6, dmg: -5 },
  tools: ['starling_flock'],
  hooks: (function () {
    let kills = 0;
    return {
      roomStart() { kills = 0; },
      kill(api, e) {
        kills++;
        if (kills % 8 !== 0) return;
        api.shards(e.x, e.y, 4, api.base() * 0.5, { color: '#d8b26e' });
      },
    };
  })(),
  unlock: { text: 'Get 4000 kills', test: save => (save.kills || 0) >= 4000 },
});

CHARACTERS.push({
  id: 'metronome', name: 'The Metronome', color: '#ffd18a',
  line: 'Every third swing is the loud one.',
  perks: ['+10% Attack Speed', '-15% Damage', 'Every third pickaxe swing blasts the ground under you for 1.2× base damage'],
  stats: { atkSpeed: 10, dmg: -15 },
  tools: ['wave_thump'],
  hooks: (function () {
    let swings = 0;
    return {
      roomStart() { swings = 0; },
      strike(api) {
        swings++;
        if (swings % 3 !== 0) return;
        const p = api.player;
        api.blast(p.x, p.y, 90, api.base() * 1.2, '#ffd18a');
      },
    };
  })(),
  unlock: { text: 'Reach Pressure 3', test: save => (save.maxHeat || 0) >= 3 },
});

CHARACTERS.push({
  id: 'gatekeeper', name: 'The Gatekeeper', color: '#b9a3e3',
  line: 'Takes a hit and hands one back.',
  perks: ['+8 Armor', '-8% Speed', 'Each hit you take blasts foes close to you for 0.8× base damage'],
  stats: { armor: 8, speed: -8 },
  tools: ['thorn_ring'],
  hooks: {
    hurt(api) {
      const p = api.player;
      if (!p || p.dead) return;
      api.blast(p.x, p.y, 70, api.base() * 0.8, '#b9a3e3');
    },
  },
  unlock: { text: 'Win 2 runs as The Pyromancer', test: save => !!save.charWins && (save.charWins.pyromancer || 0) >= 2 },
});
