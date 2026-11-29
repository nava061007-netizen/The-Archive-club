import {
  LEGACY_OPTIONS,
  MAP_COLS,
  MAP_ROWS,
  STAGES,
  STUDENT_ORDER,
  STUDENT_PROFILES,
  TILE_SIZE,
} from './stages';
import {
  ArtifactState,
  CompletedMissionRecord,
  DecoyPing,
  EndRunSummary,
  GameState,
  Guard,
  GuardArchetype,
  HudSnapshot,
  Interactable,
  LegacyOptionId,
  NoiseRipple,
  Particle,
  RoverState,
  SecurityCamera,
  ShopUpgradeId,
  StudentActor,
  StudentId,
  TileChar,
} from './types';

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  interactJustPressed: boolean;
  specialJustPressed: boolean;
  followToggleJustPressed: boolean;
  switchSlotJustPressed: 1 | 2 | 3 | 4 | null;
}

export interface SimEvent {
  type:
    | 'footstep'
    | 'switch'
    | 'rover'
    | 'tool'
    | 'solved'
    | 'decoy'
    | 'curious'
    | 'alert'
    | 'bump'
    | 'press_pass'
    | 'victory'
    | 'gameover';
  sprinting?: boolean;
  deploying?: boolean;
}

export interface SimWorld {
  stageId: number;
  stageTitle: string;
  gameState: GameState;
  grid: TileChar[][];
  gridVersion: number;
  students: Record<StudentId, StudentActor>;
  activeStudent: StudentId;
  followMode: boolean;
  rover: RoverState;
  guards: Guard[];
  cameras: SecurityCamera[];
  interactables: Interactable[];
  artifact: ArtifactState;
  decoys: DecoyPing[];
  ripples: NoiseRipple[];
  particles: Particle[];
  particleCursor: number;
  heat: number; // 0..100 float
  elapsedSeconds: number;
  hitstopTimer: number;
  shakeTrauma: number;
  decoysLeft: number;
  pressPassCharges: number;
  upgrades: Set<ShopUpgradeId>;
  latestClueNote: string | null;
  toastText: string | null;
  toastTimer: number;
  cameraX: number;
  cameraY: number;
  events: SimEvent[];
  nextDecoyId: number;
  bumpCooldown: number;
  endSummary: EndRunSummary | null;
}

const MAX_PARTICLES = 96;
const ACTOR_RADIUS = 13;
const ROVER_RADIUS = 9;

export function tileCenter(gx: number, gy: number): { x: number; y: number } {
  return {
    x: gx * TILE_SIZE + TILE_SIZE / 2,
    y: gy * TILE_SIZE + TILE_SIZE / 2,
  };
}

export function worldToGrid(x: number, y: number): { gx: number; gy: number } {
  return {
    gx: Math.floor(x / TILE_SIZE),
    gy: Math.floor(y / TILE_SIZE),
  };
}

export function getTileAt(grid: TileChar[][], gx: number, gy: number): TileChar {
  if (gy < 0 || gy >= grid.length || gx < 0 || gx >= grid[0].length) {
    return '#';
  }
  return grid[gy][gx];
}

export function canActorPassTile(actorKind: StudentId | 'rover' | 'guard', tile: TileChar): boolean {
  if (tile === '.' || tile === 'S') return true;
  if (tile === '~') return actorKind !== 'guard';
  if (tile === 'V') return actorKind === 'scout';
  if (tile === 'G') return actorKind === 'rover';
  // '#', 'H', 'D' block everyone until opened
  return false;
}

export function tileBlocksSight(tile: TileChar): boolean {
  return tile === '#' || tile === 'H' || tile === 'D';
}

export function hasLineOfSight(
  grid: TileChar[][],
  x1: number,
  y1: number,
  x2: number,
  y2: number
): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return true;
  const steps = Math.ceil(dist / 10);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = x1 + dx * t;
    const py = y1 + dy * t;
    const { gx, gy } = worldToGrid(px, py);
    if (tileBlocksSight(getTileAt(grid, gx, gy))) {
      return false;
    }
  }
  return true;
}

export function castVisionRay(
  grid: TileChar[][],
  ox: number,
  oy: number,
  angle: number,
  maxDist: number
): { x: number; y: number; dist: number } {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const step = 8;
  for (let d = step; d <= maxDist; d += step) {
    const px = ox + cos * d;
    const py = oy + sin * d;
    const { gx, gy } = worldToGrid(px, py);
    if (tileBlocksSight(getTileAt(grid, gx, gy))) {
      return { x: px, y: py, dist: d };
    }
  }
  return { x: ox + cos * maxDist, y: oy + sin * maxDist, dist: maxDist };
}

export function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function angleDiff(a: number, b: number): number {
  return normalizeAngle(a - b);
}

export function isPointInVisionCone(
  grid: TileChar[][],
  ox: number,
  oy: number,
  dirAngle: number,
  range: number,
  halfFov: number,
  tx: number,
  ty: number
): boolean {
  const dx = tx - ox;
  const dy = ty - oy;
  const dist = Math.hypot(dx, dy);
  if (dist > range) return false;
  const targetAngle = Math.atan2(dy, dx);
  if (Math.abs(angleDiff(targetAngle, dirAngle)) > halfFov) return false;
  return hasLineOfSight(grid, ox, oy, tx, ty);
}

