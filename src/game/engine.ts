import { sound } from './audio';
import {
  BODY_ACCEL_AIR,
  BODY_ACCEL_GROUND,
  BODY_FRICTION_AIR,
  BODY_FRICTION_GROUND,
  BODY_GRAVITY,
  BODY_HEIGHT,
  BODY_JUMP_VELOCITY,
  BODY_MAX_FALL,
  BODY_MAX_SPEED,
  BODY_WIDTH,
  COYOTE_TIME,
  GHOST_ACCEL,
  GHOST_DRAG,
  GHOST_MAX_SPEED,
  GHOST_RADIUS,
  JUMP_BUFFER_TIME,
  MECHANISM_SPEED,
  PALETTE,
  REUNION_RADIUS,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from './constants';
import { LEVELS } from './levels';
import { renderGame } from './renderer';
import {
  AmbientMote,
  BodyEntity,
  FloatingCallout,
  GameMode,
  GameSnapshot,
  GhostEntity,
  GhostSwitch,
  LevelDefinition,
  Mechanism,
  Particle,
  Rect,
  ScreenState,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function approach(current: number, target: number, maxDelta: number): number {
  if (current < target) return Math.min(target, current + maxDelta);
  if (current > target) return Math.max(target, current - maxDelta);
  return target;
}

function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function circleRectResolve(
  cx: number,
  cy: number,
  radius: number,
  r: Rect
): { x: number; y: number; hit: boolean } {
  const closestX = clamp(cx, r.x, r.x + r.w);
  const closestY = clamp(cy, r.y, r.y + r.h);
  const dx = cx - closestX;
  const dy = cy - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= radius * radius) {
    return { x: cx, y: cy, hit: false };
  }

  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    const push = radius - dist;
    return {
      x: cx + (dx / dist) * push,
      y: cy + (dy / dist) * push,
      hit: true,
    };
  }

  // Center is inside the rectangle — push out along shallowest axis
  const left = cx - r.x;
  const right = r.x + r.w - cx;
  const top = cy - r.y;
  const bottom = r.y + r.h - cy;
  const minPen = Math.min(left, right, top, bottom);
  if (minPen === left) return { x: r.x - radius, y: cy, hit: true };
  if (minPen === right) return { x: r.x + r.w + radius, y: cy, hit: true };
  if (minPen === top) return { x: cx, y: r.y - radius, hit: true };
  return { x: cx, y: r.y + r.h + radius, hit: true };
}

