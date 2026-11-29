import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateGrantPayout,
  canActorPassTile,
  createCompletedMissionRecord,
  createWorld,
  hasLineOfSight,
  performInteract,
  performSpecialAbility,
  stepSimulation,
  tileCenter,
  InputState,
} from './engine';
import {
  buildBriefingBeats,
  getCharacterMusicTheme,
  getMusicProfile,
  getStageVoiceScript,
} from './briefing';
import { buildIntroClipBeats, getIntroBeatAtRatio } from './intro';
import { getStageRiskLevel, MAP_COLS, MAP_ROWS, STAGES } from './stages';
import { INTRO_VOICE_SCRIPT } from './voice-scripts';

function neutralInput(overrides: Partial<InputState> = {}): InputState {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    interactJustPressed: false,
    specialJustPressed: false,
    followToggleJustPressed: false,
    switchSlotJustPressed: null,
    ...overrides,
  };
}

test('stage risk levels escalate from Novice to Operative to Archive Specialist to Master Archivist', () => {
  assert.equal(STAGES.length, 6);
  assert.equal(getStageRiskLevel(STAGES[0]).tier, 'Novice');
  assert.equal(getStageRiskLevel(STAGES[1]).tier, 'Operative');
  assert.equal(getStageRiskLevel(STAGES[2]).tier, 'Archive Specialist');
  assert.equal(getStageRiskLevel(STAGES[3]).tier, 'Archive Specialist');
  assert.equal(getStageRiskLevel(STAGES[4]).tier, 'Master Archivist');
  assert.equal(getStageRiskLevel(STAGES[5]).tier, 'Master Archivist');
});

test('all stages have valid 26x16 grids and walkable guard waypoints & interactables', () => {
  for (const stage of STAGES) {
    assert.ok(stage.narrativeBriefing.length > 40, `Stage ${stage.id} narrativeBriefing`);
    assert.ok(stage.objectiveSummary.length >= 3, `Stage ${stage.id} objectiveSummary`);
    assert.ok(stage.hazards.length >= 2, `Stage ${stage.id} hazards`);
    assert.ok(stage.reconPhoto.startsWith('/src/assets/images/'), `Stage ${stage.id} reconPhoto`);
    assert.equal(stage.grid.length, MAP_ROWS, `Stage ${stage.id} rows`);
    for (let r = 0; r < MAP_ROWS; r++) {
      assert.equal(stage.grid[r].length, MAP_COLS, `Stage ${stage.id} row ${r} cols`);
    }
    for (const g of stage.guards) {
      for (let i = 0; i < g.waypoints.length; i++) {
        const wp = g.waypoints[i];
        const nextWp = g.waypoints[(i + 1) % g.waypoints.length];
        const ch = stage.grid[wp.gy][wp.gx];
        assert.equal(
          ch === '.' || ch === 'S',
          true,
          `Stage ${stage.id} guard ${g.id} waypoint (${wp.gx},${wp.gy}) is '${ch}'`
        );
        // Ensure straight segment between consecutive waypoints doesn't cut through walls
        const dx = Math.sign(nextWp.gx - wp.gx);
        const dy = Math.sign(nextWp.gy - wp.gy);
        if (dx === 0 || dy === 0) {
          let cx = wp.gx;
          let cy = wp.gy;
          while (cx !== nextWp.gx || cy !== nextWp.gy) {
            const tile = stage.grid[cy][cx] as '.' | '#' | 'S' | 'H' | 'D' | 'V' | 'G' | '~';
            const ok =
              canActorPassTile('guard', tile) || (stage.id < 4 && tile === '~');
            assert.equal(
              ok,
              true,
              `Stage ${stage.id} guard ${g.id} segment (${wp.gx},${wp.gy})->(${nextWp.gx},${nextWp.gy}) hits '${tile}' at (${cx},${cy})`
            );
            cx += dx;
            cy += dy;
          }
        }
      }
    }
    for (const cam of stage.cameras) {
      const ch = stage.grid[cam.gy][cam.gx];
      assert.equal(
        ch === '.' || ch === 'S',
        true,
        `Stage ${stage.id} camera ${cam.id} placed on '${ch}'`
      );
    }
    for (const item of stage.interactables) {
      const ch = stage.grid[item.gy][item.gx];
      assert.notEqual(
        ch,
        '#',
        `Stage ${stage.id} interactable ${item.id} placed inside solid wall`
      );
    }
  }
});