function createGuard(
  def: {
    id: string;
    name: string;
    archetype: GuardArchetype;
    waypoints: Array<{ gx: number; gy: number }>;
  },
  stageId: number
): Guard {
  const start = tileCenter(def.waypoints[0].gx, def.waypoints[0].gy);
  const next = def.waypoints[1] ? tileCenter(def.waypoints[1].gx, def.waypoints[1].gy) : start;
  const initialAngle = Math.atan2(next.y - start.y, next.x - start.x);

  const stageSpeedBoost = Math.min(35, (stageId - 1) * 7);

  if (def.archetype === 'janitor') {
    return {
      id: def.id,
      name: def.name,
      archetype: 'janitor',
      x: start.x,
      y: start.y,
      angle: initialAngle,
      targetAngle: initialAngle,
      speed: 58 + stageSpeedBoost,
      visionRange: 175,
      visionHalfAngle: 0.42,
      waypoints: def.waypoints,
      waypointIndex: 1 % def.waypoints.length,
      waitTimer: 0.4,
      state: 'patrol',
      suspicion: 0,
      investigateTarget: null,
      investigateTimer: 0,
      pacifiedTimer: 0,
      walkCycle: 0,
    };
  }

  if (def.archetype === 'rival') {
    return {
      id: def.id,
      name: def.name,
      archetype: 'rival',
      x: start.x,
      y: start.y,
      angle: initialAngle,
      targetAngle: initialAngle,
      speed: 96 + stageSpeedBoost,
      visionRange: 210,
      visionHalfAngle: 0.56,
      waypoints: def.waypoints,
      waypointIndex: 1 % def.waypoints.length,
      waitTimer: 0.15,
      state: 'patrol',
      suspicion: 0,
      investigateTarget: null,
      investigateTimer: 0,
      pacifiedTimer: 0,
      walkCycle: 0,
    };
  }

  return {
    id: def.id,
    name: def.name,
    archetype: 'patrol',
    x: start.x,
    y: start.y,
    angle: initialAngle,
    targetAngle: initialAngle,
    speed: 78 + stageSpeedBoost,
    visionRange: 220,
    visionHalfAngle: 0.5,
    waypoints: def.waypoints,
    waypointIndex: 1 % def.waypoints.length,
    waitTimer: 0.25,
    state: 'patrol',
    suspicion: 0,
    investigateTarget: null,
    investigateTimer: 0,
    pacifiedTimer: 0,
    walkCycle: 0,
  };
}

export function createWorld(
  stageId: number,
  ownedUpgrades: ShopUpgradeId[] = []
): SimWorld {
  const stage = STAGES.find((s) => s.id === stageId) ?? STAGES[0];
  const grid: TileChar[][] = stage.grid.map((row) => row.split('') as TileChar[]);
  const upgrades = new Set<ShopUpgradeId>(ownedUpgrades);

  // Locate extraction/start tile 'S'
  let startGx = 2;
  let startGy = 13;
  for (let y = 0; y < MAP_ROWS; y++) {
    for (let x = 0; x < MAP_COLS; x++) {
      if (grid[y][x] === 'S') {
        startGx = x;
        startGy = y;
      }
    }
  }
  const basePos = tileCenter(startGx, startGy);
  const offsets: Record<StudentId, { dx: number; dy: number }> = {
    history: { dx: -18, dy: -12 },
    engineer: { dx: 18, dy: -12 },
    scout: { dx: -18, dy: 16 },
    tech: { dx: 18, dy: 16 },
  };

  const students = {} as Record<StudentId, StudentActor>;
  for (const id of STUDENT_ORDER) {
    students[id] = {
      id,
      x: basePos.x + offsets[id].dx,
      y: basePos.y + offsets[id].dy,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      walkCycle: 0,
      squashX: 1,
      squashY: 1,
      flashTimer: 0,
      stamina: 100,
      isHiding: false,
    };
  }

  const artifactDef = stage.interactables.find((i) => i.kind === 'artifact');
  const artifactPos = artifactDef ? tileCenter(artifactDef.gx, artifactDef.gy) : basePos;

  const particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    maxLife: 1,
    size: 2,
    color: '#d4a259',
  }));

  return {
    stageId: stage.id,
    stageTitle: stage.title,
    gameState: 'playing',
    grid,
    gridVersion: 1,
    students,
    activeStudent: 'history',
    followMode: true,
    rover: {
      active: false,
      x: students.tech.x,
      y: students.tech.y,
      angle: 0,
      hasKey: false,
      battery: upgrades.has('batteries') ? 150 : 100,
    },
    guards: stage.guards.map((g) => createGuard(g, stage.id)),
    cameras: stage.cameras.map((c) => ({
      ...c,
      fovHalfAngle: 0.44,
      currentAngle: c.baseAngle,
      disabled: false,
      phase: 0,
    })),
    interactables: stage.interactables.map((item) => ({
      ...item,
      completed: false,
      progress: 0,
    })),
    artifact: {
      name: stage.artifactName,
      year: stage.year,
      baseValue: stage.artifactBaseValue,
      fragilityMultiplier: stage.fragilityMultiplier,
      discovered: false,
      carriedBy: null,
      extracted: false,
      condition: 100,
      x: artifactPos.x,
      y: artifactPos.y,
    },
    decoys: [],
    ripples: [],
    particles,
    particleCursor: 0,
    heat: 0,
    elapsedSeconds: 0,
    hitstopTimer: 0,
    shakeTrauma: 0,
    decoysLeft: upgrades.has('extra_decoys') ? 4 : 2,
    pressPassCharges: 1,
    upgrades,
    latestClueNote: stage.briefingClue,
    toastText: null,
    toastTimer: 0,
    cameraX: basePos.x,
    cameraY: basePos.y,
    events: [],
    nextDecoyId: 1,
    bumpCooldown: 0,
    endSummary: null,
  };
}