export class SoulboundEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onSnapshot: (snap: GameSnapshot) => void;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private worldTime = 0;
  private snapshotTimer = 0;

  private screen: ScreenState = 'TITLE';
  private mode: GameMode = 'BODY';
  private levelIndex = 0;
  private level!: LevelDefinition;
  private mechanisms: Mechanism[] = [];
  private switches: GhostSwitch[] = [];

  private body!: BodyEntity;
  private ghost: GhostEntity | null = null;

  private particles: Particle[] = [];
  private callouts: FloatingCallout[] = [];
  private motes: AmbientMote[] = [];

  private camX = 0;
  private shakeTimer = 0;
  private shakeMagnitude = 0;
  private respawnFade = 0;
  private transitionTimer = 0;
  private reunionPulse = 0;
  private exitHintCooldown = 0;
  private deniedPulse = 0;

  private levelElapsed = 0;
  private levelTimes: number[] = [];
  private separationsUsed = 0;
  private deaths = 0;
  private statusBanner: string | null = null;
  private statusBannerTimer = 0;

  // Input state
  private keysHeld = new Set<string>();
  private zJustPressed = false;
  private spaceJustPressed = false;

  constructor(canvas: HTMLCanvasElement, onSnapshot: (snap: GameSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.onSnapshot = onSnapshot;

    this.loadLevel(0, false);
    this.bindEvents();
    this.emitSnapshot();
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const loop = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(rawDt, 0.05);

      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
  }

  public startGame(levelIdx = 0): void {
    sound.unlock();
    this.levelTimes = [];
    this.separationsUsed = 0;
    this.deaths = 0;
    this.loadLevel(clamp(levelIdx, 0, LEVELS.length - 1), true);
    this.screen = 'PLAYING';
    this.emitSnapshot();
  }

  public selectLevel(levelIdx: number): void {
    sound.unlock();
    this.loadLevel(clamp(levelIdx, 0, LEVELS.length - 1), true);
    this.screen = 'PLAYING';
    this.emitSnapshot();
  }

  public restartLevel(): void {
    sound.unlock();
    if (this.screen === 'TITLE') return;
    this.loadLevel(this.levelIndex, true);
    this.screen = 'PLAYING';
    this.setBanner('Chamber reset', 1.4);
    this.emitSnapshot();
  }

  public nextLevel(): void {
    sound.unlock();
    if (this.levelIndex + 1 < LEVELS.length) {
      this.loadLevel(this.levelIndex + 1, true);
      this.screen = 'PLAYING';
      this.emitSnapshot();
    } else {
      this.startGame(0);
    }
  }

  public returnToTitle(): void {
    this.screen = 'TITLE';
    this.loadLevel(0, false);
    this.emitSnapshot();
  }

  public toggleMute(): boolean {
    const muted = sound.toggleMute();
    this.emitSnapshot();
    return muted;
  }

  public getLevelCount(): number {
    return LEVELS.length;
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  private handleBlur = (): void => {
    this.keysHeld.clear();
    this.zJustPressed = false;
    this.spaceJustPressed = false;
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const preventCodes = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'];
    if (preventCodes.includes(e.code)) {
      e.preventDefault();
    }

    if (e.repeat) return;

    this.keysHeld.add(e.code);

    if (this.screen === 'TITLE' && (e.code === 'Enter' || e.code === 'Space')) {
      this.startGame(this.levelIndex);
      return;
    }

    if (this.screen === 'LEVEL_COMPLETE' && (e.code === 'Enter' || e.code === 'Space')) {
      this.nextLevel();
      return;
    }

    if (this.screen !== 'PLAYING') return;

    sound.unlock();

    if (e.code === 'KeyZ') {
      this.zJustPressed = true;
    } else if (e.code === 'Space') {
      this.spaceJustPressed = true;
    } else if (e.code === 'KeyR') {
      this.restartLevel();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
  };

  private loadLevel(index: number, resetTimer: boolean): void {
    this.levelIndex = index;
    const def = LEVELS[index];
    this.level = def;

    this.mechanisms = def.mechanisms.map((m) => ({
      ...m,
      progress: 0,
      wasOpen: false,
    }));

    this.switches = def.switches.map((s) => ({
      ...s,
      conduitPoints: s.conduitPoints.map((p) => ({ ...p })),
      activated: false,
      pulseTime: 0,
    }));

    this.body = {
      x: def.spawn.x,
      y: def.spawn.y,
      w: BODY_WIDTH,
      h: BODY_HEIGHT,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      runCycle: 0,
      squashX: 1,
      squashY: 1,
      frozen: false,
    };

    this.ghost = null;
    this.mode = 'BODY';
    this.particles = [];
    this.callouts = [];
    this.camX = 0;
    this.shakeTimer = 0;
    this.respawnFade = 0.25;
    this.transitionTimer = 0;
    this.reunionPulse = 0;
    this.deniedPulse = 0;
    this.exitHintCooldown = 0;
    this.zJustPressed = false;
    this.spaceJustPressed = false;

    if (resetTimer) {
      this.levelElapsed = 0;
    }

    this.initAmbientMotes();
  }

  private initAmbientMotes(): void {
    this.motes = [];
    const count = Math.floor(this.level.worldWidth / 42);
    for (let i = 0; i < count; i++) {
      this.motes.push({
        x: Math.random() * this.level.worldWidth,
        y: Math.random() * (this.level.worldHeight - 80),
        r: 1.1 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 14,
        vy: -6 - Math.random() * 14,
        alpha: 0.14 + Math.random() * 0.34,
        phase: Math.random() * Math.PI * 2,
        tint: Math.random() > 0.6 ? 'spirit' : 'moon',
      });
    }
  }

  private setBanner(text: string, duration = 1.8): void {
    this.statusBanner = text;
    this.statusBannerTimer = duration;
  }

  private spawnBurst(
    x: number,
    y: number,
    count: number,
    color: string,
    speedMin: number,
    speedMax: number,
    size = 3.5,
    glow = true,
    gravity = 0
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      const maxLife = 0.35 + Math.random() * 0.5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        size: size * (0.6 + Math.random() * 0.8),
        life: maxLife,
        maxLife,
        color,
        glow,
        gravity,
      });
    }
  }

  private addCallout(x: number, y: number, text: string, color: string): void {
    this.callouts.push({ x, y, text, color, life: 1.25, maxLife: 1.25 });
  }

  private getBodyCenter(): { x: number; y: number } {
    return { x: this.body.x + this.body.w / 2, y: this.body.y + this.body.h / 2 };
  }

  private getMechanismRect(m: Mechanism): Rect | null {
    if (m.kind === 'gate') {
      const openOffset = m.progress * m.h;
      const remaining = m.h - openOffset;
      if (remaining < 4) return null;
      if (m.openDir === 'down') {
        return { x: m.x, y: m.y + openOffset, w: m.w, h: remaining };
      }
      return { x: m.x, y: m.y, w: m.w, h: remaining };
    }
    // Bridge: solid when substantially materialized
    if (m.progress >= 0.45) {
      return { x: m.x, y: m.y, w: m.w, h: m.h };
    }
    return null;
  }

  private getBodyColliders(): Rect[] {
    const list: Rect[] = [];
    for (const p of this.level.platforms) list.push(p);
    for (const sw of this.level.spiritWalls) list.push(sw);
    for (const m of this.mechanisms) {
      const r = this.getMechanismRect(m);
      if (r) list.push(r);
    }
    return list;
  }

  private getGhostColliders(): Rect[] {
    const list: Rect[] = [];
    for (const p of this.level.platforms) list.push(p);
    for (const m of this.mechanisms) {
      if (m.kind === 'gate') {
        const r = this.getMechanismRect(m);
        if (r) list.push(r);
      }
    }
    return list;
  }

  private getGhostDistanceToBody(): number {
    if (!this.ghost) return 0;
    const bc = this.getBodyCenter();
    return Math.hypot(this.ghost.x - bc.x, this.ghost.y - bc.y);
  }

  private update(dt: number): void {
    this.worldTime += dt;
    this.updateAmbientMotes(dt);
    this.updateParticles(dt);
    this.updateCallouts(dt);

    if (this.respawnFade > 0) this.respawnFade = Math.max(0, this.respawnFade - dt * 1.8);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.transitionTimer > 0) this.transitionTimer = Math.max(0, this.transitionTimer - dt);
    if (this.reunionPulse > 0) this.reunionPulse = Math.max(0, this.reunionPulse - dt * 2.2);
    if (this.deniedPulse > 0) this.deniedPulse = Math.max(0, this.deniedPulse - dt * 3.0);
    if (this.exitHintCooldown > 0) this.exitHintCooldown = Math.max(0, this.exitHintCooldown - dt);
    if (this.statusBannerTimer > 0) {
      this.statusBannerTimer -= dt;
      if (this.statusBannerTimer <= 0) {
        this.statusBanner = null;
      }
    }

    if (this.screen === 'TITLE') {
      // Gentle living showcase pan on start screen
      const maxCam = Math.max(0, this.level.worldWidth - VIEW_WIDTH);
      this.camX = (Math.sin(this.worldTime * 0.14 - Math.PI / 2) * 0.5 + 0.5) * maxCam * 0.65;
      this.zJustPressed = false;
      this.spaceJustPressed = false;
      return;
    }

    if (this.screen !== 'PLAYING') {
      this.zJustPressed = false;
      this.spaceJustPressed = false;
      return;
    }

    this.levelElapsed += dt;

    // Handle mode switching edge (Z key)
    if (this.zJustPressed) {
      this.zJustPressed = false;
      if (this.mode === 'BODY') {
        this.separateSoul();
      } else {
        this.attemptReunite();
      }
    }

    // Separate physics update strictly by active mode
    if (this.mode === 'BODY') {
      this.updateBody(dt);
    } else {
      this.updateGhost(dt);
    }

    // Update switch pulses and mechanisms
    this.updateSwitchesAndMechanisms(dt);

    // Smooth camera tracking active entity
    this.updateCamera(dt);

    // Clear single-frame triggers
    this.spaceJustPressed = false;

    // Emit HUD snapshot periodically
    this.snapshotTimer += dt;
    if (this.snapshotTimer >= 0.08) {
      this.snapshotTimer = 0;
      this.emitSnapshot();
    }
  }

  private separateSoul(): void {
    const bc = this.getBodyCenter();
    // Freeze body completely at exact current position
    this.body.vx = 0;
    this.body.vy = 0;
    this.body.coyoteTimer = 0;
    this.body.jumpBufferTimer = 0;
    this.body.frozen = true;
    this.body.squashX = 1;
    this.body.squashY = 1;

    this.ghost = {
      x: bc.x,
      y: bc.y - 6,
      radius: GHOST_RADIUS,
      vx: 0,
      vy: -55,
      facing: this.body.facing,
      bobPhase: 0,
      trail: [],
      spawnTimer: 0.35,
    };

    this.mode = 'GHOST';
    this.separationsUsed += 1;
    this.transitionTimer = 0.38;
    sound.playSeparate();
    this.spawnBurst(bc.x, bc.y, 20, PALETTE.spiritCyan, 35, 165, 3.6, true);
    this.spawnBurst(bc.x, bc.y, 12, PALETTE.spiritViolet, 20, 110, 4.5, true);
    this.emitSnapshot();
  }

  private attemptReunite(): void {
    if (!this.ghost) return;
    const dist = this.getGhostDistanceToBody();
    if (dist > REUNION_RADIUS) {
      // Outside reunion range: do NOTHING to mode or body
      this.deniedPulse = 1;
      sound.playDenied();
      this.addCallout(
        this.ghost.x,
        this.ghost.y - 28,
        'Return closer to body',
        '#c4b5fd'
      );
      return;
    }

    const bc = this.getBodyCenter();
    // Visual burst from ghost position & body center
    this.spawnBurst(this.ghost.x, this.ghost.y, 16, PALETTE.spiritCyan, 40, 150, 3.2, true);
    this.spawnBurst(bc.x, bc.y, 18, PALETTE.portalGold, 30, 130, 3.5, true);

    this.ghost = null;
    this.body.frozen = false;
    this.body.vx = 0;
    this.body.vy = 0;
    this.body.coyoteTimer = 0;
    this.body.jumpBufferTimer = 0;
    this.mode = 'BODY';
    this.transitionTimer = 0.35;
    this.reunionPulse = 1;
    sound.playReunite();
    this.emitSnapshot();
  }

  private updateBody(dt: number): void {
    const b = this.body;
    const moveLeft = this.keysHeld.has('ArrowLeft');
    const moveRight = this.keysHeld.has('ArrowRight');
    const inputX = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);

    // Note: Up/Down arrows intentionally do nothing in BODY mode.
    if (inputX !== 0) {
      b.facing = inputX > 0 ? 1 : -1;
      const accel = b.onGround ? BODY_ACCEL_GROUND : BODY_ACCEL_AIR;
      b.vx = approach(b.vx, inputX * BODY_MAX_SPEED, accel * dt);
    } else {
      const friction = b.onGround ? BODY_FRICTION_GROUND : BODY_FRICTION_AIR;
      b.vx = approach(b.vx, 0, friction * dt);
    }

    // Coyote time & jump buffering (Spacebar only)
    if (b.onGround) {
      b.coyoteTimer = COYOTE_TIME;
    } else {
      b.coyoteTimer = Math.max(0, b.coyoteTimer - dt);
    }

    if (this.spaceJustPressed) {
      b.jumpBufferTimer = JUMP_BUFFER_TIME;
    } else {
      b.jumpBufferTimer = Math.max(0, b.jumpBufferTimer - dt);
    }

    if (b.jumpBufferTimer > 0 && b.coyoteTimer > 0) {
      b.vy = BODY_JUMP_VELOCITY;
      b.onGround = false;
      b.coyoteTimer = 0;
      b.jumpBufferTimer = 0;
      b.squashX = 0.78;
      b.squashY = 1.24;
      sound.playJump();
      this.spawnBurst(b.x + b.w / 2, b.y + b.h, 7, '#a8b5cf', 25, 85, 2.5, false, 180);
    }

    // Variable jump height feel if player releases Space early
    if (!this.keysHeld.has('Space') && b.vy < -220) {
      b.vy += BODY_GRAVITY * 0.65 * dt;
    }

    // Gravity
    b.vy = Math.min(BODY_MAX_FALL, b.vy + BODY_GRAVITY * dt);

    const colliders = this.getBodyColliders();

    // Horizontal resolution
    b.x += b.vx * dt;
    for (const c of colliders) {
      if (rectsOverlap(b, c)) {
        if (b.vx > 0) {
          b.x = c.x - b.w;
        } else if (b.vx < 0) {
          b.x = c.x + c.w;
        }
        b.vx = 0;
      }
    }

    // World horizontal clamp
    b.x = clamp(b.x, 0, this.level.worldWidth - b.w);

    // Vertical resolution
    const wasOnGround = b.onGround;
    const prevVy = b.vy;
    b.y += b.vy * dt;
    b.onGround = false;

    for (const c of colliders) {
      if (rectsOverlap(b, c)) {
        if (b.vy > 0) {
          b.y = c.y - b.h;
          b.vy = 0;
          b.onGround = true;
        } else if (b.vy < 0) {
          b.y = c.y + c.h;
          b.vy = 0;
        }
      }
    }

    // Landing squash & audio feedback
    if (!wasOnGround && b.onGround && prevVy > 130) {
      const impact = clamp(prevVy / 650, 0.25, 1);
      b.squashX = 1 + impact * 0.24;
      b.squashY = 1 - impact * 0.22;
      sound.playLand(impact);
      this.spawnBurst(b.x + b.w / 2, b.y + b.h, 5, '#94a3b8', 20, 70, 2.4, false, 160);
    }

    // Relax squash & stretch smoothly
    b.squashX = approach(b.squashX, 1, dt * 3.8);
    b.squashY = approach(b.squashY, 1, dt * 3.8);

    // Run cycle animation
    if (b.onGround && Math.abs(b.vx) > 20) {
      b.runCycle += dt * (Math.abs(b.vx) / 26);
    } else {
      b.runCycle = approach(b.runCycle, Math.round(b.runCycle / Math.PI) * Math.PI, dt * 8);
    }

    // Hazard collision (body only)
    for (const h of this.level.hazards) {
      // Slight forgiving inset so grazing air near spike tips feels fair
      const inset: Rect = { x: h.x + 5, y: h.y + 6, w: Math.max(2, h.w - 10), h: Math.max(2, h.h - 6) };
      if (rectsOverlap(b, inset)) {
        this.onBodyDeath();
        return;
      }
    }

    // Safety fall pit check
    if (b.y > this.level.worldHeight + 40) {
      this.onBodyDeath();
      return;
    }

    // Check victory exit portal (BODY mode only!)
    const ex = this.level.exit;
    const portalCore: Rect = { x: ex.x + 12, y: ex.y + 16, w: ex.w - 24, h: ex.h - 16 };
    if (rectsOverlap(b, portalCore)) {
      this.completeLevel();
    }
  }

  private onBodyDeath(): void {
    this.deaths += 1;
    sound.playDeath();
    const bc = this.getBodyCenter();
    this.spawnBurst(bc.x, bc.y, 24, PALETTE.hazardCrimson, 50, 210, 4, true, 320);
    this.triggerShake(0.28, 7);
    // Reset entire level cleanly to avoid soft-lock states
    const prevDeaths = this.deaths;
    this.loadLevel(this.levelIndex, false);
    this.deaths = prevDeaths;
    this.respawnFade = 0.7;
    this.setBanner('Claimed by embers — reset', 1.6);
    this.emitSnapshot();
  }

  private updateGhost(dt: number): void {
    const g = this.ghost;
    if (!g) return;

    // Note: Spacebar intentionally does nothing in GHOST mode.
    const moveLeft = this.keysHeld.has('ArrowLeft');
    const moveRight = this.keysHeld.has('ArrowRight');
    const moveUp = this.keysHeld.has('ArrowUp');
    const moveDown = this.keysHeld.has('ArrowDown');

    let ix = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
    let iy = (moveDown ? 1 : 0) - (moveUp ? 1 : 0);
    if (ix !== 0 && iy !== 0) {
      const inv = 1 / Math.SQRT2;
      ix *= inv;
      iy *= inv;
    }

    if (ix !== 0) {
      g.facing = ix > 0 ? 1 : -1;
      g.vx = approach(g.vx, ix * GHOST_MAX_SPEED, GHOST_ACCEL * dt);
    } else {
      g.vx = approach(g.vx, 0, GHOST_DRAG * dt);
    }

    if (iy !== 0) {
      g.vy = approach(g.vy, iy * GHOST_MAX_SPEED, GHOST_ACCEL * dt);
    } else {
      g.vy = approach(g.vy, 0, GHOST_DRAG * dt);
    }

    if (g.spawnTimer > 0) g.spawnTimer = Math.max(0, g.spawnTimer - dt);
    g.bobPhase += dt * 4.5;

    // Integrate & resolve against solid stone + closed gates (passes through spiritWalls!)
    const colliders = this.getGhostColliders();
    g.x += g.vx * dt;
    g.y += g.vy * dt;

    for (let pass = 0; pass < 2; pass++) {
      for (const c of colliders) {
        const res = circleRectResolve(g.x, g.y, g.radius, c);
        if (res.hit) {
          g.x = res.x;
          g.y = res.y;
        }
      }
    }

    // Clamp strictly inside world bounds
    g.x = clamp(g.x, g.radius + 2, this.level.worldWidth - g.radius - 2);
    g.y = clamp(g.y, g.radius + 2, this.level.worldHeight - g.radius - 2);

    // Update ghost wisp trail
    g.trail.unshift({ x: g.x, y: g.y, alpha: 0.65, r: g.radius * 0.85 });
    for (let i = g.trail.length - 1; i >= 0; i--) {
      g.trail[i].alpha -= dt * 2.4;
      g.trail[i].r *= 1 - dt * 1.4;
      if (g.trail[i].alpha <= 0.02 || i > 14) {
        g.trail.splice(i, 1);
      }
    }

    // Activate ghost switches on touch
    for (const sw of this.switches) {
      if (sw.activated) continue;
      const dist = Math.hypot(g.x - sw.x, g.y - sw.y);
      if (dist <= g.radius + sw.radius + 6) {
        sw.activated = true;
        sw.pulseTime = 0;
        sound.playSwitch();
        this.spawnBurst(sw.x, sw.y, 26, sw.color, 55, 220, 4, true);
        this.spawnBurst(sw.x, sw.y, 14, '#e0f2fe', 35, 140, 2.8, true);
        this.triggerShake(0.16, 3.5);
        this.addCallout(sw.x, sw.y - 32, sw.label ? `${sw.label} activated` : 'Seal activated', '#bae6fd');
        this.emitSnapshot();
      }
    }

    // Gentle reminder if ghost touches exit portal while separated
    const ex = this.level.exit;
    if (
      this.exitHintCooldown <= 0 &&
      g.x > ex.x - 10 &&
      g.x < ex.x + ex.w + 10 &&
      g.y > ex.y - 10 &&
      g.y < ex.y + ex.h + 10
    ) {
      this.exitHintCooldown = 2.6;
      this.addCallout(ex.x + ex.w / 2, ex.y - 18, 'Reunite with body to exit', PALETTE.portalGold);
    }
  }

  private updateSwitchesAndMechanisms(dt: number): void {
    for (const sw of this.switches) {
      if (sw.activated) {
        sw.pulseTime += dt;
      }
    }

    for (const m of this.mechanisms) {
      const allActive = m.requiredSwitches.every(
        (id) => this.switches.find((s) => s.id === id)?.activated
      );
      if (allActive && !m.wasOpen) {
        m.wasOpen = true;
        sound.playGateOpen();
        this.triggerShake(0.32, 4.5);
        const mx = m.x + m.w / 2;
        const my = m.y + m.h / 2;
        this.spawnBurst(mx, my, 20, m.color, 40, 150, 3.6, true);
        this.setBanner(m.kind === 'gate' ? 'Stone gate unlocked' : 'Spirit bridge materialized', 2.2);
      }

      const target = allActive ? 1 : 0;
      if (m.progress !== target) {
        m.progress = approach(m.progress, target, MECHANISM_SPEED * dt);
        if (m.kind === 'gate' && Math.random() < 0.45) {
          this.particles.push({
            x: m.x + Math.random() * m.w,
            y: m.y + (m.openDir === 'down' ? m.h - 4 : m.h * m.progress),
            vx: (Math.random() - 0.5) * 40,
            vy: -10 - Math.random() * 25,
            size: 2.5 + Math.random() * 2.5,
            life: 0.45,
            maxLife: 0.45,
            color: '#94a3b8',
            glow: false,
            gravity: 60,
          });
        }
      }
    }
  }

  private completeLevel(): void {
    sound.playLevelComplete();
    const bc = this.getBodyCenter();
    this.spawnBurst(bc.x, bc.y, 38, PALETTE.portalGold, 60, 250, 4.4, true);
    this.spawnBurst(bc.x, bc.y, 20, PALETTE.spiritCyan, 40, 180, 3.5, true);

    this.levelTimes[this.levelIndex] = this.levelElapsed;

    if (this.levelIndex + 1 >= LEVELS.length) {
      this.screen = 'VICTORY';
    } else {
      this.screen = 'LEVEL_COMPLETE';
    }
    this.emitSnapshot();
  }

  private triggerShake(duration: number, magnitude: number): void {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
  }

  private updateCamera(dt: number): void {
    const focusX =
      this.mode === 'GHOST' && this.ghost
        ? this.ghost.x + this.ghost.facing * 55
        : this.body.x + this.body.w / 2 + this.body.facing * 65;

    const maxCam = Math.max(0, this.level.worldWidth - VIEW_WIDTH);
    const targetCam = clamp(focusX - VIEW_WIDTH / 2, 0, maxCam);
    this.camX += (targetCam - this.camX) * Math.min(1, dt * 6.5);
  }

  private updateAmbientMotes(dt: number): void {
    for (const m of this.motes) {
      m.x += m.vx * dt + Math.sin(this.worldTime * 0.8 + m.phase) * 6 * dt;
      m.y += m.vy * dt;
      if (m.y < -10) {
        m.y = this.level.worldHeight - 20;
        m.x = Math.random() * this.level.worldWidth;
      }
      if (m.x < 0) m.x += this.level.worldWidth;
      if (m.x > this.level.worldWidth) m.x -= this.level.worldWidth;
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.gravity) p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - dt * 1.4;
      p.vy *= 1 - dt * 0.9;
    }
  }

  private updateCallouts(dt: number): void {
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life -= dt;
      c.y -= dt * 22;
      if (c.life <= 0) {
        this.callouts.splice(i, 1);
      }
    }
  }

  private render(): void {
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      const s = this.shakeMagnitude * Math.min(1, this.shakeTimer * 4);
      shakeX = (Math.random() - 0.5) * 2 * s;
      shakeY = (Math.random() - 0.5) * 2 * s;
    }

    const ghostDist = this.getGhostDistanceToBody();
    const inReunionRange = this.mode === 'GHOST' && ghostDist <= REUNION_RADIUS;

    renderGame(this.ctx, {
      level: this.level,
      mechanisms: this.mechanisms,
      switches: this.switches,
      body: this.body,
      ghost: this.ghost,
      mode: this.mode,
      particles: this.particles,
      callouts: this.callouts,
      motes: this.motes,
      camX: this.camX,
      shakeX,
      shakeY,
      time: this.worldTime,
      viewWidth: VIEW_WIDTH,
      viewHeight: VIEW_HEIGHT,
      inReunionRange,
      ghostDistance: ghostDist,
      reunionPulse: this.reunionPulse,
      deniedPulse: this.deniedPulse,
      transitionTimer: this.transitionTimer,
      respawnFade: this.respawnFade,
      isTitle: this.screen === 'TITLE',
    });
  }

  private emitSnapshot(): void {
    const ghostDist = this.getGhostDistanceToBody();
    this.onSnapshot({
      screen: this.screen,
      mode: this.mode,
      levelIndex: this.levelIndex,
      levelCount: LEVELS.length,
      levelTitle: this.level.title,
      levelSubtitle: this.level.subtitle,
      switchesActivated: this.switches.filter((s) => s.activated).length,
      switchesTotal: this.switches.length,
      inReunionRange: this.mode === 'GHOST' && ghostDist <= REUNION_RADIUS,
      ghostDistance: Math.round(ghostDist),
      muted: sound.isMuted(),
      elapsedSeconds: this.levelElapsed,
      levelTimes: [...this.levelTimes],
      separationsUsed: this.separationsUsed,
      deaths: this.deaths,
      statusBanner: this.statusBanner,
    });
  }
}
