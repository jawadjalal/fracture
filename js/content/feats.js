// Plain browser script: no modules, no imports. FEATS is a global array from data.js.
// Each feat: test(sv, r, won) runs once per ended run (see endRun in game.js).
// sv = lifetime save, r = the run that just ended, won = boolean.
// Tests are defensive: they must not throw on empty objects.
(function () {
  const n = v => Number(v) || 0;
  const arr = v => Array.isArray(v) ? v : [];
  const obj = v => (v && typeof v === 'object') ? v : {};
  const charWinKeys = sv => Object.keys(obj(sv.charWins)).filter(k => n(sv.charWins[k]) > 0);

  // ---------- Depth ----------
  FEATS.push({ id: 'depth_5_run', group: 'Depth', name: 'Five rooms deep', text: 'Reach depth 5 in one run.', reward: 10,
    test: (sv, r) => n(r.room) >= 5 });
  FEATS.push({ id: 'depth_10', group: 'Depth', name: 'Ten rooms deep', text: 'Reach depth 10 in one run.', reward: 10,
    test: (sv, r) => n(r.room) >= 10 });
  FEATS.push({ id: 'depth_20', group: 'Depth', name: 'Twenty rooms deep', text: 'Reach depth 20 in one run.', reward: 40,
    test: (sv, r) => n(r.room) >= 20 });
  FEATS.push({ id: 'depth_30', group: 'Depth', name: 'Thirty rooms deep', text: 'Reach depth 30 in one run.', reward: 90,
    test: (sv, r) => n(r.room) >= 30 });
  FEATS.push({ id: 'depth_50', group: 'Depth', name: 'Fifty rooms deep', text: 'Reach depth 50 in one run.', reward: 200,
    test: (sv, r) => n(r.room) >= 50 });
  FEATS.push({ id: 'depth_100', group: 'Depth', name: 'The long way down', text: 'Reach depth 100 in one run.', reward: 400,
    test: (sv, r) => n(r.room) >= 100 });
  FEATS.push({ id: 'depth_lifetime_15', group: 'Depth', name: 'Deeper every time', text: 'Reach depth 15 on any run.', reward: 30,
    test: sv => n(sv.deepest) >= 15 });
  FEATS.push({ id: 'depth_lifetime_40', group: 'Depth', name: 'Forty floors of dark', text: 'Reach depth 40 on any run.', reward: 120,
    test: sv => n(sv.deepest) >= 40 });
  FEATS.push({ id: 'depth_win', group: 'Depth', name: 'Way out', text: 'Win a run.', reward: 60,
    test: (sv, r, won) => !!won || !!r.won });
  FEATS.push({ id: 'depth_win_25', group: 'Depth', name: 'Won from the deep', text: 'Win a run that reached depth 25.', reward: 150,
    test: (sv, r, won) => (!!won || !!r.won) && n(r.room) >= 25 });

  // ---------- Gloom ----------
  FEATS.push({ id: 'gloom_unlock_2', group: 'Gloom', name: 'Into the gloom', text: 'Unlock Gloom 2.', reward: 20,
    test: sv => n(sv.gloomMax) >= 2 });
  FEATS.push({ id: 'gloom_unlock_4', group: 'Gloom', name: 'Gloom 4', text: 'Unlock Gloom 4.', reward: 50,
    test: sv => n(sv.gloomMax) >= 4 });
  FEATS.push({ id: 'gloom_unlock_6', group: 'Gloom', name: 'Gloom 6', text: 'Unlock Gloom 6.', reward: 100,
    test: sv => n(sv.gloomMax) >= 6 });
  FEATS.push({ id: 'gloom_unlock_8', group: 'Gloom', name: 'Gloom 8', text: 'Unlock Gloom 8.', reward: 180,
    test: sv => n(sv.gloomMax) >= 8 });
  FEATS.push({ id: 'gloom_unlock_10', group: 'Gloom', name: 'Gloom 10', text: 'Unlock Gloom 10.', reward: 250,
    test: sv => n(sv.gloomMax) >= 10 });
  FEATS.push({ id: 'gloom_unlock_12', group: 'Gloom', name: 'Gloom 12', text: 'Unlock the deepest gloom, Gloom 12.', reward: 400,
    test: sv => n(sv.gloomMax) >= 12 });
  FEATS.push({ id: 'gloom_carry_3', group: 'Gloom', name: 'Carrying the dark', text: 'Start a run at Gloom 3 or deeper.', reward: 25,
    test: (sv, r) => n(r.gloom) >= 3 });
  FEATS.push({ id: 'gloom_win_6', group: 'Gloom', name: 'Win at Gloom 6', text: 'Win a run at Gloom 6.', reward: 200,
    test: (sv, r, won) => (!!won || !!r.won) && n(r.gloom) >= 6 });
  FEATS.push({ id: 'gloom_win_10', group: 'Gloom', name: 'Win at Gloom 10', text: 'Win a run at Gloom 10.', reward: 300,
    test: (sv, r, won) => (!!won || !!r.won) && n(r.gloom) >= 10 });
  FEATS.push({ id: 'gloom_win_12', group: 'Gloom', name: 'Win at Gloom 12', text: 'Win a run at the deepest gloom, Gloom 12.', reward: 400,
    test: (sv, r, won) => (!!won || !!r.won) && n(r.gloom) >= 12 });

  // ---------- Delvers ----------
  FEATS.push({ id: 'delver_wins_2', group: 'Delvers', name: 'Repeat champion', text: 'Win twice with one delver.', reward: 25,
    test: sv => Object.values(obj(sv.charWins)).some(x => n(x) >= 2) });
  FEATS.push({ id: 'delvers_win_3', group: 'Delvers', name: 'A small crew', text: 'Win with 3 different delvers.', reward: 40,
    test: sv => charWinKeys(sv).length >= 3 });
  FEATS.push({ id: 'delver_play_5', group: 'Delvers', name: 'Five faces', text: 'Play runs with 5 different delvers.', reward: 50,
    test: sv => Object.keys(obj(sv.runsAt)).length >= 5 });
  FEATS.push({ id: 'delver_level_5', group: 'Delvers', name: 'Finding their feet', text: 'Reach delver level 5 with anyone.', reward: 30,
    test: sv => Object.values(obj(sv.charXp)).some(x => n(x) >= 1000) });
  FEATS.push({ id: 'delver_runs_20', group: 'Delvers', name: 'Twenty runs with one face', text: 'Play 20 runs with one delver.', reward: 60,
    test: sv => Object.values(obj(sv.runsAt)).some(x => n(x) >= 20) });
  FEATS.push({ id: 'delver_level_10', group: 'Delvers', name: 'Veteran delver', text: 'Reach delver level 10 with anyone.', reward: 100,
    test: sv => Object.values(obj(sv.charXp)).some(x => n(x) >= 4000) });
  FEATS.push({ id: 'delver_wins_3', group: 'Delvers', name: 'Three from one', text: 'Win three runs with one delver.', reward: 80,
    test: sv => Object.values(obj(sv.charWins)).some(x => n(x) >= 3) });
  FEATS.push({ id: 'delver_wins_5', group: 'Delvers', name: 'One delver, five wins', text: 'Win five runs with one delver.', reward: 150,
    test: sv => Object.values(obj(sv.charWins)).some(x => n(x) >= 5) });
  FEATS.push({ id: 'delvers_win_5', group: 'Delvers', name: 'Five delvers, five wins', text: 'Win with 5 different delvers.', reward: 150,
    test: sv => charWinKeys(sv).length >= 5 });
  FEATS.push({ id: 'delver_level_20', group: 'Delvers', name: 'Legend of the crypt', text: 'Reach delver level 20 with anyone.', reward: 250,
    test: sv => Object.values(obj(sv.charXp)).some(x => n(x) >= 16000) });

  // ---------- Slaughter ----------
  FEATS.push({ id: 'boss_1', group: 'Slaughter', name: 'First crown', text: 'Defeat a boss.', reward: 15,
    test: (sv, r) => n(r.bosses) >= 1 });
  FEATS.push({ id: 'kills_100_run', group: 'Slaughter', name: 'Hundred down', text: 'Kill 100 foes in one run.', reward: 20,
    test: (sv, r) => n(r.kills) >= 100 });
  FEATS.push({ id: 'kills_500_run', group: 'Slaughter', name: 'Five hundred down', text: 'Kill 500 foes in one run.', reward: 60,
    test: (sv, r) => n(r.kills) >= 500 });
  FEATS.push({ id: 'boss_3_run', group: 'Slaughter', name: 'Three crowns', text: 'Defeat three bosses in one run.', reward: 80,
    test: (sv, r) => n(r.bosses) >= 3 });
  FEATS.push({ id: 'kills_1000_total', group: 'Slaughter', name: 'Thousand total', text: 'Kill 1,000 foes across all runs.', reward: 50,
    test: sv => n(sv.kills) >= 1000 });
  FEATS.push({ id: 'boss_gloom_3', group: 'Slaughter', name: 'Bosses in the dark', text: 'Defeat a boss in a run at Gloom 3 or deeper.', reward: 60,
    test: (sv, r) => n(r.bosses) >= 1 && n(r.gloom) >= 3 });
  FEATS.push({ id: 'kills_2000_run', group: 'Slaughter', name: 'Two thousand in a run', text: 'Kill 2,000 foes in one run.', reward: 150,
    test: (sv, r) => n(r.kills) >= 2000 });
  FEATS.push({ id: 'kills_5000_total', group: 'Slaughter', name: 'Five thousand total', text: 'Kill 5,000 foes across all runs.', reward: 120,
    test: sv => n(sv.kills) >= 5000 });
  FEATS.push({ id: 'bosses_25_total', group: 'Slaughter', name: 'Twenty-five crowns', text: 'Defeat 25 bosses across all runs.', reward: 120,
    test: sv => n(sv.bosses) >= 25 });
  FEATS.push({ id: 'kills_10000_total', group: 'Slaughter', name: 'Ten thousand total', text: 'Kill 10,000 foes across all runs.', reward: 200,
    test: sv => n(sv.kills) >= 10000 });

  // ---------- Numbers ----------
  FEATS.push({ id: 'peak_1e6', group: 'Numbers', name: 'A million in one hit', text: 'Land a single hit of 1,000,000 or more in one run.', reward: 20,
    test: (sv, r) => n(r.peak) >= 1e6 });
  FEATS.push({ id: 'peak_1e9', group: 'Numbers', name: 'A billion in one hit', text: 'Land a single hit of 1e9 or more on any run.', reward: 50,
    test: sv => n(sv.peak) >= 1e9 });
  FEATS.push({ id: 'peak_1e12', group: 'Numbers', name: 'A trillion in one hit', text: 'Land a single hit of 1e12 or more in one run.', reward: 100,
    test: (sv, r) => n(r.peak) >= 1e12 });
  FEATS.push({ id: 'peak_1e18', group: 'Numbers', name: 'Hit of 1e18', text: 'Land a single hit of 1e18 or more in one run.', reward: 200,
    test: (sv, r) => n(r.peak) >= 1e18 });
  FEATS.push({ id: 'peak_1e24', group: 'Numbers', name: 'Hit of 1e24', text: 'Land a single hit of 1e24 or more on any run.', reward: 300,
    test: sv => n(sv.peak) >= 1e24 });
  FEATS.push({ id: 'peak_1e36', group: 'Numbers', name: 'Hit of 1e36', text: 'Land a single hit of 1e36 or more in one run.', reward: 350,
    test: (sv, r) => n(r.peak) >= 1e36 });
  FEATS.push({ id: 'peak_1e50', group: 'Numbers', name: 'Hit of 1e50', text: 'Land a single hit of 1e50 or more on any run.', reward: 400,
    test: sv => n(sv.peak) >= 1e50 });
  FEATS.push({ id: 'total_1e12', group: 'Numbers', name: 'A trillion damage', text: 'Deal 1e12 total damage in one run.', reward: 150,
    test: (sv, r) => n(r.total) >= 1e12 });
  FEATS.push({ id: 'runs_10', group: 'Numbers', name: 'Ten descents', text: 'Play 10 runs.', reward: 20,
    test: sv => n(sv.runs) >= 10 });
  FEATS.push({ id: 'runs_100', group: 'Numbers', name: 'Hundred descents', text: 'Play 100 runs.', reward: 150,
    test: sv => n(sv.runs) >= 100 });

  // ---------- Builds ----------
  FEATS.push({ id: 'build_items_10', group: 'Builds', name: 'A full pack', text: 'Own 10 items in one run.', reward: 15,
    test: (sv, r) => arr(r.items).length >= 10 });
  FEATS.push({ id: 'build_items_30', group: 'Builds', name: 'Thirty items', text: 'Own 30 items in one run.', reward: 60,
    test: (sv, r) => arr(r.items).length >= 30 });
  FEATS.push({ id: 'build_items_50', group: 'Builds', name: 'Hoarder', text: 'Own 50 items in one run.', reward: 150,
    test: (sv, r) => arr(r.items).length >= 50 });
  FEATS.push({ id: 'build_tier4_tool', group: 'Builds', name: 'Tier IV', text: 'Own a tier IV tool.', reward: 40,
    test: (sv, r) => arr(r.tools).some(t => n(t && t.tier) >= 3) });
  FEATS.push({ id: 'build_keystone', group: 'Builds', name: 'First keystone', text: 'Hold a keystone.', reward: 10,
    test: (sv, r) => arr(r.keys).length >= 1 });
  FEATS.push({ id: 'build_first_set', group: 'Builds', name: 'First bond', text: 'Reach the first bonus of a set.', reward: 20,
    test: (sv, r) => arr(r.sets).some(s => !!(s && s.tier)) });
  FEATS.push({ id: 'build_six_tools', group: 'Builds', name: 'Six tools', text: 'Hold six tools in one run.', reward: 60,
    test: (sv, r) => arr(r.tools).length >= 6 });
  FEATS.push({ id: 'build_full_set', group: 'Builds', name: 'Complete a set', text: 'Reach the top bonus of a set.', reward: 80,
    test: (sv, r) => arr(r.sets).some(s => !!(s && s.tier) && n(s.tier.need) >= 6) });
  FEATS.push({ id: 'build_three_keys', group: 'Builds', name: 'Three keystones', text: 'Hold three keystones in one run.', reward: 80,
    test: (sv, r) => arr(r.keys).length >= 3 });
  FEATS.push({ id: 'build_three_sets', group: 'Builds', name: 'Three bonds', text: 'Own items from three different sets in one run.', reward: 100,
    test: (sv, r) => arr(r.sets).filter(s => n(s && s.n) > 0).length >= 3 });

  // ---------- Pressure ----------
  FEATS.push({ id: 'pressure_heat_1', group: 'Pressure', name: 'First heat', text: 'Take on heat 1 in one run.', reward: 10,
    test: (sv, r) => n(r.heat) >= 1 });
  FEATS.push({ id: 'pressure_heat_3', group: 'Pressure', name: 'Warm hands', text: 'Take on heat 3 in one run.', reward: 30,
    test: (sv, r) => n(r.heat) >= 3 });
  FEATS.push({ id: 'pressure_heat_5', group: 'Pressure', name: 'Hot hands', text: 'Take on heat 5 in one run.', reward: 60,
    test: (sv, r) => n(r.heat) >= 5 });
  FEATS.push({ id: 'pressure_heat_8', group: 'Pressure', name: 'Burning', text: 'Take on heat 8 in one run.', reward: 120,
    test: (sv, r) => n(r.heat) >= 8 });
  FEATS.push({ id: 'pressure_no_heat_win', group: 'Pressure', name: 'Cold win', text: 'Win a run with no heat.', reward: 60,
    test: (sv, r, won) => (!!won || !!r.won) && n(r.heat) === 0 });
  FEATS.push({ id: 'pressure_win_gloom1', group: 'Pressure', name: 'Into the dim', text: 'Win a run at Gloom 1 or deeper.', reward: 20,
    test: (sv, r, won) => (!!won || !!r.won) && n(r.gloom) >= 1 });
  FEATS.push({ id: 'pressure_win_heat5', group: 'Pressure', name: 'Win at heat 5', text: 'Win a run at heat 5 or higher.', reward: 150,
    test: (sv, r, won) => (!!won || !!r.won) && n(r.heat) >= 5 });
  FEATS.push({ id: 'pressure_gloom_heat_win', group: 'Pressure', name: 'Dark and hot', text: 'Win a run at Gloom 4 with heat 3.', reward: 120,
    test: (sv, r, won) => (!!won || !!r.won) && n(r.gloom) >= 4 && n(r.heat) >= 3 });
  FEATS.push({ id: 'pressure_gloom5_heat5', group: 'Pressure', name: 'Pressed from both sides', text: 'Carry Gloom 5 and heat 5 in one run.', reward: 140,
    test: (sv, r) => n(r.gloom) >= 5 && n(r.heat) >= 5 });
  FEATS.push({ id: 'pressure_lifetime_heat10', group: 'Pressure', name: 'Heat ten', text: 'Reach heat 10 on any run.', reward: 200,
    test: sv => n(sv.maxHeat) >= 10 });
})();
