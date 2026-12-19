/* =====================================================================
   THE IMPOSTER — Interactive 2D Pixel-Art College Computer Lab Engine
   Layered parallax, smooth camera pan, original animated pixel sprites,
   glowing monitors, steaming coffee, deadline board & clickable objects.
   ===================================================================== */

window.ImposterApp = window.ImposterApp || {};

(function (App) {
  'use strict';

  const WORLD_W = 2200;
  const WORLD_H = 920;

  const CAM_PRESETS = {
    center: { x: 1100, y: 470 },
    left: { x: 560, y: 450 },
    board: { x: 1100, y: 310 },
    right: { x: 1680, y: 465 },
    server: { x: 1380, y: 510 }
  };

  let canvas, ctx, tooltip;
  let width = 1280;
  let height = 720;
  let dpr = 1;
  let rafId = null;
  let lastTs = 0;
  let elapsed = 0;
  let reduceMotion = false;
  let mood = 'normal'; // normal | chaos | investigation | wrapped

  // Camera state
  const cam = {
    x: CAM_PRESETS.center.x,
    y: CAM_PRESETS.center.y,
    tx: CAM_PRESETS.center.x,
    ty: CAM_PRESETS.center.y,
    mouseX: 0,
    mouseY: 0,
    smoothMX: 0,
    smoothMY: 0
  };

  // Interaction state
  let isDragging = false;
  let dragMoved = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let camStartX = 0;
  let camStartY = 0;
  let hoveredHit = null;
  const heldKeys = new Set();

  // Dynamic visual elements
  const stars = [];
  const clouds = [];
  const dust = [];
  const steam = [];
  const shootingStar = { active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, cooldown: 5 };
  let actors = [];
  let hitBoxes = [];
  let onInteractCallback = null;

  // Deterministic pseudo-random for crisp consistent skyline & bookshelf colors
  function seeded(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function initParticles() {
    stars.length = 0;
    for (let i = 0; i < 85; i++) {
      stars.push({
        x: seeded(i * 3) * WORLD_W,
        y: seeded(i * 5) * 280 + 18,
        size: seeded(i * 7) > 0.72 ? 3 : 2,
        phase: seeded(i * 11) * Math.PI * 2,
        speed: 1.2 + seeded(i * 13) * 2.2
      });
    }
    clouds.length = 0;
    for (let i = 0; i < 6; i++) {
      clouds.push({
        x: i * 380 + 40,
        y: 68 + seeded(i * 17) * 90,
        w: 96 + seeded(i * 19) * 80,
        h: 18 + seeded(i * 23) * 12,
        speed: 4 + seeded(i * 29) * 5
      });
    }
    dust.length = 0;
    for (let i = 0; i < 55; i++) {
      dust.push({
        x: seeded(i * 31) * WORLD_W,
        y: seeded(i * 37) * WORLD_H,
        r: seeded(i * 41) > 0.7 ? 3 : 2,
        vx: -8 + seeded(i * 43) * 16,
        vy: -5 - seeded(i * 47) * 10,
        alpha: 0.2 + seeded(i * 53) * 0.45,
        color: i % 3 === 0 ? '#52E5FF' : i % 3 === 1 ? '#B7FF70' : '#A78BFA'
      });
    }
    steam.length = 0;
    for (let i = 0; i < 18; i++) {
      steam.push({
        origin: i % 5,
        offset: seeded(i * 61),
        drift: -6 + seeded(i * 67) * 12
      });
    }
  }

  const DESK_POSITIONS = [
    { x: 640, y: 555, label: 'Desk 1' },
    { x: 890, y: 555, label: 'Desk 2' },
    { x: 1320, y: 555, label: 'Desk 3' },
    { x: 1560, y: 555, label: 'Desk 4' }
  ];

  const WAYPOINTS = [
    { x: 520, y: 565, state: 'idle', dur: 3.5 },     // whiteboard area
    { x: 1105, y: 690, state: 'idle', dur: 4 },      // investigation table
    { x: 1790, y: 575, state: 'idle', dur: 3.8 },    // coffee corner
    { x: 1930, y: 580, state: 'idle', dur: 3.2 },    // vending machine
    { x: 1100, y: 555, state: 'idle', dur: 2.8 }     // center aisle
  ];

  function syncActors() {
    const members = App.State ? App.State.get().members : [];
    const existingMap = new Map(actors.map((a) => [a.id, a]));
    actors = members.map((m, idx) => {
      const desk = DESK_POSITIONS[idx % DESK_POSITIONS.length];
      const prev = existingMap.get(m.id);
      if (prev) {
        prev.member = m;
        prev.desk = desk;
        return prev;
      }
      return {
        id: m.id,
        member: m,
        desk,
        x: desk.x + (idx % 2 === 0 ? -6 : 6),
        y: desk.y + 48,
        tx: desk.x,
        ty: desk.y + 48,
        facing: 1,
        state: m.personality === 'ghost' ? 'ghosting' : 'typing',
        timer: 2.5 + idx * 1.4,
        walkPhase: idx * 1.1,
        bubble: '',
        bubbleTimer: 0
      };
    });
  }

  function triggerMood(newMood) {
    mood = newMood || 'normal';
    document.body.classList.remove('mood-chaos', 'mood-investigation', 'mood-wrapped');
    if (mood !== 'normal') {
      document.body.classList.add(`mood-${mood}`);
    }
    if (mood === 'investigation') {
      // Gather crew near the central investigation table
      const spots = [
        { x: 960, y: 695, facing: 1 },
        { x: 1050, y: 745, facing: 1 },
        { x: 1170, y: 745, facing: -1 },
        { x: 1260, y: 695, facing: -1 }
      ];
      actors.forEach((a, i) => {
        const sp = spots[i % spots.length];
        a.tx = sp.x;
        a.ty = sp.y;
        a.state = 'walking';
        a.timer = 6;
      });
    } else if (mood === 'chaos') {
      actors.forEach((a) => {
        a.state = 'panicking';
        a.timer = 3.6;
        a.bubble = '!';
        a.bubbleTimer = 3.2;
      });
    }
  }

  function celebrateAll(message = 'GG!') {
    actors.forEach((a) => {
      a.state = 'celebrating';
      a.timer = 3.2;
      a.bubble = message;
      a.bubbleTimer = 2.8;
    });
  }

  function focusRoom(presetName) {
    const p = CAM_PRESETS[presetName] || CAM_PRESETS.center;
    cam.tx = p.x;
    cam.ty = p.y;
    clampTarget();
  }

  function panBy(dx, dy) {
    cam.tx += dx;
    cam.ty += dy;
    clampTarget();
  }

  function clampTarget() {
    const halfW = width * 0.45;
    const halfH = height * 0.45;
    const minX = Math.min(WORLD_W * 0.5, Math.max(260, halfW * 0.7));
    const maxX = Math.max(WORLD_W * 0.5, WORLD_W - Math.max(260, halfW * 0.7));
    const minY = Math.min(WORLD_H * 0.5, Math.max(220, halfH * 0.6));
    const maxY = Math.max(WORLD_H * 0.5, WORLD_H - Math.max(220, halfH * 0.65));
    cam.tx = Math.max(minX, Math.min(maxX, cam.tx));
    cam.ty = Math.max(minY, Math.min(maxY, cam.ty));
  }

  function setReduceMotion(val) {
    reduceMotion = !!val;
  }

  function resize() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    clampTarget();
  }

  /* -------------------------------------------------------------------
     DRAWING HELPERS — Crisp Pixel-Art Furniture, Windows, Screens, Sprites
     ------------------------------------------------------------------- */

  function drawSky(ox, oy) {
    // Deep midnight sky gradient spanning behind windows
    const grad = ctx.createLinearGradient(0, 0, 0, 380);
    grad.addColorStop(0, mood === 'chaos' ? '#1e0814' : '#050712');
    grad.addColorStop(0.6, mood === 'chaos' ? '#2c0f22' : '#0e1129');
    grad.addColorStop(1, '#1a1638');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    const sx = ox * 0.22;
    const sy = oy * 0.16;
    ctx.save();
    ctx.translate(sx, sy);

    // Moon
    const mx = 1480;
    const my = 95;
    ctx.fillStyle = 'rgba(167, 139, 250, 0.16)';
    ctx.fillRect(mx - 20, my - 20, 88, 88);
    ctx.fillStyle = '#E8ECFF';
    ctx.fillRect(mx, my, 48, 48);
    ctx.fillStyle = mood === 'chaos' ? '#240b18' : '#090C1D';
    ctx.fillRect(mx + 16, my - 4, 38, 38);

    // Twinkling stars
    stars.forEach((st) => {
      const tw = reduceMotion ? 0.8 : 0.45 + 0.55 * Math.sin(elapsed * st.speed + st.phase);
      ctx.globalAlpha = tw;
      ctx.fillStyle = st.size === 3 ? '#B7FF70' : '#F5F5FA';
      ctx.fillRect(Math.floor(st.x), Math.floor(st.y), st.size, st.size);
    });
    ctx.globalAlpha = 1;

    // Shooting star
    if (shootingStar.active) {
      ctx.fillStyle = '#52E5FF';
      for (let i = 0; i < 6; i++) {
        ctx.globalAlpha = 1 - i * 0.16;
        ctx.fillRect(shootingStar.x - i * 10, shootingStar.y - i * 4, 4, 3);
      }
      ctx.globalAlpha = 1;
    }

    // Drifting pixel clouds
    clouds.forEach((c) => {
      ctx.fillStyle = 'rgba(42, 39, 82, 0.55)';
      ctx.fillRect(Math.floor(c.x), Math.floor(c.y), Math.floor(c.w), Math.floor(c.h));
      ctx.fillRect(Math.floor(c.x + 14), Math.floor(c.y - 8), Math.floor(c.w - 28), 10);
    });

    // Distant city skyline
    for (let i = 0; i < 34; i++) {
      const bx = i * 68 - 40;
      const bh = 70 + Math.floor(seeded(i * 9) * 115);
      const bw = 54 + Math.floor(seeded(i * 15) * 16);
      const by = 365 - bh;
      ctx.fillStyle = i % 2 === 0 ? '#0d0f22' : '#12132b';
      ctx.fillRect(bx, by, bw, bh + 60);
      // Tiny glowing office windows
      for (let wy = by + 10; wy < 340; wy += 14) {
        for (let wx = bx + 8; wx < bx + bw - 10; wx += 12) {
          const lit = seeded(wx * 3 + wy * 7) > 0.62;
          if (lit) {
            const flicker = Math.sin(elapsed * 0.5 + wx) > 0.92;
            ctx.fillStyle = flicker ? '#FF5C70' : seeded(wx + wy) > 0.5 ? '#52E5FF' : '#FFD166';
            ctx.globalAlpha = 0.35;
            ctx.fillRect(wx, wy, 5, 6);
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  function formatBoardCountdown() {
    if (!App.State) return { text: '03:14:22:09', urgent: false };
    const deadline = App.State.get().project.deadline;
    const diff = new Date(deadline).getTime() - Date.now();
    if (diff <= 0) return { text: '00:00:00:00', urgent: true };
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    const pad = (n) => String(n).padStart(2, '0');
    return { text: `${pad(d)}D ${pad(h)}:${pad(m)}:${pad(s)}`, urgent: d < 1 };
  }

  function drawBackWall(ox, oy) {
    ctx.save();
    ctx.translate(ox * 0.78, oy * 0.72);

    // Wall base above windows & pillars
    ctx.fillStyle = '#151328';
    ctx.fillRect(-100, 0, WORLD_W + 200, 74); // ceiling slab
    ctx.fillRect(-100, 355, WORLD_W + 200, 120); // lower wall dado

    // Side wall segments framing 3 panoramic windows
    const wallBands = [
      [-100, 310],
      [620, 150],
      [1430, 160],
      [1940, 380]
    ];
    wallBands.forEach(([x, w]) => {
      ctx.fillStyle = '#17152E';
      ctx.fillRect(x, 70, w, 290);
      // Acoustic vertical ribs
      ctx.fillStyle = '#1E1B3B';
      for (let rx = x + 16; rx < x + w - 12; rx += 26) {
        ctx.fillRect(rx, 80, 12, 270);
      }
    });

    // Window frames & mullions (windows let sky layer show through!)
    const windows = [
      { x: 210, w: 410 },
      { x: 770, w: 660 },
      { x: 1590, w: 350 }
    ];
    windows.forEach((win) => {
      ctx.strokeStyle = '#332F5C';
      ctx.lineWidth = 8;
      ctx.strokeRect(win.x, 74, win.w, 282);
      ctx.fillStyle = '#252246';
      ctx.fillRect(win.x + Math.floor(win.w * 0.5) - 4, 74, 8, 282);
      ctx.fillRect(win.x, 224, win.w, 7);
      // Subtle cyan window sill light bounce
      ctx.fillStyle = mood === 'chaos' ? 'rgba(255,92,112,0.22)' : 'rgba(82,229,255,0.16)';
      ctx.fillRect(win.x, 348, win.w, 8);
    });

    // Neon LED strip along ceiling & dado rail
    const stripColor = mood === 'chaos' ? '#FF5C70' : mood === 'wrapped' ? '#B7FF70' : '#A78BFA';
    ctx.fillStyle = stripColor;
    ctx.fillRect(-100, 72, WORLD_W + 200, 4);
    ctx.fillStyle = mood === 'chaos' ? '#FF5C70' : '#52E5FF';
    ctx.globalAlpha = 0.55;
    ctx.fillRect(-100, 408, WORLD_W + 200, 3);
    ctx.globalAlpha = 1;

    // Hanging Lab Neon Lights
    for (let lx = 260; lx < WORLD_W - 160; lx += 380) {
      ctx.fillStyle = '#29264A';
      ctx.fillRect(lx, 0, 4, 48);
      ctx.fillRect(lx - 42, 46, 88, 10);
      const glow = mood === 'chaos'
        ? (Math.sin(elapsed * 9 + lx) > 0 ? '#FF5C70' : '#5b1020')
        : '#52E5FF';
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 36, 54, 76, 4);
      // Soft light beam cone
      const cone = ctx.createLinearGradient(0, 58, 0, 340);
      cone.addColorStop(0, mood === 'chaos' ? 'rgba(255,92,112,0.14)' : 'rgba(82,229,255,0.09)');
      cone.addColorStop(1, 'rgba(82,229,255,0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(lx - 36, 58);
      ctx.lineTo(lx + 40, 58);
      ctx.lineTo(lx + 150, 340);
      ctx.lineTo(lx - 146, 340);
      ctx.closePath();
      ctx.fill();
    }

    // --- Bookshelves (far left) ---
    drawBookshelf(16, 136, 150, 224);

    // --- Posters ---
    drawPoster(646, 118, 96, 128, '#B7FF70', 'CTRL+Z', 'SAVES LIVES');
    drawPoster(1456, 118, 106, 128, '#FF5C70', '404', 'SLEEP NOT\nFOUND');
    drawPoster(1985, 118, 110, 136, '#A78BFA', 'DEMO', 'DAY\nSOON™');

    // --- Pixel Analog Wall Clock ---
    const clkX = 700;
    const clkY = 302;
    ctx.fillStyle = '#2A2650';
    ctx.fillRect(clkX - 30, clkY - 30, 60, 60);
    ctx.fillStyle = '#0D1024';
    ctx.fillRect(clkX - 24, clkY - 24, 48, 48);
    ctx.strokeStyle = '#52E5FF';
    ctx.lineWidth = 2;
    ctx.strokeRect(clkX - 24, clkY - 24, 48, 48);
    const now = new Date();
    const minAng = (now.getMinutes() / 60) * Math.PI * 2 - Math.PI / 2;
    const hrAng = ((now.getHours() % 12) / 12) * Math.PI * 2 - Math.PI / 2;
    const secAng = (now.getSeconds() / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#F5F5FA';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(clkX, clkY);
    ctx.lineTo(clkX + Math.cos(hrAng) * 12, clkY + Math.sin(hrAng) * 12);
    ctx.stroke();
    ctx.strokeStyle = '#B7FF70';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(clkX, clkY);
    ctx.lineTo(clkX + Math.cos(minAng) * 18, clkY + Math.sin(minAng) * 18);
    ctx.stroke();
    ctx.strokeStyle = '#FF5C70';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(clkX, clkY);
    ctx.lineTo(clkX + Math.cos(secAng) * 20, clkY + Math.sin(secAng) * 20);
    ctx.stroke();

    // Register clickable Clock
    hitBoxes.push({
      id: 'wall-clock',
      type: 'object',
      label: 'WALL CLOCK',
      hint: 'Click for a realistic deadline reality check.',
      x: clkX - 30 + ox * 0.78,
      y: clkY - 30 + oy * 0.72,
      w: 60,
      h: 60
    });

    // --- Large Digital DEADLINE COUNTDOWN BOARD ---
    const bdX = 910;
    const bdY = 104;
    const bdW = 380;
    const bdH = 112;
    const cd = formatBoardCountdown();
    const bdAccent = (cd.urgent || mood === 'chaos') ? '#FF5C70' : '#B7FF70';
    ctx.fillStyle = '#070914';
    ctx.fillRect(bdX, bdY, bdW, bdH);
    ctx.strokeStyle = bdAccent;
    ctx.lineWidth = 4;
    ctx.strokeRect(bdX, bdY, bdW, bdH);
    ctx.fillStyle = bdAccent;
    ctx.font = 'bold 11px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('DEADLINE COUNTDOWN BOARD', bdX + bdW / 2, bdY + 26);
    ctx.fillStyle = '#F5F5FA';
    ctx.font = 'bold 26px "JetBrains Mono", monospace';
    ctx.fillText(cd.text, bdX + bdW / 2, bdY + 66);
    ctx.fillStyle = '#52E5FF';
    ctx.font = '11px "JetBrains Mono", monospace';
    const tasksLeft = App.State ? App.State.get().tasks.filter((t) => t.status !== 'Verified').length : 0;
    ctx.fillText(`OPEN MISSIONS: ${tasksLeft}  •  STATUS: ${mood === 'chaos' ? 'PANIC' : 'LIVE'}`, bdX + bdW / 2, bdY + 94);
    ctx.textAlign = 'left';

    hitBoxes.push({
      id: 'deadline-board',
      type: 'object',
      label: 'DEADLINE BOARD',
      hint: 'Click to open Mission Control & adjust deadline.',
      x: bdX + ox * 0.78,
      y: bdY + oy * 0.72,
      w: bdW,
      h: bdH
    });

    // --- Interactive Whiteboard (left wall) ---
    const wbX = 270;
    const wbY = 196;
    const wbW = 290;
    const wbH = 152;
    ctx.fillStyle = '#2B284E';
    ctx.fillRect(wbX - 8, wbY - 8, wbW + 16, wbH + 16);
    ctx.fillStyle = '#E8EDF5';
    ctx.fillRect(wbX, wbY, wbW, wbH);
    // Marker sketches & sticky notes
    ctx.fillStyle = '#223';
    ctx.font = 'bold 10px "JetBrains Mono", monospace';
    ctx.fillText('SYSTEM ARCHITECTURE v4', wbX + 14, wbY + 22);
    ctx.strokeStyle = '#6A5ACD';
    ctx.lineWidth = 2;
    ctx.strokeRect(wbX + 16, wbY + 34, 62, 34);
    ctx.strokeStyle = '#0D9488';
    ctx.strokeRect(wbX + 108, wbY + 34, 62, 34);
    ctx.strokeStyle = '#DC2626';
    ctx.strokeRect(wbX + 200, wbY + 34, 66, 34);
    ctx.beginPath();
    ctx.moveTo(wbX + 78, wbY + 51); ctx.lineTo(wbX + 108, wbY + 51);
    ctx.moveTo(wbX + 170, wbY + 51); ctx.lineTo(wbX + 200, wbY + 51);
    ctx.stroke();
    // Sticky notes
    const stickies = [
      { x: wbX + 20, y: wbY + 86, c: '#FDE047', t: 'FIX' },
      { x: wbX + 74, y: wbY + 90, c: '#86EFAC', t: 'API' },
      { x: wbX + 128, y: wbY + 84, c: '#F9A8D4', t: 'PPT!' },
      { x: wbX + 186, y: wbY + 92, c: '#7DD3FC', t: 'SLEEP' }
    ];
    stickies.forEach((st) => {
      ctx.fillStyle = st.c;
      ctx.fillRect(st.x, st.y, 42, 42);
      ctx.fillStyle = '#111';
      ctx.font = 'bold 9px monospace';
      ctx.fillText(st.t, st.x + 6, st.y + 24);
    });

    hitBoxes.push({
      id: 'whiteboard',
      type: 'object',
      label: 'PROJECT WHITEBOARD',
      hint: 'Click to inspect mission plan or add a task.',
      x: wbX + ox * 0.78,
      y: wbY + oy * 0.72,
      w: wbW,
      h: wbH
    });

    ctx.restore();
  }

  function drawBookshelf(x, y, w, h) {
    ctx.fillStyle = '#2A1F38';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#4A3660';
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y, w, h);
    const palette = ['#52E5FF', '#B7FF70', '#A78BFA', '#FF5C70', '#FFD166', '#67E8F9'];
    for (let row = 0; row < 4; row++) {
      const sy = y + 48 + row * 50;
      ctx.fillStyle = '#3B2C4F';
      ctx.fillRect(x + 4, sy, w - 8, 8);
      let bx = x + 10;
      let bi = 0;
      while (bx < x + w - 20) {
        const bw = 9 + Math.floor(seeded(row * 17 + bi * 5) * 8);
        const bh = 28 + Math.floor(seeded(row * 23 + bi * 9) * 14);
        ctx.fillStyle = palette[(row * 5 + bi) % palette.length];
        ctx.fillRect(bx, sy - bh, bw, bh);
        bx += bw + 3;
        bi++;
      }
    }
  }

  function drawPoster(x, y, w, h, color, l1, l2) {
    ctx.fillStyle = '#0D1022';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.font = 'bold 12px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(l1, x + w / 2, y + 44);
    ctx.fillStyle = '#E5E7FB';
    ctx.font = 'bold 9px "JetBrains Mono", monospace';
    l2.split('\n').forEach((line, i) => {
      ctx.fillText(line, x + w / 2, y + 72 + i * 16);
    });
    ctx.textAlign = 'left';
  }

  function drawFloorAndLabProps(ox, oy) {
    ctx.save();
    ctx.translate(ox, oy);

    // Floor base brightened slightly so details pop cleanly behind sheer glass
    ctx.fillStyle = '#141835';
    ctx.fillRect(-140, 450, WORLD_W + 280, WORLD_H - 350);

    const tileW = 64;
    const tileH = 44;
    for (let fy = 450; fy < WORLD_H + 100; fy += tileH) {
      const row = Math.floor((fy - 450) / tileH);
      for (let fx = -120; fx < WORLD_W + 120; fx += tileW) {
        const col = Math.floor((fx + 120) / tileW);
        ctx.fillStyle = (row + col) % 2 === 0 ? '#181C3E' : '#121530';
        ctx.fillRect(fx, fy, tileW, tileH);
      }
    }
    // Brighter neon floor grid reflection
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.14)';
    ctx.lineWidth = 1;
    for (let fy = 450; fy < WORLD_H + 100; fy += tileH) {
      ctx.beginPath(); ctx.moveTo(-140, fy); ctx.lineTo(WORLD_W + 140, fy); ctx.stroke();
    }
    for (let fx = -120; fx < WORLD_W + 120; fx += tileW) {
      ctx.beginPath(); ctx.moveTo(fx, 450); ctx.lineTo(fx, WORLD_H + 100); ctx.stroke();
    }

    // Scattered papers on floor (clickable!)
    const paperSpots = [
      { x: 430, y: 690, r: 0.2 },
      { x: 468, y: 710, r: -0.15 },
      { x: 1470, y: 745, r: 0.1 },
      { x: 760, y: 760, r: -0.25 }
    ];
    paperSpots.forEach((p) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = '#D8DCEB';
      ctx.fillRect(-14, -10, 28, 20);
      ctx.fillStyle = '#8288A8';
      ctx.fillRect(-10, -5, 18, 2);
      ctx.fillRect(-10, 0, 14, 2);
      ctx.fillRect(-10, 5, 16, 2);
      ctx.restore();
    });
    hitBoxes.push({
      id: 'scattered-papers',
      type: 'object',
      label: 'SCATTERED PAPERS',
      hint: 'Click to read a suspiciously crumpled note.',
      x: 410 + ox,
      y: 672 + oy,
      w: 84,
      h: 58
    });

    // Potted pixel plants
    drawPlant(225, 488);
    drawPlant(1715, 488);
    drawPlant(2050, 505);

    // Server Rack (between desks / evidence wing)
    drawServerRack(1062, 430, ox, oy);

    // Coffee Station & Vending Machine (right corner)
    drawCoffeeStation(1790, 468, ox, oy);
    drawVendingMachine(1908, 404, ox, oy);

    // 4 Computer Desks with Animated Glowing Monitors
    DESK_POSITIONS.forEach((desk, i) => {
      const member = App.State ? App.State.get().members[i] : null;
      drawDesk(desk.x, desk.y, i, member, ox, oy);
    });

    // Central Round Evidence / Investigation Table
    drawEvidenceTable(1105, 705, ox, oy);

    ctx.restore();
  }

  function drawPlant(x, y) {
    ctx.fillStyle = '#523438';
    ctx.fillRect(x - 16, y, 32, 30);
    ctx.fillStyle = '#6B4246';
    ctx.fillRect(x - 20, y - 6, 40, 8);
    ctx.fillStyle = '#4B9A48';
    ctx.fillRect(x - 18, y - 34, 18, 28);
    ctx.fillRect(x - 2, y - 48, 18, 42);
    ctx.fillStyle = '#B7FF70';
    ctx.fillRect(x + 4, y - 42, 8, 14);
    ctx.fillRect(x - 14, y - 28, 6, 12);
  }

  function drawServerRack(x, y, ox, oy) {
    ctx.fillStyle = '#181930';
    ctx.fillRect(x, y, 76, 148);
    ctx.strokeStyle = '#3B3D6B';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, 76, 148);
    for (let i = 0; i < 6; i++) {
      const ry = y + 12 + i * 22;
      ctx.fillStyle = '#0B0D1D';
      ctx.fillRect(x + 8, ry, 60, 16);
      for (let b = 0; b < 4; b++) {
        const blink = Math.sin(elapsed * (3 + b) + i * 2.1) > 0.1;
        ctx.fillStyle = !blink ? '#1E213D' : mood === 'chaos' ? '#FF5C70' : b === 0 ? '#B7FF70' : b === 1 ? '#52E5FF' : '#A78BFA';
        ctx.fillRect(x + 14 + b * 12, ry + 5, 6, 6);
      }
    }
    hitBoxes.push({
      id: 'server-rack',
      type: 'object',
      label: 'LAB SERVER RACK',
      hint: 'Click to run a quick server health check.',
      x: x + ox,
      y: y + oy,
      w: 76,
      h: 148
    });
  }

  function drawCoffeeStation(x, y, ox, oy) {
    // Side counter
    ctx.fillStyle = '#2A223D';
    ctx.fillRect(x - 42, y + 36, 94, 58);
    ctx.fillStyle = '#40345B';
    ctx.fillRect(x - 46, y + 30, 102, 10);
    // Brewer machine
    ctx.fillStyle = '#1C1D33';
    ctx.fillRect(x - 24, y - 28, 48, 58);
    ctx.fillStyle = '#FF5C70';
    ctx.fillRect(x - 16, y - 20, 8, 6);
    ctx.fillStyle = '#B7FF70';
    ctx.fillRect(x - 4, y - 20, 8, 6);
    ctx.fillStyle = '#090B18';
    ctx.fillRect(x - 14, y + 4, 28, 22);
    // Carafe / Mug
    ctx.fillStyle = '#F5F5FA';
    ctx.fillRect(x - 6, y + 12, 12, 12);
    ctx.fillRect(x + 24, y + 14, 14, 16);
    ctx.fillStyle = '#7C4A26';
    ctx.fillRect(x + 26, y + 16, 10, 6);
    // Animated rising steam
    if (!reduceMotion) {
      steam.slice(0, 6).forEach((st, i) => {
        const t = (elapsed * 0.45 + st.offset) % 1;
        ctx.fillStyle = `rgba(245, 245, 250, ${(1 - t) * 0.5})`;
        ctx.fillRect(x + 28 + Math.sin(elapsed * 2 + i) * 5, y + 8 - t * 34, 4, 4);
      });
    }
    hitBoxes.push({
      id: 'coffee-station',
      type: 'object',
      label: 'COFFEE BREWER',
      hint: 'Click to refill team caffeine (+10% morale boost!).',
      x: x - 44 + ox,
      y: y - 30 + oy,
      w: 100,
      h: 124
    });
  }

  function drawVendingMachine(x, y, ox, oy) {
    ctx.fillStyle = '#251E4A';
    ctx.fillRect(x, y, 88, 160);
    ctx.strokeStyle = '#52E5FF';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, 88, 160);
    // Glass display
    ctx.fillStyle = '#0B1024';
    ctx.fillRect(x + 10, y + 14, 52, 92);
    const colors = ['#FF5C70', '#B7FF70', '#FFD166', '#52E5FF', '#A78BFA'];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = colors[(r * 3 + c) % colors.length];
        ctx.fillRect(x + 15 + c * 15, y + 22 + r * 20, 10, 12);
      }
    }
    // Pickup slot & glowing buttons
    ctx.fillStyle = '#05060F';
    ctx.fillRect(x + 10, y + 120, 52, 26);
    ctx.fillStyle = '#B7FF70';
    ctx.fillRect(x + 68, y + 32, 12, 18);
    ctx.fillStyle = '#FFD166';
    ctx.fillRect(x + 68, y + 58, 12, 8);
    hitBoxes.push({
      id: 'vending-machine',
      type: 'object',
      label: 'SNACK MACHINE',
      hint: 'Click to dispense late-night hackathon snacks.',
      x: x + ox,
      y: y + oy,
      w: 88,
      h: 160
    });
  }

  /* Helper for crisp rounded rectangles */
  function rr(g, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + rad, y);
    g.lineTo(x + w - rad, y);
    g.quadraticCurveTo(x + w, y, x + w, y + rad);
    g.lineTo(x + w, y + h - rad);
    g.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    g.lineTo(x + rad, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - rad);
    g.lineTo(x, y + rad);
    g.quadraticCurveTo(x, y, x + rad, y);
    g.closePath();
  }

  function drawDesk(cx, cy, idx, member, ox, oy) {
    const color = member ? member.color : '#52E5FF';
    const pType = member ? member.personality : 'developer';

    // --- 1. Ambient Floor Shadow & Monitor Glow Pool ---
    ctx.save();
    const floorShadow = ctx.createRadialGradient(cx, cy + 58, 12, cx, cy + 58, 118);
    floorShadow.addColorStop(0, 'rgba(3, 5, 14, 0.65)');
    floorShadow.addColorStop(1, 'rgba(3, 5, 14, 0)');
    ctx.fillStyle = floorShadow;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 56, 118, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle colored ambient light bouncing from monitor behind desk
    const glowPool = ctx.createRadialGradient(cx, cy - 36, 8, cx, cy - 22, 118);
    glowPool.addColorStop(0, `${color}30`);
    glowPool.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glowPool;
    ctx.fillRect(cx - 118, cy - 118, 236, 160);

    // --- 2. Realistic Ergonomic Rolling Chair (tucked slightly behind desk) ---
    const chX = cx;
    const chY = cy + 36;
    // 5-star chrome base & wheels
    ctx.strokeStyle = '#333955';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(chX, chY + 12); ctx.lineTo(chX - 24, chY + 26);
    ctx.moveTo(chX, chY + 12); ctx.lineTo(chX + 24, chY + 26);
    ctx.moveTo(chX, chY + 12); ctx.lineTo(chX - 10, chY + 30);
    ctx.moveTo(chX, chY + 12); ctx.lineTo(chX + 10, chY + 30);
    ctx.stroke();
    ctx.fillStyle = '#141724';
    [[-24, 26], [24, 26], [-10, 30], [10, 30]].forEach(([wx, wy]) => {
      ctx.beginPath(); ctx.arc(chX + wx, chY + wy, 4, 0, Math.PI * 2); ctx.fill();
    });
    // Chrome gas lift cylinder
    const liftGrad = ctx.createLinearGradient(chX - 4, 0, chX + 4, 0);
    liftGrad.addColorStop(0, '#444b66');
    liftGrad.addColorStop(0.5, '#adb6d6');
    liftGrad.addColorStop(1, '#31374d');
    ctx.fillStyle = liftGrad;
    ctx.fillRect(chX - 4, chY - 6, 8, 20);
    // Mesh backrest & padded seat (behind desk edge)
    const seatGrad = ctx.createLinearGradient(chX - 28, chY - 12, chX + 28, chY + 4);
    seatGrad.addColorStop(0, '#3a415e');
    seatGrad.addColorStop(1, '#1e2235');
    ctx.fillStyle = seatGrad;
    rr(ctx, chX - 27, chY - 10, 54, 14, 7);
    ctx.fill();
    // Armrests
    ctx.fillStyle = '#252a3f';
    rr(ctx, chX - 31, chY - 22, 6, 16, 3); ctx.fill();
    rr(ctx, chX + 25, chY - 22, 6, 16, 3); ctx.fill();

    // --- 3. Steel Frame Legs & Hanging Cable Management Tray ---
    // Subtle curved power cables beneath desk
    ctx.strokeStyle = 'rgba(20, 24, 38, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 42, cy + 12);
    ctx.quadraticCurveTo(cx - 24, cy + 36, cx - 2, cy + 28);
    ctx.quadraticCurveTo(cx + 22, cy + 20, cx + 38, cy + 44);
    ctx.stroke();

    // Steel modesty crossbar
    ctx.fillStyle = '#1f2334';
    ctx.fillRect(cx - 84, cy + 26, 168, 5);
    // Left & right brushed matte metal legs
    const legGradL = ctx.createLinearGradient(cx - 90, 0, cx - 78, 0);
    legGradL.addColorStop(0, '#202436');
    legGradL.addColorStop(0.45, '#464d68');
    legGradL.addColorStop(1, '#181b28');
    ctx.fillStyle = legGradL;
    rr(ctx, cx - 88, cy + 8, 9, 48, 2); ctx.fill();
    const legGradR = ctx.createLinearGradient(cx + 78, 0, cx + 90, 0);
    legGradR.addColorStop(0, '#202436');
    legGradR.addColorStop(0.45, '#464d68');
    legGradR.addColorStop(1, '#181b28');
    ctx.fillStyle = legGradR;
    rr(ctx, cx + 79, cy + 8, 9, 48, 2); ctx.fill();
    // Rubber floor pads
    ctx.fillStyle = '#0e1018';
    ctx.fillRect(cx - 90, cy + 54, 13, 4);
    ctx.fillRect(cx + 77, cy + 54, 13, 4);

    // --- 4. Realistic Walnut Wood-Grain Tabletop (3D angled perspective) ---
    // Top flat surface
    const woodTop = ctx.createLinearGradient(cx, cy - 22, cx, cy + 8);
    woodTop.addColorStop(0, '#7c5338');
    woodTop.addColorStop(0.45, '#6a442c');
    woodTop.addColorStop(1, '#543522');
    ctx.fillStyle = woodTop;
    ctx.beginPath();
    ctx.moveTo(cx - 88, cy - 18);
    ctx.lineTo(cx + 88, cy - 18);
    ctx.lineTo(cx + 98, cy + 6);
    ctx.lineTo(cx - 98, cy + 6);
    ctx.closePath();
    ctx.fill();

    // Realistic horizontal wood-grain striations
    ctx.strokeStyle = 'rgba(42, 24, 12, 0.28)';
    ctx.lineWidth = 1;
    for (let gi = 0; gi < 6; gi++) {
      const gy = cy - 15 + gi * 4;
      const spread = 88 + gi * 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - spread, gy);
      ctx.bezierCurveTo(cx - 32, gy + (gi % 2 ? 1.5 : -1.5), cx + 28, gy + (gi % 2 ? -1 : 1.5), cx + spread, gy);
      ctx.stroke();
    }
    // Warm bevel specular highlight along front lip
    ctx.fillStyle = 'rgba(255, 224, 186, 0.16)';
    ctx.fillRect(cx - 96, cy + 4, 192, 2);

    // Front thick wood apron edge
    const woodEdge = ctx.createLinearGradient(cx, cy + 6, cx, cy + 16);
    woodEdge.addColorStop(0, '#4b2f1d');
    woodEdge.addColorStop(1, '#2b190f');
    ctx.fillStyle = woodEdge;
    rr(ctx, cx - 98, cy + 6, 196, 10, 3);
    ctx.fill();

    // Stitched leather desk mat / mousepad
    ctx.fillStyle = '#1b1f30';
    rr(ctx, cx - 54, cy - 11, 108, 15, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    rr(ctx, cx - 51, cy - 9, 102, 11, 3);
    ctx.stroke();

    // --- 5. Realistic Slim-Bezel Monitor(s) on Brushed Aluminum Stand ---
    const drawMonitorPanel = (mx, my, mw, mh, mode) => {
      // Metallic stand & base
      const alum = ctx.createLinearGradient(mx + mw / 2 - 6, 0, mx + mw / 2 + 6, 0);
      alum.addColorStop(0, '#5a627d');
      alum.addColorStop(0.5, '#cbd3eb');
      alum.addColorStop(1, '#444b63');
      ctx.fillStyle = alum;
      ctx.fillRect(mx + mw / 2 - 5, my + mh, 10, 14);
      ctx.beginPath();
      ctx.ellipse(mx + mw / 2, my + mh + 15, 22, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Thin matte bezel casing
      ctx.fillStyle = '#151824';
      rr(ctx, mx - 3, my - 3, mw + 6, mh + 6, 5);
      ctx.fill();
      ctx.strokeStyle = '#3b425d';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Inner crisp glass screen
      ctx.fillStyle = '#090d1b';
      rr(ctx, mx, my, mw, mh, 3);
      ctx.fill();

      if (mode === 'developer') {
        // Editor top tab bar + colorful syntax-highlighted code
        ctx.fillStyle = '#13192f';
        ctx.fillRect(mx, my, mw, 9);
        ctx.fillStyle = '#ff5c70'; ctx.beginPath(); ctx.arc(mx + 6, my + 4.5, 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(mx + 12, my + 4.5, 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#b7ff70'; ctx.beginPath(); ctx.arc(mx + 18, my + 4.5, 2, 0, Math.PI * 2); ctx.fill();
        for (let l = 0; l < 5; l++) {
          const ly = my + 14 + l * 7.5;
          const lw = 16 + ((Math.sin(elapsed * 2.2 + l * 1.7 + idx) + 1) * 0.5) * (mw - 34);
          ctx.fillStyle = l % 3 === 0 ? '#52E5FF' : l % 3 === 1 ? '#B7FF70' : '#A78BFA';
          rr(ctx, mx + 7, ly, lw, 3.6, 1.5); ctx.fill();
        }
      } else if (mode === 'designer') {
        ctx.fillStyle = '#1a1430';
        ctx.fillRect(mx, my, mw, mh);
        ctx.strokeStyle = '#A78BFA';
        ctx.lineWidth = 1.5;
        rr(ctx, mx + 8, my + 8, mw - 16, 14, 3); ctx.stroke();
        ctx.fillStyle = 'rgba(167,139,250,0.45)';
        rr(ctx, mx + 8, my + 27, (mw - 22) * 0.48, 22, 3); ctx.fill();
        ctx.fillStyle = 'rgba(82,229,255,0.42)';
        rr(ctx, mx + 12 + (mw - 22) * 0.48, my + 27, (mw - 22) * 0.52, 22, 3); ctx.fill();
      } else if (mode === 'ghost') {
        const bx = mx + 10 + ((Math.sin(elapsed * 1.3 + idx) + 1) * 0.5) * (mw - 34);
        const by = my + 10 + ((Math.cos(elapsed * 1.0 + idx) + 1) * 0.5) * (mh - 24);
        ctx.fillStyle = '#B7FF70';
        rr(ctx, bx, by, 14, 9, 3); ctx.fill();
        ctx.fillStyle = '#6c7a74';
        ctx.font = 'bold 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('zZz...', mx + mw / 2, my + mh / 2 + 4);
        ctx.textAlign = 'left';
      } else {
        ctx.fillStyle = '#FF5C70';
        ctx.font = 'bold 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PROGRESS: 4%', mx + mw / 2, my + 21);
        ctx.textAlign = 'left';
        ctx.strokeStyle = '#FF5C70';
        ctx.lineWidth = 1.5;
        rr(ctx, mx + 12, my + 29, mw - 24, 10, 4); ctx.stroke();
        rr(ctx, mx + 14, my + 31, 8 + Math.abs(Math.sin(elapsed * 1.8)) * 5, 6, 3);
        ctx.fillStyle = '#FF5C70'; ctx.fill();
      }

      // Diagonal subtle glass reflection glare
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.moveTo(mx + 4, my);
      ctx.lineTo(mx + mw * 0.38, my);
      ctx.lineTo(mx + mw * 0.14, my + mh);
      ctx.lineTo(mx + 4, my + mh);
      ctx.closePath();
      ctx.fill();
    };

    const mw = pType === 'designer' ? 104 : 88;
    const mh = 54;
    const mx = cx - mw / 2;
    const my = cy - mh - 20;
    drawMonitorPanel(mx, my, mw, mh, pType);

    // Extra side vertical/laptop display for Maya (developer)
    if (pType === 'developer') {
      drawMonitorPanel(cx - 88, cy - 58, 34, 42, 'developer');
    }

    // --- 6. Warm Articulated Architect Desk Lamp ---
    const lampBaseX = cx - 72;
    const lampBaseY = cy - 6;
    // Soft warm pool of light falling onto wood tabletop
    const warmPool = ctx.createRadialGradient(lampBaseX + 18, lampBaseY + 2, 2, lampBaseX + 18, lampBaseY + 2, 48);
    warmPool.addColorStop(0, 'rgba(255, 224, 150, 0.28)');
    warmPool.addColorStop(1, 'rgba(255, 224, 150, 0)');
    ctx.fillStyle = warmPool;
    ctx.beginPath();
    ctx.ellipse(lampBaseX + 18, lampBaseY + 2, 48, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6f7796';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(lampBaseX, lampBaseY);
    ctx.lineTo(lampBaseX - 8, lampBaseY - 26);
    ctx.lineTo(lampBaseX + 12, lampBaseY - 40);
    ctx.stroke();
    ctx.fillStyle = '#33384f';
    ctx.beginPath();
    ctx.ellipse(lampBaseX, lampBaseY + 1, 9, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2d3247';
    ctx.beginPath();
    ctx.moveTo(lampBaseX + 6, lampBaseY - 44);
    ctx.lineTo(lampBaseX + 22, lampBaseY - 34);
    ctx.lineTo(lampBaseX + 10, lampBaseY - 31);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe299';
    ctx.beginPath(); ctx.arc(lampBaseX + 14, lampBaseY - 33, 3.5, 0, Math.PI * 2); ctx.fill();

    // --- 7. Mechanical Keyboard, Wireless Mouse & Notebooks ---
    ctx.fillStyle = '#2c3148';
    rr(ctx, cx - 34, cy - 6, 46, 9, 2); ctx.fill();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.65;
    for (let k = 0; k < 8; k++) ctx.fillRect(cx - 31 + k * 5, cy - 4, 3.5, 2.5);
    ctx.globalAlpha = 1;
    // Curved ergonomic mouse
    ctx.fillStyle = '#dfe5f5';
    ctx.beginPath(); ctx.ellipse(cx + 25, cy - 2, 5.5, 3.8, -0.1, 0, Math.PI * 2); ctx.fill();

    // Spiral notebook & pen on right side
    ctx.fillStyle = '#f2ede2';
    ctx.beginPath();
    ctx.moveTo(cx + 46, cy - 12);
    ctx.lineTo(cx + 70, cy - 12);
    ctx.lineTo(cx + 76, cy - 1);
    ctx.lineTo(cx + 52, cy - 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff5c70';
    ctx.fillRect(cx + 53, cy - 9, 14, 1.5);
    ctx.fillStyle = '#7e86a8';
    ctx.fillRect(cx + 54, cy - 6, 12, 1);

    // Ceramic coffee mug with curved handle & soft wisps of steam
    const cupX = cx + 76;
    const cupY = cy - 12;
    const mugGrad = ctx.createLinearGradient(cupX - 5, 0, cupX + 5, 0);
    mugGrad.addColorStop(0, '#ebe6df');
    mugGrad.addColorStop(0.5, '#ffffff');
    mugGrad.addColorStop(1, '#cfc7bc');
    ctx.fillStyle = mugGrad;
    rr(ctx, cupX - 5, cupY, 10, 12, 3); ctx.fill();
    ctx.strokeStyle = '#d9d2c8';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(cupX + 5, cupY + 6, 3.2, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.fillStyle = '#6f4022';
    ctx.beginPath(); ctx.ellipse(cupX, cupY + 1.5, 4, 1.8, 0, 0, Math.PI * 2); ctx.fill();
    if (!reduceMotion && idx !== 2) {
      for (let s = 0; s < 2; s++) {
        const st = (elapsed * 0.45 + idx * 0.35 + s * 0.5) % 1;
        ctx.strokeStyle = `rgba(255, 250, 244, ${(1 - st) * 0.45})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        const sy = cupY - 2 - st * 22;
        ctx.moveTo(cupX - 2 + Math.sin(elapsed * 2.5 + s) * 2, sy);
        ctx.quadraticCurveTo(cupX + 4, sy - 5, cupX - 1, sy - 10);
        ctx.stroke();
      }
    }

    ctx.restore();

    // Register clickable monitor
    hitBoxes.push({
      id: `monitor-${member ? member.id : idx}`,
      memberId: member ? member.id : null,
      type: 'monitor',
      label: member ? `${member.name.toUpperCase()}'S WORKSTATION` : `WORKSTATION ${idx + 1}`,
      hint: member ? `Click to inspect ${member.name}'s screen & contribution stats.` : 'Empty workstation',
      x: mx - 6 + ox,
      y: my - 6 + oy,
      w: mw + 12,
      h: mh + 34
    });
  }

  function drawEvidenceTable(cx, cy, ox, oy) {
    ctx.save();
    // Spotlight cone during Investigation mood
    if (mood === 'investigation') {
      const cone = ctx.createLinearGradient(cx, 0, cx, cy + 90);
      cone.addColorStop(0, 'rgba(82, 229, 255, 0.24)');
      cone.addColorStop(0.7, 'rgba(255, 92, 112, 0.14)');
      cone.addColorStop(1, 'rgba(255, 92, 112, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(cx - 50, 0);
      ctx.lineTo(cx + 50, 0);
      ctx.lineTo(cx + 250, cy + 90);
      ctx.lineTo(cx - 250, cy + 90);
      ctx.closePath();
      ctx.fill();
    }

    // Grounded soft elliptical table shadow
    const sh = ctx.createRadialGradient(cx, cy + 36, 20, cx, cy + 36, 152);
    sh.addColorStop(0, 'rgba(0, 0, 0, 0.6)');
    sh.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 36, 148, 52, 0, 0, Math.PI * 2);
    ctx.fill();

    // Brushed chrome pedestal base & center column
    const chrome = ctx.createLinearGradient(cx - 18, 0, cx + 18, 0);
    chrome.addColorStop(0, '#3a4158');
    chrome.addColorStop(0.45, '#bfc9e6');
    chrome.addColorStop(1, '#262b3d');
    ctx.fillStyle = chrome;
    ctx.fillRect(cx - 12, cy + 8, 24, 34);
    ctx.beginPath();
    ctx.ellipse(cx, cy + 40, 56, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Thick beveled walnut tabletop rim
    ctx.fillStyle = '#362115';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 9, 132, 48, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glossy rich walnut conference surface
    const tblGrad = ctx.createLinearGradient(cx - 110, cy - 38, cx + 110, cy + 40);
    tblGrad.addColorStop(0, '#85593c');
    tblGrad.addColorStop(0.48, '#6b452c');
    tblGrad.addColorStop(1, '#4c301e');
    ctx.fillStyle = tblGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 132, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = mood === 'investigation' ? '#FF5C70' : '#a97954';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Subtle sheen reflection oval across tabletop
    ctx.fillStyle = 'rgba(255, 240, 220, 0.08)';
    ctx.beginPath();
    ctx.ellipse(cx - 24, cy - 16, 76, 16, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Open laptop, printed sheets & coffee cups resting realistically on the table
    // Printed paper doc (left)
    ctx.save();
    ctx.translate(cx - 72, cy - 4);
    ctx.rotate(-0.2);
    ctx.fillStyle = '#f4f0e8';
    rr(ctx, -18, -11, 36, 22, 2); ctx.fill();
    ctx.fillStyle = '#8e94ab';
    ctx.fillRect(-13, -6, 24, 2);
    ctx.fillRect(-13, -1, 18, 2);
    ctx.fillRect(-13, 4, 21, 2);
    ctx.restore();

    // Sleek open laptop (right)
    ctx.fillStyle = '#252a3f';
    rr(ctx, cx + 48, cy - 4, 34, 14, 3); ctx.fill();
    ctx.fillStyle = '#0c1328';
    rr(ctx, cx + 51, cy - 22, 28, 19, 3); ctx.fill();
    ctx.strokeStyle = '#52E5FF';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Central recessed glowing glass disc & floating hologram ring
    const pulse = reduceMotion ? 1 : 0.94 + Math.sin(elapsed * 2.8) * 0.06;
    ctx.fillStyle = 'rgba(12, 20, 38, 0.85)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 46, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = mood === 'investigation' ? '#FF5C70' : '#52E5FF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 5, 42 * pulse, 14 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = mood === 'investigation' ? '#FF5C70' : '#B7FF70';
    ctx.font = 'bold 9px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(mood === 'investigation' ? 'EMERGENCY VOTE' : 'MEETING TABLE', cx, cy + 3);
    ctx.textAlign = 'left';

    ctx.restore();

    hitBoxes.push({
      id: 'evidence-table',
      type: 'object',
      label: 'CONFERENCE & EVIDENCE TABLE',
      hint: 'Click to jump straight into the Investigation Room.',
      x: cx - 134 + ox,
      y: cy - 48 + oy,
      w: 268,
      h: 96
    });
  }

  /* -------------------------------------------------------------------
     CUTE 3D CLAY-STYLE CARTOON CHARACTERS
     Soft rounded skin gradients, rosy cheeks, glossy eyes, sculpted hair,
     cozy sweaters with rolled cuffs, relaxed trousers & chunky sneakers.
     ------------------------------------------------------------------- */
  function getCartoonStyle(member) {
    const p = member ? member.personality : 'developer';
    const av = member ? member.avatar : 'hoodie-cyan';
    if (p === 'designer' || av === 'beret-purple') {
      return {
        hair: '#3d2a26', hairHighlight: '#6b4d46', longHair: true, hairStyle: 'long-part',
        skin: '#ffe1cc', skinShadow: '#efc0a3',
        top: '#f4e3d7', topShadow: '#dbc2b2', cuff: '#faf0e8',
        pants: '#58697c', shoe: '#e88b76', isDress: false, accessory: av
      };
    }
    if (p === 'ghost' || av === 'ghost-green') {
      return {
        hair: '#2f2928', hairHighlight: '#544a48', longHair: false, hairStyle: 'bangs',
        skin: '#ffe4cf', skinShadow: '#f0c4a6',
        top: '#e7f4ea', topShadow: '#bfd6c6', cuff: '#f4fbf5',
        pants: '#c59d65', shoe: '#f4f0e8', isDress: false, accessory: av
      };
    }
    if (p === 'ceo' || av === 'ceo-red') {
      return {
        hair: '#3a2b26', hairHighlight: '#634c44', longHair: false, hairStyle: 'swoop',
        skin: '#fddbc4', skinShadow: '#e6b798',
        top: '#dfd0c4', topShadow: '#bfa998', cuff: '#eee4dc',
        pants: '#45596b', shoe: '#e4ded6', isDress: false, accessory: av
      };
    }
    if (av === 'beanie-pink') {
      return {
        hair: '#432e29', hairHighlight: '#735048', longHair: true, hairStyle: 'long-part',
        skin: '#ffe2cd', skinShadow: '#ecc0a4',
        top: '#f8d26a', topShadow: '#dca83e', cuff: '#ffe59c',
        pants: '#4f5d73', shoe: '#e06338', isDress: true, accessory: av
      };
    }
    return {
      hair: '#362724', hairHighlight: '#5e4640', longHair: true, hairStyle: 'wavy-bob',
      skin: '#ffe1cc', skinShadow: '#edc0a3',
      top: '#d4ecf4', topShadow: '#a7cddb', cuff: '#eef8fc',
      pants: '#495a6e', shoe: '#f5f2ed', isDress: false, accessory: av
    };
  }

  function drawCharacterSprite(g, member, x, y, scale, animState, phase, facing) {
    const st = getCartoonStyle(member);
    const accent = member ? member.color : '#52E5FF';
    const isGhost = animState === 'ghosting';

    g.save();
    g.translate(x, y);
    g.scale(facing < 0 ? -scale : scale, scale);
    if (isGhost) {
      g.globalAlpha = 0.62 + Math.sin(phase * 2.8) * 0.2;
    }

    const bob =
      animState === 'celebrating' ? -Math.abs(Math.sin(phase * 7.5)) * 7.5 :
      animState === 'walking' ? -Math.abs(Math.sin(phase * 6.5)) * 2.4 :
      animState === 'panicking' ? Math.sin(phase * 22) * 1.4 :
      Math.sin(phase * 2.2) * 1.0;

    const swing = animState === 'walking' ? Math.sin(phase * 6.5) * 3.8 : 0;

    // Soft grounded shadow under shoes
    const sh = g.createRadialGradient(0, 22, 2, 0, 22, 13);
    sh.addColorStop(0, 'rgba(6, 8, 20, 0.48)');
    sh.addColorStop(1, 'rgba(6, 8, 20, 0)');
    g.fillStyle = sh;
    g.beginPath();
    g.ellipse(0, 22, 13, 4.2, 0, 0, Math.PI * 2);
    g.fill();

    // --- Back Long Hair Volume (behind shoulders) ---
    if (st.longHair) {
      const hGrad = g.createRadialGradient(-4, -14 + bob, 2, 0, -4 + bob, 22);
      hGrad.addColorStop(0, st.hairHighlight);
      hGrad.addColorStop(0.55, st.hair);
      hGrad.addColorStop(1, '#231715');
      g.fillStyle = hGrad;
      g.beginPath();
      g.moveTo(-13, -15 + bob);
      g.quadraticCurveTo(-18, -2 + bob, -15, 7 + bob);
      g.quadraticCurveTo(-8, 12 + bob, 0, 9 + bob);
      g.quadraticCurveTo(8, 12 + bob, 15, 7 + bob);
      g.quadraticCurveTo(18, -2 + bob, 13, -15 + bob);
      g.closePath();
      g.fill();
    }

    // --- Legs & Chunky Rounded Sneakers ---
    const drawShoe = (sx, sy) => {
      // Shoe sole
      g.fillStyle = '#ddd7cf';
      g.beginPath(); g.ellipse(sx + 1, sy + 2.2, 5.4, 2.2, 0, 0, Math.PI * 2); g.fill();
      // Shoe rounded upper
      const sGrad = g.createRadialGradient(sx - 1, sy - 1.5, 0.5, sx + 0.5, sy, 6);
      sGrad.addColorStop(0, '#ffffff');
      sGrad.addColorStop(0.35, st.shoe);
      sGrad.addColorStop(1, '#8c8177');
      g.fillStyle = sGrad;
      g.beginPath(); g.ellipse(sx + 0.8, sy + 0.2, 5.0, 3.3, 0, 0, Math.PI * 2); g.fill();
    };

    if (st.isDress) {
      // Cute bare legs + socks + rounded shoes
      g.fillStyle = st.skin;
      rr(g, -6 + swing * 0.7, 9, 4.2, 10, 2); g.fill();
      rr(g, 2 - swing * 0.7, 9, 4.2, 10, 2); g.fill();
      g.fillStyle = '#ffffff';
      rr(g, -6.2 + swing * 0.7, 15, 4.6, 3.5, 1.5); g.fill();
      rr(g, 1.8 - swing * 0.7, 15, 4.6, 3.5, 1.5); g.fill();
      drawShoe(-4 + swing, 19.2);
      drawShoe(4.2 - swing, 19.2);
    } else {
      // Soft rounded trousers with rolled cuffs
      const pGrad = g.createLinearGradient(-8, 8, 8, 19);
      pGrad.addColorStop(0, st.pants);
      pGrad.addColorStop(1, '#2b3445');
      g.fillStyle = pGrad;
      rr(g, -7.8 + swing * 0.7, 7 + bob * 0.15, 6.8, 11, 3); g.fill();
      rr(g, 1.0 - swing * 0.7, 7 + bob * 0.15, 6.8, 11, 3); g.fill();
      // Rolled pants cuffs
      g.fillStyle = 'rgba(255,255,255,0.16)';
      rr(g, -8.1 + swing * 0.7, 15.2, 7.4, 3, 1.5); g.fill();
      rr(g, 0.7 - swing * 0.7, 15.2, 7.4, 3, 1.5); g.fill();
      drawShoe(-4.3 + swing, 19.2);
      drawShoe(4.5 - swing, 19.2);
    }

    // --- Cozy Sweater / Dress Torso (3D Clay Shading) ---
    const topGrad = g.createRadialGradient(-4, -3 + bob, 2, 0, 2 + bob, 16);
    topGrad.addColorStop(0, '#ffffff');
    topGrad.addColorStop(0.28, st.top);
    topGrad.addColorStop(1, st.topShadow);
    g.fillStyle = topGrad;
    if (st.isDress) {
      g.beginPath();
      g.moveTo(-8, -5 + bob);
      g.lineTo(8, -5 + bob);
      g.quadraticCurveTo(13, 10 + bob, 12, 13 + bob);
      g.quadraticCurveTo(0, 15 + bob, -12, 13 + bob);
      g.quadraticCurveTo(-13, 10 + bob, -8, -5 + bob);
      g.closePath();
      g.fill();
    } else {
      rr(g, -9.8, -5.5 + bob, 19.6, 15.5, 6.5);
      g.fill();
    }

    // Subtle neon accent ribbon / sweater neck rib / CEO tie
    g.fillStyle = st.cuff;
    g.beginPath();
    g.ellipse(0, -5 + bob, 6.5, 2.8, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = accent;
    g.lineWidth = 1.1;
    g.globalAlpha = isGhost ? 0.5 : 0.7;
    g.beginPath();
    g.ellipse(0, -4.8 + bob, 5.2, 2.0, 0, 0, Math.PI);
    g.stroke();
    g.globalAlpha = isGhost ? 0.65 : 1;

    if (member && member.personality === 'ceo') {
      // Cute mini tie on sweater
      g.fillStyle = '#FF5C70';
      g.beginPath();
      g.moveTo(-1.5, -3 + bob); g.lineTo(1.5, -3 + bob);
      g.lineTo(2.4, 4.5 + bob); g.lineTo(0, 7 + bob); g.lineTo(-2.4, 4.5 + bob);
      g.closePath();
      g.fill();
    }

    // --- Soft Arms with Rolled Cuffs & Cute Rounded Hands ---
    const leftArmLift = animState === 'celebrating' ? -9 : animState === 'typing' ? Math.sin(phase * 15) * 2.2 : 0;
    const rightArmLift = animState === 'celebrating' ? -9 : animState === 'typing' ? -Math.sin(phase * 15) * 2.2 : 0;
    const drawArm = (side, lift) => {
      const ax = side * 10.6;
      const ay = -1.5 + bob + lift * 0.4;
      g.fillStyle = topGrad;
      g.beginPath();
      g.ellipse(ax, ay + 3.2, 3.6, 6.2, side * 0.2, 0, Math.PI * 2);
      g.fill();
      // Cozy rolled cuff
      g.fillStyle = st.cuff;
      g.beginPath();
      g.ellipse(ax + side * 0.8, ay + 6.8, 3.9, 2.2, 0, 0, Math.PI * 2);
      g.fill();
      // Little warm hand
      g.fillStyle = st.skin;
      g.beginPath();
      g.arc(ax + side * 1.0, ay + 9.2, 2.6, 0, Math.PI * 2);
      g.fill();
    };
    drawArm(-1, leftArmLift);
    drawArm(1, rightArmLift);

    // --- Cute Rounded Ears ---
    const headY = -16.5 + bob;
    [-11.8, 11.8].forEach((ex) => {
      const earGrad = g.createRadialGradient(ex - 0.8, headY + 0.5, 0.5, ex, headY + 1, 4);
      earGrad.addColorStop(0, st.skin);
      earGrad.addColorStop(1, st.skinShadow);
      g.fillStyle = earGrad;
      g.beginPath(); g.arc(ex, headY + 1, 3.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(235, 130, 120, 0.35)';
      g.beginPath(); g.arc(ex, headY + 1.2, 1.8, 0, Math.PI * 2); g.fill();
    });

    // --- Sculpted Clay-Shaded Round Head ---
    const skinGrad = g.createRadialGradient(-4, headY - 4.5, 2, 0, headY, 15);
    skinGrad.addColorStop(0, '#fff0e4');
    skinGrad.addColorStop(0.55, st.skin);
    skinGrad.addColorStop(1, st.skinShadow);
    g.fillStyle = skinGrad;
    g.beginPath();
    g.ellipse(0, headY, 12.2, 11.2, 0, 0, Math.PI * 2);
    g.fill();

    // --- Rosy Blushing Cheeks (signature cute look!) ---
    [-6.6, 6.6].forEach((cx) => {
      const blush = g.createRadialGradient(cx, headY + 3.2, 0.5, cx, headY + 3.2, 4.2);
      blush.addColorStop(0, 'rgba(255, 125, 125, 0.52)');
      blush.addColorStop(1, 'rgba(255, 125, 125, 0)');
      g.fillStyle = blush;
      g.beginPath(); g.arc(cx, headY + 3.2, 4.2, 0, Math.PI * 2); g.fill();
    });

    // --- Expressive Eyebrows, Glossy Dark Eyes & Warm Smile ---
    const blink = Math.sin(phase * 0.85 + (member ? member.name.length * 1.3 : 1)) > 0.96;
    // Eyebrows
    g.strokeStyle = '#382622';
    g.lineWidth = 1.6;
    g.lineCap = 'round';
    const browLift = animState === 'panicking' ? -1.8 : animState === 'celebrating' ? -1.0 : 0;
    g.beginPath();
    g.moveTo(-7.2, headY - 4.6 + browLift); g.quadraticCurveTo(-4.8, headY - 5.9 + browLift, -2.6, headY - 4.6 + browLift);
    g.moveTo(2.6, headY - 4.6 + browLift); g.quadraticCurveTo(4.8, headY - 5.9 + browLift, 7.2, headY - 4.6 + browLift);
    g.stroke();

    // Eyes
    if (blink) {
      g.strokeStyle = '#2b1c19';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(-6.6, headY); g.quadraticCurveTo(-4.6, headY + 1.4, -2.6, headY);
      g.moveTo(2.6, headY); g.quadraticCurveTo(4.6, headY + 1.4, 6.6, headY);
      g.stroke();
    } else if (animState === 'celebrating') {
      g.strokeStyle = '#2b1c19';
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(-6.6, headY + 0.8); g.quadraticCurveTo(-4.6, headY - 2.6, -2.6, headY + 0.8);
      g.moveTo(2.6, headY + 0.8); g.quadraticCurveTo(4.6, headY - 2.6, 6.6, headY + 0.8);
      g.stroke();
    } else {
      const eyeR = animState === 'panicking' ? 2.5 : 2.1;
      [-4.6, 4.6].forEach((ex) => {
        g.fillStyle = '#241816';
        g.beginPath(); g.ellipse(ex, headY, eyeR, eyeR * 1.12, 0, 0, Math.PI * 2); g.fill();
        // Big warm twinkle highlight
        g.fillStyle = '#ffffff';
        g.beginPath(); g.arc(ex - 0.7, headY - 0.8, 0.75, 0, Math.PI * 2); g.fill();
      });
    }

    // Tiny button nose dot
    g.fillStyle = 'rgba(205, 130, 105, 0.5)';
    g.beginPath(); g.ellipse(0, headY + 2.3, 1.3, 0.9, 0, 0, Math.PI * 2); g.fill();

    // Mouth
    g.strokeStyle = '#7c4740';
    g.lineWidth = 1.4;
    if (animState === 'panicking') {
      g.fillStyle = '#7c4740';
      g.beginPath(); g.ellipse(0, headY + 6.1, 2.3, 2.0, 0, 0, Math.PI * 2); g.fill();
    } else {
      g.beginPath();
      g.arc(0, headY + 4.3, 3.0, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
    }

    // --- Soft Sculpted Hair Cap & Bangs ---
    const capGrad = g.createRadialGradient(-4, headY - 12, 2, 0, headY - 6, 18);
    capGrad.addColorStop(0, st.hairHighlight);
    capGrad.addColorStop(0.55, st.hair);
    capGrad.addColorStop(1, '#241715');
    g.fillStyle = capGrad;

    if (st.hairStyle === 'swoop') {
      g.beginPath();
      g.arc(0, headY - 2, 12.6, Math.PI * 0.95, Math.PI * 2.05);
      g.quadraticCurveTo(10, headY - 16, 2, headY - 15.5);
      g.quadraticCurveTo(-8, headY - 16, -12.6, headY - 3);
      g.closePath();
      g.fill();
      // Stylish front swoop curl
      g.beginPath();
      g.moveTo(-11, headY - 6);
      g.quadraticCurveTo(-2, headY - 14, 9, headY - 7);
      g.quadraticCurveTo(2, headY - 5, -5, headY - 9);
      g.closePath();
      g.fill();
    } else if (st.hairStyle === 'long-part') {
      // Soft middle-part bangs curving around face
      g.beginPath();
      g.arc(0, headY - 2, 12.8, Math.PI * 0.96, Math.PI * 2.04);
      g.quadraticCurveTo(7, headY - 12, 0, headY - 9.5);
      g.quadraticCurveTo(-7, headY - 12, -12.8, headY - 2);
      g.closePath();
      g.fill();
    } else {
      // Cute rounded boyish/bob bangs
      g.beginPath();
      g.arc(0, headY - 2, 12.8, Math.PI * 0.95, Math.PI * 2.05);
      g.quadraticCurveTo(8, headY - 4, 5, headY - 9);
      g.quadraticCurveTo(0, headY - 5, -3, headY - 9.5);
      g.quadraticCurveTo(-8, headY - 5, -12.6, headY - 2);
      g.closePath();
      g.fill();
    }

    // Subtle soft glossy hair highlight arc
    g.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    g.lineWidth = 2;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(0, headY - 3, 9.6, Math.PI * 1.18, Math.PI * 1.52);
    g.stroke();

    // Optional cute accessories (keeping face clearly visible!)
    if (st.accessory === 'headphones' && member && member.personality === 'developer') {
      g.strokeStyle = accent;
      g.lineWidth = 2.6;
      g.beginPath();
      g.arc(0, headY - 1, 13.4, Math.PI * 1.08, Math.PI * 1.92);
      g.stroke();
      g.fillStyle = '#252b44';
      rr(g, -15, headY - 2.5, 4, 8, 2); g.fill();
      rr(g, 11, headY - 2.5, 4, 8, 2); g.fill();
    } else if (st.accessory === 'beret') {
      g.fillStyle = '#A78BFA';
      g.beginPath();
      g.ellipse(-2, headY - 11.5, 11.5, 4.8, -0.18, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#dcd0ff';
      g.beginPath(); g.arc(-2, headY - 16, 2, 0, Math.PI * 2); g.fill();
    } else if (st.accessory === 'glasses') {
      g.strokeStyle = '#d49d35';
      g.lineWidth = 1.4;
      g.beginPath(); g.arc(-4.6, headY, 3.6, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(4.6, headY, 3.6, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(-1, headY); g.lineTo(1, headY); g.stroke();
    }

    g.restore();
  }

  function drawActors(ox, oy) {
    // Sort by y for natural depth overlapping
    const sorted = [...actors].sort((a, b) => a.y - b.y);
    sorted.forEach((a) => {
      const sx = a.x + ox;
      const sy = a.y + oy;
      const isHovered = hoveredHit && hoveredHit.id === `actor-${a.id}`;

      if (isHovered) {
        ctx.save();
        ctx.strokeStyle = '#B7FF70';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(sx, sy + 28, 28, 10, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      drawCharacterSprite(ctx, a.member, sx, sy, 2.0, a.state, elapsed + a.walkPhase, a.facing);

      // Soft rounded nameplate hovering cleanly above hair
      ctx.save();
      ctx.font = 'bold 9.5px "Space Grotesk", system-ui, sans-serif';
      const label = a.member.name.toUpperCase();
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(12, 16, 36, 0.72)';
      rr(ctx, sx - tw / 2 - 10, sy - 92, tw + 20, 20, 10);
      ctx.fill();
      ctx.strokeStyle = a.member.color;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#F5F5FA';
      ctx.textAlign = 'center';
      ctx.fillText(label, sx, sy - 78.5);
      ctx.restore();

      // Floating status/exclamation bubble
      if (a.bubble && a.bubbleTimer > 0) {
        ctx.save();
        const bw = Math.max(28, a.bubble.length * 8 + 14);
        ctx.fillStyle = a.bubble === '!' ? '#FF5C70' : '#B7FF70';
        rr(ctx, sx + 18, sy - 110, bw, 22, 11);
        ctx.fill();
        ctx.fillStyle = '#090B18';
        ctx.font = 'bold 10px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(a.bubble, sx + 18 + bw / 2, sy - 95);
        ctx.restore();
      }

      hitBoxes.push({
        id: `actor-${a.id}`,
        memberId: a.id,
        type: 'character',
        label: `${a.member.name.toUpperCase()} — ${App.Data.PERSONALITIES[a.member.personality]?.label || ''}`,
        hint: `"${a.member.quote}" • Click for profile & stats.`,
        x: sx - 36,
        y: sy - 72,
        w: 72,
        h: 118
      });
    });
  }

  function drawForegroundDust(ox, oy) {
    ctx.save();
    ctx.translate(ox * 1.18, oy * 1.12);
    dust.forEach((d) => {
      ctx.globalAlpha = d.alpha;
      ctx.fillStyle = mood === 'chaos' ? '#FF5C70' : d.color;
      ctx.fillRect(Math.floor(d.x), Math.floor(d.y), d.r, d.r);
    });
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function updateSimulation(dt) {
    elapsed += dt;

    // Keyboard panning (ignored while typing in form fields)
    const tag = document.activeElement ? document.activeElement.tagName : '';
    const typingInInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (!typingInInput) {
      const panSpeed = 480 * dt;
      if (heldKeys.has('ArrowLeft') || heldKeys.has('KeyA')) cam.tx -= panSpeed;
      if (heldKeys.has('ArrowRight') || heldKeys.has('KeyD')) cam.tx += panSpeed;
      if (heldKeys.has('ArrowUp') || heldKeys.has('KeyW')) cam.ty -= panSpeed;
      if (heldKeys.has('ArrowDown') || heldKeys.has('KeyS')) cam.ty += panSpeed;
      clampTarget();
    }

    // Smooth camera lerp + subtle mouse parallax
    const ease = reduceMotion ? 1 : Math.min(1, dt * 6);
    cam.x += (cam.tx - cam.x) * ease;
    cam.y += (cam.ty - cam.y) * ease;
    cam.smoothMX += (cam.mouseX - cam.smoothMX) * Math.min(1, dt * 4);
    cam.smoothMY += (cam.mouseY - cam.smoothMY) * Math.min(1, dt * 4);

    if (reduceMotion) return;

    // Clouds & dust
    clouds.forEach((c) => {
      c.x += c.speed * dt;
      if (c.x > WORLD_W + 120) c.x = -c.w - 40;
    });
    dust.forEach((d) => {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.y < -10) { d.y = WORLD_H + 10; d.x = Math.random() * WORLD_W; }
      if (d.x < -10) d.x = WORLD_W + 10;
      if (d.x > WORLD_W + 10) d.x = -10;
    });

    // Shooting star
    if (shootingStar.active) {
      shootingStar.x += shootingStar.vx * dt;
      shootingStar.y += shootingStar.vy * dt;
      shootingStar.life -= dt;
      if (shootingStar.life <= 0) {
        shootingStar.active = false;
        shootingStar.cooldown = 7 + Math.random() * 8;
      }
    } else {
      shootingStar.cooldown -= dt;
      if (shootingStar.cooldown <= 0) {
        shootingStar.active = true;
        shootingStar.x = 200 + Math.random() * 900;
        shootingStar.y = 40 + Math.random() * 90;
        shootingStar.vx = 380;
        shootingStar.vy = 140;
        shootingStar.life = 1.4;
      }
    }

    // Autonomous pixel character AI
    actors.forEach((a) => {
      if (a.bubbleTimer > 0) a.bubbleTimer -= dt;
      const dx = a.tx - a.x;
      const dy = a.ty - a.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 6) {
        const speed = a.state === 'panicking' ? 115 : 68;
        a.x += (dx / dist) * speed * dt;
        a.y += (dy / dist) * speed * dt;
        a.facing = dx < -1 ? -1 : 1;
        if (a.state !== 'ghosting') a.state = 'walking';
        a.walkPhase += dt * 1.4;
      } else {
        a.timer -= dt;
        if (a.state === 'walking') {
          const atDesk = Math.hypot(a.x - a.desk.x, a.y - (a.desk.y + 48)) < 26;
          a.state = a.member.personality === 'ghost' && Math.random() > 0.45
            ? 'ghosting'
            : atDesk ? 'typing' : 'idle';
        }
        if (a.timer <= 0 && mood !== 'investigation') {
          const goDesk = Math.random() < 0.55;
          if (goDesk) {
            a.tx = a.desk.x;
            a.ty = a.desk.y + 48;
            a.timer = 5 + Math.random() * 5;
          } else {
            const wp = WAYPOINTS[Math.floor(Math.random() * WAYPOINTS.length)];
            a.tx = wp.x + (Math.random() * 60 - 30);
            a.ty = wp.y + (Math.random() * 30 - 15);
            a.timer = wp.dur + Math.random() * 3;
          }
          if (a.member.personality === 'ghost' && Math.random() < 0.35) {
            a.bubble = 'brb';
            a.bubbleTimer = 2.2;
          }
        }
      }
    });
  }

  function renderFrame() {
    hitBoxes = [];
    // Expressive mouse-follow parallax + subtle living drift so background story breathes left/right/up/down
    const driftX = reduceMotion || isDragging ? 0 : Math.sin(elapsed * 0.22) * 34;
    const driftY = reduceMotion || isDragging ? 0 : Math.cos(elapsed * 0.17) * 14;
    const ox = Math.round(width * 0.5 - cam.x - cam.smoothMX * 56 + driftX);
    const oy = Math.round(height * 0.5 - cam.y - cam.smoothMY * 34 + driftY);

    drawSky(ox, oy);
    drawBackWall(ox, oy);
    drawFloorAndLabProps(ox, oy);
    drawActors(ox, oy);
    drawForegroundDust(ox, oy);

    // Subtle hover highlight on interactive objects
    if (hoveredHit && hoveredHit.type !== 'character') {
      ctx.save();
      ctx.strokeStyle = '#52E5FF';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(hoveredHit.x, hoveredHit.y, hoveredHit.w, hoveredHit.h);
      ctx.restore();
    }
  }

  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    updateSimulation(dt);
    renderFrame();
    rafId = requestAnimationFrame(loop);
  }

  function findHit(px, py) {
    // Check from top-most (characters drawn last) to background
    for (let i = hitBoxes.length - 1; i >= 0; i--) {
      const h = hitBoxes[i];
      if (px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h) {
        return h;
      }
    }
    return null;
  }

  function updateTooltip(hit, clientX, clientY) {
    if (!tooltip) return;
    if (!hit) {
      tooltip.hidden = true;
      return;
    }
    tooltip.innerHTML = `<strong>${hit.label}</strong>${hit.hint}`;
    tooltip.hidden = false;
    const x = Math.min(window.innerWidth - 270, clientX + 16);
    const y = Math.min(window.innerHeight - 90, clientY + 14);
    tooltip.style.left = `${Math.max(8, x)}px`;
    tooltip.style.top = `${Math.max(8, y)}px`;
  }

  function bindEvents() {
    window.addEventListener('resize', resize);

    window.addEventListener('keydown', (e) => {
      heldKeys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      heldKeys.delete(e.code);
    });

    canvas.addEventListener('pointerdown', (e) => {
      isDragging = true;
      dragMoved = false;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      camStartX = cam.tx;
      camStartY = cam.ty;
      canvas.classList.add('is-dragging');
      canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener('pointermove', (e) => {
      cam.mouseX = (e.clientX / width - 0.5) * 2;
      cam.mouseY = (e.clientY / height - 0.5) * 2;
      if (isDragging) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        if (Math.hypot(dx, dy) > 5) dragMoved = true;
        cam.tx = camStartX - dx;
        cam.ty = camStartY - dy;
        clampTarget();
        updateTooltip(null);
      } else {
        hoveredHit = findHit(e.clientX, e.clientY);
        canvas.classList.toggle('is-hovering-interactive', !!hoveredHit);
        updateTooltip(hoveredHit, e.clientX, e.clientY);
      }
    });

    canvas.addEventListener('pointerup', (e) => {
      if (!isDragging) return;
      isDragging = false;
      canvas.classList.remove('is-dragging');
      if (!dragMoved) {
        const hit = findHit(e.clientX, e.clientY);
        if (hit && onInteractCallback) {
          onInteractCallback(hit);
        }
      }
    });

    canvas.addEventListener('pointerleave', () => {
      hoveredHit = null;
      updateTooltip(null);
    });
  }

  function init(options = {}) {
    canvas = document.getElementById('lab-canvas');
    tooltip = document.getElementById('lab-tooltip');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    onInteractCallback = options.onInteract || null;
    reduceMotion = !!options.reduceMotion;

    initParticles();
    syncActors();
    resize();
    bindEvents();

    if (!rafId) {
      rafId = requestAnimationFrame(loop);
    }
  }

  function drawAvatarPortrait(targetCanvas, member) {
    if (!targetCanvas || !member) return;
    const c = targetCanvas.getContext('2d');
    c.imageSmoothingEnabled = true;
    c.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    // Soft warm studio portrait backdrop matching the clay-cartoon characters
    const bg = c.createRadialGradient(
      targetCanvas.width * 0.5, targetCanvas.height * 0.38, 4,
      targetCanvas.width * 0.5, targetCanvas.height * 0.5, targetCanvas.width * 0.72
    );
    bg.addColorStop(0, `${member.color}38`);
    bg.addColorStop(1, '#12152a');
    c.fillStyle = bg;
    c.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
    const scale = targetCanvas.width / 46;
    drawCharacterSprite(c, member, targetCanvas.width * 0.5, targetCanvas.height * 0.62, scale, member.personality === 'ghost' ? 'ghosting' : 'idle', 0.5, 1);
  }

  function drawCharacterPreview(targetCanvas, personality, avatarId, color) {
    drawAvatarPortrait(targetCanvas, {
      name: 'Player',
      personality: personality || 'developer',
      avatar: avatarId || 'hoodie-cyan',
      color: color || '#52E5FF'
    });
  }

  function getLiveStory() {
    if (!actors.length) return 'The lab is quiet... suspiciously quiet.';
    const a = actors[Math.floor((elapsed * 0.25) % actors.length)];
    const m = a.member;
    const stateDesc = {
      typing: `is furiously working at ${a.desk.label} while the deadline ticks down`,
      walking: 'is wandering across the lab (probably pretending to think)',
      idle: 'is staring dramatically at the whiteboard',
      celebrating: 'is celebrating a rare bug-free moment!',
      panicking: 'is panicking over last-minute changes!',
      ghosting: 'is phasing into another dimension (classic ghost move)'
    };
    return `${m.name} (${m.roleTitle}) ${stateDesc[a.state] || 'is surviving the semester'}.`;
  }

  App.Lab = {
    init,
    syncActors,
    focusRoom,
    panBy,
    triggerMood,
    celebrateAll,
    setReduceMotion,
    drawAvatarPortrait,
    drawCharacterPreview,
    getLiveStory,
    CAM_PRESETS
  };
})(window.ImposterApp);

