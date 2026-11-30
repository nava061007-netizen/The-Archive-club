import {
  canStudentInteract,
  castVisionRay,
  findNearbyInteractable,
  SimWorld,
  tileCenter,
} from './engine';
import { MAP_COLS, MAP_ROWS, STUDENT_ORDER, STUDENT_PROFILES, TILE_SIZE } from './stages';
import { Guard, Interactable, StudentActor, StudentId } from './types';

let cachedMapCanvas: HTMLCanvasElement | null = null;
let cachedStageId = -1;
let cachedGridVersion = -1;
let cachedCarriedFlag = false;

function drawVisionPolygon(
  ctx: CanvasRenderingContext2D,
  world: SimWorld,
  ox: number,
  oy: number,
  dirAngle: number,
  range: number,
  halfFov: number,
  fillStyle: string | CanvasGradient,
  strokeStyle?: string
): void {
  const rays = 14;
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  for (let i = 0; i <= rays; i++) {
    const a = dirAngle - halfFov + (i / rays) * (halfFov * 2);
    const hit = castVisionRay(world.grid, ox, oy, a, range);
    ctx.lineTo(hit.x, hit.y);
  }
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function buildStaticTileCache(world: SimWorld): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (!cachedMapCanvas) {
    cachedMapCanvas = document.createElement('canvas');
    cachedMapCanvas.width = MAP_COLS * TILE_SIZE;
    cachedMapCanvas.height = MAP_ROWS * TILE_SIZE;
  }
  const cctx = cachedMapCanvas.getContext('2d');
  if (!cctx) return null;

  cctx.clearRect(0, 0, cachedMapCanvas.width, cachedMapCanvas.height);

  for (let gy = 0; gy < MAP_ROWS; gy++) {
    for (let gx = 0; gx < MAP_COLS; gx++) {
      const tile = world.grid[gy][gx];
      const px = gx * TILE_SIZE;
      const py = gy * TILE_SIZE;

      // Base flagstone floor
      const checker = (gx + gy) % 2 === 0;
      cctx.fillStyle = checker ? '#182029' : '#1b242e';
      cctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

      // Subtle flagstone grout lines
      cctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
      cctx.lineWidth = 1;
      cctx.strokeRect(px + 0.5, py + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);

      if (tile === '#') {
        cctx.fillStyle = '#33221c';
        cctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        cctx.fillStyle = '#4a3228';
        cctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 10);

        cctx.strokeStyle = '#261813';
        cctx.lineWidth = 1.5;
        cctx.beginPath();
        cctx.moveTo(px + 2, py + 14);
        cctx.lineTo(px + TILE_SIZE - 2, py + 14);
        cctx.moveTo(px + 2, py + 26);
        cctx.lineTo(px + TILE_SIZE - 2, py + 26);
        cctx.moveTo(px + 24, py + 2);
        cctx.lineTo(px + 24, py + 14);
        cctx.moveTo(px + 12, py + 14);
        cctx.lineTo(px + 12, py + 26);
        cctx.moveTo(px + 34, py + 14);
        cctx.lineTo(px + 34, py + 26);
        cctx.stroke();

        cctx.fillStyle = 'rgba(212, 162, 89, 0.08)';
        cctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, 3);
      } else if (tile === 'H') {
        cctx.fillStyle = '#473026';
        cctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        cctx.fillStyle = '#6c4b39';
        cctx.fillRect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 8);

        cctx.strokeStyle = '#d4a259';
        cctx.lineWidth = 1.5;
        cctx.beginPath();
        cctx.moveTo(px + 14, py + 8);
        cctx.lineTo(px + 24, py + 22);
        cctx.lineTo(px + 19, py + 34);
        cctx.moveTo(px + 24, py + 22);
        cctx.lineTo(px + 34, py + 28);
        cctx.stroke();
      } else if (tile === 'D') {
        cctx.fillStyle = '#242c35';
        cctx.fillRect(px + 4, py + 6, TILE_SIZE - 8, TILE_SIZE - 12);
        cctx.strokeStyle = '#637180';
        cctx.lineWidth = 2.5;
        for (let b = 10; b <= TILE_SIZE - 10; b += 9) {
          cctx.beginPath();
          cctx.moveTo(px + b, py + 6);
          cctx.lineTo(px + b, py + TILE_SIZE - 6);
          cctx.stroke();
        }
        cctx.fillStyle = '#d4a259';
        cctx.fillRect(px + 18, py + 19, 12, 11);
        cctx.strokeStyle = '#d4a259';
        cctx.lineWidth = 2;
        cctx.beginPath();
        cctx.arc(px + 24, py + 19, 4, Math.PI, 0);
        cctx.stroke();
      } else if (tile === 'V') {
        cctx.fillStyle = '#233138';
        cctx.fillRect(px + 4, py + 4, TILE_SIZE - 8, TILE_SIZE - 8);
        cctx.strokeStyle = '#57b894';
        cctx.lineWidth = 1.5;
        cctx.strokeRect(px + 5, py + 5, TILE_SIZE - 10, TILE_SIZE - 10);
        cctx.strokeStyle = '#7ba39b';
        cctx.lineWidth = 2;
        for (let s = 12; s <= 36; s += 8) {
          cctx.beginPath();
          cctx.moveTo(px + 10, py + s);
          cctx.lineTo(px + TILE_SIZE - 10, py + s);
          cctx.stroke();
        }
      } else if (tile === 'G') {
        cctx.fillStyle = '#1b2630';
        cctx.fillRect(px + 5, py + 5, TILE_SIZE - 10, TILE_SIZE - 10);
        cctx.strokeStyle = '#67a9d8';
        cctx.lineWidth = 1.5;
        cctx.strokeRect(px + 6, py + 6, TILE_SIZE - 12, TILE_SIZE - 12);
        cctx.strokeStyle = '#7ea2be';
        cctx.lineWidth = 2;
        for (let x = 12; x <= 36; x += 6) {
          cctx.beginPath();
          cctx.moveTo(px + x, py + 9);
          cctx.lineTo(px + x, py + TILE_SIZE - 9);
          cctx.stroke();
        }
      } else if (tile === '~') {
        cctx.fillStyle = '#151c24';
        cctx.fillRect(px + 6, py + 6, TILE_SIZE - 12, TILE_SIZE - 12);
      } else if (tile === 'S') {
        cctx.fillStyle = '#2d241b';
        cctx.fillRect(px + 4, py + 4, TILE_SIZE - 8, TILE_SIZE - 8);
        cctx.strokeStyle = world.artifact.carriedBy ? '#f5c469' : '#9c7848';
        cctx.lineWidth = world.artifact.carriedBy ? 2.5 : 1.5;
        cctx.strokeRect(px + 5, py + 5, TILE_SIZE - 10, TILE_SIZE - 10);
        cctx.strokeStyle = '#57422d';
        cctx.lineWidth = 2;
        cctx.beginPath();
        cctx.moveTo(px + 16, py + 6);
        cctx.lineTo(px + 16, py + TILE_SIZE - 6);
        cctx.moveTo(px + 32, py + 6);
        cctx.lineTo(px + 32, py + TILE_SIZE - 6);
        cctx.stroke();
        cctx.strokeStyle = '#d4a259';
        cctx.beginPath();
        cctx.arc(px + 24, py + 24, 5, 0, Math.PI * 2);
        cctx.stroke();
      }
    }
  }
  return cachedMapCanvas;
}