export function spawnParticles(
  world: SimWorld,
  x: number,
  y: number,
  count: number,
  color: string,
  speed = 70,
  life = 0.45,
  size = 3
): void {
  for (let i = 0; i < count; i++) {
    const p = world.particles[world.particleCursor];
    world.particleCursor = (world.particleCursor + 1) % MAX_PARTICLES;
    const ang = Math.random() * Math.PI * 2;
    const mag = speed * (0.35 + Math.random() * 0.75);
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = Math.cos(ang) * mag;
    p.vy = Math.sin(ang) * mag;
    p.life = life * (0.7 + Math.random() * 0.5);
    p.maxLife = p.life;
    p.size = size * (0.7 + Math.random() * 0.6);
    p.color = color;
  }
}

export function emitNoise(
  world: SimWorld,
  x: number,
  y: number,
  maxRadius: number,
  color = 'rgba(212, 162, 89, 0.7)'
): void {
  world.ripples.push({
    x,
    y,
    radius: 6,
    maxRadius,
    alpha: 0.85,
    color,
  });

  // Alert any guard within earshot
  for (const g of world.guards) {
    if (g.pacifiedTimer > 0) continue;
    const d = Math.hypot(g.x - x, g.y - y);
    const sensitivity = g.archetype === 'janitor' ? 1.2 : g.archetype === 'rival' ? 1.3 : 1.0;
    if (d <= maxRadius * sensitivity) {
      g.state = 'investigate';
      g.investigateTarget = { x, y };
      g.investigateTimer = 4.5;
      g.suspicion = Math.max(g.suspicion, 0.35);
      world.events.push({ type: 'curious' });
    }
  }
}

function collidesWithGrid(
  grid: TileChar[][],
  actorKind: StudentId | 'rover' | 'guard',
  x: number,
  y: number,
  radius: number
): boolean {
  const minGx = Math.floor((x - radius) / TILE_SIZE);
  const maxGx = Math.floor((x + radius) / TILE_SIZE);
  const minGy = Math.floor((y - radius) / TILE_SIZE);
  const maxGy = Math.floor((y + radius) / TILE_SIZE);

  for (let gy = minGy; gy <= maxGy; gy++) {
    for (let gx = minGx; gx <= maxGx; gx++) {
      const tile = getTileAt(grid, gx, gy);
      if (!canActorPassTile(actorKind, tile)) {
        // Circle-AABB check
        const rx = gx * TILE_SIZE;
        const ry = gy * TILE_SIZE;
        const closestX = Math.max(rx, Math.min(x, rx + TILE_SIZE));
        const closestY = Math.max(ry, Math.min(y, ry + TILE_SIZE));
        const dx = x - closestX;
        const dy = y - closestY;
        if (dx * dx + dy * dy < radius * radius) {
          return true;
        }
      }
    }
  }
  return false;
}

export function moveWithCollision(
  world: SimWorld,
  actorKind: StudentId | 'rover' | 'guard',
  x: number,
  y: number,
  dx: number,
  dy: number,
  radius: number
): { x: number; y: number; bumped: boolean } {
  let nx = x;
  let ny = y;
  let bumped = false;

  if (dx !== 0) {
    if (!collidesWithGrid(world.grid, actorKind, nx + dx, ny, radius)) {
      nx += dx;
    } else {
      bumped = true;
    }
  }
  if (dy !== 0) {
    if (!collidesWithGrid(world.grid, actorKind, nx, ny + dy, radius)) {
      ny += dy;
    } else {
      bumped = true;
    }
  }

  return { x: nx, y: ny, bumped };
}

export function findNearbyInteractable(world: SimWorld): Interactable | null {
  const actorPos = world.rover.active
    ? { x: world.rover.x, y: world.rover.y }
    : { x: world.students[world.activeStudent].x, y: world.students[world.activeStudent].y };

  let best: Interactable | null = null;
  let bestDist = Infinity;

  for (const item of world.interactables) {
    if (item.completed) continue;

    // Extraction only shows when artifact is currently carried
    if (item.kind === 'extraction' && !world.artifact.carriedBy) continue;
    // Artifact cannot be picked up if already carried or extracted
    if (item.kind === 'artifact' && (world.artifact.carriedBy || world.artifact.extracted)) continue;
    // Rover cannot pick up artifact or read Latin plaques
    if (world.rover.active && (item.kind === 'artifact' || item.kind === 'inscription' || item.kind === 'hollow_wall' || item.kind === 'locked_door' || item.kind === 'security_box' || item.kind === 'rover_grate')) {
      continue;
    }

    const pos = tileCenter(item.gx, item.gy);
    const dist = Math.hypot(actorPos.x - pos.x, actorPos.y - pos.y);
    const maxDist = item.kind === 'extraction' ? 56 : 54;
    if (dist <= maxDist && dist < bestDist) {
      best = item;
      bestDist = dist;
    }
  }

  return best;
}

export function canStudentInteract(world: SimWorld, item: Interactable): boolean {
  if (world.rover.active) {
    return item.kind === 'vent_latch' || item.kind === 'steam_valve';
  }
  if (!item.requiredRole || item.requiredRole === 'any') return true;
  if (item.kind === 'rover_grate') return world.activeStudent === 'tech';
  return world.activeStudent === item.requiredRole;
}

function showToast(world: SimWorld, text: string, duration = 2.8): void {
  world.toastText = text;
  world.toastTimer = duration;
}