test('role-specific traversal: Scout passes vents, Rover passes grates, solid walls block all', () => {
  assert.equal(canActorPassTile('scout', 'V'), true);
  assert.equal(canActorPassTile('history', 'V'), false);
  assert.equal(canActorPassTile('engineer', 'V'), false);
  assert.equal(canActorPassTile('guard', 'V'), false);

  assert.equal(canActorPassTile('rover', 'G'), true);
  assert.equal(canActorPassTile('tech', 'G'), false);
  assert.equal(canActorPassTile('scout', 'G'), false);

  assert.equal(canActorPassTile('scout', '#'), false);
  assert.equal(canActorPassTile('rover', '#'), false);
});

test('line of sight is occluded by brick walls', () => {
  const world = createWorld(1);
  // Across the wall at x=18 (which is solid '#' at y=5)
  const leftSide = tileCenter(16, 5);
  const rightSide = tileCenter(20, 5);
  assert.equal(hasLineOfSight(world.grid, leftSide.x, leftSide.y, rightSide.x, rightSide.y), false);

  // Open corridor along y=8
  const c1 = tileCenter(2, 8);
  const c2 = tileCenter(6, 8);
  assert.equal(hasLineOfSight(world.grid, c1.x, c1.y, c2.x, c2.y), true);
});

test('Scout timer decoy lures nearby guard into investigate state', () => {
  const world = createWorld(1);
  world.activeStudent = 'scout';
  // Place Scout near Central Hall Janitor
  const nearJanitor = tileCenter(3, 8);
  world.students.scout.x = nearJanitor.x;
  world.students.scout.y = nearJanitor.y;

  const placed = performSpecialAbility(world);
  assert.equal(placed, true);
  assert.equal(world.decoysLeft, 1);

  // Step 1.0s so timer rings
  for (let i = 0; i < 25; i++) {
    stepSimulation(world, 0.04, neutralInput());
  }

  const janitor = world.guards.find((g) => g.id === 'g1_janitor');
  assert.ok(janitor);
  assert.equal(janitor.state, 'investigate');
});

test('History decipher, Engineer hollow breach, Artifact pickup, and Extraction trigger victory', () => {
  const world = createWorld(1);

  // Move Arthur to Latin plaque (2,2)
  world.activeStudent = 'history';
  const plaquePos = tileCenter(2, 2);
  world.students.history.x = plaquePos.x;
  world.students.history.y = plaquePos.y;
  assert.equal(performInteract(world), true);
  assert.ok(world.latestClueNote?.includes('SUB UMBRA QUERCUS'));

  // Move Marcus to Hollow Wall (21,4) -> adjacent at (21,3)
  world.activeStudent = 'engineer';
  const hollowApproach = tileCenter(21, 3);
  world.students.engineer.x = hollowApproach.x;
  world.students.engineer.y = hollowApproach.y;
  assert.equal(performInteract(world), true);
  assert.equal(world.grid[4][21], '.');

  // Move Maya to Artifact (22,7) and crate it
  world.activeStudent = 'tech';
  const artPos = tileCenter(22, 7);
  world.students.tech.x = artPos.x;
  world.students.tech.y = artPos.y;
  assert.equal(performInteract(world), true);
  assert.equal(world.artifact.carriedBy, 'tech');

  // Move Maya to Extraction Hatch (2,13) and extract
  const extPos = tileCenter(2, 13);
  world.students.tech.x = extPos.x;
  world.students.tech.y = extPos.y;
  assert.equal(performInteract(world), true);
  assert.equal(world.gameState, 'victory');
  assert.equal(world.endSummary?.outcome, 'victory');

  const payout = calculateGrantPayout(260, 100, 10, 'museum');
  assert.equal(payout, 500);
});

