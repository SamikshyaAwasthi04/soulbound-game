import { PALETTE, REUNION_RADIUS } from './constants';
import {
  AmbientMote,
  BodyEntity,
  FloatingCallout,
  GameMode,
  GhostEntity,
  GhostSwitch,
  LevelDefinition,
  Mechanism,
  Particle,
  Platform,
  SpiritWall,
} from './types';

export interface RenderState {
  level: LevelDefinition;
  mechanisms: Mechanism[];
  switches: GhostSwitch[];
  body: BodyEntity;
  ghost: GhostEntity | null;
  mode: GameMode;
  particles: Particle[];
  callouts: FloatingCallout[];
  motes: AmbientMote[];
  camX: number;
  shakeX: number;
  shakeY: number;
  time: number;
  viewWidth: number;
  viewHeight: number;
  inReunionRange: boolean;
  ghostDistance: number;
  reunionPulse: number;
  deniedPulse: number;
  transitionTimer: number;
  respawnFade: number;
  isTitle: boolean;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawBackground(ctx: CanvasRenderingContext2D, s: RenderState): void {
  const { viewWidth: W, viewHeight: H, camX, time, mode } = s;

  // Deep atmospheric twilight gradient
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  if (mode === 'GHOST') {
    sky.addColorStop(0, '#090d1f');
    sky.addColorStop(0.5, '#111633');
    sky.addColorStop(1, '#1a1f42');
  } else {
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyBottom);
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Subtle moonlight halo behind ruins
  const moonX = W * 0.72 - camX * 0.04;
  const moonY = 148;
  const moonGlow = ctx.createRadialGradient(moonX, moonY, 16, moonX, moonY, 240);
  moonGlow.addColorStop(0, mode === 'GHOST' ? 'rgba(139, 92, 246, 0.24)' : 'rgba(148, 179, 224, 0.19)');
  moonGlow.addColorStop(0.4, 'rgba(99, 132, 195, 0.07)');
  moonGlow.addColorStop(1, 'rgba(10, 14, 26, 0)');
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 240, 0, Math.PI * 2);
  ctx.fill();

  // Crescent/pale moon disc
  ctx.fillStyle = mode === 'GHOST' ? 'rgba(216, 228, 255, 0.8)' : 'rgba(226, 232, 245, 0.72)';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = mode === 'GHOST' ? '#0c1129' : '#0b101d';
  ctx.beginPath();
  ctx.arc(moonX - 11, moonY - 7, 30, 0, Math.PI * 2);
  ctx.fill();