export function performInteract(world: SimWorld): boolean {
  const item = findNearbyInteractable(world);
  if (!item) return false;

  if (!canStudentInteract(world, item)) {
    const needed = item.requiredRole && item.requiredRole !== 'any'
      ? STUDENT_PROFILES[item.requiredRole].name.split(' ')[0]
      : 'Squad';
    showToast(world, `Needs ${needed} (${item.requiredRole?.toUpperCase()}) for ${item.label}`);
    world.events.push({ type: 'tool' });
    return false;
  }

  const pos = tileCenter(item.gx, item.gy);

  switch (item.kind) {
    case 'inscription': {
      item.completed = true;
      world.latestClueNote = item.clueText ?? item.hint;
      showToast(world, 'Cipher translated! Check Clue Note.');
      spawnParticles(world, pos.x, pos.y, 14, '#d4a259', 65, 0.55, 3);
      world.events.push({ type: 'solved' });
      return true;
    }

    case 'locked_door': {
      item.completed = true;
      if (item.targetTile) {
        world.grid[item.targetTile.gy][item.targetTile.gx] = '.';
        world.gridVersion++;
      }
      showToast(world, `${item.label} unlocked silently`);
      spawnParticles(world, pos.x, pos.y, 12, '#e08b4f', 70, 0.45, 2.5);
      world.events.push({ type: 'solved' });
      return true;
    }

    case 'hollow_wall': {
      item.completed = true;
      if (item.targetTile) {
        world.grid[item.targetTile.gy][item.targetTile.gx] = '.';
        world.gridVersion++;
      }
      world.hitstopTimer = 0.045;
      world.shakeTrauma = Math.min(1, world.shakeTrauma + 0.35);
      emitNoise(world, pos.x, pos.y, 145);
      showToast(world, `${item.label} braced & opened!`);
      spawnParticles(world, pos.x, pos.y, 20, '#b5845d', 95, 0.6, 4);
      world.events.push({ type: 'solved' });
      return true;
    }

    case 'security_box': {
      item.completed = true;
      if (item.targetIds) {
        for (const cam of world.cameras) {
          if (item.targetIds.includes(cam.id)) {
            cam.disabled = true;
          }
        }
      }
      showToast(world, 'Motion sensors looped safely!');
      spawnParticles(world, pos.x, pos.y, 14, '#57b894', 75, 0.5, 3);
      world.events.push({ type: 'solved' });
      return true;
    }

    case 'steam_valve': {
      item.completed = true;
      if (item.targetIds) {
        for (const key of item.targetIds) {
          const [gxStr, gyStr] = key.split(',');
          const gx = Number(gxStr);
          const gy = Number(gyStr);
          if (getTileAt(world.grid, gx, gy) === '~') {
            world.grid[gy][gx] = '.';
            world.gridVersion++;
          }
        }
      }
      showToast(world, 'Pressurized steam main shut off!');
      spawnParticles(world, pos.x, pos.y, 16, '#8fc9e8', 80, 0.55, 3.5);
      world.events.push({ type: 'solved' });
      return true;
    }

    case 'vent_latch': {
      item.completed = true;
      if (item.targetTile) {
        world.grid[item.targetTile.gy][item.targetTile.gx] = '.';
        world.gridVersion++;
        // Also mark matching locked_door interactable complete if any
        for (const other of world.interactables) {
          if (
            other.kind === 'locked_door' &&
            other.targetTile?.gx === item.targetTile.gx &&
            other.targetTile?.gy === item.targetTile.gy
          ) {
            other.completed = true;
          }
        }
      }
      world.rover.hasKey = true;
      showToast(world, 'Interior latch unbolted!');
      spawnParticles(world, pos.x, pos.y, 14, '#67a9d8', 75, 0.5, 3);
      world.events.push({ type: 'solved' });
      return true;
    }

    case 'rover_grate': {
      toggleRover(world);
      return true;
    }

    case 'artifact': {
      item.completed = true;
      world.artifact.discovered = true;
      world.artifact.carriedBy = world.activeStudent;
      showToast(
        world,
        `${world.artifact.name} crated! Haul carefully to Extraction Hatch.`
      );
      spawnParticles(world, pos.x, pos.y, 22, '#f5c469', 85, 0.65, 3.5);
      world.events.push({ type: 'solved' });
      return true;
    }

    case 'extraction': {
      if (world.artifact.carriedBy) {
        item.completed = true;
        world.artifact.extracted = true;
        triggerVictory(world);
        return true;
      }
      return false;
    }
  }
}

export function toggleRover(world: SimWorld): void {
  if (world.rover.active) {
    world.rover.active = false;
    showToast(world, 'Recalled control to Maya.');
    world.events.push({ type: 'rover', deploying: false });
    return;
  }

  if (world.rover.battery <= 2) {
    showToast(world, 'Mini-Rover battery depleted!');
    return;
  }

  world.activeStudent = 'tech';
  world.rover.active = true;
  world.rover.x = world.students.tech.x;
  world.rover.y = world.students.tech.y;
  world.rover.angle = world.students.tech.angle;
  world.students.tech.squashX = 1.14;
  world.students.tech.squashY = 0.86;
  showToast(world, 'Mini-Rover deployed — drive through floor grates!');
  spawnParticles(world, world.rover.x, world.rover.y, 12, '#67a9d8', 65, 0.45, 2.5);
  world.events.push({ type: 'rover', deploying: true });
}

