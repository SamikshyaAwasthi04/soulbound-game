export type GameMode = 'BODY' | 'GHOST';

export type ScreenState = 'TITLE' | 'PLAYING' | 'LEVEL_COMPLETE' | 'VICTORY';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Platform extends Rect {
  kind: 'stone' | 'pillar' | 'ledge';
  mossy?: boolean;
}

/**
 * Spirit barrier: blocks the Physical Body, but the Ghost passes right through.
 */
export interface SpiritWall extends Rect {
  id: string;
  orientation: 'vertical' | 'horizontal';
  label?: string;
}

/**
 * Heavy stone/iron mechanism controlled by one or more ghost switches.
 * - 'gate': solid when closed, smoothly slides open (retracting upward or downward) when all linked switches are active.
 * - 'bridge': intangible/retracted when closed, materializes into a solid walkable platform when active.
 */
export interface Mechanism extends Rect {
  id: string;
  kind: 'gate' | 'bridge';
  openDir?: 'up' | 'down';
  requiredSwitches: string[];
  color: string;
  /** 0 = closed/retracted, 1 = open/extended */
  progress: number;
  wasOpen: boolean;
}

/**
 * Ghost-only floating rune switch. Activated when the Ghost touches it.
 */
export interface GhostSwitch {
  id: string;
  x: number;
  y: number;
  radius: number;
  activated: boolean;
  color: string;
  conduitPoints: Array<{ x: number; y: number }>;
  pulseTime: number;
  label?: string;
}

/**
 * Ground-level obsidian ember spikes. Hurts Body only; Ghost floats over safely.
 */
export interface Hazard extends Rect {
  direction: 'up' | 'down';
}

export interface HintSign {
  x: number;
  y: number;
  text: string;
  subtext?: string;
  mode?: 'BODY' | 'GHOST' | 'BOTH';
}

export interface AmbientProp {
  kind: 'arch' | 'chain' | 'lantern' | 'column' | 'banner' | 'runeStone';
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ExitPortal {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LevelDefinition {
  id: number;
  title: string;
  subtitle: string;
  worldWidth: number;
  worldHeight: number;
  spawn: { x: number; y: number };
  exit: ExitPortal;
  platforms: Platform[];
  spiritWalls: SpiritWall[];
  mechanisms: Omit<Mechanism, 'progress' | 'wasOpen'>[];
  switches: Omit<GhostSwitch, 'activated' | 'pulseTime'>[];
  hazards: Hazard[];
  hints: HintSign[];
  props: AmbientProp[];
}

export interface BodyEntity {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  onGround: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  runCycle: number;
  squashX: number;
  squashY: number;
  frozen: boolean;
}

export interface GhostTrailPoint {
  x: number;
  y: number;
  alpha: number;
  r: number;
}

export interface GhostEntity {
  x: number;
  y: number;
  radius: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  bobPhase: number;
  trail: GhostTrailPoint[];
  spawnTimer: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  glow?: boolean;
  gravity?: number;
}

export interface FloatingCallout {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface AmbientMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
  tint: 'moon' | 'spirit';
}

export interface GameSnapshot {
  screen: ScreenState;
  mode: GameMode;
  levelIndex: number;
  levelCount: number;
  levelTitle: string;
  levelSubtitle: string;
  switchesActivated: number;
  switchesTotal: number;
  inReunionRange: boolean;
  ghostDistance: number;
  muted: boolean;
  elapsedSeconds: number;
  levelTimes: number[];
  separationsUsed: number;
  deaths: number;
  statusBanner: string | null;
}