  // Distant drifting haze beams
  ctx.save();
  ctx.globalAlpha = mode === 'GHOST' ? 0.07 : 0.045;
  ctx.fillStyle = mode === 'GHOST' ? '#a78bfa' : '#cbd5e1';
  for (let i = 0; i < 4; i++) {
    const bx = ((i * 420 + 140 - camX * 0.12) % (W + 460)) - 120;
    const sway = Math.sin(time * 0.35 + i * 1.7) * 14;
    ctx.beginPath();
    ctx.moveTo(bx + sway, 0);
    ctx.lineTo(bx + 90 + sway, 0);
    ctx.lineTo(bx - 120, H);
    ctx.lineTo(bx - 220, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Parallax Layer 1: Far gothic spires & arches
  const p1 = camX * 0.16;
  ctx.fillStyle = mode === 'GHOST' ? '#0f1328' : '#0e1320';
  for (let x = -100; x < W + 280; x += 220) {
    const sx = x - (p1 % 220);
    const towerH = 190 + ((Math.round((x + p1 - (p1 % 220)) / 220) * 53) & 127);
    ctx.fillRect(sx, H - towerH - 80, 62, towerH + 80);
    // Pointed spire silhouette
    ctx.beginPath();
    ctx.moveTo(sx - 6, H - towerH - 80);
    ctx.lineTo(sx + 31, H - towerH - 138);
    ctx.lineTo(sx + 68, H - towerH - 80);
    ctx.closePath();
    ctx.fill();
    // Distant lancet window
    ctx.fillStyle = mode === 'GHOST' ? 'rgba(139, 92, 246, 0.08)' : 'rgba(226, 232, 240, 0.04)';
    drawRoundedRect(ctx, sx + 22, H - towerH - 40, 18, 42, 9);
    ctx.fill();
    ctx.fillStyle = mode === 'GHOST' ? '#0f1328' : '#0e1320';
  }

  // Parallax Layer 2: Mid-ground broken colonnade
  const p2 = camX * 0.34;
  ctx.fillStyle = mode === 'GHOST' ? '#131830' : '#141a2a';
  for (let i = 0; i < 16; i++) {
    const cx = i * 190 - (p2 % 190) - 60;
    const colH = 260 + ((i * 71) % 95);
    ctx.fillRect(cx, H - colH, 34, colH);
    ctx.fillRect(cx - 8, H - colH, 50, 14);
    // Connecting arch lintel
    if (i % 2 === 0) {
      ctx.fillRect(cx, H - colH - 16, 190, 16);
    }
  }
}

function drawAmbientProps(ctx: CanvasRenderingContext2D, level: LevelDefinition, time: number, mode: GameMode): void {
  for (const p of level.props) {
    if (p.kind === 'arch') {
      ctx.save();
      ctx.fillStyle = '#121826';
      ctx.strokeStyle = '#263147';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + p.h);
      ctx.lineTo(p.x, p.y + p.w / 2);
      ctx.arc(p.x + p.w / 2, p.y + p.w / 2, p.w / 2, Math.PI, 0, false);
      ctx.lineTo(p.x + p.w, p.y + p.h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0c101b';
      ctx.beginPath();
      ctx.moveTo(p.x + 12, p.y + p.h);
      ctx.lineTo(p.x + 12, p.y + p.w / 2 + 4);
      ctx.arc(p.x + p.w / 2, p.y + p.w / 2 + 4, p.w / 2 - 12, Math.PI, 0, false);
      ctx.lineTo(p.x + p.w - 12, p.y + p.h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (p.kind === 'column') {
      ctx.fillStyle = 'rgba(20, 26, 40, 0.72)';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = 'rgba(58, 72, 102, 0.28)';
      ctx.fillRect(p.x + 4, p.y, 4, p.h);
      ctx.fillRect(p.x - 5, p.y, p.w + 10, 10);
    } else if (p.kind === 'chain') {
      ctx.strokeStyle = 'rgba(71, 85, 117, 0.55)';
      ctx.lineWidth = 2.5;
      const sway = Math.sin(time * 0.9 + p.x * 0.02) * 3;
      for (let y = p.y; y < p.y + p.h; y += 14) {
        const t = y / Math.max(1, p.h);
        ctx.beginPath();
        ctx.ellipse(p.x + sway * t, y + 6, 3.5, 6, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (p.kind === 'banner') {
      const sway = Math.sin(time * 1.4 + p.x * 0.01) * 5;
      ctx.save();
      ctx.fillStyle = mode === 'GHOST' ? '#2c2359' : '#252e45';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.w, p.y);
      ctx.lineTo(p.x + p.w + sway * 0.5, p.y + p.h);
      ctx.lineTo(p.x + p.w / 2 + sway * 0.7, p.y + p.h - 24);
      ctx.lineTo(p.x + sway * 0.5, p.y + p.h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(139, 92, 246, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Mounting rod
      ctx.fillStyle = '#475575';
      ctx.fillRect(p.x - 6, p.y - 3, p.w + 12, 6);
      ctx.restore();
    } else if (p.kind === 'lantern') {
      const px = p.x + p.w / 2;
      const flameY = p.y + 14;
      const pulse = 0.85 + Math.sin(time * 4.2 + p.x) * 0.15;
      // Post
      ctx.fillStyle = '#2d374e';
      ctx.fillRect(px - 2.5, p.y + 16, 5, p.h - 16);
      ctx.fillRect(px - 7, p.y + p.h - 5, 14, 5);
      // Warm or spectral lantern glow
      const glow = ctx.createRadialGradient(px, flameY, 2, px, flameY, 46 * pulse);
      if (mode === 'GHOST') {
        glow.addColorStop(0, 'rgba(103, 232, 249, 0.42)');
        glow.addColorStop(0.5, 'rgba(139, 92, 246, 0.12)');
        glow.addColorStop(1, 'rgba(139, 92, 246, 0)');
      } else {
        glow.addColorStop(0, 'rgba(245, 166, 66, 0.42)');
        glow.addColorStop(0.5, 'rgba(245, 158, 11, 0.12)');
        glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      }
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, flameY, 46 * pulse, 0, Math.PI * 2);
      ctx.fill();
      // Cage
      ctx.fillStyle = mode === 'GHOST' ? '#a5f3fc' : '#fde68a';
      ctx.beginPath();
      ctx.arc(px, flameY, 4.5 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px - 5.5, p.y + 8, 11, 13);
    }
  }
}

function drawPlatform(ctx: CanvasRenderingContext2D, p: Platform): void {
  // Base carved stone body
  const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + Math.min(p.h, 120));
  grad.addColorStop(0, '#2a3348');
  grad.addColorStop(0.25, PALETTE.stoneBase);
  grad.addColorStop(1, PALETTE.stoneDark);
  ctx.fillStyle = grad;
  ctx.fillRect(p.x, p.y, p.w, p.h);

  // Subtle carved masonry block lines
  ctx.strokeStyle = 'rgba(10, 14, 24, 0.42)';
  ctx.lineWidth = 1.25;
  const rowH = 28;
  for (let ry = p.y + rowH; ry < p.y + p.h; ry += rowH) {
    ctx.beginPath();
    ctx.moveTo(p.x, ry);
    ctx.lineTo(p.x + p.w, ry);
    ctx.stroke();
  }
  const blockW = 48;
  for (let ry = p.y, rowIdx = 0; ry < p.y + p.h; ry += rowH, rowIdx++) {
    const offset = rowIdx % 2 === 0 ? 0 : blockW / 2;
    for (let rx = p.x + offset + blockW; rx < p.x + p.w; rx += blockW) {
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx, Math.min(ry + rowH, p.y + p.h));
      ctx.stroke();
    }
  }

  // Moonlit bevel rim on top
  ctx.fillStyle = PALETTE.stoneHighlight;
  ctx.fillRect(p.x, p.y, p.w, 3);
  ctx.fillStyle = PALETTE.stoneTop;
  ctx.fillRect(p.x, p.y + 3, p.w, 5);

  // Subtle moss tufts for organic stone silhouette
  if (p.mossy && p.w > 60) {
    ctx.fillStyle = PALETTE.moss;
    for (let mx = p.x + 18; mx < p.x + p.w - 22; mx += 72) {
      ctx.beginPath();
      ctx.moveTo(mx, p.y);
      ctx.lineTo(mx + 26, p.y);
      ctx.lineTo(mx + 22, p.y + 9);
      ctx.lineTo(mx + 14, p.y + 6);
      ctx.lineTo(mx + 8, p.y + 12);
      ctx.lineTo(mx + 2, p.y + 7);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Clean outer hairline edge
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1;
  ctx.strokeRect(p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1);
}

function drawSpiritWall(ctx: CanvasRenderingContext2D, sw: SpiritWall, time: number, mode: GameMode): void {
  const isGhost = mode === 'GHOST';
  const pulse = 0.72 + Math.sin(time * 3.8 + sw.x * 0.03) * 0.28;

  ctx.save();
  // Translucent spectral field
  const grad =
    sw.orientation === 'vertical'
      ? ctx.createLinearGradient(sw.x, sw.y, sw.x + sw.w, sw.y)
      : ctx.createLinearGradient(sw.x, sw.y, sw.x, sw.y + sw.h);

  const edgeAlpha = isGhost ? 0.14 : 0.32;
  const coreAlpha = isGhost ? 0.38 : 0.68;
  grad.addColorStop(0, `rgba(96, 165, 250, ${edgeAlpha})`);
  grad.addColorStop(0.5, `rgba(139, 92, 246, ${coreAlpha * pulse})`);
  grad.addColorStop(1, `rgba(96, 165, 250, ${edgeAlpha})`);
  ctx.fillStyle = grad;
  ctx.fillRect(sw.x, sw.y, sw.w, sw.h);

  // Dashed rune bars signaling "Ghost Passable / Body Blocked"
  ctx.strokeStyle = isGhost ? 'rgba(103, 232, 249, 0.7)' : 'rgba(167, 139, 250, 0.92)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 7]);
  ctx.lineDashOffset = -time * (isGhost ? 38 : 18);

  if (sw.orientation === 'vertical') {
    const cx = sw.x + sw.w / 2;
    ctx.beginPath();
    ctx.moveTo(cx - 7, sw.y + 4);
    ctx.lineTo(cx - 7, sw.y + sw.h - 4);
    ctx.moveTo(cx + 7, sw.y + 4);
    ctx.lineTo(cx + 7, sw.y + sw.h - 4);
    ctx.stroke();
  } else {
    const cy = sw.y + sw.h / 2;
    ctx.beginPath();
    ctx.moveTo(sw.x + 4, cy - 6);
    ctx.lineTo(sw.x + sw.w - 4, cy - 6);
    ctx.moveTo(sw.x + 4, cy + 6);
    ctx.lineTo(sw.x + sw.w - 4, cy + 6);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Stone anchor caps at ends so barrier feels physically built into ruins
  ctx.fillStyle = '#33415a';
  if (sw.orientation === 'vertical') {
    ctx.fillRect(sw.x - 4, sw.y - 3, sw.w + 8, 8);
    ctx.fillRect(sw.x - 4, sw.y + sw.h - 5, sw.w + 8, 8);
  } else {
    ctx.fillRect(sw.x - 3, sw.y - 4, 8, sw.h + 8);
    ctx.fillRect(sw.x + sw.w - 5, sw.y - 4, 8, sw.h + 8);
  }

  // Drifting upward motes inside the barrier
  ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
  const moteCount = Math.max(3, Math.floor((sw.orientation === 'vertical' ? sw.h : sw.w) / 34));
  for (let i = 0; i < moteCount; i++) {
    const frac = ((i / moteCount + time * 0.28) % 1);
    if (sw.orientation === 'vertical') {
      const my = sw.y + sw.h - frac * sw.h;
      const mx = sw.x + sw.w / 2 + Math.sin(time * 3 + i * 2) * 7;
      ctx.beginPath();
      ctx.arc(mx, my, 1.9, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const mx = sw.x + frac * sw.w;
      const my = sw.y + sw.h / 2 + Math.sin(time * 3 + i * 2) * 5;
      ctx.beginPath();
      ctx.arc(mx, my, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawConduits(ctx: CanvasRenderingContext2D, switches: GhostSwitch[], time: number): void {
  for (const sw of switches) {
    if (sw.conduitPoints.length < 2) continue;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Recessed dormant track
    ctx.beginPath();
    ctx.moveTo(sw.conduitPoints[0].x, sw.conduitPoints[0].y);
    for (let i = 1; i < sw.conduitPoints.length; i++) {
      ctx.lineTo(sw.conduitPoints[i].x, sw.conduitPoints[i].y);
    }
    ctx.strokeStyle = sw.activated ? sw.color : 'rgba(139, 92, 246, 0.25)';
    ctx.lineWidth = sw.activated ? 4 : 3;
    ctx.stroke();

    // Animated energy pulse streaming from switch to target mechanism
    if (sw.activated) {
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([12, 18]);
      ctx.lineDashOffset = -time * 95;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }
}

function drawMechanism(ctx: CanvasRenderingContext2D, m: Mechanism, time: number): void {
  if (m.kind === 'gate') {
    const openOffset = m.progress * m.h;
    const remaining = m.h - openOffset;
    if (remaining <= 2) return;

    const gy = m.openDir === 'down' ? m.y + openOffset : m.y;

    ctx.save();
    // Iron-obsidian gate slab
    const gGrad = ctx.createLinearGradient(m.x, gy, m.x + m.w, gy);
    gGrad.addColorStop(0, '#1f2738');
    gGrad.addColorStop(0.5, '#333d57');
    gGrad.addColorStop(1, '#1a2030');
    ctx.fillStyle = gGrad;
    ctx.fillRect(m.x, gy, m.w, remaining);

    // Cross bars
    ctx.fillStyle = '#141926';
    for (let by = gy + 24; by < gy + remaining - 14; by += 32) {
      ctx.fillRect(m.x + 2, by, m.w - 4, 6);
    }

    // Center glowing seal rune
    const cy = gy + remaining / 2;
    const activeGlow = m.wasOpen ? 1 : 0.45 + Math.sin(time * 3) * 0.2;
    ctx.fillStyle = m.wasOpen ? '#67e8f9' : m.color;
    ctx.globalAlpha = activeGlow;
    ctx.beginPath();
    ctx.moveTo(m.x + m.w / 2, cy - 11);
    ctx.lineTo(m.x + m.w / 2 + 8, cy);
    ctx.lineTo(m.x + m.w / 2, cy + 11);
    ctx.lineTo(m.x + m.w / 2 - 8, cy);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // Trim border
    ctx.strokeStyle = 'rgba(196, 181, 253, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(m.x + 0.75, gy + 0.75, m.w - 1.5, remaining - 1.5);
    ctx.restore();
  } else {
    // Spirit Bridge
    ctx.save();
    if (m.progress < 0.05) {
      // Faint dotted outline showing where bridge will appear
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 10]);
      ctx.strokeRect(m.x + 2, m.y + 4, m.w - 4, m.h - 8);
      ctx.setLineDash([]);
    } else {
      const activeW = m.w * m.progress;
      const bGrad = ctx.createLinearGradient(m.x, m.y, m.x, m.y + m.h);
      bGrad.addColorStop(0, '#bae6fd');
      bGrad.addColorStop(0.28, '#38bdf8');
      bGrad.addColorStop(1, '#312e81');
      ctx.globalAlpha = 0.25 + 0.75 * m.progress;
      ctx.fillStyle = bGrad;
      drawRoundedRect(ctx, m.x, m.y, activeW, m.h, 5);
      ctx.fill();

      // Subtle glowing underside halo
      const glow = ctx.createLinearGradient(m.x, m.y + m.h, m.x, m.y + m.h + 26);
      glow.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(m.x, m.y + m.h, activeW, 26);

      // Etched top segment seams
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.5)';
      ctx.lineWidth = 1.5;
      for (let sx = m.x + 36; sx < m.x + activeW - 10; sx += 36) {
        ctx.beginPath();
        ctx.moveTo(sx, m.y + 3);
        ctx.lineTo(sx, m.y + m.h - 3);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
}

function drawGhostSwitch(ctx: CanvasRenderingContext2D, sw: GhostSwitch, time: number): void {
  const bob = Math.sin(time * 2.8 + sw.x * 0.04) * 5;
  const cy = sw.y + bob;
  const pulse = sw.activated ? 1 + Math.sin(time * 5.2) * 0.08 : 0.92 + Math.sin(time * 2.5) * 0.08;

  ctx.save();
  // Ambient aura
  const glowR = sw.activated ? 58 : 42;
  const glow = ctx.createRadialGradient(sw.x, cy, 4, sw.x, cy, glowR * pulse);
  glow.addColorStop(0, sw.activated ? 'rgba(103, 232, 249, 0.58)' : 'rgba(139, 92, 246, 0.36)');
  glow.addColorStop(0.55, sw.activated ? 'rgba(56, 189, 248, 0.16)' : 'rgba(139, 92, 246, 0.12)');
  glow.addColorStop(1, 'rgba(139, 92, 246, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sw.x, cy, glowR * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Outer rotating rune ring
  ctx.save();
  ctx.translate(sw.x, cy);
  ctx.rotate(time * (sw.activated ? 1.6 : 0.55));
  ctx.strokeStyle = sw.activated ? 'rgba(103, 232, 249, 0.85)' : 'rgba(167, 139, 250, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.arc(0, 0, sw.radius + 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Diamond crystal body
  const r = sw.radius * 0.82 * pulse;
  ctx.fillStyle = sw.activated ? '#e0f2fe' : '#312e81';
  ctx.strokeStyle = sw.activated ? '#67e8f9' : '#c4b5fd';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(sw.x, cy - r);
  ctx.lineTo(sw.x + r * 0.78, cy);
  ctx.lineTo(sw.x, cy + r);
  ctx.lineTo(sw.x - r * 0.78, cy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner facet
  ctx.fillStyle = sw.activated ? '#38bdf8' : '#8b5cf6';
  ctx.beginPath();
  ctx.moveTo(sw.x, cy - r * 0.45);
  ctx.lineTo(sw.x + r * 0.36, cy);
  ctx.lineTo(sw.x, cy + r * 0.45);
  ctx.lineTo(sw.x - r * 0.36, cy);
  ctx.closePath();
  ctx.fill();

  // Quiet label below crystal
  if (sw.label) {
    ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = sw.activated ? 'rgba(165, 243, 252, 0.92)' : 'rgba(196, 181, 253, 0.7)';
    ctx.fillText(sw.label, sw.x, cy + sw.radius + 20);
  }
  ctx.restore();
}

function drawHazards(ctx: CanvasRenderingContext2D, level: LevelDefinition, time: number): void {
  for (const h of level.hazards) {
    const spikeW = 20;
    const count = Math.max(1, Math.floor(h.w / spikeW));
    const step = h.w / count;
    const shimmer = 0.75 + Math.sin(time * 4.2 + h.x) * 0.25;

    // Subtle crimson ember base glow
    const glow = ctx.createLinearGradient(h.x, h.y - 12, h.x, h.y + h.h);
    glow.addColorStop(0, 'rgba(225, 91, 100, 0)');
    glow.addColorStop(1, `rgba(225, 91, 100, ${0.28 * shimmer})`);
    ctx.fillStyle = glow;
    ctx.fillRect(h.x, h.y - 12, h.w, h.h + 12);

    for (let i = 0; i < count; i++) {
      const sx = h.x + i * step;
      const tipX = sx + step / 2;
      const tipY = h.y + (i % 2 === 0 ? 0 : 4);
      const baseY = h.y + h.h;

      const sGrad = ctx.createLinearGradient(tipX, tipY, tipX, baseY);
      sGrad.addColorStop(0, '#fb7185');
      sGrad.addColorStop(0.45, PALETTE.hazardCrimson);
      sGrad.addColorStop(1, PALETTE.hazardDark);

      ctx.fillStyle = sGrad;
      ctx.beginPath();
      ctx.moveTo(sx + 1, baseY);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(sx + step - 1, baseY);
      ctx.closePath();
      ctx.fill();

      // Highlight edge
      ctx.strokeStyle = 'rgba(255, 228, 230, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx + 2, baseY - 2);
      ctx.lineTo(tipX, tipY + 1);
      ctx.stroke();
    }
  }
}

function drawExitPortal(ctx: CanvasRenderingContext2D, level: LevelDefinition, time: number, mode: GameMode): void {
  const ex = level.exit;
  const cx = ex.x + ex.w / 2;
  const cy = ex.y + ex.h / 2 + 6;
  const pulse = 0.92 + Math.sin(time * 2.6) * 0.08;

  ctx.save();
  // Warm golden beacon halo
  const halo = ctx.createRadialGradient(cx, cy, 10, cx, cy, 118 * pulse);
  halo.addColorStop(0, mode === 'BODY' ? 'rgba(253, 230, 138, 0.42)' : 'rgba(253, 230, 138, 0.2)');
  halo.addColorStop(0.45, 'rgba(245, 158, 11, 0.14)');
  halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 118 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Carved stone archway frame
  ctx.fillStyle = '#252f44';
  ctx.beginPath();
  ctx.moveTo(ex.x - 10, ex.y + ex.h);
  ctx.lineTo(ex.x - 10, ex.y + ex.w / 2);
  ctx.arc(cx, ex.y + ex.w / 2, ex.w / 2 + 10, Math.PI, 0, false);
  ctx.lineTo(ex.x + ex.w + 10, ex.y + ex.h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.32)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Inner luminous portal vortex
  const innerGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, ex.w * 0.72);
  innerGrad.addColorStop(0, '#fffbeb');
  innerGrad.addColorStop(0.4, '#fde68a');
  innerGrad.addColorStop(0.85, '#d97706');
  innerGrad.addColorStop(1, '#78350f');
  ctx.fillStyle = innerGrad;
  ctx.beginPath();
  ctx.moveTo(ex.x + 2, ex.y + ex.h);
  ctx.lineTo(ex.x + 2, ex.y + ex.w / 2 + 2);
  ctx.arc(cx, ex.y + ex.w / 2 + 2, ex.w / 2 - 2, Math.PI, 0, false);
  ctx.lineTo(ex.x + ex.w - 2, ex.y + ex.h);
  ctx.closePath();
  ctx.fill();

  // Rising golden shimmer arcs
  ctx.strokeStyle = 'rgba(255, 251, 235, 0.65)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) {
    const ry = ex.y + ex.h - (((time * 42 + i * 32) % (ex.h - 14)));
    const halfW = (ex.w / 2 - 10) * Math.min(1, (ry - ex.y) / 28);
    ctx.beginPath();
    ctx.moveTo(cx - halfW, ry);
    ctx.lineTo(cx + halfW, ry);
    ctx.stroke();
  }

  // Subtle EXIT caption above arch
  ctx.font = '600 11px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = mode === 'BODY' ? 'rgba(253, 230, 138, 0.92)' : 'rgba(253, 230, 138, 0.48)';
  ctx.fillText('EXIT', cx, ex.y - 20);
  ctx.restore();
}

function drawWorldHints(ctx: CanvasRenderingContext2D, level: LevelDefinition, mode: GameMode): void {
  for (const h of level.hints) {
    const dim = h.mode && h.mode !== 'BOTH' && h.mode !== mode;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.globalAlpha = dim ? 0.3 : 0.85;
    ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = h.mode === 'GHOST' ? '#bae6fd' : '#e2e8f0';
    ctx.fillText(h.text, h.x, h.y);
    if (h.subtext) {
      ctx.font = '400 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(h.subtext, h.x, h.y + 17);
    }
    ctx.restore();
  }
}

function drawBodyCharacter(
  ctx: CanvasRenderingContext2D,
  b: BodyEntity,
  time: number,
  reunionPulse: number
): void {
  const cx = b.x + b.w / 2;
  const footY = b.y + b.h;
  const breath = b.frozen ? 0 : Math.sin(time * 3.1) * 1.1;

  ctx.save();
  ctx.translate(cx, footY);
  ctx.scale(b.facing * b.squashX, b.squashY);

  // Subtle grounded contact shadow
  if (b.onGround) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Reunion warm pulse ring
  if (reunionPulse > 0) {
    ctx.strokeStyle = `rgba(253, 230, 138, ${reunionPulse * 0.8})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -22, 18 + (1 - reunionPulse) * 44, 0, Math.PI * 2);
    ctx.stroke();
  }

  const walkSwing = b.frozen ? 0 : Math.sin(b.runCycle) * (b.onGround ? Math.min(1, Math.abs(b.vx) / 200) * 6 : 3);

  // Legs
  ctx.fillStyle = b.frozen ? '#1e2536' : '#1b2232';
  ctx.fillRect(-6 + walkSwing * 0.7, -12, 4.5, 12);
  ctx.fillRect(1.5 - walkSwing * 0.7, -12, 4.5, 12);

  // Cloaked torso (slumps subtly when soul is abandoned)
  const slumpY = b.frozen ? 3 : breath;
  const cloakFill = b.frozen ? '#293244' : PALETTE.bodyCloak;
  ctx.fillStyle = cloakFill;
  ctx.beginPath();
  ctx.moveTo(-9, -30 + slumpY);
  ctx.lineTo(9, -30 + slumpY);
  ctx.lineTo(13, -9);
  ctx.lineTo(7, -12);
  ctx.lineTo(0, -9);
  ctx.lineTo(-8, -12);
  ctx.lineTo(-14, -9);
  ctx.closePath();
  ctx.fill();

  // Warm ivory scarf/mantle trim
  ctx.fillStyle = b.frozen ? '#64748b' : PALETTE.bodyIvory;
  ctx.beginPath();
  ctx.moveTo(-10, -29 + slumpY);
  ctx.quadraticCurveTo(0, -23 + slumpY, 10, -29 + slumpY);
  ctx.lineTo(9, -24 + slumpY);
  ctx.quadraticCurveTo(0, -18 + slumpY, -9, -24 + slumpY);
  ctx.closePath();
  ctx.fill();

  // Chest Soul Core (glows warm amber when united, hollow frost outline when abandoned!)
  if (!b.frozen) {
    const coreGlow = ctx.createRadialGradient(2, -21 + slumpY, 1, 2, -21 + slumpY, 14);
    coreGlow.addColorStop(0, 'rgba(245, 166, 66, 0.85)');
    coreGlow.addColorStop(1, 'rgba(245, 166, 66, 0)');
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(2, -21 + slumpY, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.portalGold;
    ctx.beginPath();
    ctx.arc(2, -21 + slumpY, 3.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(2, -20 + slumpY, 3.6, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Head / carved lantern mask
  const headX = b.frozen ? 2 : 0;
  const headY = -36 + slumpY;
  ctx.fillStyle = b.frozen ? '#7e8ba0' : PALETTE.bodyIvory;
  ctx.beginPath();
  ctx.arc(headX, headY, 8.8, 0, Math.PI * 2);
  ctx.fill();

  // Subtle hood shadow behind head
  ctx.fillStyle = b.frozen ? '#222b3d' : '#1e2538';
  ctx.beginPath();
  ctx.arc(headX - 2, headY - 1, 9.2, Math.PI * 0.65, Math.PI * 1.9);
  ctx.fill();

  // Eyes (bright amber when active, shut/dim frost line when frozen)
  if (b.frozen) {
    ctx.fillStyle = '#334155';
    ctx.fillRect(headX + 1.5, headY - 1, 4.5, 1.8);
  } else {
    ctx.fillStyle = '#141926';
    ctx.beginPath();
    ctx.ellipse(headX + 3.8, headY - 0.5, 2.2, 3.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(headX + 4.4, headY - 1.2, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawReunionAuraAndTether(ctx: CanvasRenderingContext2D, s: RenderState): void {
  const { body, ghost, inReunionRange, time, deniedPulse } = s;
  if (!ghost) return;

  const bcx = body.x + body.w / 2;
  const bcy = body.y + body.h / 2;

  ctx.save();

  // Tether line linking soul & vessel
  const tetherGrad = ctx.createLinearGradient(bcx, bcy, ghost.x, ghost.y);
  if (inReunionRange) {
    tetherGrad.addColorStop(0, 'rgba(253, 230, 138, 0.72)');
    tetherGrad.addColorStop(1, 'rgba(103, 232, 249, 0.8)');
  } else {
    tetherGrad.addColorStop(0, 'rgba(139, 92, 246, 0.24)');
    tetherGrad.addColorStop(1, 'rgba(103, 232, 249, 0.16)');
  }
  ctx.strokeStyle = tetherGrad;
  ctx.lineWidth = inReunionRange ? 2.4 : 1.5;
  ctx.setLineDash(inReunionRange ? [] : [6, 8]);
  ctx.lineDashOffset = -time * 24;
  ctx.beginPath();
  const midX = (bcx + ghost.x) / 2;
  const midY = (bcy + ghost.y) / 2 + Math.sin(time * 2.5) * (inReunionRange ? 4 : 14);
  ctx.moveTo(bcx, bcy);
  ctx.quadraticCurveTo(midX, midY, ghost.x, ghost.y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Reunion proximity circle around frozen body
  const pulse = 1 + Math.sin(time * 4) * 0.025;
  const fillAlpha = inReunionRange ? 0.11 : 0.03;
  ctx.fillStyle = inReunionRange
    ? `rgba(103, 232, 249, ${fillAlpha})`
    : `rgba(139, 92, 246, ${fillAlpha})`;
  ctx.beginPath();
  ctx.arc(bcx, bcy, REUNION_RADIUS * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = inReunionRange
    ? 'rgba(103, 232, 249, 0.85)'
    : 'rgba(167, 139, 250, 0.34)';
  ctx.lineWidth = inReunionRange ? 2.2 : 1.4;
  ctx.setLineDash(inReunionRange ? [10, 6] : [5, 9]);
  ctx.lineDashOffset = -time * (inReunionRange ? 28 : 10);
  ctx.beginPath();
  ctx.arc(bcx, bcy, REUNION_RADIUS, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Diegetic [Z] Reunite cue directly above the frozen body when in range
  if (inReunionRange) {
    const cueY = body.y - 26 + Math.sin(time * 5) * 2.5;
    drawRoundedRect(ctx, bcx - 42, cueY - 12, 84, 22, 6);
    ctx.fillStyle = 'rgba(10, 18, 34, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText('Z · Reunite', bcx, cueY + 3);
  }

  // Subtle fizzle ring on ghost if Z pressed out of range
  if (deniedPulse > 0) {
    ctx.strokeStyle = `rgba(196, 181, 253, ${deniedPulse * 0.7})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ghost.x, ghost.y, ghost.radius + (1 - deniedPulse) * 26, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawGhostCharacter(ctx: CanvasRenderingContext2D, g: GhostEntity, time: number): void {
  ctx.save();

  // Flowing translucent trail wisps
  for (let i = g.trail.length - 1; i >= 0; i--) {
    const t = g.trail[i];
    const grad = ctx.createRadialGradient(t.x, t.y, 1, t.x, t.y, t.r * 1.4);
    grad.addColorStop(0, `rgba(103, 232, 249, ${t.alpha * 0.42})`);
    grad.addColorStop(1, `rgba(139, 92, 246, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const gx = g.x;
  const gy = g.y + Math.sin(g.bobPhase) * 3;

  // Outer luminous cyan-violet bloom
  const halo = ctx.createRadialGradient(gx, gy, 4, gx, gy, 46);
  halo.addColorStop(0, 'rgba(103, 232, 249, 0.55)');
  halo.addColorStop(0.45, 'rgba(139, 92, 246, 0.28)');
  halo.addColorStop(1, 'rgba(139, 92, 246, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(gx, gy, 46, 0, Math.PI * 2);
  ctx.fill();

  // Translucent spectral silhouette
  ctx.save();
  ctx.translate(gx, gy);
  ctx.scale(g.facing, 1);

  const wave = Math.sin(time * 7.2) * 3.2;
  const bodyGrad = ctx.createLinearGradient(0, -18, 0, 22);
  bodyGrad.addColorStop(0, 'rgba(224, 242, 254, 0.92)');
  bodyGrad.addColorStop(0.55, 'rgba(103, 232, 249, 0.78)');
  bodyGrad.addColorStop(1, 'rgba(139, 92, 246, 0.35)');
  ctx.fillStyle = bodyGrad;

  ctx.beginPath();
  ctx.arc(0, -4, 13.5, Math.PI, 0, false);
  ctx.lineTo(14, 12);
  ctx.quadraticCurveTo(9, 19 + wave, 4, 13);
  ctx.quadraticCurveTo(-1, 22 - wave, -6, 13);
  ctx.quadraticCurveTo(-11, 18 + wave, -14, 10);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Luminous eyes
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(4.5, -5, 2.2, 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(-1.5, -5, 1.9, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0f9ff';
  ctx.beginPath();
  ctx.arc(5, -5.8, 0.9, 0, Math.PI * 2);
  ctx.arc(-1, -5.8, 0.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Tiny orbiting soul spark
  const ox = gx + Math.cos(time * 3.4) * 20;
  const oy = gy + Math.sin(time * 3.4) * 10;
  ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
  ctx.beginPath();
  ctx.arc(ox, oy, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawOffscreenBodyIndicator(ctx: CanvasRenderingContext2D, s: RenderState): void {
  if (s.mode !== 'GHOST' || !s.ghost) return;
  const bcx = s.body.x + s.body.w / 2;
  const bcy = s.body.y + s.body.h / 2;
  const screenX = bcx - s.camX;
  const margin = 44;

  if (screenX >= margin && screenX <= s.viewWidth - margin) return;

  const isLeft = screenX < margin;
  const ix = isLeft ? 36 : s.viewWidth - 36;
  const iy = Math.max(96, Math.min(s.viewHeight - 96, bcy));

  ctx.save();
  ctx.fillStyle = 'rgba(12, 18, 34, 0.86)';
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.72)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ix, iy, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Directional triangle arrow pointing back to frozen body
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  if (isLeft) {
    ctx.moveTo(ix - 8, iy);
    ctx.lineTo(ix + 4, iy - 7);
    ctx.lineTo(ix + 4, iy + 7);
  } else {
    ctx.moveTo(ix + 8, iy);
    ctx.lineTo(ix - 4, iy - 7);
    ctx.lineTo(ix - 4, iy + 7);
  }
  ctx.closePath();
  ctx.fill();

  ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde68a';
  ctx.fillText('BODY', ix, iy + 32);
  ctx.restore();
}

function drawParticlesAndCallouts(ctx: CanvasRenderingContext2D, s: RenderState): void {
  for (const p of s.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.glow) {
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;
    }
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const c of s.callouts) {
    const alpha = Math.min(1, (c.life / c.maxLife) * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#090d16';
    ctx.fillText(c.text, c.x + 1, c.y + 1);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, c.x, c.y);
    ctx.restore();
  }
}

export function renderGame(ctx: CanvasRenderingContext2D, s: RenderState): void {
  const { viewWidth: W, viewHeight: H } = s;

  ctx.clearRect(0, 0, W, H);

  // 1. Parallax atmospheric background
  drawBackground(ctx, s);

  // 2. World space camera transform
  ctx.save();
  ctx.translate(Math.round(-s.camX + s.shakeX), Math.round(s.shakeY));

  // Decorative background ruins props
  drawAmbientProps(ctx, s.level, s.time, s.mode);

  // Diegetic world guidance text
  if (!s.isTitle) {
    drawWorldHints(ctx, s.level, s.mode);
  }

  // Exit portal arch
  drawExitPortal(ctx, s.level, s.time, s.mode);

  // Conduits connecting ghost switches to gates/bridges
  drawConduits(ctx, s.switches, s.time);

  // Ground hazards
  drawHazards(ctx, s.level, s.time);

  // Stone platforms & architecture
  for (const p of s.level.platforms) {
    drawPlatform(ctx, p);
  }

  // Mechanisms (gates & materialized spirit bridges)
  for (const m of s.mechanisms) {
    drawMechanism(ctx, m, s.time);
  }

  // Ghost-passable spirit barriers
  for (const sw of s.level.spiritWalls) {
    drawSpiritWall(ctx, sw, s.time, s.mode);
  }

  // Ghost switches
  for (const sw of s.switches) {
    drawGhostSwitch(ctx, sw, s.time);
  }

  // Reunion proximity aura + tether (behind characters)
  if (s.mode === 'GHOST' && s.ghost) {
    drawReunionAuraAndTether(ctx, s);
  }

  // Physical body
  drawBodyCharacter(ctx, s.body, s.time, s.reunionPulse);

  // Ghost / Soul
  if (s.ghost) {
    drawGhostCharacter(ctx, s.ghost, s.time);
  }

  // Ambient floating dust motes
  for (const m of s.motes) {
    ctx.fillStyle =
      m.tint === 'spirit'
        ? `rgba(165, 243, 252, ${m.alpha * (s.mode === 'GHOST' ? 1.35 : 0.7)})`
        : `rgba(226, 232, 240, ${m.alpha})`;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Particles & floating feedback callouts
  drawParticlesAndCallouts(ctx, s);

  ctx.restore();

  // 3. Subtle ethereal screen-edge vignette in Ghost Mode
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, W * 0.68);
  if (s.mode === 'GHOST') {
    vig.addColorStop(0, 'rgba(9, 13, 28, 0)');
    vig.addColorStop(1, 'rgba(76, 29, 149, 0.36)');
  } else {
    vig.addColorStop(0, 'rgba(9, 13, 22, 0)');
    vig.addColorStop(1, 'rgba(4, 7, 14, 0.42)');
  }
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  // 4. Off-screen directional body indicator during Ghost Mode
  if (!s.isTitle) {
    drawOffscreenBodyIndicator(ctx, s);
  }

  // 5. Soft transition/respawn flash
  if (s.transitionTimer > 0) {
    ctx.fillStyle =
      s.mode === 'GHOST'
        ? `rgba(103, 232, 249, ${s.transitionTimer * 0.16})`
        : `rgba(253, 230, 138, ${s.transitionTimer * 0.16})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (s.respawnFade > 0) {
    ctx.fillStyle = `rgba(9, 13, 22, ${Math.min(1, s.respawnFade)})`;
    ctx.fillRect(0, 0, W, H);
  }
}