export function performSpecialAbility(world: SimWorld): boolean {
  if (world.activeStudent === 'tech') {
    toggleRover(world);
    return true;
  }

  const actor = world.students[world.activeStudent];

  if (world.activeStudent === 'scout') {
    if (world.decoysLeft <= 0) {
      showToast(world, 'No decoy timers remaining!');
      return false;
    }
    world.decoysLeft -= 1;
    const tx = actor.x + Math.cos(actor.angle) * 42;
    const ty = actor.y + Math.sin(actor.angle) * 42;
    const { gx, gy } = worldToGrid(tx, ty);
    const dropPos = canActorPassTile('scout', getTileAt(world.grid, gx, gy))
      ? { x: tx, y: ty }
      : { x: actor.x, y: actor.y };

    world.decoys.push({
      id: world.nextDecoyId++,
      x: dropPos.x,
      y: dropPos.y,
      timer: 0.75,
      ringsLeft: 2,
      active: true,
    });
    showToast(world, `Wind-up timer placed (${world.decoysLeft} left)`);
    world.events.push({ type: 'tool' });
    return true;
  }

  if (world.activeStudent === 'history') {
    if (world.pressPassCharges <= 0) {
      showToast(world, 'Press Pass already used in this wing.');
      return false;
    }
    world.pressPassCharges -= 1;
    let calmed = 0;
    for (const g of world.guards) {
      const dist = Math.hypot(g.x - actor.x, g.y - actor.y);
      if (dist <= 260) {
        g.state = 'patrol';
        g.suspicion = 0;
        g.investigateTarget = null;
        g.pacifiedTimer = 6.0;
        calmed++;
      }
    }
    world.heat = Math.max(0, world.heat - 18);
    spawnParticles(world, actor.x, actor.y, 16, '#d4a259', 80, 0.55, 3);
    showToast(
      world,
      calmed > 0
        ? 'Press Pass bluff! Guards stand down & Heat lowered.'
        : 'Press Pass ready — Campus Heat eased.'
    );
    world.events.push({ type: 'press_pass' });
    return true;
  }

  if (world.activeStudent === 'engineer') {
    // Engineer special: quick-interact nearest lock/hollow wall or acoustic pulse reveal
    const nearby = findNearbyInteractable(world);
    if (nearby && canStudentInteract(world, nearby)) {
      return performInteract(world);
    }
    emitNoise(world, actor.x, actor.y, 90, 'rgba(224, 139, 79, 0.75)');
    showToast(world, 'Acoustic stud-finder pulse scanned nearby masonry.');
    spawnParticles(world, actor.x, actor.y, 10, '#e08b4f', 60, 0.4, 2.5);
    world.events.push({ type: 'tool' });
    return true;
  }

  return false;
}

export function triggerVictory(world: SimWorld): void {
  world.gameState = 'victory';
  const solvedCount = world.interactables.filter((i) => i.completed).length;
  const totalCount = world.interactables.length;
  world.endSummary = {
    outcome: 'victory',
    stageId: world.stageId,
    stageTitle: world.stageTitle,
    artifactName: world.artifact.name,
    clearTimeSeconds: Math.round(world.elapsedSeconds),
    artifactCondition: Math.round(world.artifact.condition),
    finalHeat: Math.round(world.heat),
    cluesSolved: solvedCount,
    totalClues: totalCount,
    baseGrant: world.artifact.baseValue,
  };
  world.events.push({ type: 'victory' });
}

export function triggerGameOver(world: SimWorld, reason: string): void {
  world.gameState = 'gameover';
  const solvedCount = world.interactables.filter((i) => i.completed).length;
  const totalCount = world.interactables.length;
  world.endSummary = {
    outcome: 'gameover',
    stageId: world.stageId,
    stageTitle: world.stageTitle,
    artifactName: world.artifact.name,
    clearTimeSeconds: Math.round(world.elapsedSeconds),
    artifactCondition: Math.round(world.artifact.condition),
    finalHeat: 100,
    cluesSolved: solvedCount,
    totalClues: totalCount,
    baseGrant: 0,
    reason,
  };
  world.events.push({ type: 'gameover' });
}

export function calculateGrantPayout(
  baseValue: number,
  condition: number,
  finalHeat: number,
  legacyId: LegacyOptionId
): number {
  const legacy = LEGACY_OPTIONS.find((l) => l.id === legacyId) ?? LEGACY_OPTIONS[0];
  const conditionFactor = Math.max(0.4, condition / 100);
  const stealthBonus = finalHeat < 25 ? 60 : finalHeat < 60 ? 25 : 0;
  return Math.round(baseValue * conditionFactor + legacy.grantBonus + stealthBonus);
}

export function createCompletedMissionRecord(
  summary: {
    stageId: number;
    stageTitle: string;
    artifactName: string;
    clearTimeSeconds: number;
    artifactCondition: number;
    finalHeat: number;
    baseGrant: number;
  },
  legacyId: LegacyOptionId,
  now: Date = new Date()
): CompletedMissionRecord {
  const legacy = LEGACY_OPTIONS.find((l) => l.id === legacyId) ?? LEGACY_OPTIONS[0];
  const grantEarned = calculateGrantPayout(
    summary.baseGrant,
    summary.artifactCondition,
    summary.finalHeat,
    legacy.id
  );
  const stealthNote =
    summary.finalHeat < 25
      ? 'undetected ghost run'
      : summary.finalHeat < 60
        ? 'low-profile recovery'
        : 'close curfew escape';
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const completedAt = `${monthNames[now.getMonth()]} ${now.getDate()} · ${hh}:${mm}`;

  return {
    id: `mission_${summary.stageId}_${now.getTime()}`,
    stageId: summary.stageId,
    stageTitle: summary.stageTitle,
    artifactName: summary.artifactName,
    clearTimeSeconds: summary.clearTimeSeconds,
    artifactCondition: summary.artifactCondition,
    finalHeat: summary.finalHeat,
    legacyId: legacy.id,
    legacyTitle: legacy.title,
    grantEarned,
    completedAt,
    outcomeSummary: `Recovered ${summary.artifactName} at ${summary.artifactCondition}% condition (${stealthNote}, ${summary.finalHeat}% heat) in ${summary.clearTimeSeconds}s. ${legacy.title} (+$${grantEarned} grant).`,
  };
}