test('all 6 expeditions are fully solvable from hatch to artifact and back with role tools', () => {
  for (const stage of STAGES) {
    const grid = stage.grid.map((row) => row.split(''));
    let start = { gx: 2, gy: 13 };
    for (let y = 0; y < MAP_ROWS; y++) {
      for (let x = 0; x < MAP_COLS; x++) {
        if (grid[y][x] === 'S') start = { gx: x, gy: y };
      }
    }

    const canReach = (actor: 'squad' | 'scout' | 'rover'): Set<string> => {
      const seen = new Set<string>();
      const queue: Array<{ gx: number; gy: number }> = [start];
      seen.add(`${start.gx},${start.gy}`);
      while (queue.length > 0) {
        const cur = queue.shift()!;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = cur.gx + dx;
          const ny = cur.gy + dy;
          if (nx < 0 || nx >= MAP_COLS || ny < 0 || ny >= MAP_ROWS) continue;
          const key = `${nx},${ny}`;
          if (seen.has(key)) continue;
          const t = grid[ny][nx];
          const ok =
            t === '.' ||
            t === 'S' ||
            t === '~' ||
            (actor === 'scout' && t === 'V') ||
            (actor === 'rover' && t === 'G');
          if (ok) {
            seen.add(key);
            queue.push({ gx: nx, gy: ny });
          }
        }
      }
      return seen;
    };

    const isAdjacentOrOn = (reach: Set<string>, gx: number, gy: number) =>
      reach.has(`${gx},${gy}`) ||
      reach.has(`${gx + 1},${gy}`) ||
      reach.has(`${gx - 1},${gy}`) ||
      reach.has(`${gx},${gy + 1}`) ||
      reach.has(`${gx},${gy - 1}`);

    // Iteratively solve interactables as doors, valves, latches, and hollow walls open up
    const solved = new Set<string>();
    let progress = true;
    while (progress) {
      progress = false;
      const squadReach = canReach('squad');
      const scoutReach = canReach('scout');
      const roverReach = canReach('rover');

      for (const item of stage.interactables) {
        if (solved.has(item.id)) continue;
        const accessible =
          item.requiredRole === 'scout'
            ? isAdjacentOrOn(scoutReach, item.gx, item.gy)
            : item.requiredRole === 'any'
              ? isAdjacentOrOn(squadReach, item.gx, item.gy) ||
                isAdjacentOrOn(scoutReach, item.gx, item.gy) ||
                isAdjacentOrOn(roverReach, item.gx, item.gy)
              : isAdjacentOrOn(squadReach, item.gx, item.gy);

        if (!accessible) continue;
        solved.add(item.id);
        progress = true;

        if ((item.kind === 'locked_door' || item.kind === 'hollow_wall' || item.kind === 'vent_latch') && item.targetTile) {
          grid[item.targetTile.gy][item.targetTile.gx] = '.';
        }
        if (item.kind === 'steam_valve' && item.targetIds) {
          for (const key of item.targetIds) {
            const [xStr, yStr] = key.split(',');
            const x = Number(xStr);
            const y = Number(yStr);
            if (grid[y]?.[x] === '~') grid[y][x] = '.';
          }
        }
      }
    }

    const artifact = stage.interactables.find((i) => i.kind === 'artifact');
    assert.ok(artifact, `Stage ${stage.id} has artifact`);
    assert.ok(
      solved.has(artifact.id),
      `Stage ${stage.id} artifact (${artifact.gx},${artifact.gy}) is unreachable! Solved: ${[...solved].join(', ')}`
    );
    const finalSquadReach = canReach('squad');
    assert.ok(
      finalSquadReach.has(`${artifact.gx},${artifact.gy}`),
      `Stage ${stage.id} Maya/Squad cannot haul artifact back to S (${start.gx},${start.gy})`
    );
  }
});

