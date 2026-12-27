import { LevelDefinition } from './types';

export const LEVELS: LevelDefinition[] = [
  // =========================================================================
  // CHAMBER 1: The Outer Gate
  // Teaches the exact core loop:
  // 1. Leave body behind (Z)
  // 2. Float upward through the spirit barrier into the sealed passage
  // 3. Activate the ghost-only switch
  // 4. Return inside reunion ring & press Z
  // 5. Walk through the opened stone gate to the exit portal
  // =========================================================================
  {
    id: 1,
    title: 'The Outer Gate',
    subtitle: 'Chamber 1',
    worldWidth: 1680,
    worldHeight: 720,
    spawn: { x: 110, y: 516 },
    exit: { x: 1470, y: 400, w: 68, h: 100 },
    platforms: [
      // Outer boundary walls / ceiling
      { x: -40, y: 0, w: 40, h: 720, kind: 'stone' },
      { x: 1680, y: 0, w: 40, h: 720, kind: 'stone' },
      { x: 0, y: -40, w: 1680, h: 40, kind: 'stone' },

      // Left starting floor
      { x: 0, y: 560, w: 490, h: 160, kind: 'stone', mossy: true },
      // Pit floor under first spike gap (x: 490..610, gap = 120px)
      { x: 490, y: 652, w: 120, h: 68, kind: 'stone' },
      // Main courtyard + corridor floor + foundation for sliding gate
      { x: 610, y: 560, w: 1070, h: 160, kind: 'stone', mossy: true },

      // Gentle stepping ledge in courtyard
      { x: 760, y: 484, w: 104, h: 24, kind: 'ledge', mossy: true },

      // Upper sanctuary structure above the gate corridor
      { x: 920, y: 0, w: 40, h: 256, kind: 'pillar' }, // Top stone wall above spirit barrier
      { x: 920, y: 392, w: 340, h: 36, kind: 'stone' }, // Floor of upper ghost chamber (corridor ceiling below = 132px tall)
      { x: 960, y: 176, w: 300, h: 36, kind: 'stone' }, // Ceiling of upper ghost chamber
      { x: 1260, y: 176, w: 40, h: 252, kind: 'pillar' }, // Right wall enclosing upper chamber

      // Final exit dais (60px step up from 560)
      { x: 1350, y: 500, w: 330, h: 60, kind: 'stone', mossy: true },
    ],
    spiritWalls: [
      {
        id: 'sw1-passage',
        x: 924,
        y: 256,
        w: 32,
        h: 136,
        orientation: 'vertical',
        label: 'SPIRIT BARRIER',
      },
    ],
    mechanisms: [
      {
        id: 'gate1',
        kind: 'gate',
        x: 922,
        y: 428,
        w: 36,
        h: 132,
        openDir: 'down',
        requiredSwitches: ['s1'],
        color: '#8b5cf6',
      },
    ],
    switches: [
      {
        id: 's1',
        x: 1135,
        y: 300,
        radius: 22,
        color: '#8b5cf6',
        conduitPoints: [
          { x: 1135, y: 300 },
          { x: 1135, y: 410 },
          { x: 940, y: 410 },
          { x: 940, y: 465 },
        ],
        label: 'GATE SEAL',
      },
    ],
    hazards: [
      { x: 492, y: 626, w: 116, h: 26, direction: 'up' },
    ],
    hints: [
      { x: 215, y: 468, text: 'Arrows to Move · Space to Jump', mode: 'BODY' },
      { x: 750, y: 392, text: 'Press Z to separate soul', subtext: 'Body stays frozen where left', mode: 'BODY' },
      { x: 1095, y: 238, text: 'Ghost passes spirit bars', subtext: 'Touch seal to open gate', mode: 'GHOST' },
    ],
    props: [
      { kind: 'arch', x: 80, y: 420, w: 100, h: 140 },
      { kind: 'column', x: 310, y: 300, w: 34, h: 260 },
      { kind: 'lantern', x: 440, y: 506, w: 18, h: 54 },
      { kind: 'lantern', x: 660, y: 506, w: 18, h: 54 },
      { kind: 'banner', x: 810, y: 120, w: 40, h: 120 },
      { kind: 'chain', x: 1040, y: 0, w: 6, h: 176 },
      { kind: 'chain', x: 1190, y: 0, w: 6, h: 176 },
      { kind: 'column', x: 1310, y: 300, w: 32, h: 260 },
      { kind: 'lantern', x: 1410, y: 446, w: 18, h: 54 },
      { kind: 'lantern', x: 1580, y: 446, w: 18, h: 54 },
    ],
  },

  // =========================================================================
  // CHAMBER 2: Twin Conduits
  // Introduces materialized spirit bridges + two switches (high tower & crypt)
  // =========================================================================
  {
    id: 2,
    title: 'Twin Conduits',
    subtitle: 'Chamber 2',
    worldWidth: 1980,
    worldHeight: 720,
    spawn: { x: 96, y: 516 },
    exit: { x: 1780, y: 400, w: 68, h: 100 },
    platforms: [
      // Boundaries
      { x: -40, y: 0, w: 40, h: 720, kind: 'stone' },
      { x: 1980, y: 0, w: 40, h: 720, kind: 'stone' },
      { x: 0, y: -40, w: 1980, h: 40, kind: 'stone' },

      // Starting terrace
      { x: 0, y: 560, w: 400, h: 160, kind: 'stone', mossy: true },

      // Chasm floor beneath spirit bridge (x: 400..740)
      { x: 400, y: 660, w: 340, h: 60, kind: 'stone' },

      // Floating upper alcove housing Switch A (controls Spirit Bridge)
      { x: 420, y: 336, w: 290, h: 32, kind: 'stone' }, // Alcove floor
      { x: 420, y: 120, w: 290, h: 32, kind: 'stone' }, // Alcove ceiling
      { x: 678, y: 152, w: 32, h: 184, kind: 'pillar' }, // Right wall of alcove
      { x: 420, y: 0, w: 32, h: 120, kind: 'pillar' }, // Support wall above

      // Central courtyard (x: 740..1240) with recessed underground crypt
      { x: 740, y: 560, w: 260, h: 160, kind: 'stone', mossy: true }, // Left half
      { x: 1000, y: 684, w: 320, h: 36, kind: 'stone' }, // Crypt bottom floor
      { x: 1128, y: 560, w: 204, h: 28, kind: 'stone' }, // Crypt ceiling / right courtyard floor
      { x: 1320, y: 560, w: 32, h: 160, kind: 'stone' }, // Right crypt wall

      // Bell tower above courtyard housing Switch B (behind horizontal spirit floor)
      { x: 920, y: 268, w: 40, h: 28, kind: 'stone' }, // Left rim
      { x: 1110, y: 268, w: 40, h: 28, kind: 'stone' }, // Right rim
      { x: 920, y: 92, w: 32, h: 176, kind: 'pillar' }, // Left wall
      { x: 1118, y: 92, w: 32, h: 176, kind: 'pillar' }, // Right wall
      { x: 920, y: 64, w: 230, h: 32, kind: 'stone' }, // Roof

      // Gate header (gate2 slides UP into x: 1196..1232, y: 184..396)
      { x: 1196, y: 0, w: 36, h: 396, kind: 'pillar' },

      // Post-gate landing before spike trench (x: 1352..1464 gap = 112px)
      { x: 1352, y: 652, w: 112, h: 68, kind: 'stone' },
      // Final island & exit dais
      { x: 1464, y: 560, w: 516, h: 160, kind: 'stone', mossy: true },
      { x: 1680, y: 500, w: 300, h: 60, kind: 'stone', mossy: true },

      // Optional mid-courtyard perch ledge for jumping closer to tower
      { x: 820, y: 478, w: 92, h: 22, kind: 'ledge', mossy: true },
    ],
    spiritWalls: [
      // Vertical spirit barrier guarding Switch A
      {
        id: 'sw2-a',
        x: 422,
        y: 152,
        w: 28,
        h: 184,
        orientation: 'vertical',
      },
      // Horizontal spirit floor inside bell tower guarding Switch B
      {
        id: 'sw2-b',
        x: 960,
        y: 268,
        w: 150,
        h: 28,
        orientation: 'horizontal',
      },
      // Horizontal spirit grate in courtyard floor guarding Switch C (crypt below)
      {
        id: 'sw2-c',
        x: 1000,
        y: 560,
        w: 128,
        h: 28,
        orientation: 'horizontal',
      },
    ],
    mechanisms: [
      {
        id: 'bridge2',
        kind: 'bridge',
        x: 400,
        y: 560,
        w: 340,
        h: 28,
        requiredSwitches: ['s2a'],
        color: '#38bdf8',
      },
      {
        id: 'gate2',
        kind: 'gate',
        x: 1196,
        y: 396,
        w: 36,
        h: 164,
        openDir: 'up',
        requiredSwitches: ['s2b', 's2c'],
        color: '#8b5cf6',
      },
    ],
    switches: [
      {
        id: 's2a',
        x: 590,
        y: 244,
        radius: 21,
        color: '#38bdf8',
        conduitPoints: [
          { x: 590, y: 244 },
          { x: 590, y: 574 },
          { x: 570, y: 574 },
        ],
        label: 'BRIDGE',
      },
      {
        id: 's2b',
        x: 1035,
        y: 178,
        radius: 20,
        color: '#8b5cf6',
        conduitPoints: [
          { x: 1035, y: 178 },
          { x: 1166, y: 178 },
          { x: 1166, y: 446 },
          { x: 1214, y: 446 },
        ],
        label: 'SEAL I',
      },
      {
        id: 's2c',
        x: 1230,
        y: 636,
        radius: 20,
        color: '#a78bfa',
        conduitPoints: [
          { x: 1230, y: 636 },
          { x: 1214, y: 636 },
          { x: 1214, y: 500 },
        ],
        label: 'SEAL II',
      },
    ],
    hazards: [
      { x: 404, y: 634, w: 332, h: 26, direction: 'up' },
      { x: 1354, y: 626, w: 108, h: 26, direction: 'up' },
    ],
    hints: [
      { x: 225, y: 468, text: 'Bridge requires upper seal', mode: 'BOTH' },
      { x: 910, y: 382, text: 'Gate needs both seals', subtext: 'One above · One below', mode: 'GHOST' },
    ],
    props: [
      { kind: 'arch', x: 56, y: 420, w: 100, h: 140 },
      { kind: 'lantern', x: 350, y: 506, w: 18, h: 54 },
      { kind: 'lantern', x: 778, y: 506, w: 18, h: 54 },
      { kind: 'chain', x: 540, y: 0, w: 6, h: 120 },
      { kind: 'chain', x: 1035, y: 0, w: 6, h: 64 },
      { kind: 'banner', x: 1560, y: 200, w: 40, h: 130 },
      { kind: 'lantern', x: 1715, y: 446, w: 18, h: 54 },
      { kind: 'lantern', x: 1890, y: 446, w: 18, h: 54 },
    ],
  },

  // =========================================================================
  // CHAMBER 3: The Astral Vault
  // Full synthesis: spike leaps, spirit bridge, elevated vault passage,
  // underground spirit chamber, and dual-seal summit gate.
  // =========================================================================
  {
    id: 3,
    title: 'The Astral Vault',
    subtitle: 'Chamber 3',
    worldWidth: 2140,
    worldHeight: 720,
    spawn: { x: 84, y: 516 },
    exit: { x: 1920, y: 340, w: 68, h: 100 },
    platforms: [
      // Boundaries
      { x: -40, y: 0, w: 40, h: 720, kind: 'stone' },
      { x: 2140, y: 0, w: 40, h: 720, kind: 'stone' },
      { x: 0, y: -40, w: 2140, h: 40, kind: 'stone' },

      // Starting terrace
      { x: 0, y: 560, w: 370, h: 160, kind: 'stone', mossy: true },
      // First spike pit (x: 370..480, gap = 110px)
      { x: 370, y: 652, w: 110, h: 68, kind: 'stone' },
      // Elevated western pier (60px step up from 560 -> 500)
      { x: 480, y: 500, w: 190, h: 220, kind: 'stone', mossy: true },

      // Upper western ghost sanctuary (Switch 3A -> extends bridge3a)
      { x: 480, y: 296, w: 50, h: 28, kind: 'stone' }, // left rim
      { x: 640, y: 296, w: 270, h: 28, kind: 'stone' }, // floor
      { x: 480, y: 120, w: 430, h: 28, kind: 'stone' }, // ceiling
      { x: 480, y: 148, w: 32, h: 148, kind: 'pillar' }, // left wall
      { x: 878, y: 148, w: 32, h: 148, kind: 'pillar' }, // right wall

      // Chasm floor beneath bridge3a (x: 670..940)
      { x: 670, y: 658, w: 270, h: 62, kind: 'stone' },

      // Central spire island
      { x: 940, y: 500, w: 240, h: 220, kind: 'stone', mossy: true },
      { x: 1020, y: 424, w: 96, h: 22, kind: 'ledge', mossy: true },

      // Second spike pit (x: 1180..1296, gap = 116px)
      { x: 1180, y: 652, w: 116, h: 68, kind: 'stone' },

      // Gate Approach platform with hollowed western crypt beneath horizontal spirit floor
      { x: 1296, y: 500, w: 48, h: 220, kind: 'stone' }, // left crypt wall
      { x: 1344, y: 678, w: 220, h: 42, kind: 'stone' }, // crypt floor
      { x: 1456, y: 500, w: 108, h: 28, kind: 'stone' }, // right half of floor above crypt
      { x: 1564, y: 500, w: 576, h: 220, kind: 'stone', mossy: true }, // summit foundation

      // Massive eastern vault header housing retracted gate3 (y: 170..340) + upper ghost corridor (y: 44..170)
      { x: 1532, y: 0, w: 36, h: 44, kind: 'stone' }, // thin top cap
      { x: 1532, y: 170, w: 36, h: 170, kind: 'pillar' }, // gate housing block
      // Upper eastern vault chamber (Switch 3B)
      { x: 1568, y: 228, w: 312, h: 28, kind: 'stone' }, // vault floor
      { x: 1568, y: 44, w: 312, h: 28, kind: 'stone' }, // vault ceiling
      { x: 1848, y: 72, w: 32, h: 156, kind: 'pillar' }, // vault right wall

      // Final exit dais (60px step up from 500 -> 440)
      { x: 1800, y: 440, w: 340, h: 60, kind: 'stone', mossy: true },
    ],
    spiritWalls: [
      // Horizontal floor grating up into western sanctuary
      {
        id: 'sw3-a',
        x: 530,
        y: 296,
        w: 110,
        h: 28,
        orientation: 'horizontal',
      },
      // Vertical spirit barrier into upper eastern vault
      {
        id: 'sw3-b',
        x: 1536,
        y: 44,
        w: 28,
        h: 126,
        orientation: 'vertical',
      },
      // Horizontal spirit floor down into western crypt
      {
        id: 'sw3-c',
        x: 1344,
        y: 500,
        w: 112,
        h: 28,
        orientation: 'horizontal',
      },
    ],
    mechanisms: [
      {
        id: 'bridge3a',
        kind: 'bridge',
        x: 670,
        y: 500,
        w: 270,
        h: 26,
        requiredSwitches: ['s3a'],
        color: '#38bdf8',
      },
      {
        id: 'gate3',
        kind: 'gate',
        x: 1532,
        y: 340,
        w: 36,
        h: 160,
        openDir: 'up',
        requiredSwitches: ['s3b', 's3c'],
        color: '#8b5cf6',
      },
    ],
    switches: [
      {
        id: 's3a',
        x: 800,
        y: 222,
        radius: 21,
        color: '#38bdf8',
        conduitPoints: [
          { x: 800, y: 222 },
          { x: 800, y: 513 },
        ],
        label: 'BRIDGE',
      },
      {
        id: 's3b',
        x: 1765,
        y: 150,
        radius: 20,
        color: '#8b5cf6',
        conduitPoints: [
          { x: 1765, y: 150 },
          { x: 1620, y: 150 },
          { x: 1620, y: 204 },
          { x: 1550, y: 204 },
          { x: 1550, y: 380 },
        ],
        label: 'VAULT I',
      },
      {
        id: 's3c',
        x: 1460,
        y: 610,
        radius: 20,
        color: '#a78bfa',
        conduitPoints: [
          { x: 1460, y: 610 },
          { x: 1550, y: 610 },
          { x: 1550, y: 455 },
        ],
        label: 'VAULT II',
      },
    ],
    hazards: [
      { x: 372, y: 626, w: 106, h: 26, direction: 'up' },
      { x: 674, y: 632, w: 262, h: 26, direction: 'up' },
      { x: 1182, y: 626, w: 112, h: 26, direction: 'up' },
    ],
    hints: [
      { x: 585, y: 416, text: 'Float through overhead grate', mode: 'GHOST' },
      { x: 1420, y: 372, text: 'Upper vault & crypt seal', subtext: 'Both unlock the summit', mode: 'GHOST' },
    ],
    props: [
      { kind: 'arch', x: 46, y: 420, w: 100, h: 140 },
      { kind: 'lantern', x: 310, y: 506, w: 18, h: 54 },
      { kind: 'lantern', x: 620, y: 446, w: 18, h: 54 },
      { kind: 'chain', x: 620, y: 0, w: 6, h: 120 },
      { kind: 'chain', x: 800, y: 0, w: 6, h: 120 },
      { kind: 'banner', x: 1068, y: 120, w: 40, h: 130 },
      { kind: 'lantern', x: 970, y: 446, w: 18, h: 54 },
      { kind: 'lantern', x: 1140, y: 446, w: 18, h: 54 },
      { kind: 'column', x: 1690, y: 256, w: 32, h: 244 },
      { kind: 'lantern', x: 1848, y: 386, w: 18, h: 54 },
      { kind: 'lantern', x: 2040, y: 386, w: 18, h: 54 },
    ],
  },
];