export function stepSimulation(
  world: SimWorld,
  rawDt: number,
  input: InputState
): GameState {
  if (world.gameState !== 'playing') return world.gameState;

  const dt = Math.min(rawDt, 0.05);

  // Toast & camera shake decay always tick in real dt
  if (world.toastTimer > 0) {
    world.toastTimer = Math.max(0, world.toastTimer - dt);
    if (world.toastTimer === 0) world.toastText = null;
  }
  world.shakeTrauma = Math.max(0, world.shakeTrauma - dt * 1.9);
  if (world.bumpCooldown > 0) world.bumpCooldown = Math.max(0, world.bumpCooldown - dt);

  // Update particles & noise ripples in real dt
  for (const p of world.particles) {
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
  }

  for (let i = world.ripples.length - 1; i >= 0; i--) {
    const r = world.ripples[i];
    r.radius += (r.maxRadius * 1.8) * dt;
    r.alpha -= dt * 1.45;
    if (r.alpha <= 0 || r.radius >= r.maxRadius) {
      world.ripples.splice(i, 1);
    }
  }

  if (world.hitstopTimer > 0) {
    world.hitstopTimer = Math.max(0, world.hitstopTimer - dt);
    return world.gameState;
  }

  world.elapsedSeconds += dt;

  // Handle discrete switching / toggles
  if (input.switchSlotJustPressed !== null) {
    const nextId = STUDENT_ORDER[input.switchSlotJustPressed - 1];
    if (nextId && (nextId !== world.activeStudent || world.rover.active)) {
      world.rover.active = false;
      world.activeStudent = nextId;
      world.students[nextId].squashX = 1.15;
      world.students[nextId].squashY = 0.86;
      world.events.push({ type: 'switch' });
    }
  }

  if (input.followToggleJustPressed) {
    world.followMode = !world.followMode;
    showToast(world, world.followMode ? 'Squad Formation: Following' : 'Squad Formation: Holding Cover');
    world.events.push({ type: 'switch' });
  }

  if (input.interactJustPressed) {
    performInteract(world);
  }

  if (input.specialJustPressed) {
    performSpecialAbility(world);
  }

  // Movement vector
  let ix = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let iy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const mag = Math.hypot(ix, iy);
  if (mag > 0) {
    ix /= mag;
    iy /= mag;
  }

  // Two-person assist check (within 68px of carrier)
  let twoPersonAssist = false;
  if (world.artifact.carriedBy) {
    const carrier = world.students[world.artifact.carriedBy];
    for (const sid of STUDENT_ORDER) {
      if (sid === world.artifact.carriedBy) continue;
      const mate = world.students[sid];
      if (Math.hypot(mate.x - carrier.x, mate.y - carrier.y) <= 72) {
        twoPersonAssist = true;
        break;
      }
    }
  }

  // Active actor movement (Rover or Active Student)
  if (world.rover.active) {
    const roverSpeed = 165;
    if (mag > 0) {
      world.rover.angle = Math.atan2(iy, ix);
      const res = moveWithCollision(
        world,
        'rover',
        world.rover.x,
        world.rover.y,
        ix * roverSpeed * dt,
        iy * roverSpeed * dt,
        ROVER_RADIUS
      );
      world.rover.x = res.x;
      world.rover.y = res.y;
      world.rover.battery = Math.max(0, world.rover.battery - dt * 2.2);
      if (world.rover.battery <= 0) {
        world.rover.active = false;
        showToast(world, 'Mini-Rover battery exhausted!');
      }
    }
  } else {
    const active = world.students[world.activeStudent];
    const profile = STUDENT_PROFILES[world.activeStudent];
    const carrying = world.artifact.carriedBy === world.activeStudent;

    let speed = profile.speed;
    const isSprinting = input.sprint && mag > 0 && active.stamina > 4;
    if (carrying) {
      speed *= twoPersonAssist ? 0.88 : 0.68;
      if (isSprinting) speed *= 1.25;
    } else if (isSprinting) {
      speed *= 1.42;
    }

    if (isSprinting) {
      active.stamina = Math.max(0, active.stamina - dt * 28);
    } else {
      active.stamina = Math.min(100, active.stamina + dt * 20);
    }

    if (mag > 0) {
      active.angle = Math.atan2(iy, ix);
      const res = moveWithCollision(
        world,
        world.activeStudent,
        active.x,
        active.y,
        ix * speed * dt,
        iy * speed * dt,
        ACTOR_RADIUS
      );
      const movedDist = Math.hypot(res.x - active.x, res.y - active.y);
      active.x = res.x;
      active.y = res.y;
      active.walkCycle += movedDist * 0.14;
      world.events.push({ type: 'footstep', sprinting: isSprinting });

      if (isSprinting && Math.floor(active.walkCycle) % 5 === 0) {
        emitNoise(world, active.x, active.y, carrying ? 130 : 105);
        spawnParticles(world, active.x, active.y + 6, 2, 'rgba(205, 198, 180, 0.45)', 26, 0.3, 2);
      }

      // Artifact fragility check when carrying
      if (carrying) {
        const foamMult = world.upgrades.has('foam_crate') ? 0.5 : 1.0;
        const assistMult = twoPersonAssist ? 0.65 : 1.0;
        if (res.bumped && world.bumpCooldown <= 0) {
          world.bumpCooldown = 0.55;
          const dmg = 8 * world.artifact.fragilityMultiplier * foamMult * assistMult;
          world.artifact.condition = Math.max(15, world.artifact.condition - dmg);
          world.shakeTrauma = Math.min(1, world.shakeTrauma + 0.35);
          world.hitstopTimer = 0.035;
          active.squashX = 1.2;
          active.squashY = 0.82;
          spawnParticles(world, active.x, active.y, 8, '#f5c469', 60, 0.35, 2.5);
          showToast(world, 'Watch the crate! Wall bump jarred artifact.');
          world.events.push({ type: 'bump' });
        } else if (isSprinting) {
          world.artifact.condition = Math.max(
            15,
            world.artifact.condition - dt * 3.5 * world.artifact.fragilityMultiplier * foamMult * assistMult
          );
        }
      }
    }

    // Check steam hazard tile under active student
    const { gx, gy } = worldToGrid(active.x, active.y);
    if (getTileAt(world.grid, gx, gy) === '~') {
      if (world.activeStudent !== 'tech') {
        world.heat = Math.min(100, world.heat + dt * 9);
        if (carrying) {
          world.artifact.condition = Math.max(15, world.artifact.condition - dt * 6);
        }
      }
    }
  }

  // Update squadmates follow AI & squash recovery
  const leader = world.students[world.activeStudent];
  const slotOffsets: Record<number, { ox: number; oy: number }> = {
    0: { ox: -28, oy: 24 },
    1: { ox: 28, oy: 24 },
    2: { ox: 0, oy: 36 },
  };
  let followIdx = 0;
  for (const id of STUDENT_ORDER) {
    const s = world.students[id];
    s.squashX += (1 - s.squashX) * Math.min(1, dt * 12);
    s.squashY += (1 - s.squashY) * Math.min(1, dt * 12);
    s.flashTimer = Math.max(0, s.flashTimer - dt);

    if (id === world.activeStudent) continue;

    if (world.followMode && !world.rover.active) {
      const off = slotOffsets[followIdx] ?? { ox: 0, oy: 28 };
      followIdx++;
      const tx = leader.x + off.ox;
      const ty = leader.y + off.oy;
      const dx = tx - s.x;
      const dy = ty - s.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 22) {
        const fSpeed = STUDENT_PROFILES[id].speed * 0.98;
        const step = Math.min(dist, fSpeed * dt);
        const res = moveWithCollision(
          world,
          id,
          s.x,
          s.y,
          (dx / dist) * step,
          (dy / dist) * step,
          ACTOR_RADIUS
        );
        const moved = Math.hypot(res.x - s.x, res.y - s.y);
        s.x = res.x;
        s.y = res.y;
        if (moved > 0.2) {
          s.angle = Math.atan2(dy, dx);
          s.walkCycle += moved * 0.14;
        }
      }
    }
  }

  // Sync artifact position when carried
  if (world.artifact.carriedBy) {
    const carrier = world.students[world.artifact.carriedBy];
    world.artifact.x = carrier.x;
    world.artifact.y = carrier.y;
  }

  // Update Decoy Timers
  for (let i = world.decoys.length - 1; i >= 0; i--) {
    const d = world.decoys[i];
    d.timer -= dt;
    if (d.timer <= 0) {
      emitNoise(world, d.x, d.y, 240, 'rgba(87, 184, 148, 0.85)');
      spawnParticles(world, d.x, d.y, 10, '#57b894', 75, 0.45, 2.5);
      world.events.push({ type: 'decoy' });
      d.ringsLeft -= 1;
      if (d.ringsLeft <= 0) {
        world.decoys.splice(i, 1);
      } else {
        d.timer = 1.6;
      }
    }
  }

  // Update Security Cameras & check detection
  let anySpotted = false;
  for (const cam of world.cameras) {
    if (cam.disabled) continue;
    cam.phase += dt * cam.sweepSpeed;
    cam.currentAngle = cam.baseAngle + Math.sin(cam.phase) * (cam.sweepArc * 0.5);
    const camPos = tileCenter(cam.gx, cam.gy);

    for (const id of STUDENT_ORDER) {
      const s = world.students[id];
      if (
        isPointInVisionCone(
          world.grid,
          camPos.x,
          camPos.y,
          cam.currentAngle,
          cam.range,
          cam.fovHalfAngle,
          s.x,
          s.y
        )
      ) {
        anySpotted = true;
        s.flashTimer = 0.06;
        world.heat = Math.min(100, world.heat + dt * 28);
      }
    }
  }

  // Update Guards
  for (const g of world.guards) {
    if (g.pacifiedTimer > 0) {
      g.pacifiedTimer = Math.max(0, g.pacifiedTimer - dt);
    }

    // Check line-of-sight against students
    let seesStudent: StudentActor | null = null;
    if (g.pacifiedTimer <= 0) {
      for (const id of STUDENT_ORDER) {
        const s = world.students[id];
        if (
          isPointInVisionCone(
            world.grid,
            g.x,
            g.y,
            g.angle,
            g.visionRange,
            g.visionHalfAngle,
            s.x,
            s.y
          )
        ) {
          seesStudent = s;
          break;
        }
      }
    }

    if (seesStudent) {
      anySpotted = true;
      seesStudent.flashTimer = 0.06;
      const dist = Math.hypot(seesStudent.x - g.x, seesStudent.y - g.y);
      const closeness = Math.max(0.5, 1.4 - dist / g.visionRange);
      const prevAlert = g.state === 'alert';
      g.suspicion = Math.min(1, g.suspicion + dt * 1.45 * closeness);
      g.investigateTarget = { x: seesStudent.x, y: seesStudent.y };
      g.investigateTimer = 4.0;
      if (g.suspicion >= 0.72) {
        g.state = 'alert';
        if (!prevAlert) {
          world.events.push({ type: 'alert' });
          world.shakeTrauma = Math.min(1, world.shakeTrauma + 0.25);
        }
        world.heat = Math.min(100, world.heat + dt * 36 * closeness);
      } else {
        if (g.state === 'patrol') world.events.push({ type: 'curious' });
        g.state = 'investigate';
        world.heat = Math.min(100, world.heat + dt * 14 * closeness);
      }
    } else {
      g.suspicion = Math.max(0, g.suspicion - dt * 0.35);
      if (g.state === 'alert' && g.suspicion < 0.35) {
        g.state = 'investigate';
      }
    }

    // Guard movement
    let targetPos: { x: number; y: number } | null = null;
    let moveSpeed = g.speed;

    if ((g.state === 'investigate' || g.state === 'alert') && g.investigateTarget) {
      targetPos = g.investigateTarget;
      moveSpeed = g.state === 'alert' ? g.speed * 1.28 : g.speed * 1.05;
      g.investigateTimer -= dt;
      if (g.investigateTimer <= 0) {
        g.state = 'patrol';
        g.investigateTarget = null;
      }
    } else {
      const wp = g.waypoints[g.waypointIndex];
      targetPos = tileCenter(wp.gx, wp.gy);
    }

    if (targetPos) {
      const dx = targetPos.x - g.x;
      const dy = targetPos.y - g.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const desiredAngle = Math.atan2(dy, dx);
        const turnDelta = angleDiff(desiredAngle, g.angle);
        g.angle = normalizeAngle(g.angle + turnDelta * Math.min(1, dt * 8));

        const step = Math.min(dist, moveSpeed * dt);
        const res = moveWithCollision(
          world,
          'guard',
          g.x,
          g.y,
          (dx / dist) * step,
          (dy / dist) * step,
          ACTOR_RADIUS
        );
        const moved = Math.hypot(res.x - g.x, res.y - g.y);
        g.x = res.x;
        g.y = res.y;
        g.walkCycle += moved * 0.12;

        // If blocked while investigating, give up investigation smoothly
        if (res.bumped && g.state !== 'patrol') {
          g.investigateTimer -= dt * 1.5;
        }
      } else if (g.state === 'patrol') {
        g.waitTimer -= dt;
        if (g.waitTimer <= 0) {
          g.waypointIndex = (g.waypointIndex + 1) % g.waypoints.length;
          g.waitTimer = 0.55;
        }
      } else {
        // Looking around at investigate target
        g.angle = normalizeAngle(g.angle + dt * 1.8);
      }
    }
  }

  // Natural Heat cooldown when unseen
  if (!anySpotted && world.heat > 0) {
    world.heat = Math.max(0, world.heat - dt * 3.8);
  }

  // Smooth camera tracking active actor (or Rover)
  const focus = world.rover.active
    ? { x: world.rover.x, y: world.rover.y }
    : { x: world.students[world.activeStudent].x, y: world.students[world.activeStudent].y };
  world.cameraX += (focus.x - world.cameraX) * Math.min(1, dt * 8);
  world.cameraY += (focus.y - world.cameraY) * Math.min(1, dt * 8);

  // Check Curfew Detention (Game Over at 100% Heat)
  if (world.heat >= 100) {
    triggerGameOver(
      world,
      'Campus Security locked down the wing and placed The Archive Club on curfew probation.'
    );
  }
  return world.gameState;
}