test('Campus Heat reaching 100% triggers Game Over and History Press Pass lowers heat', () => {
  const world = createWorld(1);
  world.heat = 50;
  world.activeStudent = 'history';
  assert.equal(performSpecialAbility(world), true);
  assert.equal(world.heat, 32);
  assert.equal(world.pressPassCharges, 0);

  // Push heat to 100 while officer sees student
  world.heat = 99;
  const officer = world.guards.find((g) => g.id === 'g1_officer')!;
  world.students.history.x = officer.x + Math.cos(officer.angle) * 60;
  world.students.history.y = officer.y + Math.sin(officer.angle) * 60;
  for (let i = 0; i < 5; i++) {
    stepSimulation(world, 0.05, neutralInput());
  }
  assert.equal(world.gameState, 'gameover');
  assert.equal(world.endSummary?.outcome, 'gameover');
});

test('createCompletedMissionRecord generates formatted outcome summary and grant payout', () => {
  const fixedDate = new Date(2026, 10, 27, 21, 45, 0);
  const record = createCompletedMissionRecord(
    {
      stageId: 1,
      stageTitle: 'Old Boiler Steam Tunnels',
      artifactName: "1884 Founder's Brass Astrolabe",
      clearTimeSeconds: 48,
      artifactCondition: 95,
      finalHeat: 14,
      baseGrant: 260,
    },
    'museum',
    fixedDate
  );

  assert.equal(record.stageId, 1);
  assert.equal(record.grantEarned, 487);
  assert.equal(record.completedAt, 'Nov 27 · 21:45');
  assert.ok(record.outcomeSummary.includes("1884 Founder's Brass Astrolabe"));
  assert.ok(record.outcomeSummary.includes('95% condition'));
  assert.ok(record.outcomeSummary.includes('undetected ghost run'));
  assert.ok(record.outcomeSummary.includes('Donate to University Museum'));
  assert.ok(record.outcomeSummary.includes('+$487 grant'));
});

test('buildBriefingBeats produces 4 distinct voice & diorama beats per stage', () => {
  for (const stage of STAGES) {
    const beats = buildBriefingBeats(stage);
    assert.equal(beats.length, 4, `Stage ${stage.id} beat count`);
    assert.deepEqual(
      beats.map((b) => b.focus),
      ['entry', 'clue', 'threats', 'extract']
    );
    for (const beat of beats) {
      assert.ok(beat.spokenText.length > 20, `Stage ${stage.id} ${beat.id} spokenText`);
      assert.ok(beat.caption.length > 15, `Stage ${stage.id} ${beat.id} caption`);
      assert.ok(beat.durationMs >= 4000, `Stage ${stage.id} ${beat.id} duration`);
    }
  }
});

test('getMusicProfile adapts tempo and tension tier across menu, briefing, stealth, and mute', () => {
  const off = getMusicProfile('off', 80);
  assert.equal(off.bpm, 0);
  assert.equal(off.masterLevel, 0);
  assert.equal(off.themeId, 'off');

  const menu = getMusicProfile('menu', 0);
  const briefing = getMusicProfile('briefing', 0);
  assert.equal(menu.themeId, 'menu');
  assert.equal(briefing.themeId, 'briefing');
  assert.ok(menu.bpm > briefing.bpm);
  assert.ok(menu.masterLevel > briefing.masterLevel);

  const calm = getMusicProfile('stealth', 10, 'history', false);
  const mid = getMusicProfile('stealth', 45, 'history', false);
  const high = getMusicProfile('stealth', 85, 'history', false);
  assert.equal(calm.tensionTier, 0);
  assert.equal(mid.tensionTier, 1);
  assert.equal(high.tensionTier, 2);
  assert.ok(high.bpm > mid.bpm && mid.bpm > calm.bpm);
});

