export type GameState = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export type StudentId = 'history' | 'engineer' | 'scout' | 'tech';

export interface StudentProfile {
  id: StudentId;
  slot: 1 | 2 | 3 | 4;
  name: string;
  major: string;
  roleTitle: string;
  toolName: string;
  toolDesc: string;
  specialName: string;
  specialDesc: string;
  accentColor: string;
  coatColor: string;
  hairColor: string;
  speed: number;
}

export type TileChar =
  | '#' // Solid brick wall
  | '.' // Walkable flagstone floor
  | 'S' // Extraction hatch & squad start
  | 'H' // Hollow bricked wall (Engineer opens)
  | 'D' // Padlocked door (Engineer picks or Rover/Switch unlocks)
  | 'V' // Maintenance vent (Scout passes)
  | 'G' // Floor grate (Mini-Rover passes)
  | '~'; // Steam hazard (Tech/Valve clears, bumps fragility & adds heat)

export type InteractableKind =
  | 'inscription' // History reads Latin clue / reveals vault
  | 'hollow_wall' // Engineer scans & braces open hollow masonry
  | 'locked_door' // Engineer picks padlock silently
  | 'vent_latch' // Scout or Rover flips switch to unlock door / disable camera
  | 'security_box' // Scout loops CCTV / motion sensors
  | 'steam_valve' // Engineer or Tech shuts off nearby steam leaks
  | 'rover_grate' // Tech deploys Mini-Rover to retrieve hidden key / flip latch
  | 'artifact' // Pedestal holding the historical relic
  | 'extraction'; // Extraction hatch to complete mission

export interface Interactable {
  id: string;
  kind: InteractableKind;
  gx: number; // grid x
  gy: number; // grid y
  label: string;
  hint: string;
  requiredRole?: StudentId | 'any';
  completed: boolean;
  progress: number; // 0..1 hold/work progress
  targetTile?: { gx: number; gy: number }; // wall/door/steam affected
  targetIds?: string[]; // linked cameras or steam hazards
  clueText?: string;
}

export type GuardArchetype = 'patrol' | 'janitor' | 'rival';
export type GuardAlertState = 'patrol' | 'investigate' | 'alert';

export interface Guard {
  id: string;
  name: string;
  archetype: GuardArchetype;
  x: number;
  y: number;
  angle: number;
  targetAngle: number;
  speed: number;
  visionRange: number;
  visionHalfAngle: number; // radians
  waypoints: Array<{ gx: number; gy: number }>;
  waypointIndex: number;
  waitTimer: number;
  state: GuardAlertState;
  suspicion: number; // 0..1
  investigateTarget: { x: number; y: number } | null;
  investigateTimer: number;
  pacifiedTimer: number; // from History Press Pass bluff
  walkCycle: number;
}

export interface SecurityCamera {
  id: string;
  gx: number;
  gy: number;
  baseAngle: number;
  sweepArc: number; // radians total swing
  sweepSpeed: number;
  range: number;
  fovHalfAngle: number;
  currentAngle: number;
  disabled: boolean;
  phase: number;
}

export interface StudentActor {
  id: StudentId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  walkCycle: number;
  squashX: number;
  squashY: number;
  flashTimer: number;
  stamina: number; // 0..100
  isHiding: boolean;
}

export interface RoverState {
  active: boolean;
  x: number;
  y: number;
  angle: number;
  hasKey: boolean;
  battery: number; // 0..100
}

export interface DecoyPing {
  id: number;
  x: number;
  y: number;
  timer: number; // counts down to ring
  ringsLeft: number;
  active: boolean;
}

export interface NoiseRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface ArtifactState {
  name: string;
  year: string;
  baseValue: number;
  fragilityMultiplier: number;
  discovered: boolean;
  carriedBy: StudentId | null;
  extracted: boolean;
  condition: number; // 0..100
  x: number;
  y: number;
}

export interface StageDefinition {
  id: number;
  title: string;
  subtitle: string;
  location: string;
  year: string;
  artifactName: string;
  artifactBaseValue: number;
  fragilityMultiplier: number;
  briefingClue: string;
  narrativeBriefing: string;
  objectiveSummary: string[];
  hazards: string[];
  reconPhoto: string;
  grid: string[];
  guards: Array<{
    id: string;
    name: string;
    archetype: GuardArchetype;
    waypoints: Array<{ gx: number; gy: number }>;
  }>;
  cameras: Array<{
    id: string;
    gx: number;
    gy: number;
    baseAngle: number;
    sweepArc: number;
    sweepSpeed: number;
    range: number;
  }>;
  interactables: Array<Omit<Interactable, 'completed' | 'progress'>>;
}

export type ShopUpgradeId = 'batteries' | 'foam_crate' | 'extra_decoys' | 'graphite_oil';

export interface ShopUpgrade {
  id: ShopUpgradeId;
  name: string;
  cost: number;
  description: string;
  effectLabel: string;
}

export type LegacyOptionId = 'museum' | 'town' | 'archive';

export interface LegacyOutcome {
  id: LegacyOptionId;
  title: string;
  summary: string;
  grantBonus: number;
  reputationTag: string;
}

export interface HudSnapshot {
  stageId: number;
  stageTitle: string;
  activeStudent: StudentId;
  followMode: boolean;
  heat: number; // 0..100 integer
  heatStatus: 'CALM' | 'SUSPICIOUS' | 'CURFEW ALERT';
  elapsedSeconds: number;
  artifactCondition: number;
  artifactCarriedBy: StudentId | null;
  artifactDiscovered: boolean;
  artifactName: string;
  twoPersonAssist: boolean;
  roverActive: boolean;
  roverHasKey: boolean;
  decoysLeft: number;
  pressPassCharges: number;
  batteryLevel: number;
  cluesSolved: number;
  totalClues: number;
  objectiveText: string;
  nearbyPrompt: {
    id: string;
    label: string;
    hint: string;
    canInteract: boolean;
    requiredRole?: StudentId | 'any';
    progress: number;
  } | null;
  latestClueNote: string | null;
  toastText: string | null;
}

export interface EndRunSummary {
  outcome: 'victory' | 'gameover';
  stageId: number;
  stageTitle: string;
  artifactName: string;
  clearTimeSeconds: number;
  artifactCondition: number;
  finalHeat: number;
  cluesSolved: number;
  totalClues: number;
  baseGrant: number;
  reason?: string;
}

export interface CompletedMissionRecord {
  id: string;
  stageId: number;
  stageTitle: string;
  artifactName: string;
  clearTimeSeconds: number;
  artifactCondition: number;
  finalHeat: number;
  legacyId: LegacyOptionId;
  legacyTitle: string;
  grantEarned: number;
  completedAt: string;
  outcomeSummary: string;
}