export function buildHudSnapshot(world: SimWorld): HudSnapshot {
  const nearby = findNearbyInteractable(world);
  const solvedCount = world.interactables.filter((i) => i.completed).length;

  let objectiveText = 'Explore the tunnels and decipher clues.';
  if (world.artifact.carriedBy) {
    objectiveText = `Carry ${world.artifact.name} safely to the Extraction Hatch.`;
  } else {
    const hollow = world.interactables.find((i) => i.kind === 'hollow_wall' && !i.completed);
    const plaque = world.interactables.find((i) => i.kind === 'inscription' && !i.completed);
    if (plaque) {
      objectiveText = `Use Arthur [1] to decipher ${plaque.label}.`;
    } else if (hollow) {
      objectiveText = `Use Marcus [2] to breach ${hollow.label} and reach the relic.`;
    } else {
      objectiveText = `Collect ${world.artifact.name} inside the opened vault.`;
    }
  }

  let twoPersonAssist = false;
  if (world.artifact.carriedBy) {
    const carrier = world.students[world.artifact.carriedBy];
    for (const sid of STUDENT_ORDER) {
      if (sid === world.artifact.carriedBy) continue;
      if (Math.hypot(world.students[sid].x - carrier.x, world.students[sid].y - carrier.y) <= 72) {
        twoPersonAssist = true;
        break;
      }
    }
  }

  const heatInt = Math.round(world.heat);
  const heatStatus: HudSnapshot['heatStatus'] =
    heatInt >= 70 ? 'CURFEW ALERT' : heatInt >= 30 ? 'SUSPICIOUS' : 'CALM';

  return {
    stageId: world.stageId,
    stageTitle: world.stageTitle,
    activeStudent: world.activeStudent,
    followMode: world.followMode,
    heat: heatInt,
    heatStatus,
    elapsedSeconds: Math.round(world.elapsedSeconds),
    artifactCondition: Math.round(world.artifact.condition),
    artifactCarriedBy: world.artifact.carriedBy,
    artifactDiscovered: world.artifact.discovered,
    artifactName: world.artifact.name,
    twoPersonAssist,
    roverActive: world.rover.active,
    roverHasKey: world.rover.hasKey,
    decoysLeft: world.decoysLeft,
    pressPassCharges: world.pressPassCharges,
    batteryLevel: Math.round(world.rover.battery),
    cluesSolved: solvedCount,
    totalClues: world.interactables.length,
    objectiveText,
    nearbyPrompt: nearby
      ? {
          id: nearby.id,
          label: nearby.label,
          hint: nearby.hint,
          canInteract: canStudentInteract(world, nearby),
          requiredRole: nearby.requiredRole,
          progress: nearby.progress,
        }
      : null,
    latestClueNote: world.latestClueNote,
    toastText: world.toastText,
  };
}