test('getCharacterMusicTheme & getMusicProfile provide distinct themes per screen and character', () => {
  assert.equal(getCharacterMusicTheme('off'), null);

  const menu = getCharacterMusicTheme('menu');
  const intro = getCharacterMusicTheme('intro');
  const briefing = getCharacterMusicTheme('briefing');
  const arthur = getCharacterMusicTheme('stealth', 'history', false);
  const marcus = getCharacterMusicTheme('stealth', 'engineer', false);
  const leo = getCharacterMusicTheme('stealth', 'scout', false);
  const maya = getCharacterMusicTheme('stealth', 'tech', false);
  const rover = getCharacterMusicTheme('stealth', 'tech', true);

  const themes = [menu, intro, briefing, arthur, marcus, leo, maya, rover];
  assert.ok(themes.every((t) => t !== null));

  const themeIds = new Set(themes.map((t) => t!.themeId));
  const titles = new Set(themes.map((t) => t!.title));

  assert.equal(themeIds.size, 8);
  assert.equal(titles.size, 8);

  const introProfile = getMusicProfile('intro', 0);
  assert.equal(introProfile.themeId, 'intro');
  assert.ok(introProfile.bpm > briefing!.baseBpm);

  // Verify Maya -> Mini-Rover activates only when Maya is active and rover is deployed
  assert.equal(getMusicProfile('stealth', 0, 'scout', true).themeId, 'scout');
  assert.equal(getMusicProfile('stealth', 0, 'tech', false).themeId, 'tech');
  const roverProfile = getMusicProfile('stealth', 0, 'tech', true);
  assert.equal(roverProfile.themeId, 'rover');
  assert.ok(roverProfile.stepIntervalMs < getMusicProfile('stealth', 0, 'tech', false).stepIntervalMs);
});

test('buildIntroClipBeats & INTRO_VOICE_SCRIPT cover all 4 characters in sync', () => {
  const beats = buildIntroClipBeats();
  assert.equal(beats.length, 5);
  assert.deepEqual(
    beats.map((b) => b.studentId),
    ['crew', 'history', 'engineer', 'scout', 'tech']
  );

  for (const beat of beats) {
    assert.ok(beat.portraitUrl.startsWith('/src/assets/images/'), `${beat.id} portraitUrl`);
    assert.ok(beat.caption.length > 25, `${beat.id} caption`);
  }

  assert.equal(INTRO_VOICE_SCRIPT.beatSplits.length, 5);
  assert.ok(INTRO_VOICE_SCRIPT.ttsScript.includes('<breath>'));
  assert.ok(!INTRO_VOICE_SCRIPT.plainScript.includes('<breath>'));

  assert.equal(getIntroBeatAtRatio(beats, 0), 0);
  assert.equal(getIntroBeatAtRatio(beats, 0.2), 1);
  assert.equal(getIntroBeatAtRatio(beats, 0.42), 2);
  assert.equal(getIntroBeatAtRatio(beats, 0.63), 3);
  assert.equal(getIntroBeatAtRatio(beats, 0.85), 4);
});

test('getStageVoiceScript provides natural uninterrupted scripts with ordered beat splits', () => {
  for (const stage of STAGES) {
    const script = getStageVoiceScript(stage.id);
    assert.equal(script.stageId, stage.id);
    assert.ok(script.plainScript.length > 150);
    assert.ok(!script.plainScript.includes('Risk level:'));
    assert.ok(!script.plainScript.includes('<breath>'));
    assert.ok(script.ttsScript.includes('<breath>'));
    const [a, b, c, d] = script.beatSplits;
    assert.equal(a, 0);
    assert.ok(a < b && b < c && c < d && d < 1);
  }
});