function drawTileMap(ctx: CanvasRenderingContext2D, world: SimWorld, time: number): void {
  const carriedFlag = Boolean(world.artifact.carriedBy);
  if (
    !cachedMapCanvas ||
    cachedStageId !== world.stageId ||
    cachedGridVersion !== world.gridVersion ||
    cachedCarriedFlag !== carriedFlag
  ) {
    buildStaticTileCache(world);
    cachedStageId = world.stageId;
    cachedGridVersion = world.gridVersion;
    cachedCarriedFlag = carriedFlag;
  }

  if (cachedMapCanvas) {
    ctx.drawImage(cachedMapCanvas, 0, 0);
  }

  // Animated steam wisps on active '~' tiles & pulsing extraction beacon when carrying
  for (let gy = 0; gy < MAP_ROWS; gy++) {
    for (let gx = 0; gx < MAP_COLS; gx++) {
      const tile = world.grid[gy][gx];
      if (tile === '~') {
        const px = gx * TILE_SIZE;
        const py = gy * TILE_SIZE;
        const pulse = 0.45 + 0.25 * Math.sin(time * 4 + gx + gy);
        ctx.fillStyle = `rgba(180, 215, 235, ${pulse})`;
        ctx.beginPath();
        ctx.arc(px + 24 + Math.sin(time * 3 + gx) * 5, py + 24, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px + 18, py + 18 + Math.cos(time * 2.5) * 4, 9, 0, Math.PI * 2);
        ctx.fill();
      } else if (tile === 'S' && carriedFlag) {
        const cx = gx * TILE_SIZE + TILE_SIZE / 2;
        const cy = gy * TILE_SIZE + TILE_SIZE / 2;
        const wave = (time * 0.9) % 1;
        ctx.strokeStyle = `rgba(245, 196, 105, ${(1 - wave) * 0.75})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 12 + wave * 20, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
}

function drawInteractable(
  ctx: CanvasRenderingContext2D,
  item: Interactable,
  isNearby: boolean,
  canInteract: boolean,
  time: number
): void {
  if (item.completed) return;
  const pos = tileCenter(item.gx, item.gy);
  const pulse = 0.65 + 0.35 * Math.sin(time * 4);

  if (item.kind === 'inscription') {
    ctx.fillStyle = '#8b6f47';
    ctx.fillRect(pos.x - 10, pos.y - 12, 20, 24);
    ctx.strokeStyle = '#d4a259';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pos.x - 10, pos.y - 12, 20, 24);
    ctx.fillStyle = `rgba(245, 196, 105, ${pulse})`;
    ctx.fillRect(pos.x - 6, pos.y - 5, 12, 2);
    ctx.fillRect(pos.x - 6, pos.y, 10, 2);
    ctx.fillRect(pos.x - 6, pos.y + 5, 8, 2);
  } else if (item.kind === 'security_box') {
    ctx.fillStyle = '#2a343f';
    ctx.fillRect(pos.x - 9, pos.y - 9, 18, 18);
    ctx.strokeStyle = '#57b894';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pos.x - 9, pos.y - 9, 18, 18);
    ctx.fillStyle = pulse > 0.7 ? '#ef4444' : '#57b894';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'steam_valve') {
    ctx.strokeStyle = '#c86446';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pos.x - 10, pos.y);
    ctx.lineTo(pos.x + 10, pos.y);
    ctx.moveTo(pos.x, pos.y - 10);
    ctx.lineTo(pos.x, pos.y + 10);
    ctx.stroke();
  } else if (item.kind === 'vent_latch') {
    ctx.fillStyle = '#67a9d8';
    ctx.fillRect(pos.x - 7, pos.y - 7, 14, 14);
    ctx.fillStyle = '#0e1318';
    ctx.fillRect(pos.x - 2, pos.y - 5, 4, 10);
  } else if (item.kind === 'artifact') {
    // Wooden crate pedestal + golden brass artifact glint
    ctx.fillStyle = '#523b26';
    ctx.fillRect(pos.x - 14, pos.y - 12, 28, 24);
    ctx.strokeStyle = '#b98b4e';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pos.x - 14, pos.y - 12, 28, 24);

    // Brass relic silhouette
    ctx.strokeStyle = '#f5c469';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(245, 196, 105, ${0.25 * pulse})`;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Highlight ring when player is close
  if (isNearby) {
    ctx.strokeStyle = canInteract ? '#f5c469' : '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 20 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawStudent(
  ctx: CanvasRenderingContext2D,
  student: StudentActor,
  isActive: boolean,
  isCarrying: boolean,
  time: number
): void {
  const profile = STUDENT_PROFILES[student.id];
  const isMoving = Math.abs(student.vx) + Math.abs(student.vy) > 6;
  const bob = Math.sin(student.walkCycle) * (student.id === 'scout' ? 2.2 : 1.8);
  const breath = 1 + Math.sin(time * 2.8 + profile.slot * 1.3) * 0.025;
  const sway = Math.sin(student.walkCycle) * (isMoving ? 1 : 0.35);

  ctx.save();
  ctx.translate(student.x, student.y + bob);

  // Active selection ring
  if (isActive) {
    ctx.strokeStyle = profile.accentColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 17 + Math.sin(time * 5) * 1.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Soft shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 8, 12, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(student.angle);
  ctx.scale(student.squashX * breath, student.squashY * (2 - breath));

  // Role-specific animated trailing cloak/gear beneath shoulders
  if (student.id === 'scout') {
    // Character 3 (Leo): agile swaying emerald hoodie tail + shoulder camera glint
    ctx.fillStyle = '#254a36';
    ctx.beginPath();
    ctx.moveTo(-7, -8);
    ctx.quadraticCurveTo(-15, sway * 3.5, -13, 0);
    ctx.quadraticCurveTo(-15, 6 + sway * 3.5, -7, 8);
    ctx.closePath();
    ctx.fill();
  } else if (student.id === 'engineer') {
    // Character 2 (Marcus): swinging copper tool wrench at belt + acoustic pulse arc
    ctx.save();
    ctx.translate(-3, 11);
    ctx.rotate(sway * 0.32 + Math.sin(time * 2.4) * 0.08);
    ctx.strokeStyle = '#e69553';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 7.5, 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Shoulders / Coat
  ctx.fillStyle = student.flashTimer > 0 ? '#ffffff' : profile.coatColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0e1318';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Role backpack / animated harness detail
  if (student.id === 'history') {
    // Character 1 (Arthur): oscillating brass magnifier strap + amber press badge
    const lensSwing = Math.sin(time * 3 + student.walkCycle * 0.5) * 1.4;
    ctx.strokeStyle = '#d4a259';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(4, 10 + lensSwing * 0.4, 3.2, 0, Math.PI * 2);
    ctx.stroke();
    if (isActive) {
      ctx.fillStyle = `rgba(245, 196, 105, ${0.22 + Math.sin(time * 4) * 0.1})`;
      ctx.beginPath();
      ctx.arc(8, 0, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (student.id === 'scout') {
    ctx.fillStyle = '#2d4739';
    ctx.fillRect(-11, -7, 5, 14);
    // Animated emerald snake-cam status LED on shoulder pack
    const ledAlpha = 0.45 + Math.sin(time * 6.5) * 0.45;
    ctx.fillStyle = `rgba(98, 196, 140, ${ledAlpha})`;
    ctx.beginPath();
    ctx.arc(-8.5, -4, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (student.id === 'engineer') {
    ctx.strokeStyle = '#d48244';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -10);
    ctx.lineTo(4, 10);
    ctx.moveTo(-6, 10);
    ctx.lineTo(4, -10);
    ctx.stroke();
    // Pulsing copper chest stud-finder indicator + front masonry scan ring when active
    ctx.fillStyle = `rgba(245, 179, 120, ${0.6 + Math.sin(time * 5) * 0.35})`;
    ctx.beginPath();
    ctx.arc(-1, 0, 2, 0, Math.PI * 2);
    ctx.fill();
    if (isActive) {
      const scanPhase = (time * 1.4) % 1;
      ctx.strokeStyle = `rgba(230, 149, 83, ${0.48 * (1 - scanPhase)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(10, 0, 5 + scanPhase * 9, -0.75, 0.75);
      ctx.stroke();
    }
  } else if (student.id === 'tech') {
    ctx.fillStyle = '#385d63';
    ctx.fillRect(-10, -8, 6, 16);
    // Character 4 (Maya): articulated telemetry antenna + pulsing radio wave arcs
    const antennaPulse = (time * 1.8) % 1;
    ctx.strokeStyle = '#89ddf2';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-9, -6);
    ctx.lineTo(-14, -9 + sway * 1.1);
    ctx.stroke();
    ctx.fillStyle = '#89ddf2';
    ctx.beginPath();
    ctx.arc(-14, -9 + sway * 1.1, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(110, 196, 219, ${(isActive ? 0.65 : 0.32) * (1 - antennaPulse)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-14, -9 + sway * 1.1, 3 + antennaPulse * 7, Math.PI * 0.6, Math.PI * 1.4);
    ctx.stroke();
  }

  // Head
  ctx.fillStyle = '#e0b899';
  ctx.beginPath();
  ctx.arc(2, 0, 7.5, 0, Math.PI * 2);
  ctx.fill();

  // Hair / Beanie
  ctx.fillStyle = profile.hairColor;
  ctx.beginPath();
  ctx.arc(0, 0, 7.5, Math.PI * 0.45, Math.PI * 1.55);
  ctx.fill();

  // Headlamp unit on forehead
  ctx.fillStyle = '#f8e6b4';
  ctx.fillRect(7, -3, 3.5, 6);

  // Carrying wooden padded crate ahead of student
  if (isCarrying) {
    ctx.fillStyle = '#7b5835';
    ctx.fillRect(10, -10, 13, 20);
    ctx.strokeStyle = '#f5c469';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(10, -10, 13, 20);
  }

  ctx.restore();
}

function drawGuard(ctx: CanvasRenderingContext2D, guard: Guard): void {
  const bob = Math.sin(guard.walkCycle) * 1.5;
  ctx.save();
  ctx.translate(guard.x, guard.y + bob);

  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 8, 12, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(guard.angle);

  // Uniform color by archetype
  const coat =
    guard.archetype === 'patrol'
      ? '#21354e'
      : guard.archetype === 'janitor'
        ? '#45543e'
        : '#5e232d'; // rival Gilded Quill crimson blazer
  const cap =
    guard.archetype === 'patrol'
      ? '#162436'
      : guard.archetype === 'janitor'
        ? '#313b2c'
        : '#d4a259';

  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(0, 0, 10.5, 13.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0c1015';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Head & Cap
  ctx.fillStyle = '#ddb394';
  ctx.beginPath();
  ctx.arc(2, 0, 7.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = cap;
  ctx.beginPath();
  ctx.arc(1, 0, 7.8, Math.PI * 0.35, Math.PI * 1.65);
  ctx.fill();
  // Cap visor
  ctx.fillRect(6, -5, 4, 10);

  // Flashlight in hand
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(7, 6, 8, 3.5);

  ctx.restore();

  // Suspicion buildup telegraph ring
  if (guard.suspicion > 0.04 && guard.pacifiedTimer <= 0) {
    ctx.strokeStyle = guard.state === 'alert' ? '#ef4444' : '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(
      guard.x,
      guard.y,
      19,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * Math.min(1, guard.suspicion)
    );
    ctx.stroke();
  }

  // State indicator (? / ! / Bluff icon)
  if (guard.pacifiedTimer > 0) {
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d4a259';
    ctx.fillText('PRESS OK', guard.x, guard.y - 22);
  } else if (guard.state === 'alert') {
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ef4444';
    ctx.fillText('!', guard.x, guard.y - 22);
  } else if (guard.state === 'investigate') {
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('?', guard.x, guard.y - 22);
  }
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  world: SimWorld,
  viewWidth: number,
  viewHeight: number,
  time: number
): void {
  ctx.save();
  ctx.fillStyle = '#0b1015';
  ctx.fillRect(0, 0, viewWidth, viewHeight);

  // Camera shake from trauma^2
  const shakeMag = world.shakeTrauma * world.shakeTrauma * 9;
  const shakeX = shakeMag > 0.1 ? (Math.random() * 2 - 1) * shakeMag : 0;
  const shakeY = shakeMag > 0.1 ? (Math.random() * 2 - 1) * shakeMag : 0;

  const worldW = MAP_COLS * TILE_SIZE;
  const worldH = MAP_ROWS * TILE_SIZE;

  // Responsive camera scale so world tracks smoothly around active squad
  const zoom = viewWidth < 700 ? 1.0 : Math.min(1.28, Math.max(1.12, viewWidth / 1150));
  const halfW = viewWidth / (2 * zoom);
  const halfH = viewHeight / (2 * zoom);

  let camX = world.cameraX;
  let camY = world.cameraY;
  if (worldW <= halfW * 2) {
    camX = worldW / 2;
  } else {
    camX = Math.max(halfW - 24, Math.min(worldW - halfW + 24, camX));
  }
  if (worldH <= halfH * 2) {
    camY = worldH / 2;
  } else {
    camY = Math.max(halfH - 24, Math.min(worldH - halfH + 24, camY));
  }

  ctx.translate(viewWidth / 2 + shakeX, viewHeight / 2 + shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-camX, -camY);

  // 1. Tilemap
  drawTileMap(ctx, world, time);

  // 2. Headlamp cones for active student & Rover
  if (world.rover.active) {
    drawVisionPolygon(
      ctx,
      world,
      world.rover.x,
      world.rover.y,
      world.rover.angle,
      180,
      0.42,
      'rgba(103, 169, 216, 0.22)'
    );
  } else {
    const active = world.students[world.activeStudent];
    drawVisionPolygon(
      ctx,
      world,
      active.x,
      active.y,
      active.angle,
      230,
      0.52,
      'rgba(255, 220, 150, 0.19)'
    );
  }

  // 3. Guard Vision Cones (Wall-occluded)
  for (const g of world.guards) {
    if (g.pacifiedTimer > 0) continue;
    const fill =
      g.state === 'alert'
        ? 'rgba(239, 68, 68, 0.28)'
        : g.state === 'investigate'
          ? 'rgba(245, 158, 11, 0.24)'
          : g.archetype === 'rival'
            ? 'rgba(217, 70, 100, 0.18)'
            : 'rgba(255, 232, 165, 0.15)';
    const stroke =
      g.state === 'alert'
        ? 'rgba(239, 68, 68, 0.55)'
        : g.state === 'investigate'
          ? 'rgba(245, 158, 11, 0.45)'
          : 'rgba(255, 232, 165, 0.18)';

    drawVisionPolygon(ctx, world, g.x, g.y, g.angle, g.visionRange, g.visionHalfAngle, fill, stroke);
  }

  // 4. Security Cameras
  for (const cam of world.cameras) {
    const camPos = tileCenter(cam.gx, cam.gy);
    if (!cam.disabled) {
      drawVisionPolygon(
        ctx,
        world,
        camPos.x,
        camPos.y,
        cam.currentAngle,
        cam.range,
        cam.fovHalfAngle,
        'rgba(239, 68, 68, 0.16)',
        'rgba(239, 68, 68, 0.4)'
      );
    }
    ctx.fillStyle = cam.disabled ? '#475569' : '#ef4444';
    ctx.beginPath();
    ctx.arc(camPos.x, camPos.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Interactables
  const nearby = findNearbyInteractable(world);
  for (const item of world.interactables) {
    const isNear = nearby?.id === item.id;
    drawInteractable(ctx, item, isNear, isNear && canStudentInteract(world, item), time);
  }

  // 6. Decoys & Noise Ripples
  for (const d of world.decoys) {
    ctx.fillStyle = '#57b894';
    ctx.beginPath();
    ctx.arc(d.x, d.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ebe5d8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  for (const r of world.ripples) {
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = Math.max(0, r.alpha);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // 7. Guards
  for (const g of world.guards) {
    drawGuard(ctx, g);
  }

  // 8. Students (draw active last so they stay crisp above followers)
  const orderedIds = [
    ...STUDENT_ORDER.filter((id) => id !== world.activeStudent),
    world.activeStudent,
  ];
  for (const id of orderedIds) {
    const isActive = !world.rover.active && world.activeStudent === id;
    const isCarrying = world.artifact.carriedBy === id;
    drawStudent(ctx, world.students[id], isActive, isCarrying, time);
  }

  // Non-overlapping [1]-[4] slot tags (prioritize active student, skip crowded neighbors)
  const placedTags: Array<{ x: number; y: number }> = [];
  ctx.font = '600 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  for (const id of [world.activeStudent, ...STUDENT_ORDER.filter((s) => s !== world.activeStudent)]) {
    const st = world.students[id];
    const tx = st.x;
    const ty = st.y - 20;
    const collides = placedTags.some((p) => Math.hypot(p.x - tx, p.y - ty) < 38);
    if (collides) continue;
    placedTags.push({ x: tx, y: ty });
    const profile = STUDENT_PROFILES[id];
    const isActive = !world.rover.active && world.activeStudent === id;
    ctx.fillStyle = isActive ? profile.accentColor : 'rgba(235, 229, 216, 0.65)';
    ctx.fillText(`[${profile.slot}]`, tx, ty);
  }

  // 9. Mini-Rover (if deployed)
  if (world.rover.active || world.rover.hasKey) {
    ctx.save();
    ctx.translate(world.rover.x, world.rover.y);
    ctx.rotate(world.rover.angle);
    ctx.fillStyle = '#314252';
    ctx.fillRect(-8, -7, 16, 14);
    // Tank treads with animated scroll notches
    ctx.fillStyle = '#151b22';
    ctx.fillRect(-9, -9, 18, 3);
    ctx.fillRect(-9, 6, 18, 3);
    if (world.rover.active) {
      const treadOffset = Math.floor((time * 18) % 6);
      ctx.fillStyle = '#4f667a';
      for (let tx = -7 + treadOffset; tx <= 6; tx += 6) {
        ctx.fillRect(tx, -9, 2, 3);
        ctx.fillRect(tx, 6, 2, 3);
      }
    }
    // Camera eye + pulsing beacon LED
    ctx.fillStyle = '#67a9d8';
    ctx.fillRect(5, -3, 4, 6);
    ctx.fillStyle = Math.sin(time * 8) > 0 ? '#93c5fd' : '#2563eb';
    ctx.beginPath();
    ctx.arc(-2, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 10. Atmospheric Underground Dust Motes + Pooled Particles
  ctx.fillStyle = 'rgba(240, 224, 188, 0.22)';
  for (let i = 0; i < 24; i++) {
    const mx = ((i * 173 + time * (7 + (i % 5))) % worldW);
    const my = ((i * 109 + Math.sin(time * 0.8 + i) * 14) % worldH);
    if (mx < camX - halfW - 10 || mx > camX + halfW + 10 || my < camY - halfH - 10 || my > camY + halfH + 10) {
      continue;
    }
    ctx.beginPath();
    ctx.arc(mx, my, i % 3 === 0 ? 1.5 : 1, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const p of world.particles) {
    if (!p.active) continue;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 11. World-space [E] prompt over nearby interactable
  if (nearby) {
    const pos = tileCenter(nearby.gx, nearby.gy);
    const canUse = canStudentInteract(world, nearby);
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    const text = canUse ? '[E] USE' : `NEEDS ${nearby.requiredRole?.toUpperCase()}`;
    const w = ctx.measureText(text).width + 14;
    ctx.fillStyle = 'rgba(14, 19, 24, 0.88)';
    ctx.fillRect(pos.x - w / 2, pos.y - 36, w, 18);
    ctx.strokeStyle = canUse ? '#f5c469' : '#64748b';
    ctx.lineWidth = 1;
    ctx.strokeRect(pos.x - w / 2, pos.y - 36, w, 18);
    ctx.fillStyle = canUse ? '#f5c469' : '#cbd5e1';
    ctx.fillText(text, pos.x, pos.y - 23);
  }

  ctx.restore();
}
