/**
 * ROJONI — Interactive Birthday Surprise (Pure Vanilla ES6+ JavaScript)
 * Zero external runtime dependencies: runs directly on static hosting
 * (GitHub Pages, Netlify Drop, local HTTP server, or file://) AND with Vite.
 */
(function () {
  'use strict';

  /* ============================================================================
   * 1. PERSONALIZATION & CONFIGURATION
   * ============================================================================ */
  const CONFIG = {
    birthdayPerson: 'ROJONI',
    birthdayHeadline: 'Happy Birthday ROJONI',
    birthdaySubtitle: 'A Little Surprise, Made With Love ♡',
    typewriterWishMessage:
      'I hope all your birthday wishes and dreams come true.\n\n' +
      'Wishing you a birthday as wonderful and amazing as you are.',
    birthdayMessage:
      'Dear ROJONI,\n\n' +
      'Today is not just another day. Today is a beautiful reminder that someone truly special came into this world.\n\n' +
      'I hope your birthday brings you countless reasons to smile, endless moments of happiness, and memories that you will cherish forever.\n\n' +
      'May every little dream hidden inside your heart slowly become a beautiful reality. May your journey be filled with love, peace, success, and wonderful surprises.\n\n' +
      'Never forget how special you are. Your smile deserves a thousand reasons to shine, and your life deserves all the beautiful things this world has to offer.\n\n' +
      'Even the smallest moments can become the most precious memories. So today, I wish you happiness in every little thing, courage in every difficult moment, and love in every new beginning.\n\n' +
      'May this new chapter of your life be more beautiful than anything you have ever imagined.\n\n' +
      'Keep smiling, keep shining, and always be the wonderful person you are.\n\n' +
      'Happy Birthday, ROJONI!\n\n' +
      'With lots of love,\n' +
      'Someone Who Wanted To Make Your Day Special. ♡',
    secretStoryTitle: 'A little secret for you...',
    secretStoryPlaceholder:
      'Asal me Massage Bohaat bara ho geya tha ... esiliye add nehi kiyaa.. or mere pass uthna time bhi nehi tha...\n\n' +
      'ekbat eyaad raakh na.. na jane kiu ,, tumse ek alag taraka apnapan mehsoos hotahe .. esliye har saame, baat kaarna .. eya .. milnee kaabhi jaarurat nehi hoti..\n\n' +
      '--something speacial!\n\n' +
      'or akhribaat...\n\n' +
      'Tumhe kabhi khona nehi chahta 🤍\n\n' +
      'Rab tumhe hamesha khush rakhe.. tumhare saare gunahon ko maaf farmaye.. aur tumhe hamesha Deen par qayam rehne ki taufeeq ata farmaye.',
    secretLetterPassword: '07',
    backgroundMusic: 'assets/romantic-music.mp3',
  };

  /* ============================================================================
   * 2. INTERACTION CONSTANTS & HELPERS
   * ============================================================================ */
  const SWIPE_THRESHOLD_PX = 64;
  const CANDLE_HOLD_DURATION_MS = 2000;
  const HAPPY_BIRTHDAY_TOTAL_MS = 11400;
  const SONG_BEAT_MS = 500;

  function evaluateSwipeDelta(deltaX, threshold) {
    if (threshold === undefined) threshold = SWIPE_THRESHOLD_PX;
    const abs = Math.abs(deltaX);
    const progress = Math.max(0, Math.min(1, abs / threshold));
    return { progress: progress, completed: abs >= threshold };
  }

  function computeHoldProgress(elapsedMs, durationMs) {
    if (durationMs === undefined) durationMs = CANDLE_HOLD_DURATION_MS;
    if (elapsedMs <= 0) return { ratio: 0, completed: false };
    const ratio = Math.min(1, elapsedMs / durationMs);
    return { ratio: ratio, completed: elapsedMs >= durationMs };
  }

  function computeTypewriterCount(elapsedMs, totalChars, msPerChar) {
    if (msPerChar === undefined) msPerChar = 42;
    if (totalChars <= 0) return { count: 0, done: true };
    if (elapsedMs <= 0) return { count: 0, done: false };
    const count = Math.min(totalChars, Math.floor(elapsedMs / msPerChar));
    return { count: count, done: count >= totalChars };
  }

  function sanitizeTwoDigitInput(raw) {
    return String(raw || '').replace(/\D/g, '').slice(0, 2);
  }

  function validateTwoDigitPassword(entered, expected) {
    const validFormat = /^\d{2}$/.test(entered);
    if (!validFormat) {
      return { validFormat: false, matched: false };
    }
    return { validFormat: true, matched: entered === expected };
  }

  function extinguishSmallCandleAt(litStates, index) {
    if (index < 0 || index > 3 || !litStates[index]) {
      return { next: litStates, changed: false };
    }
    const copy = litStates.slice();
    copy[index] = false;
    return { next: copy, changed: true };
  }

  function areAllSmallCandlesExtinguished(litStates) {
    return litStates.every(function (isLit) {
      return !isLit;
    });
  }

  /* ============================================================================
   * 3. BOW & ARROW PHYSICS
   * ============================================================================ */
  function computeBowLayout(width, height) {
    const safeW = Math.max(320, width);
    const safeH = Math.max(360, height);
    const isPortrait = safeH > safeW * 1.05;
    const isCompact = safeW < 768;

    if (isPortrait) {
      const heartPos = { x: safeW * 0.56, y: safeH * 0.34 };
      const bowPos = { x: safeW * 0.3, y: safeH * 0.72 };
      const heartRadius = Math.max(46, Math.min(68, safeW * 0.145));
      const bowRadius = Math.max(46, Math.min(62, safeW * 0.135));
      const dx = heartPos.x - bowPos.x;
      const dy = heartPos.y - bowPos.y;
      return {
        width: safeW,
        height: safeH,
        bowPos: bowPos,
        heartPos: heartPos,
        heartRadius: heartRadius,
        bowRadius: bowRadius,
        maxPull: Math.max(85, Math.min(130, safeW * 0.28)),
        minPull: 18,
        defaultAngle: Math.atan2(dy, dx),
        isCompact: isCompact,
      };
    }

    const heartPos = {
      x: safeW * (safeW < 900 ? 0.68 : 0.66),
      y: safeH * (safeH < 520 ? 0.38 : 0.41),
    };
    const bowPos = {
      x: safeW * (safeW < 900 ? 0.24 : 0.27),
      y: safeH * (safeH < 520 ? 0.73 : 0.72),
    };
    const scaleRef = Math.min(safeW, safeH * 1.45);
    const heartRadius = Math.max(48, Math.min(82, scaleRef * 0.085));
    const bowRadius = Math.max(48, Math.min(72, scaleRef * 0.075));
    const dx = heartPos.x - bowPos.x;
    const dy = heartPos.y - bowPos.y;

    return {
      width: safeW,
      height: safeH,
      bowPos: bowPos,
      heartPos: heartPos,
      heartRadius: heartRadius,
      bowRadius: bowRadius,
      maxPull: Math.max(95, Math.min(145, scaleRef * 0.16)),
      minPull: 18,
      defaultAngle: Math.atan2(dy, dx),
      isCompact: isCompact,
    };
  }

  function normalizeAngle(angle) {
    let a = angle;
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function computeLaunchSpeed(layout, powerRatio) {
    const diag = Math.hypot(
      layout.heartPos.x - layout.bowPos.x,
      layout.heartPos.y - layout.bowPos.y
    );
    const baseSpeed = Math.max(580, diag * 1.65);
    return baseSpeed * (0.62 + powerRatio * 0.68);
  }

  function computePullState(layout, dragPoint, gravity) {
    if (gravity === undefined) gravity = 520;
    const rawDx = layout.bowPos.x - dragPoint.x;
    const rawDy = layout.bowPos.y - dragPoint.y;
    const rawDist = Math.hypot(rawDx, rawDy);

    const clampedDist = Math.min(layout.maxPull, rawDist);
    const powerRatio = Math.max(
      0,
      Math.min(1, (clampedDist - layout.minPull) / (layout.maxPull - layout.minPull))
    );

    let aimAngle = rawDist > 6 ? Math.atan2(rawDy, rawDx) : layout.defaultAngle;

    const targetDx = layout.heartPos.x - layout.bowPos.x;
    const targetDy = layout.heartPos.y - layout.bowPos.y;
    const distToHeart = Math.hypot(targetDx, targetDy);
    const speed = computeLaunchSpeed(layout, powerRatio);
    const flightTime = distToHeart / Math.max(250, speed);
    const gravityCompensatedY = targetDy - 0.5 * gravity * flightTime * flightTime;
    const idealAngle = Math.atan2(gravityCompensatedY, targetDx);

    const angleDiff = normalizeAngle(idealAngle - aimAngle);
    if (Math.abs(angleDiff) < 0.28) {
      aimAngle = normalizeAngle(aimAngle + angleDiff * 0.32);
    }

    const drawBack = Math.max(14, clampedDist * 0.62);
    return {
      pullDistance: clampedDist,
      aimAngle: aimAngle,
      nockPos: {
        x: layout.bowPos.x - Math.cos(aimAngle) * drawBack,
        y: layout.bowPos.y - Math.sin(aimAngle) * drawBack,
      },
      powerRatio: powerRatio,
      launchVelocity: {
        x: Math.cos(aimAngle) * speed,
        y: Math.sin(aimAngle) * speed,
      },
    };
  }

  function predictTrajectory(startPos, velocity, gravity, steps, stepDt) {
    if (steps === undefined) steps = 12;
    if (stepDt === undefined) stepDt = 0.045;
    const points = [];
    for (let i = 1; i <= steps; i++) {
      const t = i * stepDt;
      points.push({
        x: startPos.x + velocity.x * t,
        y: startPos.y + velocity.y * t + 0.5 * gravity * t * t,
      });
    }
    return points;
  }

  function stepArrowFlight(arrow, dt, gravity) {
    if (gravity === undefined) gravity = 520;
    if (!arrow.active) return arrow;
    const nextVx = arrow.vx;
    const nextVy = arrow.vy + gravity * dt;
    const nextX = arrow.x + arrow.vx * dt;
    const nextY = arrow.y + arrow.vy * dt + 0.5 * gravity * dt * dt;
    return {
      x: nextX,
      y: nextY,
      vx: nextVx,
      vy: nextVy,
      angle: Math.atan2(nextVy, nextVx),
      active: true,
    };
  }

  function checkHeartCollision(prevTip, currTip, heartCenter, hitRadius) {
    const dx = currTip.x - prevTip.x;
    const dy = currTip.y - prevTip.y;
    const lenSq = dx * dx + dy * dy;

    if (lenSq === 0) {
      return Math.hypot(currTip.x - heartCenter.x, currTip.y - heartCenter.y) <= hitRadius;
    }

    let t =
      ((heartCenter.x - prevTip.x) * dx + (heartCenter.y - prevTip.y) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));

    const closestX = prevTip.x + t * dx;
    const closestY = prevTip.y + t * dy;
    return Math.hypot(closestX - heartCenter.x, closestY - heartCenter.y) <= hitRadius;
  }

  function isArrowOutOfBounds(pos, width, height, margin) {
    if (margin === undefined) margin = 140;
    return (
      pos.x < -margin ||
      pos.x > width + margin ||
      pos.y < -margin ||
      pos.y > height + margin
    );
  }

  /* ============================================================================
   * 4. BLOSSOM HEART TREE GENERATOR
   * ============================================================================ */
  function createRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function heartParametricPoint(t, scale) {
    const sinT = Math.sin(t);
    const cosT = Math.cos(t);
    return {
      x: 16 * sinT * sinT * sinT * scale,
      y:
        -(13 * cosT - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) *
        scale,
    };
  }

  function isInsideHeartShape(nx, ny) {
    const y = -ny;
    const a = nx * nx + y * y - 1;
    return a * a * a - nx * nx * y * y * y <= 0;
  }

  function computeTreeLayout(width, height) {
    const safeW = Math.max(320, width);
    const safeH = Math.max(420, height);
    const isPortrait = safeH > safeW * 1.05;

    if (isPortrait) {
      const heartScale = Math.max(5.8, Math.min(9.5, safeW / 44));
      const heartCenterX = safeW * 0.5;
      const heartCenterY = safeH * 0.31;
      return {
        baseX: heartCenterX,
        baseY: safeH * 0.62,
        heartCenterX: heartCenterX,
        heartCenterY: heartCenterY,
        heartScale: heartScale,
      };
    }

    const heartScale = Math.max(
      7.2,
      Math.min(13.8, Math.min(safeW * 0.0096, safeH * 0.0155))
    );
    const heartCenterX = safeW * (safeW < 1024 ? 0.66 : 0.68);
    return {
      baseX: heartCenterX,
      baseY: safeH * 0.94,
      heartCenterX: heartCenterX,
      heartCenterY: safeH * 0.41,
      heartScale: heartScale,
    };
  }

  function generateHeartTree(layout, seed) {
    if (seed === undefined) seed = 20260412;
    const rng = createRng(seed);
    const coords = computeTreeLayout(layout.width, layout.height);
    const baseX = coords.baseX;
    const baseY = coords.baseY;
    const heartCenterX = coords.heartCenterX;
    const heartCenterY = coords.heartCenterY;
    const heartScale = coords.heartScale;

    const branches = [];
    let branchId = 0;

    const trunkTopX = heartCenterX + (rng() - 0.5) * heartScale * 0.4;
    const trunkTopY = heartCenterY + heartScale * 7.8;
    const trunkWidth = Math.max(13, heartScale * 1.9);

    branches.push({
      id: branchId++,
      depth: 0,
      x0: baseX,
      y0: baseY,
      cx: baseX + heartScale * 0.7,
      cy: (baseY + trunkTopY) * 0.5,
      x1: trunkTopX,
      y1: trunkTopY,
      widthStart: trunkWidth,
      widthEnd: trunkWidth * 0.52,
      delay: 0,
      duration: 1050,
    });

    function addBranch(depth, x0, y0, angle, length, widthStart, delay) {
      const x1 = x0 + Math.cos(angle) * length;
      const y1 = y0 + Math.sin(angle) * length;
      const bend = (rng() - 0.5) * length * 0.3;
      const perp = angle + Math.PI / 2;
      const cx = (x0 + x1) * 0.5 + Math.cos(perp) * bend;
      const cy = (y0 + y1) * 0.5 + Math.sin(perp) * bend;
      const widthEnd = Math.max(1.3, widthStart * 0.54);
      const duration = 500 + depth * 80;

      branches.push({
        id: branchId++,
        depth: depth,
        x0: x0,
        y0: y0,
        cx: cx,
        cy: cy,
        x1: x1,
        y1: y1,
        widthStart: widthStart,
        widthEnd: widthEnd,
        delay: delay,
        duration: duration,
      });

      if (depth < 3) {
        const spread = depth === 1 ? 0.42 : 0.36;
        for (let i = 0; i < 2; i++) {
          const sign = i === 0 ? -1 : 1;
          const childAngle =
            angle + sign * (spread + rng() * 0.14) - (depth === 1 ? 0.04 : 0);
          const childLen = length * (0.64 + rng() * 0.12);
          addBranch(
            depth + 1,
            x1,
            y1,
            childAngle,
            childLen,
            widthEnd,
            delay + duration * 0.56 + i * 65
          );
        }
      }
    }

    const limbAngles = [
      -Math.PI / 2 - 0.58,
      -Math.PI / 2 - 0.18,
      -Math.PI / 2 + 0.18,
      -Math.PI / 2 + 0.58,
    ];
    const limbLengths = [
      heartScale * 9.4,
      heartScale * 8.1,
      heartScale * 8.1,
      heartScale * 9.4,
    ];

    limbAngles.forEach(function (ang, idx) {
      addBranch(
        1,
        trunkTopX,
        trunkTopY + heartScale * 0.4,
        ang,
        limbLengths[idx],
        trunkWidth * 0.46,
        780 + idx * 80
      );
    });

    const blossoms = [];
    const targetCount = layout.width < 768 ? 380 : 450;
    const boundaryCount = Math.floor(targetCount * 0.36);

    for (let i = 0; i < boundaryCount; i++) {
      const t = (i / boundaryCount) * Math.PI * 2 + (rng() - 0.5) * 0.08;
      const radialJitter = 0.85 + rng() * 0.15;
      const pt = heartParametricPoint(t, heartScale * radialJitter);
      const bx = heartCenterX + pt.x;
      const by = heartCenterY + pt.y - heartScale * 0.7;
      if (by > trunkTopY + heartScale * 6.5) continue;

      const distNorm = Math.min(
        1,
        Math.hypot(bx - trunkTopX, by - (heartCenterY + heartScale * 0.8)) /
          (heartScale * 19)
      );
      const sizeBase = Math.max(9.5, heartScale * 1.48);
      blossoms.push({
        id: blossoms.length,
        x: bx,
        y: by,
        size: sizeBase * (0.72 + rng() * 0.72),
        rotation: (rng() - 0.5) * 0.8,
        paletteIndex: Math.floor(rng() * 6),
        layer: Math.floor(rng() * 3),
        delay: 1800 + distNorm * 1550 + rng() * 600,
        duration: 480 + rng() * 260,
      });
    }

    let attempts = 0;
    while (blossoms.length < targetCount && attempts < 7000) {
      attempts++;
      const nx = (rng() * 2 - 1) * 1.22;
      const ny = (rng() * 2 - 1) * 1.22;
      if (!isInsideHeartShape(nx, ny)) continue;

      const bx = heartCenterX + nx * heartScale * 14.2;
      const by = heartCenterY + ny * heartScale * 13.2 - heartScale * 1.8;

      if (
        by > trunkTopY + heartScale * 5.2 ||
        (by > trunkTopY + heartScale * 1.4 &&
          Math.abs(bx - trunkTopX) < heartScale * 1.5)
      ) {
        continue;
      }

      const distNorm = Math.min(
        1,
        Math.hypot(bx - trunkTopX, by - (heartCenterY + heartScale * 0.8)) /
          (heartScale * 19)
      );
      const sizeBase = Math.max(9.5, heartScale * 1.48);
      blossoms.push({
        id: blossoms.length,
        x: bx,
        y: by,
        size: sizeBase * (0.72 + rng() * 0.72),
        rotation: (rng() - 0.5) * 0.8,
        paletteIndex: Math.floor(rng() * 6),
        layer: Math.floor(rng() * 3),
        delay: 1800 + distNorm * 1550 + rng() * 600,
        duration: 480 + rng() * 260,
      });
    }

    blossoms.sort(function (a, b) {
      return a.layer - b.layer || a.delay - b.delay;
    });

    return {
      baseX: baseX,
      baseY: baseY,
      heartCenterX: heartCenterX,
      heartCenterY: heartCenterY,
      heartScale: heartScale,
      branches: branches,
      blossoms: blossoms,
    };
  }

  function easeOutCubic(t) {
    const c = Math.max(0, Math.min(1, t));
    return 1 - Math.pow(1 - c, 3);
  }

  function easeOutBack(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  /* ============================================================================
   * 5. HAPPY BIRTHDAY SONG TIMELINE
   * ============================================================================ */
  function buildHappyBirthdayPhrases(recipientName) {
    const safeName = String(recipientName || '').trim() || 'You';
    return [
      { index: 0, text: 'Happy Birthday to You,', startMs: 0, endMs: 2650 },
      { index: 1, text: 'Happy Birthday to You,', startMs: 2650, endMs: 5300 },
      { index: 2, text: 'Happy Birthday, Dear ' + safeName + ',', startMs: 5300, endMs: 8300 },
      { index: 3, text: 'Happy Birthday to You! ♡', startMs: 8300, endMs: 11400 },
    ];
  }

  const HAPPY_BIRTHDAY_NOTES = [
    { startMs: 0, durationMs: 260, freq: 261.63, phraseIndex: 0 },
    { startMs: 280, durationMs: 240, freq: 261.63, phraseIndex: 0 },
    { startMs: 540, durationMs: 480, freq: 293.66, chordFreqs: [174.61, 220.0, 261.63], phraseIndex: 0 },
    { startMs: 1040, durationMs: 480, freq: 261.63, phraseIndex: 0 },
    { startMs: 1540, durationMs: 480, freq: 349.23, phraseIndex: 0 },
    { startMs: 2040, durationMs: 580, freq: 329.63, chordFreqs: [196.0, 261.63, 329.63], phraseIndex: 0 },

    { startMs: 2650, durationMs: 260, freq: 261.63, phraseIndex: 1 },
    { startMs: 2930, durationMs: 240, freq: 261.63, phraseIndex: 1 },
    { startMs: 3190, durationMs: 480, freq: 293.66, chordFreqs: [196.0, 246.94, 293.66], phraseIndex: 1 },
    { startMs: 3690, durationMs: 480, freq: 261.63, phraseIndex: 1 },
    { startMs: 4190, durationMs: 480, freq: 392.0, phraseIndex: 1 },
    { startMs: 4690, durationMs: 580, freq: 349.23, chordFreqs: [174.61, 220.0, 261.63], phraseIndex: 1 },

    { startMs: 5300, durationMs: 260, freq: 261.63, phraseIndex: 2 },
    { startMs: 5580, durationMs: 240, freq: 261.63, phraseIndex: 2 },
    { startMs: 5840, durationMs: 480, freq: 523.25, chordFreqs: [174.61, 220.0, 349.23], phraseIndex: 2 },
    { startMs: 6340, durationMs: 480, freq: 440.0, phraseIndex: 2 },
    { startMs: 6840, durationMs: 460, freq: 349.23, phraseIndex: 2 },
    { startMs: 7320, durationMs: 460, freq: 329.63, chordFreqs: [233.08, 293.66, 349.23], phraseIndex: 2 },
    { startMs: 7800, durationMs: 480, freq: 293.66, phraseIndex: 2 },

    { startMs: 8300, durationMs: 260, freq: 466.16, phraseIndex: 3 },
    { startMs: 8580, durationMs: 240, freq: 466.16, phraseIndex: 3 },
    { startMs: 8840, durationMs: 480, freq: 440.0, chordFreqs: [174.61, 220.0, 261.63], phraseIndex: 3 },
    { startMs: 9340, durationMs: 480, freq: 349.23, phraseIndex: 3 },
    { startMs: 9840, durationMs: 480, freq: 392.0, chordFreqs: [196.0, 261.63, 329.63], phraseIndex: 3 },
    { startMs: 10340, durationMs: 980, freq: 349.23, chordFreqs: [174.61, 220.0, 261.63, 349.23], phraseIndex: 3 },
  ];

  function getSongTimelineSnapshot(elapsedMs, totalMs, beatMs) {
    if (totalMs === undefined) totalMs = HAPPY_BIRTHDAY_TOTAL_MS;
    if (beatMs === undefined) beatMs = SONG_BEAT_MS;

    if (elapsedMs < 0) {
      return { phase: 'idle', activePhraseIndex: 0, beatIndex: 0, beatPulse: 0, progress: 0 };
    }
    if (elapsedMs >= totalMs) {
      return {
        phase: 'finished',
        activePhraseIndex: 3,
        beatIndex: Math.floor(totalMs / beatMs),
        beatPulse: 0,
        progress: 1,
      };
    }

    let activePhraseIndex = 0;
    if (elapsedMs >= 8300) activePhraseIndex = 3;
    else if (elapsedMs >= 5300) activePhraseIndex = 2;
    else if (elapsedMs >= 2650) activePhraseIndex = 1;

    const beatFloat = elapsedMs / beatMs;
    const beatIndex = Math.floor(beatFloat);
    const beatFraction = beatFloat - beatIndex;
    const beatPulse = Math.sin(beatFraction * Math.PI);

    return {
      phase: 'celebrating',
      activePhraseIndex: activePhraseIndex,
      beatIndex: beatIndex,
      beatPulse: beatPulse,
      progress: Math.min(1, elapsedMs / totalMs),
    };
  }

  /* ============================================================================
   * 6. WEB AUDIO SYNTHESIZER (WALTZ LOOP + CHIMES + HAPPY BIRTHDAY MELODY)
   * ============================================================================ */
  let sharedCtx = null;
  let masterBus = null;
  let loopTimerId = null;
  let loopStep = 0;
  const finaleTimers = [];

  function getAudioCtx() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!sharedCtx) sharedCtx = new Ctx();
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(function () {});
    }
    return sharedCtx;
  }

  function getMasterBus(ctx) {
    if (masterBus) return masterBus;
    const input = ctx.createGain();
    input.gain.value = 0.92;

    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.value = 3400;
    toneFilter.Q.value = 0.5;

    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.24;

    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.24;

    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.22;

    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.88;

    input.connect(toneFilter);
    toneFilter.connect(dryGain);
    dryGain.connect(ctx.destination);

    toneFilter.connect(delay);
    delay.connect(delayFeedback);
    delayFeedback.connect(delay);
    delay.connect(wetGain);
    wetGain.connect(ctx.destination);

    masterBus = input;
    return input;
  }

  function triggerWarmNote(ctx, dest, freq, when, durationSec, peakGain, style) {
    if (style === undefined) style = 'piano';
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    if (style === 'celesta') {
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, when);
      osc2.frequency.setValueAtTime(freq * 2, when);
    } else if (style === 'pad') {
      osc1.type = 'sine';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(freq, when);
      osc2.frequency.setValueAtTime(freq * 1.003, when);
    } else {
      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(freq, when);
      osc2.frequency.setValueAtTime(freq, when);
    }

    const subGain = ctx.createGain();
    subGain.gain.value = style === 'celesta' ? 0.16 : style === 'pad' ? 0.4 : 0.65;

    const attack = style === 'pad' ? 0.18 : 0.018;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0005, peakGain), when + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + durationSec);

    osc1.connect(gain);
    osc2.connect(subGain);
    subGain.connect(gain);
    gain.connect(dest);

    osc1.start(when);
    osc2.start(when);
    osc1.stop(when + durationSec + 0.06);
    osc2.stop(when + durationSec + 0.06);
  }

  function triggerSoftWindWhoosh(ctx, dest) {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.45);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.45;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(260, ctx.currentTime + 0.42);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.44);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(ctx.currentTime);
  }

  function playSoftChime(kind, enabled) {
    if (!enabled) return;
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const dest = getMasterBus(ctx);
      const now = ctx.currentTime;

      if (kind === 'celebrate') {
        triggerSoftWindWhoosh(ctx, dest);
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach(function (freq, idx) {
          triggerWarmNote(ctx, dest, freq, now + 0.14 + idx * 0.075, 0.95, 0.036, 'celesta');
        });
        return;
      }

      const notes =
        kind === 'hit'
          ? [349.23, 440.0, 523.25, 659.25, 880.0]
          : kind === 'swipe'
          ? [392.0, 493.88, 587.33, 783.99, 987.77]
          : [349.23, 440.0, 523.25, 659.25];

      notes.forEach(function (freq, idx) {
        triggerWarmNote(
          ctx,
          dest,
          freq,
          now + idx * 0.068,
          0.85,
          kind === 'hit' ? 0.042 : 0.036,
          idx >= notes.length - 2 ? 'celesta' : 'piano'
        );
      });
    } catch (_err) {
      // Fail silently
    }
  }

  const EMOTIONAL_WALTZ = [
    { bass: 174.61, pad: [261.63, 329.63, 440.0], melody: [523.25, 659.25, 587.33] },
    { bass: 164.81, pad: [261.63, 329.63, 392.0], melody: [523.25, 587.33, 659.25] },
    { bass: 146.83, pad: [220.0, 293.66, 349.23], melody: [698.46, 659.25, 587.33] },
    { bass: 116.54, pad: [233.08, 293.66, 349.23], melody: [523.25, 440.0, 523.25] },
    { bass: 196.0, pad: [233.08, 293.66, 349.23], melody: [587.33, 659.25, 698.46] },
    { bass: 130.81, pad: [261.63, 349.23, 392.0], melody: [659.25, 587.33, 523.25] },
    { bass: 174.61, pad: [220.0, 261.63, 329.63], melody: [440.0, 523.25, 659.25] },
    { bass: 130.81, pad: [233.08, 293.66, 392.0], melody: [587.33, 523.25, 440.0] },
  ];

  function startRomanticLoop() {
    try {
      const ctx = getAudioCtx();
      if (!ctx) return false;
      if (loopTimerId !== null) return true;
      const dest = getMasterBus(ctx);

      const scheduleBeat = function () {
        const activeCtx = getAudioCtx();
        if (!activeCtx) return;
        const now = activeCtx.currentTime;
        const measureIndex = Math.floor(loopStep / 3) % EMOTIONAL_WALTZ.length;
        const beatInMeasure = loopStep % 3;
        const measure = EMOTIONAL_WALTZ[measureIndex];
        loopStep += 1;

        if (beatInMeasure === 0) {
          triggerWarmNote(activeCtx, dest, measure.bass, now, 1.75, 0.024, 'pad');
          measure.pad.forEach(function (f, idx) {
            triggerWarmNote(activeCtx, dest, f, now + idx * 0.035, 1.65, 0.012, 'pad');
          });
        }

        triggerWarmNote(
          activeCtx,
          dest,
          measure.melody[beatInMeasure],
          now,
          beatInMeasure === 2 ? 1.05 : 0.85,
          beatInMeasure === 0 ? 0.024 : 0.019,
          'celesta'
        );
      };

      scheduleBeat();
      loopTimerId = window.setInterval(scheduleBeat, 560);
      return true;
    } catch (_err) {
      return false;
    }
  }

  function stopRomanticLoop() {
    if (loopTimerId !== null) {
      window.clearInterval(loopTimerId);
      loopTimerId = null;
    }
  }

  function stopHappyBirthdaySong() {
    while (finaleTimers.length > 0) {
      const id = finaleTimers.pop();
      if (id !== undefined) window.clearTimeout(id);
    }
  }

  function startHappyBirthdaySong(enabled) {
    stopHappyBirthdaySong();
    if (!enabled) return;
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const dest = getMasterBus(ctx);

      HAPPY_BIRTHDAY_NOTES.forEach(function (note, index) {
        const id = window.setTimeout(function () {
          const activeCtx = getAudioCtx();
          if (!activeCtx) return;
          const now = activeCtx.currentTime;
          const durSec = Math.max(0.28, note.durationMs / 1000 + 0.16);

          triggerWarmNote(activeCtx, dest, note.freq, now, durSec, 0.052, 'piano');
          triggerWarmNote(activeCtx, dest, note.freq * 2, now, durSec * 0.85, 0.014, 'celesta');

          if (note.chordFreqs) {
            note.chordFreqs.forEach(function (cf, ci) {
              triggerWarmNote(
                activeCtx,
                dest,
                cf,
                now + ci * 0.018,
                index === HAPPY_BIRTHDAY_NOTES.length - 1 ? 1.8 : 1.1,
                0.018,
                'pad'
              );
            });
          }
        }, note.startMs);
        finaleTimers.push(id);
      });
    } catch (_err) {
      // Fail silently
    }
  }

  /* ============================================================================
   * 7. INLINE SVG ICONS & DOM HELPERS
   * ============================================================================ */
  const ICONS = {
    volume2:
      '<svg class="icon-svg icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
    volumeX:
      '<svg class="icon-svg icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>',
    sparkles:
      '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/></svg>',
    chevronLeft:
      '<svg class="icon-svg icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
    chevronRight:
      '<svg class="icon-svg icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
    heartFilled:
      '<svg class="icon-svg" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
    mail:
      '<svg class="icon-svg icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
    rotateCcw:
      '<svg class="icon-svg icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>',
    trees:
      '<svg class="icon-svg icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 10v.2A3 3 0 0 1 8.9 16H5a3 3 0 0 1-1-5.8V10a3 3 0 0 1 6 0Z"/><path d="M7 16v6"/><path d="M13 19v3"/><path d="M12 19h8.3a1 1 0 0 0 .7-1.7L18 14h.3a1 1 0 0 0 .7-1.7L16 9h.2a1 1 0 0 0 .8-1.7L13 3l-1.4 1.5"/></svg>',
    cake:
      '<svg class="icon-svg icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20"/><path d="M7 8v3"/><path d="M12 8v3"/><path d="M17 8v3"/><path d="M7 4h.01"/><path d="M12 4h.01"/><path d="M17 4h.01"/></svg>',
    arrowLeft:
      '<svg class="icon-svg icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>',
    lock:
      '<svg class="icon-svg icon-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    unlock:
      '<svg class="icon-svg icon-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>',
    music:
      '<svg class="icon-svg icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderSplitLettersHtml(text, baseDelaySec, stepSec, extraClass) {
    if (stepSec === undefined) stepSec = 0.045;
    if (extraClass === undefined) extraClass = 'animate-letter-drop';
    return text
      .split('')
      .map(function (ch, idx) {
        if (ch === ' ') {
          return '<span class="inline-space" aria-hidden="true">&nbsp;</span>';
        }
        const delay = (baseDelaySec + idx * stepSec).toFixed(3);
        return (
          '<span class="' +
          extraClass +
          '" style="animation-delay:' +
          delay +
          's" aria-hidden="true">' +
          escapeHtml(ch) +
          '</span>'
        );
      })
      .join('');
  }

  function renderAmbientPetalsHtml(opacity) {
    const items = [
      { top: '16%', left: '14%', size: 12, delay: '0s', color: '#deb0be' },
      { top: '24%', left: '82%', size: 10, delay: '0.6s', color: '#e9c8d2' },
      { top: '68%', left: '12%', size: 11, delay: '1.1s', color: '#d59cae' },
      { top: '76%', left: '84%', size: 13, delay: '0.4s', color: '#deb0be' },
      { top: '44%', left: '8%', size: 9, delay: '1.5s', color: '#eed7df' },
      { top: '42%', left: '90%', size: 10, delay: '0.9s', color: '#deb0be' },
    ];
    return (
      '<div aria-hidden="true" class="fixed-layer paper-grain" style="opacity:0.7"></div>' +
      '<div aria-hidden="true" class="fixed-layer" style="overflow:hidden">' +
      items
        .map(function (p, idx) {
          const h = Math.round(p.size * 0.62);
          return (
            '<span class="ambient-petal animate-sparkle-float" style="top:' +
            p.top +
            ';left:' +
            p.left +
            ';width:' +
            p.size +
            'px;height:' +
            h +
            'px;background-color:' +
            p.color +
            ';opacity:' +
            opacity +
            ';transform:rotate(' +
            (idx * 28 - 35) +
            'deg);animation-delay:' +
            p.delay +
            '"></span>'
          );
        })
        .join('') +
      '</div>'
    );
  }

  function renderBuntingSvg(cls, stroke, palette) {
    const flags = [
      { x: 24, y: 24, ang: 24, c: palette[0] },
      { x: 64, y: 40, ang: 16, c: palette[1] },
      { x: 108, y: 46, ang: 2, c: palette[2] },
      { x: 152, y: 42, ang: -14, c: palette[1] },
      { x: 196, y: 28, ang: -24, c: palette[0] },
    ];
    return (
      '<svg aria-hidden="true" viewBox="0 0 260 120" class="' +
      cls +
      '">' +
      '<path d="M -4 8 Q 110 78 248 6" fill="none" stroke="' +
      stroke +
      '" stroke-width="1.5"/>' +
      flags
        .map(function (f) {
          return (
            '<polygon points="-12,0 12,0 0,24" fill="' +
            f.c +
            '" transform="translate(' +
            f.x +
            ',' +
            f.y +
            ') rotate(' +
            f.ang +
            ')"/>'
          );
        })
        .join('') +
      '</svg>'
    );
  }

  /* ============================================================================
   * 8. GLOBAL APP STATE & SCENE ROUTER
   * ============================================================================ */
  const appEl = document.getElementById('app');
  const musicBtnEl = document.getElementById('music-toggle');

  const state = {
    scene: 'bow',
    interactionUnlocked: false,
    soundEnabled: false,
    isPlayingMusic: false,
    isFinaleSongPlaying: false,
    isSecretUnlocked: false,
    isSecretCakeFinished: false,
    audioEl: null,
    useSynthFallback: false,
    userMuted: false,
    sceneCleanupFns: [],
  };

  function getInitialScene() {
    try {
      const params = new URLSearchParams(window.location.search);
      const sceneParam = params.get('scene');
      if (
        sceneParam === 'bow' ||
        sceneParam === 'celebration' ||
        sceneParam === 'experience' ||
        sceneParam === 'tree' ||
        sceneParam === 'letter' ||
        sceneParam === 'secret-password'
      ) {
        return sceneParam;
      }
      if (params.get('autostart') === '1') return 'tree';
    } catch (_e) {
      // Ignore invalid URLSearchParams on unusual environments
    }
    return 'bow';
  }

  function registerCleanup(fn) {
    state.sceneCleanupFns.push(fn);
  }

  function cleanupCurrentScene() {
    while (state.sceneCleanupFns.length > 0) {
      const fn = state.sceneCleanupFns.pop();
      try {
        fn();
      } catch (_e) {
        // Ignore cleanup errors
      }
    }
  }

  function updateMusicButtonUI() {
    if (!musicBtnEl) return;
    musicBtnEl.classList.toggle('is-dark', state.scene === 'celebration');
    musicBtnEl.setAttribute('aria-pressed', state.isPlayingMusic ? 'true' : 'false');
    musicBtnEl.setAttribute(
      'aria-label',
      state.isPlayingMusic ? 'Pause romantic background music' : 'Play romantic background music'
    );

    const eqHtml = state.isPlayingMusic
      ? '<span class="music-eq" aria-hidden="true">' +
        '<span class="music-eq-bar animate-eq-1"></span>' +
        '<span class="music-eq-bar animate-eq-2"></span>' +
        '<span class="music-eq-bar animate-eq-3"></span>' +
        '</span>'
      : '';

    musicBtnEl.innerHTML =
      (state.isPlayingMusic ? ICONS.volume2 : ICONS.volumeX) +
      '<span class="music-label">' +
      (state.isPlayingMusic ? 'Music On' : 'Music Off') +
      '</span>' +
      eqHtml;
  }

  function initBackgroundMusicProbe() {
    if (window.location.protocol === 'file:') {
      state.useSynthFallback = true;
      return;
    }
    const cleanPath = './' + CONFIG.backgroundMusic.replace(/^\/+/, '');
    fetch(cleanPath, { method: 'HEAD' })
      .then(function (res) {
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (!res.ok || ct.indexOf('audio/') !== 0) {
          state.useSynthFallback = true;
          return;
        }
        const audio = new Audio(cleanPath);
        audio.loop = true;
        audio.volume = 0.42;
        audio.preload = 'auto';
        audio.addEventListener('play', function () {
          state.isPlayingMusic = true;
          updateMusicButtonUI();
        });
        audio.addEventListener('pause', function () {
          state.isPlayingMusic = false;
          updateMusicButtonUI();
        });
        audio.addEventListener('error', function () {
          state.useSynthFallback = true;
          state.audioEl = null;
        });
        state.audioEl = audio;
      })
      .catch(function () {
        state.useSynthFallback = true;
      });
  }

  function syncBackgroundMusicState() {
    if (!state.interactionUnlocked || state.userMuted) return;
    state.soundEnabled = true;

    if (state.isFinaleSongPlaying) {
      if (state.audioEl && !state.audioEl.paused) state.audioEl.pause();
      stopRomanticLoop();
      state.isPlayingMusic = true;
      updateMusicButtonUI();
      return;
    }

    if (state.audioEl && !state.useSynthFallback) {
      if (state.audioEl.paused) {
        state.audioEl.play().catch(function () {
          state.useSynthFallback = true;
          if (startRomanticLoop()) {
            state.isPlayingMusic = true;
            updateMusicButtonUI();
          }
        });
      }
      return;
    }

    if (startRomanticLoop()) {
      state.isPlayingMusic = true;
      updateMusicButtonUI();
    }
  }

  function registerFirstInteraction() {
    if (!state.interactionUnlocked) {
      state.interactionUnlocked = true;
      syncBackgroundMusicState();
    }
  }

  function setFinaleSongPlaying(playing) {
    state.isFinaleSongPlaying = playing;
    syncBackgroundMusicState();
  }

  if (musicBtnEl) {
    musicBtnEl.addEventListener('click', function () {
      state.interactionUnlocked = true;
      if (state.isPlayingMusic) {
        state.userMuted = true;
        state.soundEnabled = false;
        if (state.audioEl && !state.audioEl.paused) state.audioEl.pause();
        stopRomanticLoop();
        stopHappyBirthdaySong();
        state.isPlayingMusic = false;
        updateMusicButtonUI();
        return;
      }

      state.userMuted = false;
      state.soundEnabled = true;

      if (state.isFinaleSongPlaying) {
        state.isPlayingMusic = true;
        updateMusicButtonUI();
        return;
      }

      if (state.audioEl && !state.useSynthFallback) {
        state.audioEl
          .play()
          .then(function () {
            state.isPlayingMusic = true;
            updateMusicButtonUI();
          })
          .catch(function () {
            state.useSynthFallback = true;
            if (startRomanticLoop()) {
              state.isPlayingMusic = true;
              updateMusicButtonUI();
            }
          });
        return;
      }

      if (startRomanticLoop()) {
        state.isPlayingMusic = true;
        updateMusicButtonUI();
      }
    });
  }

  function navigateTo(nextScene) {
    cleanupCurrentScene();
    state.scene = nextScene;
    document.body.dataset.scene = nextScene;
    window.scrollTo(0, 0);

    if (nextScene !== 'experience') {
      stopHappyBirthdaySong();
      setFinaleSongPlaying(false);
    }

    updateMusicButtonUI();

    if (nextScene === 'bow') mountBowScene();
    else if (nextScene === 'celebration') mountCelebrationScene();
    else if (nextScene === 'tree') mountTreeScene();
    else if (nextScene === 'letter') mountLetterScene();
    else if (nextScene === 'secret-password') mountSecretPasswordScene();
    else if (nextScene === 'experience') mountExperienceScene();
    else if (nextScene === 'secret-letter') {
      if (state.isSecretUnlocked && state.isSecretCakeFinished) {
        mountSecretLetterScene();
      } else {
        state.scene = 'secret-password';
        document.body.dataset.scene = 'secret-password';
        mountSecretPasswordScene();
      }
    }
  }

  function handleReplay() {
    state.isSecretUnlocked = false;
    state.isSecretCakeFinished = false;
    navigateTo('bow');
  }

  function handleGoToCakeDirect() {
    state.isSecretUnlocked = false;
    state.isSecretCakeFinished = false;
    navigateTo('experience');
  }

  /* ============================================================================
   * 9. SCENE 1: INTERACTIVE BOW & HEART TARGET
   * ============================================================================ */
  function mountBowScene() {
    appEl.innerHTML =
      '<section aria-label="Interactive Bow and Heart Surprise" data-testid="scene-bow" class="scene-bow">' +
      '<canvas id="bow-canvas" data-testid="bow-canvas" class="bow-canvas"></canvas>' +
      '<div class="bow-top-phrase"><p>a little something, for you</p></div>' +
      '<div class="bow-bottom-controls">' +
      '<p id="bow-hint-text" class="bow-hint-text">PULL &amp; RELEASE</p>' +
      '<button type="button" id="bow-quick-shoot" class="bow-quick-shoot sr-only-focusable">Shoot Arrow to Heart</button>' +
      '</div>' +
      '</section>';

    const canvas = document.getElementById('bow-canvas');
    const hintEl = document.getElementById('bow-hint-text');
    const quickShootBtn = document.getElementById('bow-quick-shoot');
    const ctx = canvas.getContext('2d');

    let layout = computeBowLayout(window.innerWidth, window.innerHeight);
    let isDragging = false;
    let pull = null;
    let arrow = { x: 0, y: 0, vx: 0, vy: 0, angle: -0.5, active: false };
    let embedded = null;
    let particles = [];
    let hitTriggered = false;
    let heartAuraCache = null;
    let cachedAuraRadius = 0;
    let rafId = 0;
    let hitTimer = 0;

    function setHint(txt) {
      if (!hintEl) return;
      hintEl.textContent = txt;
      hintEl.style.display = txt ? 'block' : 'none';
    }

    function drawHeartPath(x, y, size) {
      ctx.beginPath();
      ctx.moveTo(x, y + size * 0.24);
      ctx.bezierCurveTo(x - size * 0.08, y - size * 0.22, x - size * 0.92, y - size * 0.22, x - size * 0.92, y + size * 0.34);
      ctx.bezierCurveTo(x - size * 0.92, y + size * 0.78, x - size * 0.38, y + size * 1.05, x, y + size * 1.32);
      ctx.bezierCurveTo(x + size * 0.38, y + size * 1.05, x + size * 0.92, y + size * 0.78, x + size * 0.92, y + size * 0.34);
      ctx.bezierCurveTo(x + size * 0.92, y - size * 0.22, x + size * 0.08, y - size * 0.22, x, y + size * 0.24);
      ctx.closePath();
    }

    function spawnBurst(cx, cy, count, speedScale) {
      if (speedScale === undefined) speedScale = 1;
      const colors = ['#ff6b9d', '#ff9ebb', '#e0245e', '#ffd1df', '#f4a261'];
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (55 + Math.random() * 195) * speedScale;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          size: 3 + Math.random() * 5,
          alpha: 1,
          color: colors[i % colors.length],
          isHeart: i % 3 === 0,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 4,
        });
      }
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      layout = computeBowLayout(w, h);

      const r = layout.heartRadius;
      cachedAuraRadius = r * 2.65;
      const size = Math.ceil(cachedAuraRadius * 2);
      heartAuraCache = document.createElement('canvas');
      heartAuraCache.width = Math.ceil(size * dpr);
      heartAuraCache.height = Math.ceil(size * dpr);
      const actx = heartAuraCache.getContext('2d');
      if (actx) {
        actx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const aura = actx.createRadialGradient(
          cachedAuraRadius,
          cachedAuraRadius,
          r * 0.2,
          cachedAuraRadius,
          cachedAuraRadius,
          cachedAuraRadius
        );
        aura.addColorStop(0, 'rgba(232, 68, 122, 0.42)');
        aura.addColorStop(0.45, 'rgba(244, 130, 168, 0.18)');
        aura.addColorStop(1, 'rgba(244, 130, 168, 0)');
        actx.fillStyle = aura;
        actx.beginPath();
        actx.arc(cachedAuraRadius, cachedAuraRadius, cachedAuraRadius, 0, Math.PI * 2);
        actx.fill();
      }
    }

    function drawArrow(x, y, angle, length, alpha) {
      if (alpha === undefined) alpha = 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.rotate(angle);

      const grad = ctx.createLinearGradient(-length * 0.65, 0, length * 0.35, 0);
      grad.addColorStop(0, '#c88c65');
      grad.addColorStop(0.6, '#e7b98f');
      grad.addColorStop(1, '#9e544c');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-length * 0.65, 0);
      ctx.lineTo(length * 0.36, 0);
      ctx.stroke();

      ctx.fillStyle = '#e84a7f';
      ctx.beginPath();
      ctx.moveTo(-length * 0.68, 0);
      ctx.bezierCurveTo(-length * 0.82, -10, -length * 0.56, -12, -length * 0.54, -2);
      ctx.lineTo(-length * 0.54, 2);
      ctx.bezierCurveTo(-length * 0.56, 12, -length * 0.82, 10, -length * 0.68, 0);
      ctx.fill();

      ctx.fillStyle = '#5c182c';
      ctx.beginPath();
      ctx.moveTo(length * 0.45, 0);
      ctx.lineTo(length * 0.25, -5.2);
      ctx.lineTo(length * 0.29, 0);
      ctx.lineTo(length * 0.25, 5.2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawBow(aimAngle, pullRatio, nockPos, hasNockedArrow) {
      const bowPos = layout.bowPos;
      const limbSpread = layout.bowRadius * 1.14;
      const flex = pullRatio * 10;

      ctx.save();
      ctx.translate(bowPos.x, bowPos.y);
      ctx.rotate(aimAngle);

      const topTip = { x: -14 - flex, y: -limbSpread };
      const botTip = { x: -14 - flex, y: limbSpread };
      const localNockX = hasNockedArrow
        ? (nockPos.x - bowPos.x) * Math.cos(-aimAngle) - (nockPos.y - bowPos.y) * Math.sin(-aimAngle)
        : -14;
      const localNockY = hasNockedArrow
        ? (nockPos.x - bowPos.x) * Math.sin(-aimAngle) + (nockPos.y - bowPos.y) * Math.cos(-aimAngle)
        : 0;

      ctx.strokeStyle = 'rgba(72, 42, 48, 0.58)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(topTip.x, topTip.y);
      ctx.lineTo(localNockX, localNockY);
      ctx.lineTo(botTip.x, botTip.y);
      ctx.stroke();

      const woodGrad = ctx.createLinearGradient(0, -limbSpread, 16, limbSpread);
      woodGrad.addColorStop(0, '#2b151a');
      woodGrad.addColorStop(0.5, '#592c37');
      woodGrad.addColorStop(1, '#261116');

      ctx.strokeStyle = woodGrad;
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(topTip.x, topTip.y);
      ctx.bezierCurveTo(20, -limbSpread * 0.58, 18, -limbSpread * 0.2, 12, 0);
      ctx.bezierCurveTo(18, limbSpread * 0.2, 20, limbSpread * 0.58, botTip.x, botTip.y);
      ctx.stroke();

      ctx.strokeStyle = '#c88c65';
      ctx.lineWidth = 5.4;
      ctx.beginPath();
      ctx.moveTo(13, -7);
      ctx.lineTo(13, 7);
      ctx.stroke();
      ctx.restore();
    }

    function drawGlowingHeart(cx, cy, radius, now) {
      const pulse = embedded
        ? 1 + Math.sin((now - embedded.hitTime) * 0.025) * 0.09
        : 1 + Math.sin(now * 0.0024) * 0.032;
      const floatY = embedded ? 0 : Math.sin(now * 0.002) * 5;
      const r = radius * pulse;

      if (heartAuraCache && cachedAuraRadius > 0) {
        const auraDrawR = cachedAuraRadius * pulse;
        ctx.drawImage(
          heartAuraCache,
          cx - auraDrawR,
          cy + floatY - auraDrawR,
          auraDrawR * 2,
          auraDrawR * 2
        );
      }

      ctx.save();
      ctx.translate(cx, cy + floatY - r * 0.52 + 6);
      drawHeartPath(0, 0, r * 1.15);
      ctx.fillStyle = 'rgba(156, 14, 62, 0.16)';
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(cx, cy + floatY - r * 0.58);
      drawHeartPath(0, 0, r * 1.12);

      const hGrad = ctx.createRadialGradient(-r * 0.28, r * 0.25, r * 0.06, 0, r * 0.48, r * 1.25);
      hGrad.addColorStop(0, '#f2c1d1');
      hGrad.addColorStop(0.28, '#d47190');
      hGrad.addColorStop(0.7, '#ae4766');
      hGrad.addColorStop(1, '#7c2842');
      ctx.fillStyle = hGrad;
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 232, 240, 0.44)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.34, r * 0.3, r * 0.18, r * 0.1, -0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    resize();
    window.addEventListener('resize', resize);
    let lastTime = performance.now();

    function frame(now) {
      const dt = Math.min(0.035, (now - lastTime) / 1000);
      lastTime = now;
      const width = layout.width;
      const height = layout.height;

      ctx.clearRect(0, 0, width, height);

      if (arrow.active) {
        const prevTip = {
          x: arrow.x + Math.cos(arrow.angle) * 24,
          y: arrow.y + Math.sin(arrow.angle) * 24,
        };
        arrow = stepArrowFlight(arrow, dt, 520);
        const currTip = {
          x: arrow.x + Math.cos(arrow.angle) * 24,
          y: arrow.y + Math.sin(arrow.angle) * 24,
        };

        if (Math.random() < 0.7) {
          particles.push({
            x: arrow.x - Math.cos(arrow.angle) * 20,
            y: arrow.y - Math.sin(arrow.angle) * 20,
            vx: (Math.random() - 0.5) * 30,
            vy: (Math.random() - 0.5) * 30,
            size: 2.2 + Math.random() * 2.2,
            alpha: 0.75,
            color: '#f472a0',
            isHeart: false,
            rotation: 0,
            vRot: 0,
          });
        }

        if (checkHeartCollision(prevTip, currTip, layout.heartPos, layout.heartRadius * 0.92)) {
          arrow.active = false;
          embedded = {
            hit: true,
            angle: arrow.angle,
            offsetX: -Math.cos(arrow.angle) * (layout.heartRadius * 0.35),
            offsetY: -Math.sin(arrow.angle) * (layout.heartRadius * 0.35),
            hitTime: now,
          };
          spawnBurst(layout.heartPos.x, layout.heartPos.y, 34, 1.2);
          playSoftChime('hit', state.soundEnabled);
          setHint('♡');

          if (!hitTriggered) {
            hitTriggered = true;
            hitTimer = window.setTimeout(function () {
              navigateTo('celebration');
            }, 1200);
          }
        } else if (isArrowOutOfBounds(arrow, width, height)) {
          arrow.active = false;
          setHint('Almost! Pull back & aim for the heart ♡');
        }
      }

      drawGlowingHeart(layout.heartPos.x, layout.heartPos.y, layout.heartRadius, now);

      if (embedded) {
        const sinceHit = now - embedded.hitTime;
        if (sinceHit < 650) {
          const ringT = sinceHit / 650;
          const ringR = layout.heartRadius * (0.85 + ringT * 2.4);
          ctx.save();
          ctx.globalAlpha = (1 - ringT) * 0.72;
          ctx.strokeStyle = '#ff6b9d';
          ctx.lineWidth = Math.max(1, 4.5 * (1 - ringT));
          ctx.beginPath();
          ctx.arc(layout.heartPos.x, layout.heartPos.y, ringR, 0, Math.PI * 2);
          ctx.stroke();

          if (sinceHit > 90) {
            const innerT = (sinceHit - 90) / 560;
            ctx.globalAlpha = (1 - innerT) * 0.52;
            ctx.strokeStyle = '#ffd1df';
            ctx.lineWidth = Math.max(0.8, 2.5 * (1 - innerT));
            ctx.beginPath();
            ctx.arc(layout.heartPos.x, layout.heartPos.y, layout.heartRadius * (0.65 + innerT * 1.95), 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }

        drawArrow(
          layout.heartPos.x + embedded.offsetX,
          layout.heartPos.y + embedded.offsetY,
          embedded.angle,
          68,
          1
        );
      }

      if (isDragging && pull && pull.pullDistance > 14) {
        const pts = predictTrajectory(pull.nockPos, pull.launchVelocity, 520, 10, 0.048);
        pts.forEach(function (pt, idx) {
          const dotAlpha = Math.max(0.08, 0.5 - idx * 0.045);
          ctx.fillStyle = 'rgba(196, 30, 86, ' + dotAlpha + ')';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, Math.max(1.5, 3.3 - idx * 0.18), 0, Math.PI * 2);
          ctx.fill();
        });
      }

      const bowAngle = pull ? pull.aimAngle : layout.defaultAngle;
      const bowRatio = pull ? pull.powerRatio : 0;
      const idleNock = {
        x: layout.bowPos.x - Math.cos(bowAngle) * 14,
        y: layout.bowPos.y - Math.sin(bowAngle) * 14,
      };
      const showNockedArrow = !arrow.active && !embedded;
      const arrowPos = pull ? pull.nockPos : idleNock;

      drawBow(bowAngle, bowRatio, arrowPos, showNockedArrow);

      if (showNockedArrow) {
        const arrowLen = layout.isCompact ? 58 : 68;
        drawArrow(
          arrowPos.x + Math.cos(bowAngle) * 24,
          arrowPos.y + Math.sin(bowAngle) * 24,
          bowAngle,
          arrowLen,
          1
        );
      }

      if (arrow.active) {
        drawArrow(arrow.x, arrow.y, arrow.angle, layout.isCompact ? 58 : 68, 1);
      }

      const alive = [];
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        p.rotation += p.vRot * dt;
        p.alpha -= dt * 1.15;
        if (p.alpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          if (p.isHeart) {
            drawHeartPath(0, -p.size * 0.5, p.size);
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          alive.push(p);
        }
      }
      particles = alive;

      if (embedded) {
        const sinceHit = now - embedded.hitTime;
        if (sinceHit > 340) {
          const bloomT = Math.min(1, (sinceHit - 340) / 760);
          const eased =
            bloomT < 0.5 ? 4 * bloomT * bloomT * bloomT : 1 - Math.pow(-2 * bloomT + 2, 3) / 2;
          const maxRadius = Math.hypot(width, height) * 1.12;
          const curRadius = eased * maxRadius;

          const bloomGrad = ctx.createRadialGradient(
            layout.heartPos.x,
            layout.heartPos.y,
            Math.max(1, curRadius * 0.25),
            layout.heartPos.x,
            layout.heartPos.y,
            Math.max(2, curRadius)
          );
          bloomGrad.addColorStop(0, '#b96278');
          bloomGrad.addColorStop(0.68, '#9b485e');
          bloomGrad.addColorStop(1, 'rgba(117, 48, 68, 0.96)');

          ctx.save();
          ctx.globalAlpha = Math.min(1, bloomT * 1.25);
          ctx.fillStyle = bloomGrad;
          ctx.beginPath();
          ctx.arc(layout.heartPos.x, layout.heartPos.y, curRadius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);

    canvas.addEventListener('pointerdown', function (e) {
      if (hitTriggered || arrow.active) return;
      registerFirstInteraction();
      const rect = canvas.getBoundingClientRect();
      const pt = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      const distToBow = Math.hypot(pt.x - layout.bowPos.x, pt.y - layout.bowPos.y);
      const inLowerDragZone = pt.x < layout.width * 0.62 && pt.y > layout.height * 0.45;
      if (distToBow <= layout.bowRadius * 2.4 || inLowerDragZone) {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch (_err) {}
        isDragging = true;
        pull = computePullState(layout, pt);
        setHint('AIM AT THE HEART & RELEASE');
      }
    });

    canvas.addEventListener('pointermove', function (e) {
      if (!isDragging) return;
      const rect = canvas.getBoundingClientRect();
      pull = computePullState(layout, { x: e.clientX - rect.left, y: e.clientY - rect.top });
    });

    function releaseArrow() {
      if (!isDragging) return;
      isDragging = false;
      const currentPull = pull;
      pull = null;

      if (!currentPull || currentPull.pullDistance < layout.minPull) {
        setHint('Drag back farther to pull the bowstring ♡');
        return;
      }

      if (quickShootBtn) quickShootBtn.classList.add('visible-cta');
      setHint('');
      spawnBurst(layout.bowPos.x, layout.bowPos.y, 12, 0.55);
      arrow = {
        x: currentPull.nockPos.x + Math.cos(currentPull.aimAngle) * 24,
        y: currentPull.nockPos.y + Math.sin(currentPull.aimAngle) * 24,
        vx: currentPull.launchVelocity.x,
        vy: currentPull.launchVelocity.y,
        angle: currentPull.aimAngle,
        active: true,
      };
    }

    canvas.addEventListener('pointerup', releaseArrow);
    canvas.addEventListener('pointercancel', releaseArrow);

    if (quickShootBtn) {
      quickShootBtn.addEventListener('click', function () {
        if (hitTriggered || arrow.active) return;
        registerFirstInteraction();
        const dx = layout.heartPos.x - layout.bowPos.x;
        const dy = layout.heartPos.y - layout.bowPos.y;
        const dist = Math.hypot(dx, dy);
        const quickPull = computePullState(layout, {
          x: layout.bowPos.x - (dx / dist) * (layout.maxPull * 0.85),
          y: layout.bowPos.y - (dy / dist) * (layout.maxPull * 0.85),
        });
        quickShootBtn.classList.add('visible-cta');
        setHint('');
        spawnBurst(layout.bowPos.x, layout.bowPos.y, 12, 0.55);
        arrow = {
          x: quickPull.nockPos.x + Math.cos(quickPull.aimAngle) * 24,
          y: quickPull.nockPos.y + Math.sin(quickPull.aimAngle) * 24,
          vx: quickPull.launchVelocity.x,
          vy: quickPull.launchVelocity.y,
          angle: quickPull.aimAngle,
          active: true,
        };
      });
    }

    registerCleanup(function () {
      cancelAnimationFrame(rafId);
      window.clearTimeout(hitTimer);
      window.removeEventListener('resize', resize);
    });
  }

  /* ============================================================================
   * 10. SCENE 2: BIRTHDAY CELEBRATION REVEAL & SWIPE HEART
   * ============================================================================ */
  function mountCelebrationScene() {
    appEl.innerHTML =
      '<section aria-label="Birthday Celebration Reveal" data-testid="scene-celebration" class="scene-celebration">' +
      '<div aria-hidden="true" class="scene-canvas-bg soft-grid-pattern" style="opacity:0.8"></div>' +
      renderBuntingSvg('bunting-left', '#f3cbd6', ['#f2bacb', '#fae2ea', '#e59ab0']) +
      renderBuntingSvg('bunting-right', '#f3cbd6', ['#fae2ea', '#f2bacb', '#e59ab0']) +
      '<canvas id="celebration-canvas" class="scene-canvas-bg" aria-hidden="true"></canvas>' +
      '<div id="celebration-curtain" aria-hidden="true" class="transition-curtain curtain-cream"></div>' +
      '<div class="celebration-content">' +
      '<div aria-hidden="true" class="celebration-halo animate-title-halo"></div>' +
      '<p class="celebration-kicker animate-text-reveal">' +
      '<span class="gold-sparkle animate-sparkle-float">' +
      ICONS.sparkles +
      '</span>' +
      '<span>make a wish...</span>' +
      '<span class="gold-sparkle animate-sparkle-float" style="animation-delay:0.7s">' +
      ICONS.sparkles +
      '</span>' +
      '</p>' +
      '<h1 aria-label="Happy Birthday ' +
      escapeHtml(CONFIG.birthdayPerson) +
      '" class="celebration-title">' +
      '<span class="celebration-word-happy">' +
      renderSplitLettersHtml('HAPPY', 0.05, 0.048) +
      '</span>' +
      '<span class="celebration-word-birthday">' +
      renderSplitLettersHtml('BIRTHDAY', 0.34, 0.048) +
      '<svg aria-hidden="true" viewBox="0 0 48 48" class="party-hat-crest animate-crest-drop" style="animation-delay:0.78s">' +
      '<polygon points="24,6 8,40 40,40" fill="#efd29b" stroke="#6d2a3d" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<line x1="16" y1="24" x2="32" y2="24" stroke="#b85472" stroke-width="2.4" stroke-linecap="round"/>' +
      '<line x1="12" y1="32" x2="36" y2="32" stroke="#b85472" stroke-width="2.4" stroke-linecap="round"/>' +
      '<circle cx="24" cy="6" r="4" fill="#fffaf6" stroke="#6d2a3d" stroke-width="1.8"/>' +
      '</svg>' +
      '</span>' +
      '<span class="name-badge-pill animate-badge-expand" style="animation-delay:0.94s">' +
      '<span class="gold-star" aria-hidden="true">✦</span>' +
      '<span class="name-badge-text">' +
      renderSplitLettersHtml(CONFIG.birthdayPerson, 1.12, 0.065) +
      '</span>' +
      '<span class="gold-star" aria-hidden="true">✦</span>' +
      '</span>' +
      '</h1>' +
      '<svg viewBox="0 0 360 36" class="gold-curve-svg" aria-hidden="true">' +
      '<path d="M 18 22 Q 180 4 342 18" fill="none" stroke="#efd29b" stroke-width="3.6" stroke-linecap="round" class="animate-draw-curve" style="animation-delay:1.25s"/>' +
      '</svg>' +
      '<div data-testid="typewriter-wish" aria-live="polite" class="wish-card animate-card-unfold" style="animation-delay:1.38s">' +
      '<p id="wish-text"></p>' +
      '</div>' +
      '<div id="swipe-section" class="swipe-section">' +
      '<div data-testid="swipe-heart-track" class="swipe-track">' +
      '<div id="swipe-chevrons" aria-hidden="true" class="swipe-chevrons">' +
      '<span>' +
      ICONS.chevronLeft +
      '<span>Swipe</span></span>' +
      '<span><span>Swipe</span>' +
      ICONS.chevronRight +
      '</span>' +
      '</div>' +
      '<div id="swipe-heart-handle" role="slider" tabindex="-1" aria-label="Swipe the glowing heart left or right to continue" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-testid="swipe-heart-handle" class="swipe-heart-handle">' +
      '<span id="swipe-heart-orb" class="swipe-heart-orb animate-heart-pulse">' +
      '<span class="icon-2xl">' +
      ICONS.heartFilled +
      '</span>' +
      '</span>' +
      '</div>' +
      '</div>' +
      '<p id="swipe-hint-text" data-testid="swipe-hint-text" class="swipe-hint-text">Swipe the heart to continue ♡</p>' +
      '</div>' +
      '</div>' +
      '</section>';

    const canvas = document.getElementById('celebration-canvas');
    const ctx = canvas.getContext('2d');
    const wishTextEl = document.getElementById('wish-text');
    const swipeSectionEl = document.getElementById('swipe-section');
    const swipeChevronsEl = document.getElementById('swipe-chevrons');
    const swipeHandleEl = document.getElementById('swipe-heart-handle');
    const swipeOrbEl = document.getElementById('swipe-heart-orb');
    const swipeHintEl = document.getElementById('swipe-hint-text');
    const curtainEl = document.getElementById('celebration-curtain');

    let typingStarted = false;
    let typingDone = false;
    let dragDeltaX = 0;
    let isDragging = false;
    let dragStartX = null;
    let hasTriggeredSwipe = false;
    let particles = [];
    let typeDelayTimer = 0;
    let typeRaf = 0;
    let canvasRaf = 0;
    let completeTimer = 0;

    function renderWish(count, done) {
      if (!wishTextEl) return;
      const visible = escapeHtml(CONFIG.typewriterWishMessage.slice(0, count));
      const cursor =
        typingStarted && !done
          ? '<span aria-hidden="true" class="type-cursor animate-cursor-blink"></span>'
          : '';
      wishTextEl.innerHTML = visible + cursor;
    }

    function markTypingDone() {
      typingDone = true;
      renderWish(CONFIG.typewriterWishMessage.length, true);
      if (swipeSectionEl) swipeSectionEl.classList.add('is-ready');
      if (swipeHandleEl) swipeHandleEl.setAttribute('tabindex', '0');
    }

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      typingStarted = true;
      markTypingDone();
    } else {
      typeDelayTimer = window.setTimeout(function () {
        typingStarted = true;
        const startAt = performance.now();
        const total = CONFIG.typewriterWishMessage.length;
        function tickType(now) {
          const res = computeTypewriterCount(now - startAt, total, 32);
          renderWish(res.count, res.done);
          if (res.done) {
            markTypingDone();
            return;
          }
          typeRaf = requestAnimationFrame(tickType);
        }
        typeRaf = requestAnimationFrame(tickType);
      }, 1550);
    }

    const dotColors = [
      'rgba(255, 248, 240, 0.88)',
      'rgba(247, 218, 228, 0.82)',
      'rgba(244, 216, 162, 0.86)',
    ];
    const petalColors = ['#f6cad8', '#ebb0c3', '#fae4ec'];

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (particles.length === 0) {
        const total = w < 768 ? 24 : 38;
        for (let i = 0; i < total; i++) {
          const isPetal = i % 3 === 0;
          particles.push({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: isPetal ? (Math.random() - 0.5) * 18 : (Math.random() - 0.5) * 14,
            vy: isPetal ? 14 + Math.random() * 18 : -12 - Math.random() * 22,
            size: isPetal ? 5 + Math.random() * 4.5 : 1.6 + Math.random() * 2.8,
            alpha: isPetal ? 0.45 + Math.random() * 0.35 : 0.4 + Math.random() * 0.5,
            color: isPetal ? petalColors[i % petalColors.length] : dotColors[i % dotColors.length],
            phase: Math.random() * Math.PI * 2,
            isPetal: isPetal,
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 1.4,
          });
        }
      }
    }

    resize();
    window.addEventListener('resize', resize);
    let last = performance.now();

    function frame(now) {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx * dt + (p.isPetal ? Math.sin(p.phase) * 10 * dt : 0);
        p.y += p.vy * dt;
        p.phase += dt * 2.6;
        p.rotation += p.vRot * dt;

        if (p.isPetal && p.y > h + 16) {
          p.y = -14;
          p.x = Math.random() * w;
        } else if (!p.isPetal && p.y < -14) {
          p.y = h + 14;
          p.x = Math.random() * w;
        }
        if (p.x < -16) p.x = w + 16;
        if (p.x > w + 16) p.x = -16;

        const twinkle = p.isPetal ? 1 : 0.55 + 0.45 * Math.sin(p.phase);
        ctx.save();
        ctx.globalAlpha = p.alpha * twinkle;
        ctx.fillStyle = p.color;
        if (p.isPetal) {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.58, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      canvasRaf = requestAnimationFrame(frame);
    }

    canvasRaf = requestAnimationFrame(frame);

    function updateSwipeTransform(releasing) {
      const evalRes = evaluateSwipeDelta(dragDeltaX, SWIPE_THRESHOLD_PX);
      if (swipeChevronsEl) {
        swipeChevronsEl.style.opacity = String(Math.max(0.15, 1 - evalRes.progress * 0.9));
      }
      if (swipeHandleEl) {
        swipeHandleEl.setAttribute('aria-valuenow', String(Math.round(evalRes.progress * 100)));
        swipeHandleEl.style.transition = isDragging
          ? 'none'
          : 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)';
        swipeHandleEl.style.transform = releasing
          ? 'translateX(' + (dragDeltaX >= 0 ? 110 : -110) + 'px) scale(1.38)'
          : 'translateX(' + dragDeltaX + 'px)';
      }
      if (swipeOrbEl) {
        swipeOrbEl.classList.toggle('animate-heart-pulse', !isDragging && !releasing);
      }
    }

    function triggerHeartRelease() {
      if (hasTriggeredSwipe) return;
      hasTriggeredSwipe = true;
      isDragging = false;
      updateSwipeTransform(true);
      if (curtainEl) curtainEl.classList.add('is-visible');
      playSoftChime('swipe', state.soundEnabled);

      const w = window.innerWidth;
      const h = window.innerHeight;
      for (let i = 0; i < 20; i++) {
        const ang = (Math.PI * 2 * i) / 20;
        const spd = 85 + Math.random() * 140;
        particles.push({
          x: w * 0.5,
          y: h * 0.78,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          size: 3.5 + Math.random() * 4,
          alpha: 0.95,
          color: i % 2 === 0 ? '#ffe0eb' : '#fce0a2',
          phase: 0,
          isPetal: i % 2 === 0,
          rotation: ang,
          vRot: 2,
        });
      }

      completeTimer = window.setTimeout(function () {
        navigateTo('tree');
      }, 760);
    }

    if (swipeHandleEl) {
      swipeHandleEl.addEventListener('pointerdown', function (e) {
        if (!typingDone || hasTriggeredSwipe) return;
        try {
          swipeHandleEl.setPointerCapture(e.pointerId);
        } catch (_err) {}
        dragStartX = e.clientX;
        isDragging = true;
        updateSwipeTransform(false);
      });

      swipeHandleEl.addEventListener('pointermove', function (e) {
        if (!isDragging || dragStartX === null || hasTriggeredSwipe) return;
        const rawDelta = e.clientX - dragStartX;
        dragDeltaX = Math.max(-118, Math.min(118, rawDelta));
        updateSwipeTransform(false);
        if (evaluateSwipeDelta(dragDeltaX, SWIPE_THRESHOLD_PX).completed) {
          triggerHeartRelease();
        }
      });

      function onSwipeEnd() {
        if (!isDragging || hasTriggeredSwipe) return;
        isDragging = false;
        dragStartX = null;
        if (evaluateSwipeDelta(dragDeltaX, SWIPE_THRESHOLD_PX).completed) {
          triggerHeartRelease();
        } else {
          dragDeltaX = 0;
          updateSwipeTransform(false);
          if (swipeHintEl) swipeHintEl.textContent = 'Drag the glowing heart across to continue ♡';
        }
      }

      swipeHandleEl.addEventListener('pointerup', onSwipeEnd);
      swipeHandleEl.addEventListener('pointercancel', onSwipeEnd);
      swipeHandleEl.addEventListener('keydown', function (e) {
        if (!typingDone || hasTriggeredSwipe) return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          dragDeltaX = SWIPE_THRESHOLD_PX + 10;
          triggerHeartRelease();
        }
      });
    }

    registerCleanup(function () {
      window.clearTimeout(typeDelayTimer);
      window.clearTimeout(completeTimer);
      cancelAnimationFrame(typeRaf);
      cancelAnimationFrame(canvasRaf);
      window.removeEventListener('resize', resize);
    });
  }

  /* ============================================================================
   * 11. SCENE 3: BLOOMING HEART BLOSSOM TREE
   * ============================================================================ */
  function mountTreeScene() {
    appEl.innerHTML =
      '<section aria-label="Blooming Heart Blossom Tree" data-testid="scene-tree" class="scene-tree">' +
      '<canvas id="tree-canvas" data-testid="tree-canvas" class="tree-canvas"></canvas>' +
      '<div id="tree-overlay" class="tree-overlay">' +
      '<p id="tree-kicker" class="tree-kicker" style="opacity:0">...make it count</p>' +
      '<h2 id="tree-heading" aria-label="Happy Birthday ' +
      escapeHtml(CONFIG.birthdayPerson) +
      '" class="tree-heading">' +
      '<span id="tree-heading-prefix" style="display:inline-block;opacity:0">Happy Birthday </span>' +
      '<span id="tree-heading-name" class="tree-heading-name"></span>' +
      '</h2>' +
      '<p id="tree-subcopy" class="tree-subcopy" style="opacity:0">Here\'s to a year that blooms</p>' +
      '<div id="tree-actions" class="tree-actions">' +
      '<button type="button" id="open-letter-btn" data-testid="open-letter-btn" class="btn-primary">' +
      ICONS.mail +
      '<span>Open Your Birthday Letter ♡</span>' +
      '</button>' +
      '<button type="button" id="tree-replay-btn" data-testid="replay-btn" class="btn-light">' +
      ICONS.rotateCcw +
      '<span>Replay</span>' +
      '</button>' +
      '</div>' +
      '</div>' +
      '</section>';

    const canvas = document.getElementById('tree-canvas');
    const ctx = canvas.getContext('2d');
    const overlayEl = document.getElementById('tree-overlay');
    const kickerEl = document.getElementById('tree-kicker');
    const prefixEl = document.getElementById('tree-heading-prefix');
    const nameEl = document.getElementById('tree-heading-name');
    const subcopyEl = document.getElementById('tree-subcopy');
    const actionsEl = document.getElementById('tree-actions');

    const BLOSSOM_COLORS = [
      { fill: '#e83e76', hi: '#ff96b8' },
      { fill: '#f26a95', hi: '#ffc2d6' },
      { fill: '#c91c57', hi: '#f2729e' },
      { fill: '#f79bb7', hi: '#ffe1ec' },
      { fill: '#f9d4c4', hi: '#fff4ee' },
      { fill: '#e55c7a', hi: '#ffb3c4' },
    ];

    const copyTimer = window.setTimeout(function () {
      if (overlayEl) overlayEl.classList.add('is-active');
      if (kickerEl) {
        kickerEl.style.opacity = '';
        kickerEl.classList.add('animate-text-reveal');
        kickerEl.style.animationDelay = '0.05s';
      }
      if (prefixEl) {
        prefixEl.style.opacity = '';
        prefixEl.classList.add('animate-text-reveal');
        prefixEl.style.animationDelay = '0.24s';
      }
      if (nameEl) {
        nameEl.innerHTML = renderSplitLettersHtml(CONFIG.birthdayPerson, 0.46, 0.055);
      }
      if (subcopyEl) {
        subcopyEl.style.opacity = '';
        subcopyEl.classList.add('animate-text-reveal');
        subcopyEl.style.animationDelay = '0.82s';
      }
    }, 650);

    const ctaTimer = window.setTimeout(function () {
      if (actionsEl) actionsEl.classList.add('is-visible');
    }, 2400);

    let tree = null;
    const petals = [];
    const motes = [];
    let sprites = [];
    let bgCache = null;
    let branchCache = null;
    let canopyCache = null;
    let branchesCached = false;
    let canopyCached = false;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;

    function drawMiniHeart(targetCtx, size, fill, highlight) {
      const s = size;
      targetCtx.beginPath();
      targetCtx.moveTo(0, s * 0.24);
      targetCtx.bezierCurveTo(-s * 0.08, -s * 0.22, -s * 0.92, -s * 0.22, -s * 0.92, s * 0.34);
      targetCtx.bezierCurveTo(-s * 0.92, s * 0.78, -s * 0.38, s * 1.05, 0, s * 1.32);
      targetCtx.bezierCurveTo(s * 0.38, s * 1.05, s * 0.92, s * 0.78, s * 0.92, s * 0.34);
      targetCtx.bezierCurveTo(s * 0.92, -s * 0.22, s * 0.08, -s * 0.22, 0, s * 0.24);
      targetCtx.closePath();
      targetCtx.fillStyle = fill;
      targetCtx.fill();

      targetCtx.fillStyle = highlight;
      targetCtx.globalAlpha *= 0.6;
      targetCtx.beginPath();
      targetCtx.ellipse(-s * 0.34, s * 0.3, s * 0.24, s * 0.14, -0.5, 0, Math.PI * 2);
      targetCtx.fill();
    }

    function createBlossomSprites(scaleDpr) {
      const baseSize = 36;
      const px = Math.ceil(baseSize * scaleDpr);
      return BLOSSOM_COLORS.map(function (palette) {
        const off = document.createElement('canvas');
        off.width = px;
        off.height = px;
        const octx = off.getContext('2d');
        if (octx) {
          octx.scale(scaleDpr, scaleDpr);
          octx.translate(baseSize * 0.5, baseSize * 0.25);
          drawMiniHeart(octx, baseSize * 0.42, palette.fill, palette.hi);
        }
        return off;
      });
    }

    function drawPartialBranch(targetCtx, branch, progress) {
      if (progress <= 0) return;
      const steps = Math.max(5, Math.ceil(8 * progress));
      targetCtx.strokeStyle = '#4c2427';
      targetCtx.lineCap = 'round';
      targetCtx.lineJoin = 'round';

      for (let i = 0; i < steps; i++) {
        const t0 = (i / steps) * progress;
        const t1 = ((i + 1) / steps) * progress;
        const u0 = 1 - t0;
        const x0 = u0 * u0 * branch.x0 + 2 * u0 * t0 * branch.cx + t0 * t0 * branch.x1;
        const y0 = u0 * u0 * branch.y0 + 2 * u0 * t0 * branch.cy + t0 * t0 * branch.y1;
        const u1 = 1 - t1;
        const x1 = u1 * u1 * branch.x0 + 2 * u1 * t1 * branch.cx + t1 * t1 * branch.x1;
        const y1 = u1 * u1 * branch.y0 + 2 * u1 * t1 * branch.cy + t1 * t1 * branch.y1;
        const w = branch.widthStart + (branch.widthEnd - branch.widthStart) * ((t0 + t1) * 0.5);

        targetCtx.beginPath();
        targetCtx.lineWidth = w;
        targetCtx.moveTo(x0, y0);
        targetCtx.lineTo(x1, y1);
        targetCtx.stroke();
      }
    }

    function initAmbient(w, h, tr) {
      petals.length = 0;
      motes.length = 0;
      const petalColors = ['#f2729e', '#f9a8c3', '#e83e76', '#f9d4c4'];
      const petalCount = w < 768 ? 14 : 20;
      for (let i = 0; i < petalCount; i++) {
        petals.push({
          x: tr.heartCenterX + (Math.random() - 0.5) * tr.heartScale * 26 - Math.random() * w * 0.2,
          y: tr.heartCenterY + Math.random() * h * 0.5,
          vx: -18 - Math.random() * 26,
          vy: 24 + Math.random() * 28,
          size: 4 + Math.random() * 4.5,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 2.2,
          swayPhase: Math.random() * Math.PI * 2,
          color: petalColors[i % petalColors.length],
          alpha: 0.45 + Math.random() * 0.45,
        });
      }
      const moteCount = w < 768 ? 14 : 22;
      for (let j = 0; j < moteCount; j++) {
        motes.push({
          x: tr.heartCenterX + (Math.random() - 0.5) * tr.heartScale * 34,
          y: tr.heartCenterY + (Math.random() - 0.5) * tr.heartScale * 28,
          r: 1.5 + Math.random() * 2.4,
          phase: Math.random() * Math.PI * 2,
          speed: 1.4 + Math.random() * 1.8,
          vy: -6 - Math.random() * 10,
        });
      }
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      tree = generateHeartTree({ width: w, height: h });
      initAmbient(w, h, tree);
      sprites = createBlossomSprites(dpr);

      bgCache = document.createElement('canvas');
      bgCache.width = canvas.width;
      bgCache.height = canvas.height;
      const bctx = bgCache.getContext('2d');
      if (bctx) {
        bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const bg = bctx.createRadialGradient(
          tree.heartCenterX,
          tree.heartCenterY,
          20,
          w * 0.48,
          h * 0.5,
          Math.max(w, h) * 0.85
        );
        bg.addColorStop(0, '#fcf6ef');
        bg.addColorStop(0.55, '#f5e7dc');
        bg.addColorStop(1, '#ead4c7');
        bctx.fillStyle = bg;
        bctx.fillRect(0, 0, w, h);
      }

      branchCache = document.createElement('canvas');
      branchCache.width = canvas.width;
      branchCache.height = canvas.height;
      branchesCached = false;

      canopyCache = document.createElement('canvas');
      canopyCache.width = canvas.width;
      canopyCache.height = canvas.height;
      canopyCached = false;
    }

    resize();
    window.addEventListener('resize', resize);

    const startTime = performance.now();
    let lastTime = startTime;

    function frame(now) {
      const dt = Math.min(0.04, (now - lastTime) / 1000);
      lastTime = now;
      const elapsed = now - startTime;
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (!tree) return;

      if (bgCache) ctx.drawImage(bgCache, 0, 0, w, h);

      const groundAlpha = Math.min(0.18, (elapsed / 900) * 0.18);
      ctx.save();
      ctx.fillStyle = 'rgba(110, 56, 68, ' + groundAlpha + ')';
      ctx.beginPath();
      ctx.ellipse(tree.baseX, tree.baseY + 2, tree.heartScale * 3.8, tree.heartScale * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (elapsed > 1400) {
        const glowAlpha = Math.min(0.36, ((elapsed - 1400) / 2200) * 0.36);
        const canopyGlow = ctx.createRadialGradient(
          tree.heartCenterX,
          tree.heartCenterY,
          tree.heartScale * 2,
          tree.heartCenterX,
          tree.heartCenterY,
          tree.heartScale * 21
        );
        canopyGlow.addColorStop(0, 'rgba(244, 128, 168, ' + glowAlpha + ')');
        canopyGlow.addColorStop(0.6, 'rgba(249, 195, 180, ' + glowAlpha * 0.45 + ')');
        canopyGlow.addColorStop(1, 'rgba(249, 195, 180, 0)');
        ctx.fillStyle = canopyGlow;
        ctx.beginPath();
        ctx.arc(tree.heartCenterX, tree.heartCenterY, tree.heartScale * 21, 0, Math.PI * 2);
        ctx.fill();
      }

      const allBranchesDone = tree.branches.every(function (br) {
        return elapsed >= br.delay + br.duration;
      });
      if (allBranchesDone && branchCache) {
        if (!branchesCached) {
          const brCtx = branchCache.getContext('2d');
          if (brCtx) {
            brCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            brCtx.clearRect(0, 0, w, h);
            tree.branches.forEach(function (branch) {
              drawPartialBranch(brCtx, branch, 1);
            });
          }
          branchesCached = true;
        }
        ctx.drawImage(branchCache, 0, 0, w, h);
      } else {
        tree.branches.forEach(function (branch) {
          if (elapsed < branch.delay) return;
          drawPartialBranch(ctx, branch, easeOutCubic((elapsed - branch.delay) / branch.duration));
        });
      }

      const allBlossomsDone = tree.blossoms.every(function (b) {
        return elapsed >= b.delay + b.duration;
      });
      if (allBlossomsDone && canopyCache) {
        if (!canopyCached) {
          const cCtx = canopyCache.getContext('2d');
          if (cCtx) {
            cCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            cCtx.clearRect(0, 0, w, h);
            tree.blossoms.forEach(function (b) {
              const sprite = sprites[b.paletteIndex];
              if (!sprite) return;
              const drawSize = b.size * 2.15;
              cCtx.save();
              cCtx.translate(b.x, b.y);
              cCtx.rotate(b.rotation);
              cCtx.drawImage(sprite, -drawSize * 0.5, -drawSize * 0.4, drawSize, drawSize);
              cCtx.restore();
            });
          }
          canopyCached = true;
        }
        ctx.drawImage(canopyCache, 0, 0, w, h);
      } else {
        tree.blossoms.forEach(function (b) {
          if (elapsed < b.delay) return;
          const t = Math.min(1, (elapsed - b.delay) / b.duration);
          const scale = easeOutBack(t);
          const sprite = sprites[b.paletteIndex];
          if (!sprite) return;
          const drawSize = b.size * 2.15 * scale;
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(b.rotation);
          ctx.globalAlpha = Math.min(1, t * 1.4);
          ctx.drawImage(sprite, -drawSize * 0.5, -drawSize * 0.4, drawSize, drawSize);
          ctx.restore();
        });
      }

      if (elapsed > 2300) {
        const petalGlobal = Math.min(1, (elapsed - 2300) / 1400);
        petals.forEach(function (p) {
          p.swayPhase += dt * 2.1;
          p.x += (p.vx + Math.sin(p.swayPhase) * 14) * dt;
          p.y += p.vy * dt;
          p.rotation += p.vRot * dt;
          if (p.y > h + 20 || p.x < -30) {
            p.x = tree.heartCenterX + (Math.random() - 0.5) * tree.heartScale * 22;
            p.y = tree.heartCenterY + (Math.random() - 0.5) * tree.heartScale * 14;
          }
          ctx.save();
          ctx.globalAlpha = p.alpha * petalGlobal;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          drawMiniHeart(ctx, p.size * 0.6, p.color, '#ffe8f0');
          ctx.restore();
        });

        motes.forEach(function (m) {
          m.phase += dt * m.speed;
          m.y += m.vy * dt;
          if (m.y < tree.heartCenterY - tree.heartScale * 16) {
            m.y = tree.heartCenterY + tree.heartScale * 12;
            m.x = tree.heartCenterX + (Math.random() - 0.5) * tree.heartScale * 30;
          }
          const alpha = (0.25 + 0.55 * (0.5 + 0.5 * Math.sin(m.phase))) * petalGlobal;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#ffd59a';
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);

    document.getElementById('open-letter-btn').addEventListener('click', function () {
      navigateTo('letter');
    });
    document.getElementById('tree-replay-btn').addEventListener('click', handleReplay);

    registerCleanup(function () {
      window.clearTimeout(copyTimer);
      window.clearTimeout(ctaTimer);
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    });
  }

  /* ============================================================================
   * 12. SCENE 4: ENVELOPE & MAIN BIRTHDAY LETTER
   * ============================================================================ */
  function mountLetterScene() {
    let letterStage = 'sealed';
    let isLeavingToSecret = false;
    let openTimer = 0;
    let leaveTimer = 0;

    function buildSealedStage() {
      const paragraphs = CONFIG.birthdayMessage
        .split(/\n\s*\n/)
        .map(function (p) {
          return p.trim();
        })
        .filter(Boolean);

      appEl.innerHTML =
        '<section aria-label="Personal Birthday Letter for ' +
        escapeHtml(CONFIG.birthdayPerson) +
        '" data-testid="scene-letter" class="scene-paper">' +
        renderAmbientPetalsHtml(0.6) +
        '<div id="letter-secret-curtain" aria-hidden="true" class="transition-curtain curtain-blush"></div>' +
        '<div id="letter-container" class="letter-container">' +
        '<div id="envelope-stage" class="envelope-stage">' +
        '<p id="envelope-prompt" class="envelope-prompt animate-text-reveal" style="animation-delay:0.08s">A special letter is waiting for you, ' +
        escapeHtml(CONFIG.birthdayPerson) +
        '</p>' +
        '<div class="envelope-wrapper">' +
        '<div aria-hidden="true" class="envelope-halo"></div>' +
        '<span aria-hidden="true" class="envelope-sparkle-1 animate-sparkle-float">' +
        ICONS.sparkles +
        '</span>' +
        '<span aria-hidden="true" class="envelope-sparkle-2 animate-sparkle-float">' +
        ICONS.sparkles +
        '</span>' +
        '<span aria-hidden="true" class="envelope-sparkle-3 animate-sparkle-float">' +
        ICONS.sparkles +
        '</span>' +
        '<button type="button" id="letter-box-btn" data-testid="letter-box-btn" aria-label="Tap the letter box to open ' +
        escapeHtml(CONFIG.birthdayPerson) +
        '\'s birthday letter" class="letter-box-btn">' +
        '<div id="envelope-float-box" class="animate-letterbox-float" style="position:relative;width:100%;height:100%">' +
        '<div aria-hidden="true" class="envelope-shadow"></div>' +
        '<div class="envelope-body">' +
        '<div id="envelope-inner-sheet" aria-hidden="true" class="envelope-inner-sheet">' +
        '<span class="envelope-sheet-title"><span class="envelope-sheet-dear">Dear </span><span class="envelope-sheet-name">' +
        escapeHtml(CONFIG.birthdayPerson) +
        ',</span></span>' +
        '<div class="envelope-sheet-line-1"></div>' +
        '<div class="envelope-sheet-line-2"></div>' +
        '</div>' +
        '<div aria-hidden="true" class="envelope-pocket">' +
        '<svg viewBox="0 0 400 300" preserveAspectRatio="none" class="envelope-pocket-svg">' +
        '<polygon points="0,0 200,155 0,300" fill="#fff7f3" stroke="#e3c6cf" stroke-width="1.5"/>' +
        '<polygon points="400,0 200,155 400,300" fill="#fbf1ed" stroke="#e3c6cf" stroke-width="1.5"/>' +
        '<polygon points="0,300 200,136 400,300" fill="#fffaf7" stroke="#dfbec8" stroke-width="1.5"/>' +
        '</svg>' +
        '<div class="envelope-nameplate">' +
        '<span class="envelope-from-kicker">With Love</span>' +
        '<span class="envelope-from-name"><span class="envelope-sheet-dear">For </span><span class="envelope-sheet-name">' +
        escapeHtml(CONFIG.birthdayPerson) +
        '</span></span>' +
        '</div>' +
        '</div>' +
        '<div id="envelope-flap" aria-hidden="true" class="envelope-flap">' +
        '<svg viewBox="0 0 400 168" preserveAspectRatio="none" class="envelope-flap-svg">' +
        '<polygon points="0,0 400,0 200,164" fill="#fdf4f0" stroke="#dfbec8" stroke-width="1.5"/>' +
        '</svg>' +
        '</div>' +
        '<div id="envelope-wax-seal" aria-hidden="true" class="envelope-wax-seal">' +
        '<span class="icon-xl">' +
        ICONS.heartFilled +
        '</span>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '</button>' +
        '</div>' +
        '<p id="envelope-tap-hint" class="envelope-tap-hint animate-text-reveal" style="animation-delay:0.26s">Tap the letter box to open ♡</p>' +
        '<div class="mt-5 btn-row-wrap">' +
        '<button type="button" id="sealed-back-tree-btn" class="btn-light">' +
        ICONS.trees +
        '<span>Back to Blossom Tree</span>' +
        '</button>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '</section>';

      function showOpenedLetterArticle() {
        const container = document.getElementById('letter-container');
        if (!container) return;

        const bodyHtml = paragraphs
          .map(function (para, index) {
            const delaySec = (0.32 + Math.min(index, 6) * 0.1).toFixed(2);
            if (index === 0) {
              const nameOnly = para.replace(/^Dear\s+/i, '');
              return (
                '<p class="letter-salutation animate-text-reveal" style="animation-delay:' +
                delaySec +
                's"><span class="letter-salutation-script">Dear </span>' +
                '<span class="letter-salutation-name">' +
                escapeHtml(nameOnly) +
                '</span></p>'
              );
            }
            if (index === paragraphs.length - 1) {
              return (
                '<p class="letter-signoff animate-text-reveal" style="animation-delay:' +
                delaySec +
                's">' +
                escapeHtml(para) +
                '</p>'
              );
            }
            return (
              '<p class="animate-text-reveal" style="animation-delay:' +
              delaySec +
              's">' +
              escapeHtml(para) +
              '</p>'
            );
          })
          .join('');

        container.innerHTML =
          '<article class="letter-card animate-letter-unfold">' +
          '<div class="letter-crest-header">' +
          '<div aria-hidden="true" class="wax-circle"><span class="icon-lg">' +
          ICONS.heartFilled +
          '</span></div>' +
          '<p class="letter-kicker animate-text-reveal" style="animation-delay:0.12s">' +
          escapeHtml(CONFIG.birthdaySubtitle) +
          '</p>' +
          '<h2 aria-label="Happy Birthday ' +
          escapeHtml(CONFIG.birthdayPerson) +
          '" class="letter-heading">' +
          '<span class="letter-heading-script animate-text-reveal" style="animation-delay:0.22s">Happy Birthday </span>' +
          '<span class="letter-heading-name">' +
          renderSplitLettersHtml(CONFIG.birthdayPerson, 0.36, 0.05) +
          '</span>' +
          '</h2>' +
          '</div>' +
          '<div class="letter-body">' +
          bodyHtml +
          '</div>' +
          '<div class="letter-secret-trigger">' +
          '<p class="secret-trigger-title animate-text-reveal" style="animation-delay:0.84s">' +
          escapeHtml(CONFIG.secretStoryTitle) +
          '</p>' +
          '<button type="button" id="secret-heart-btn" data-testid="secret-heart-btn" class="secret-heart-btn">' +
          '<span aria-hidden="true" class="secret-heart-icon-wrap"><span class="icon-md">' +
          ICONS.heartFilled +
          '</span></span>' +
          '<span class="secret-heart-btn-label">Open My Secret Letter</span>' +
          '</button>' +
          '</div>' +
          '<div class="letter-footer-actions animate-text-reveal" style="animation-delay:0.94s">' +
          '<button type="button" id="go-to-cake-btn" data-testid="go-to-cake-btn" class="btn-primary">' +
          ICONS.cake +
          '<span>Continue to Birthday Cake ♡</span>' +
          '</button>' +
          '<div class="btn-row-wrap">' +
          '<button type="button" id="letter-tree-btn" class="btn-secondary">' +
          ICONS.trees +
          '<span>Blossom Tree</span>' +
          '</button>' +
          '<button type="button" id="letter-replay-btn" class="btn-secondary">' +
          ICONS.rotateCcw +
          '<span>Replay From Start</span>' +
          '</button>' +
          '</div>' +
          '</div>' +
          '</article>';

        document.getElementById('secret-heart-btn').addEventListener('click', function () {
          if (isLeavingToSecret) return;
          isLeavingToSecret = true;
          playSoftChime('open', state.soundEnabled);
          const curtain = document.getElementById('letter-secret-curtain');
          if (curtain) curtain.classList.add('is-visible');
          leaveTimer = window.setTimeout(function () {
            state.isSecretUnlocked = false;
            state.isSecretCakeFinished = false;
            navigateTo('secret-password');
          }, 420);
        });

        document.getElementById('go-to-cake-btn').addEventListener('click', handleGoToCakeDirect);
        document.getElementById('letter-tree-btn').addEventListener('click', function () {
          navigateTo('tree');
        });
        document.getElementById('letter-replay-btn').addEventListener('click', handleReplay);
      }

      document.getElementById('sealed-back-tree-btn').addEventListener('click', function () {
        navigateTo('tree');
      });

      const boxBtn = document.getElementById('letter-box-btn');
      boxBtn.addEventListener('click', function () {
        if (letterStage !== 'sealed') return;
        letterStage = 'opening';
        boxBtn.disabled = true;
        playSoftChime('open', state.soundEnabled);

        const floatBox = document.getElementById('envelope-float-box');
        const innerSheet = document.getElementById('envelope-inner-sheet');
        const flap = document.getElementById('envelope-flap');
        const seal = document.getElementById('envelope-wax-seal');
        const promptEl = document.getElementById('envelope-prompt');
        const tapHint = document.getElementById('envelope-tap-hint');

        if (floatBox) floatBox.classList.remove('animate-letterbox-float');
        if (innerSheet) innerSheet.classList.add('is-opening');
        if (flap) flap.classList.add('is-opening');
        if (seal) seal.classList.add('is-opening');
        if (promptEl) promptEl.textContent = 'Unfolding your letter, ' + CONFIG.birthdayPerson + '...';
        if (tapHint) tapHint.textContent = 'Opening...';

        openTimer = window.setTimeout(function () {
          letterStage = 'open';
          showOpenedLetterArticle();
        }, 820);
      });
    }

    buildSealedStage();

    registerCleanup(function () {
      window.clearTimeout(openTimer);
      window.clearTimeout(leaveTimer);
    });
  }

  /* ============================================================================
   * 13. SCENE 5: SECRET PASSWORD GATE + INTERACTIVE CUTE CAT
   * ============================================================================ */
  function buildCatSvgHtml(mood) {
    const isDelighted = mood === 'delighted';
    const isMischievous = mood === 'mischievous';
    const isEncouraging = mood === 'encouraging';
    const headTiltStyle = isMischievous
      ? 'rotate(4deg)'
      : isEncouraging
      ? 'rotate(-5deg)'
      : isDelighted
      ? 'translateY(-3px) scale(1.02)'
      : 'rotate(0deg)';
    const cheekOpacity = isDelighted ? '0.82' : isMischievous ? '0.68' : '0.55';

    let eyesHtml = '';
    if (isDelighted) {
      eyesHtml =
        '<g stroke="#532332" stroke-width="2.8" fill="none" stroke-linecap="round">' +
        '<path d="M 77 86 Q 85 77 93 86"/><path d="M 123 86 Q 131 77 139 86"/>' +
        '</g>';
    } else if (isMischievous) {
      eyesHtml =
        '<g>' +
        '<g class="animate-cat-blink">' +
        '<ellipse cx="85" cy="84" rx="7.2" ry="8.4" fill="#4c202e"/>' +
        '<circle cx="82.5" cy="80.5" r="2.7" fill="#ffffff"/>' +
        '<circle cx="87.5" cy="87" r="1.3" fill="#ffffff" opacity="0.85"/>' +
        '</g>' +
        '<path d="M 123 85 Q 131 79 139 85" fill="none" stroke="#532332" stroke-width="2.8" stroke-linecap="round"/>' +
        '</g>';
    } else {
      eyesHtml =
        '<g class="animate-cat-blink">' +
        '<ellipse cx="85" cy="84" rx="7.4" ry="8.6" fill="#4c202e"/>' +
        '<circle cx="82.4" cy="80.5" r="2.8" fill="#ffffff"/>' +
        '<circle cx="87.8" cy="87.4" r="1.3" fill="#ffffff" opacity="0.85"/>' +
        '<ellipse cx="131" cy="84" rx="7.4" ry="8.6" fill="#4c202e"/>' +
        '<circle cx="128.4" cy="80.5" r="2.8" fill="#ffffff"/>' +
        '<circle cx="133.8" cy="87.4" r="1.3" fill="#ffffff" opacity="0.85"/>' +
        (isEncouraging
          ? '<g stroke="#73394a" stroke-width="1.8" stroke-linecap="round" fill="none"><path d="M 77 71 Q 84 68 91 71"/><path d="M 125 71 Q 132 68 139 71"/></g>'
          : '') +
        '</g>';
    }

    let mouthHtml = '<path d="M 100 103 Q 104 107 108 102 Q 112 107 116 103" fill="none" stroke="#682d3f" stroke-width="2" stroke-linecap="round"/>';
    if (isDelighted) {
      mouthHtml = '<path d="M 98 103 Q 103 110 108 103 Q 113 110 118 103" fill="none" stroke="#682d3f" stroke-width="2.2" stroke-linecap="round"/>';
    } else if (isMischievous) {
      mouthHtml = '<path d="M 99 103 Q 104 108 108 102 Q 113 108 118 101" fill="none" stroke="#682d3f" stroke-width="2.1" stroke-linecap="round"/>';
    } else if (isEncouraging) {
      mouthHtml = '<path d="M 101 104 Q 108 108 115 104" fill="none" stroke="#682d3f" stroke-width="2" stroke-linecap="round"/>';
    }

    const moodAccent = isDelighted
      ? '<div aria-hidden="true" class="cat-mood-heart animate-sparkle-float"><svg viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.7-9.6-9.1C.8 8.1 2.7 4.5 6.3 4.5c2.1 0 3.9 1.1 5.7 3.1 1.8-2 3.6-3.1 5.7-3.1 3.6 0 5.5 3.6 3.9 6.9-2.1 4.4-9.6 9.1-9.6 9.1z"/></svg></div>'
      : isMischievous
      ? '<span aria-hidden="true" class="cat-mood-shh animate-sparkle-float">shh... ♡</span>'
      : '';

    return (
      '<div data-testid="secret-cat-character" data-cat-mood="' +
      mood +
      '" class="cat-wrap">' +
      '<div aria-hidden="true" class="cat-halo"></div>' +
      moodAccent +
      '<div class="animate-cat-float">' +
      '<svg viewBox="0 0 220 230" class="cat-svg" role="img" aria-label="Cute blush-cream cat looking ' +
      mood +
      '">' +
      '<defs>' +
      '<linearGradient id="catFurBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fffaf7"/><stop offset="70%" stop-color="#faeef2"/><stop offset="100%" stop-color="#f3dbe3"/></linearGradient>' +
      '<linearGradient id="catFurHead" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fffcfb"/><stop offset="100%" stop-color="#f8e8ee"/></linearGradient>' +
      '<linearGradient id="catRibbon" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#c26380"/><stop offset="100%" stop-color="#9b3d59"/></linearGradient>' +
      '</defs>' +
      '<ellipse cx="108" cy="212" rx="58" ry="10" fill="rgba(122, 52, 74, 0.12)"/>' +
      '<g class="animate-cat-tail">' +
      '<path d="M 146 184 C 178 182, 198 156, 186 130 C 178 114, 160 120, 165 135 C 168 145, 174 156, 150 168" fill="none" stroke="#73394a" stroke-width="15" stroke-linecap="round"/>' +
      '<path d="M 146 184 C 178 182, 198 156, 186 130 C 178 114, 160 120, 165 135 C 168 145, 174 156, 150 168" fill="none" stroke="#faeef2" stroke-width="10.5" stroke-linecap="round"/>' +
      '<circle cx="165" cy="133" r="4.5" fill="#f1c0cf"/>' +
      '</g>' +
      '<path d="M 62 188 C 58 152, 74 128, 108 128 C 142 128, 158 152, 154 188 C 152 204, 134 208, 108 208 C 82 208, 64 204, 62 188 Z" fill="url(#catFurBody)" stroke="#73394a" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<ellipse cx="108" cy="174" rx="25" ry="26" fill="#fffaf7" opacity="0.92"/>' +
      '<ellipse cx="89" cy="198" rx="13" ry="8.5" fill="#fffaf7" stroke="#73394a" stroke-width="2.2"/>' +
      '<line x1="85" y1="195" x2="85" y2="203" stroke="#b98b99" stroke-width="1.4" stroke-linecap="round"/>' +
      '<line x1="92" y1="195" x2="92" y2="203" stroke="#b98b99" stroke-width="1.4" stroke-linecap="round"/>' +
      '<ellipse cx="127" cy="198" rx="13" ry="8.5" fill="#fffaf7" stroke="#73394a" stroke-width="2.2"/>' +
      '<line x1="124" y1="195" x2="124" y2="203" stroke="#b98b99" stroke-width="1.4" stroke-linecap="round"/>' +
      '<line x1="131" y1="195" x2="131" y2="203" stroke="#b98b99" stroke-width="1.4" stroke-linecap="round"/>' +
      '<path d="M 78 134 Q 108 145 138 134" fill="none" stroke="url(#catRibbon)" stroke-width="7" stroke-linecap="round"/>' +
      '<circle cx="108" cy="144" r="7" fill="#efd29b" stroke="#73394a" stroke-width="1.8"/>' +
      '<path d="M 108 141.5 C 108 139.5, 111.5 139.5, 111.5 142 C 111.5 144.2, 108 146.5, 108 146.5 C 108 146.5, 104.5 144.2, 104.5 142 C 104.5 139.5, 108 139.5, 108 141.5 Z" fill="#9b3d59"/>' +
      '<g class="cat-head-tilt" style="transform:' +
      headTiltStyle +
      '">' +
      '<g class="animate-cat-head">' +
      '<g class="animate-cat-ear">' +
      '<path d="M 65 74 L 54 30 C 53 25, 59 22, 64 26 L 91 52 Z" fill="#faeef2" stroke="#73394a" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M 67 66 L 60 36 L 83 54 Z" fill="#ebb7c7"/>' +
      '</g>' +
      '<g class="animate-cat-ear" style="animation-delay:0.6s">' +
      '<path d="M 151 74 L 162 30 C 163 25, 157 22, 152 26 L 125 52 Z" fill="#faeef2" stroke="#73394a" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M 149 66 L 156 36 L 133 54 Z" fill="#ebb7c7"/>' +
      '</g>' +
      '<ellipse cx="108" cy="90" rx="52" ry="44" fill="url(#catFurHead)" stroke="#73394a" stroke-width="2.4"/>' +
      '<path d="M 108 47 L 108 56 M 100 49 L 102 57 M 116 49 L 114 57" stroke="#dfb1c0" stroke-width="2.4" stroke-linecap="round"/>' +
      '<g stroke="#8e5b6a" stroke-width="1.5" stroke-linecap="round" opacity="0.82">' +
      '<line x1="48" y1="88" x2="66" y2="91"/><line x1="45" y1="98" x2="65" y2="97"/><line x1="50" y1="107" x2="67" y2="103"/>' +
      '<line x1="168" y1="88" x2="150" y2="91"/><line x1="171" y1="98" x2="151" y2="97"/><line x1="166" y1="107" x2="149" y2="103"/>' +
      '</g>' +
      '<ellipse cx="74" cy="101" rx="8.5" ry="4.8" fill="#eba1b7" opacity="' +
      cheekOpacity +
      '"/>' +
      '<ellipse cx="142" cy="101" rx="8.5" ry="4.8" fill="#eba1b7" opacity="' +
      cheekOpacity +
      '"/>' +
      eyesHtml +
      '<path d="M 104 95 L 112 95 L 108 100 Z" fill="#d87594" stroke="#73394a" stroke-width="1.2" stroke-linejoin="round"/>' +
      mouthHtml +
      '</g></g></svg></div></div>'
    );
  }

  function mountSecretPasswordScene() {
    const INITIAL_QUESTION = 'Tum kiya a massage parna chatiho?';
    const OPTION_ONE = 'Hea .. bilkul';
    const OPTION_TWO = 'obviously';
    const DIALOGUE_1 =
      'Agar Tum A Msg Parna Chati Ho ... To Jo Likha He.. Usse password leke au... Muje lagta he a ek proposal msg  ho saktihe .. nehi vi ho sakti he... mene chupke se ek najar dekha tha';
    const DIALOGUE_2 =
      'Or ek bath tum chaho to khudse vi try kar sakti ho.. asan password he ... tumhare liye to asan hi he...';

    let selectedOption = null;
    let dialogueStage = 'question';
    let typed1Count = 0;
    let typed2Count = 0;
    let catMood = 'curious';
    let isLeavingToCake = false;
    let dialogueRaf = 0;
    let pauseTimer = 0;
    let phaseTimer = 0;
    let leaveTimer = 0;

    appEl.innerHTML =
      '<section aria-label="Secret Letter Passcode for ' +
      escapeHtml(CONFIG.birthdayPerson) +
      '" data-testid="scene-secret-password" class="scene-password">' +
      renderAmbientPetalsHtml(0.55) +
      '<div id="password-cake-curtain" aria-hidden="true" class="transition-curtain curtain-blush"></div>' +
      '<div id="password-shell" class="password-shell animate-scene-enter">' +
      '<div class="password-top-bar">' +
      '<button type="button" id="password-back-to-letter" data-testid="password-back-to-letter" class="btn-light">' +
      ICONS.arrowLeft +
      '<span>Back to Birthday Letter</span>' +
      '</button>' +
      '</div>' +
      '<div class="password-card">' +
      '<div class="password-grid">' +
      '<div class="cat-dialogue-row">' +
      '<div id="cat-slot" style="flex-shrink:0">' +
      buildCatSvgHtml(catMood) +
      '</div>' +
      '<div id="cat-speech-bubble" aria-live="polite" data-testid="cat-speech-bubble" class="speech-bubble">' +
      '<span aria-hidden="true" class="speech-tail-desktop"></span>' +
      '<span aria-hidden="true" class="speech-tail-mobile"></span>' +
      '<div id="bubble-content"></div>' +
      '</div>' +
      '</div>' +
      '<div class="password-form-col">' +
      '<div id="lock-badge" aria-hidden="true" class="wax-circle">' +
      ICONS.lock +
      '</div>' +
      '<p class="letter-kicker">Secret Keepsake</p>' +
      '<h1 class="passcode-title">Enter Two-Digit Code</h1>' +
      '<p class="passcode-subtitle">Only two numbers stand between you and what\'s tucked inside.</p>' +
      '<form id="secret-passcode-form" class="passcode-form" novalidate>' +
      '<div id="passcode-shake-box" class="passcode-field-box">' +
      '<label for="secret-passcode-input" class="sr-only">Two-digit numeric password</label>' +
      '<div class="passcode-field-box">' +
      '<input id="secret-passcode-input" data-testid="secret-password-input" type="text" inputmode="numeric" pattern="[0-9]*" enterkeyhint="done" autocomplete="off" maxlength="2" placeholder="••" value="" class="passcode-input"/>' +
      '<span id="passcode-counter" class="passcode-counter">Type 2 digits (0/2)</span>' +
      '</div>' +
      '</div>' +
      '<p id="secret-password-error" data-testid="secret-password-error" role="alert" class="passcode-error scene-hidden"></p>' +
      '<button type="submit" data-testid="secret-password-submit" class="btn-primary mt-5 w-full">' +
      '<span class="icon-md">' +
      ICONS.heartFilled +
      '</span>' +
      '<span>Unlock Secret</span>' +
      '</button>' +
      '</form>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</section>';

    const catSlotEl = document.getElementById('cat-slot');
    const lockBadgeEl = document.getElementById('lock-badge');
    const bubbleEl = document.getElementById('cat-speech-bubble');
    const bubbleContentEl = document.getElementById('bubble-content');
    const formEl = document.getElementById('secret-passcode-form');
    const shakeBoxEl = document.getElementById('passcode-shake-box');
    const inputEl = document.getElementById('secret-passcode-input');
    const counterEl = document.getElementById('passcode-counter');
    const errorEl = document.getElementById('secret-password-error');

    function setCatMood(nextMood) {
      catMood = nextMood;
      if (catSlotEl) catSlotEl.innerHTML = buildCatSvgHtml(nextMood);
      if (lockBadgeEl) lockBadgeEl.innerHTML = nextMood === 'delighted' ? ICONS.unlock : ICONS.lock;
    }

    function renderBubble() {
      if (!bubbleContentEl) return;
      if (dialogueStage === 'question') {
        bubbleContentEl.innerHTML =
          '<p data-testid="cat-question-text" class="cat-question">' +
          escapeHtml(INITIAL_QUESTION) +
          '</p>' +
          '<div class="cat-options">' +
          '<button type="button" id="cat-opt-1" data-testid="cat-option-1" class="btn-primary" style="min-height:44px;padding:0.625rem 1.25rem;font-size:0.875rem">' +
          escapeHtml(OPTION_ONE) +
          '</button>' +
          '<button type="button" id="cat-opt-2" data-testid="cat-option-2" class="btn-secondary">' +
          escapeHtml(OPTION_TWO) +
          '</button>' +
          '</div>';
        document.getElementById('cat-opt-1').addEventListener('click', function () {
          selectOption(OPTION_ONE);
        });
        document.getElementById('cat-opt-2').addEventListener('click', function () {
          selectOption(OPTION_TWO);
        });
        return;
      }

      const cursorRose = '<span aria-hidden="true" class="type-cursor-rose animate-cursor-blink"></span>';
      bubbleEl.setAttribute(
        'role',
        dialogueStage === 'dialogue1' || dialogueStage === 'dialogue2' ? 'button' : ''
      );
      if (dialogueStage === 'dialogue1' || dialogueStage === 'dialogue2') {
        bubbleEl.setAttribute('tabindex', '0');
      } else {
        bubbleEl.removeAttribute('role');
        bubbleEl.removeAttribute('tabindex');
      }

      let html = '<div class="dialogue-bubble-stack">';
      if (selectedOption) {
        html +=
          '<div class="dialogue-echo-wrap"><span class="dialogue-echo">&ldquo;' +
          escapeHtml(selectedOption) +
          '&rdquo;</span></div>';
      }
      html +=
        '<p data-testid="cat-dialogue-1" class="dialogue-1-p">' +
        escapeHtml(DIALOGUE_1.slice(0, typed1Count)) +
        (dialogueStage === 'dialogue1' ? cursorRose : '') +
        '</p>';
      if (dialogueStage === 'dialogue2' || dialogueStage === 'ready') {
        html +=
          '<p data-testid="cat-dialogue-2" class="dialogue-2-p animate-text-reveal">' +
          escapeHtml(DIALOGUE_2.slice(0, typed2Count)) +
          (dialogueStage === 'dialogue2' ? cursorRose : '') +
          '</p>';
      }
      html += '</div>';
      bubbleContentEl.innerHTML = html;
    }

    function runDialogueTyping(stage) {
      cancelAnimationFrame(dialogueRaf);
      window.clearTimeout(pauseTimer);
      dialogueStage = stage;

      const prefersReduced =
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        typed1Count = DIALOGUE_1.length;
        typed2Count = DIALOGUE_2.length;
        dialogueStage = 'ready';
        renderBubble();
        return;
      }

      const isFirst = stage === 'dialogue1';
      const text = isFirst ? DIALOGUE_1 : DIALOGUE_2;
      const startAt = performance.now();

      function tick(now) {
        const res = computeTypewriterCount(now - startAt, text.length, 24);
        if (isFirst) typed1Count = res.count;
        else typed2Count = res.count;
        renderBubble();

        if (res.done) {
          if (isFirst) {
            pauseTimer = window.setTimeout(function () {
              runDialogueTyping('dialogue2');
            }, 550);
          } else {
            dialogueStage = 'ready';
            renderBubble();
          }
          return;
        }
        dialogueRaf = requestAnimationFrame(tick);
      }

      renderBubble();
      dialogueRaf = requestAnimationFrame(tick);
    }

    function selectOption(label) {
      playSoftChime('open', state.soundEnabled);
      selectedOption = label;
      setCatMood('mischievous');
      clearError();
      typed1Count = 0;
      typed2Count = 0;
      runDialogueTyping('dialogue1');
    }

    function fastForwardDialogue() {
      if (dialogueStage === 'dialogue1' || dialogueStage === 'dialogue2') {
        cancelAnimationFrame(dialogueRaf);
        window.clearTimeout(pauseTimer);
        typed1Count = DIALOGUE_1.length;
        typed2Count = DIALOGUE_2.length;
        dialogueStage = 'ready';
        renderBubble();
      }
    }

    function showError(msg) {
      if (errorEl) {
        errorEl.textContent = msg;
        errorEl.classList.remove('scene-hidden');
      }
      if (inputEl) {
        inputEl.classList.add('has-error');
        inputEl.setAttribute('aria-invalid', 'true');
        inputEl.setAttribute('aria-describedby', 'secret-password-error');
        inputEl.focus();
      }
      if (shakeBoxEl) {
        shakeBoxEl.classList.remove('animate-error-shake');
        void shakeBoxEl.offsetWidth;
        shakeBoxEl.classList.add('animate-error-shake');
      }
    }

    function clearError() {
      if (errorEl) {
        errorEl.textContent = '';
        errorEl.classList.add('scene-hidden');
      }
      if (inputEl) {
        inputEl.classList.remove('has-error');
        inputEl.setAttribute('aria-invalid', 'false');
        inputEl.removeAttribute('aria-describedby');
      }
    }

    function showCakeIntroScreen() {
      const shellEl = document.getElementById('password-shell');
      if (!shellEl) return;
      shellEl.outerHTML =
        '<div data-testid="virtual-cake-transition" class="cake-intro-wrap animate-celebration-in">' +
        '<div class="cake-intro-card">' +
        '<div class="cake-intro-icon">' +
        '<span class="icon-2xl">' +
        ICONS.cake +
        '</span>' +
        '<span aria-hidden="true" class="cake-intro-sparkle animate-sparkle-float">' +
        ICONS.sparkles +
        '</span>' +
        '</div>' +
        '<p class="letter-kicker animate-text-reveal">Passcode Accepted ♡</p>' +
        '<h2 data-testid="virtual-cake-heading" class="cake-intro-title animate-celebration-sub">Let\'s celebrate with a little virtual cake!</h2>' +
        '<p class="cake-intro-script animate-text-reveal" style="animation-delay:0.35s">First make a wish, ' +
        escapeHtml(CONFIG.birthdayPerson) +
        '...</p>' +
        '<div class="mt-7 animate-text-reveal" style="animation-delay:0.55s">' +
        '<button type="button" id="continue-to-virtual-cake-btn" data-testid="continue-to-virtual-cake-btn" class="btn-primary">' +
        ICONS.cake +
        '<span>Continue with Cake</span>' +
        '</button>' +
        '</div>' +
        '</div>' +
        '</div>';

      const continueBtn = document.getElementById('continue-to-virtual-cake-btn');
      if (continueBtn) {
        continueBtn.addEventListener('click', function () {
          if (isLeavingToCake) return;
          isLeavingToCake = true;
          continueBtn.disabled = true;
          playSoftChime('open', state.soundEnabled);
          const curtain = document.getElementById('password-cake-curtain');
          if (curtain) curtain.classList.add('is-visible');
          leaveTimer = window.setTimeout(function () {
            navigateTo('experience');
          }, 420);
        });
      }
    }

    renderBubble();

    document.getElementById('password-back-to-letter').addEventListener('click', function () {
      navigateTo('letter');
    });

    bubbleEl.addEventListener('click', fastForwardDialogue);
    bubbleEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') fastForwardDialogue();
    });

    inputEl.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const allowed = ['Backspace', 'Delete', 'Tab', 'Escape', 'Enter', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
      if (allowed.indexOf(e.key) !== -1) return;
      if (!/^\d$/.test(e.key)) e.preventDefault();
    });

    inputEl.addEventListener('input', function () {
      const clean = sanitizeTwoDigitInput(inputEl.value);
      if (inputEl.value !== clean) inputEl.value = clean;
      if (counterEl) counterEl.textContent = 'Type 2 digits (' + clean.length + '/2)';
      clearError();
    });

    formEl.addEventListener('submit', function (e) {
      e.preventDefault();
      const entered = sanitizeTwoDigitInput(inputEl.value);
      const check = validateTwoDigitPassword(entered, CONFIG.secretLetterPassword);
      if (!check.validFormat) {
        setCatMood('encouraging');
        showError('Please enter a 2-digit number to unlock ♡');
        return;
      }
      if (!check.matched) {
        setCatMood('encouraging');
        showError('Hmm, those two digits did not match... try another guess ♡');
        return;
      }

      clearError();
      setCatMood('delighted');
      playSoftChime('hit', state.soundEnabled);
      state.isSecretUnlocked = true;
      state.isSecretCakeFinished = false;
      phaseTimer = window.setTimeout(showCakeIntroScreen, 450);
    });

    registerCleanup(function () {
      cancelAnimationFrame(dialogueRaf);
      window.clearTimeout(pauseTimer);
      window.clearTimeout(phaseTimer);
      window.clearTimeout(leaveTimer);
    });
  }

  /* ============================================================================
   * 14. SCENE 6: INTERACTIVE CAKE, 4 FLOATING HEARTS, PRESS & HOLD, SONG & CHARACTERS
   * ============================================================================ */
  function buildCharactersHtml(phase, beatIndex, beatPulse) {
    const isDancing = phase === 'celebrating';
    const dir = beatIndex % 2 === 0 ? 1 : -1;
    const bounceLift = isDancing ? -Math.round(beatPulse * 11) : 0;
    const clapAngle = isDancing ? Math.round(beatPulse * 24) : 6;
    const cheerBob = isDancing ? Math.round(beatPulse * 6) : 0;
    const bunnyY = isDancing ? -Math.round((1 - beatPulse) * 12) : -4;
    const leftEarAng = isDancing ? -6 - beatPulse * 10 : -4;
    const rightEarAng = isDancing ? 6 + beatPulse * 10 : 4;
    const bunnyLeftPaw = isDancing ? 24 - beatPulse * 34 : 10;
    const bunnyRightPaw = isDancing ? -24 + beatPulse * 34 : -10;
    const cheerCls = 'character-cheer' + (isDancing ? ' is-dancing' : '');

    return (
      '<div data-testid="celebration-characters" aria-label="Animated birthday characters dancing, clapping, and cheering" class="characters-row">' +
      /* Pip the Party Bear */
      '<div class="character-card" style="transform:translateY(' +
      bounceLift +
      'px) rotate(' +
      (isDancing ? dir * 4 : -2) +
      'deg)">' +
      '<span aria-hidden="true" class="' +
      cheerCls +
      '" style="transform:translateY(' +
      -cheerBob +
      'px)">' +
      (beatIndex % 2 === 0 ? '♪' : 'Yay!') +
      '</span>' +
      '<svg viewBox="0 0 110 120" class="character-svg" aria-hidden="true">' +
      '<polygon points="55,4 37,34 73,34" fill="#e8b878" stroke="#73394a" stroke-width="2" stroke-linejoin="round"/>' +
      '<line x1="44" y1="22" x2="66" y2="22" stroke="#b95674" stroke-width="2.5"/>' +
      '<circle cx="55" cy="4" r="4.5" fill="#fffaf6" stroke="#73394a" stroke-width="1.6"/>' +
      '<circle cx="32" cy="39" r="10" fill="#c78b70" stroke="#73394a" stroke-width="2"/><circle cx="32" cy="39" r="5" fill="#f3c5cf"/>' +
      '<circle cx="78" cy="39" r="10" fill="#c78b70" stroke="#73394a" stroke-width="2"/><circle cx="78" cy="39" r="5" fill="#f3c5cf"/>' +
      '<ellipse cx="55" cy="90" rx="26" ry="23" fill="#c78b70" stroke="#73394a" stroke-width="2"/><ellipse cx="55" cy="92" rx="16" ry="15" fill="#f7e7dc"/>' +
      '<polygon points="55,75 45,70 45,80" fill="#b95674"/><polygon points="55,75 65,70 65,80" fill="#b95674"/><circle cx="55" cy="75" r="2.5" fill="#efd29b"/>' +
      '<ellipse cx="55" cy="54" rx="25" ry="22" fill="#d39a80" stroke="#73394a" stroke-width="2"/><ellipse cx="55" cy="60" rx="11" ry="8" fill="#faece3"/><ellipse cx="55" cy="57" rx="3.4" ry="2.4" fill="#682d3f"/>' +
      '<path d="M 49 62 Q 55 68 61 62" fill="none" stroke="#682d3f" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M 41 50 Q 44 46 47 50" fill="none" stroke="#532332" stroke-width="2.2" stroke-linecap="round"/><path d="M 63 50 Q 66 46 69 50" fill="none" stroke="#532332" stroke-width="2.2" stroke-linecap="round"/>' +
      '<ellipse cx="38" cy="57" rx="4.5" ry="2.6" fill="#e894aa" opacity="0.7"/><ellipse cx="72" cy="57" rx="4.5" ry="2.6" fill="#e894aa" opacity="0.7"/>' +
      '<g style="transform-origin:31px 82px;transform:rotate(' +
      -clapAngle +
      'deg)"><ellipse cx="22" cy="76" rx="9" ry="6" transform="rotate(-35 22 76)" fill="#d39a80" stroke="#73394a" stroke-width="2"/></g>' +
      '<g style="transform-origin:79px 82px;transform:rotate(' +
      clapAngle +
      'deg)"><ellipse cx="88" cy="76" rx="9" ry="6" transform="rotate(35 88 76)" fill="#d39a80" stroke="#73394a" stroke-width="2"/><path d="M 96 66 C 96 62, 102 62, 102 66 C 102 70, 96 74, 96 74 C 96 74, 90 70, 90 66 C 90 62, 96 62, 96 66 Z" fill="#d2587c"/></g>' +
      '<ellipse cx="42" cy="111" rx="9" ry="5.5" fill="#b87c62" stroke="#73394a" stroke-width="2"/><ellipse cx="68" cy="111" rx="9" ry="5.5" fill="#b87c62" stroke="#73394a" stroke-width="2"/>' +
      '</svg>' +
      '</div>' +
      /* Momo the Cream Bunny */
      '<div class="character-card" style="transform:translateY(' +
      bunnyY +
      'px) rotate(' +
      (isDancing ? -dir * 3.5 : 0) +
      'deg)">' +
      '<span aria-hidden="true" class="' +
      cheerCls +
      '" style="transform:translateY(' +
      -cheerBob +
      'px);color:#b85a77">' +
      (beatIndex % 2 === 0 ? '♫ ♡' : 'Happy!') +
      '</span>' +
      '<svg viewBox="0 0 110 126" class="character-svg character-svg-bunny" aria-hidden="true">' +
      '<g style="transform-origin:42px 36px;transform:rotate(' +
      leftEarAng +
      'deg)"><ellipse cx="40" cy="20" rx="8" ry="19" fill="#fffaf6" stroke="#73394a" stroke-width="2"/><ellipse cx="40" cy="21" rx="4" ry="12" fill="#f3bfd0"/></g>' +
      '<g style="transform-origin:68px 36px;transform:rotate(' +
      rightEarAng +
      'deg)"><ellipse cx="70" cy="20" rx="8" ry="19" fill="#fffaf6" stroke="#73394a" stroke-width="2"/><ellipse cx="70" cy="21" rx="4" ry="12" fill="#f3bfd0"/></g>' +
      '<polygon points="46,35 50,24 55,31 60,24 64,35" fill="#efd29b" stroke="#73394a" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<ellipse cx="55" cy="95" rx="25" ry="23" fill="#fffaf6" stroke="#73394a" stroke-width="2"/><ellipse cx="55" cy="96" rx="15" ry="15" fill="#fdeef3"/>' +
      '<path d="M 55 86 C 55 82, 62 82, 62 87 C 62 91, 55 95, 55 95 C 55 95, 48 91, 48 87 C 48 82, 55 82, 55 86 Z" fill="#c95e7e"/>' +
      '<ellipse cx="55" cy="59" rx="25" ry="22" fill="#fffaf6" stroke="#73394a" stroke-width="2"/>' +
      '<path d="M 41 56 Q 44 52 47 56" fill="none" stroke="#532332" stroke-width="2.2" stroke-linecap="round"/><path d="M 63 56 Q 66 52 69 56" fill="none" stroke="#532332" stroke-width="2.2" stroke-linecap="round"/>' +
      '<ellipse cx="55" cy="61" rx="2.8" ry="2" fill="#d97592"/><path d="M 49 65 Q 55 71 61 65" fill="none" stroke="#682d3f" stroke-width="2" stroke-linecap="round"/>' +
      '<ellipse cx="38" cy="63" rx="4.5" ry="2.6" fill="#f2a8be" opacity="0.75"/><ellipse cx="72" cy="63" rx="4.5" ry="2.6" fill="#f2a8be" opacity="0.75"/>' +
      '<g style="transform-origin:34px 86px;transform:rotate(' +
      bunnyLeftPaw +
      'deg)"><ellipse cx="26" cy="83" rx="9" ry="5.8" transform="rotate(-20 26 83)" fill="#fffaf6" stroke="#73394a" stroke-width="2"/></g>' +
      '<g style="transform-origin:76px 86px;transform:rotate(' +
      bunnyRightPaw +
      'deg)"><ellipse cx="84" cy="83" rx="9" ry="5.8" transform="rotate(20 84 83)" fill="#fffaf6" stroke="#73394a" stroke-width="2"/></g>' +
      '<ellipse cx="43" cy="116" rx="9" ry="5.5" fill="#faedf1" stroke="#73394a" stroke-width="2"/><ellipse cx="67" cy="116" rx="9" ry="5.5" fill="#faedf1" stroke="#73394a" stroke-width="2"/>' +
      '</svg>' +
      '</div>' +
      /* Lumi the Blush Kitty */
      '<div class="character-card" style="transform:translateY(' +
      bounceLift +
      'px) rotate(' +
      (isDancing ? dir * -4 : 2) +
      'deg)">' +
      '<span aria-hidden="true" class="' +
      cheerCls +
      '" style="transform:translateY(' +
      -cheerBob +
      'px)">' +
      (beatIndex % 2 === 0 ? '✦ ♫' : 'Cheers!') +
      '</span>' +
      '<svg viewBox="0 0 110 120" class="character-svg" aria-hidden="true">' +
      '<polygon points="33,43 29,21 48,34" fill="#f2cfd9" stroke="#73394a" stroke-width="2" stroke-linejoin="round"/><polygon points="35,38 33,26 44,34" fill="#d989a2"/>' +
      '<polygon points="77,43 81,21 62,34" fill="#f2cfd9" stroke="#73394a" stroke-width="2" stroke-linejoin="round"/><polygon points="75,38 77,26 66,34" fill="#d989a2"/>' +
      '<polygon points="55,10 43,32 67,32" fill="#b95674" stroke="#73394a" stroke-width="1.8" stroke-linejoin="round"/><circle cx="55" cy="10" r="3.8" fill="#efd29b" stroke="#73394a" stroke-width="1.5"/>' +
      '<path d="M 79 98 Q 98 92 94 76" fill="none" stroke="#f2cfd9" stroke-width="7" stroke-linecap="round"/><path d="M 79 98 Q 98 92 94 76" fill="none" stroke="#73394a" stroke-width="2" stroke-linecap="round"/>' +
      '<ellipse cx="55" cy="90" rx="25" ry="23" fill="#f2cfd9" stroke="#73394a" stroke-width="2"/><ellipse cx="55" cy="92" rx="15" ry="15" fill="#fff7f9"/>' +
      '<ellipse cx="55" cy="54" rx="25" ry="21" fill="#f2cfd9" stroke="#73394a" stroke-width="2"/>' +
      '<line x1="25" y1="54" x2="34" y2="56" stroke="#73394a" stroke-width="1.5" stroke-linecap="round"/><line x1="25" y1="60" x2="34" y2="60" stroke="#73394a" stroke-width="1.5" stroke-linecap="round"/>' +
      '<line x1="85" y1="54" x2="76" y2="56" stroke="#73394a" stroke-width="1.5" stroke-linecap="round"/><line x1="85" y1="60" x2="76" y2="60" stroke="#73394a" stroke-width="1.5" stroke-linecap="round"/>' +
      '<path d="M 41 51 Q 44 47 47 51" fill="none" stroke="#532332" stroke-width="2.2" stroke-linecap="round"/><path d="M 63 51 Q 66 47 69 51" fill="none" stroke="#532332" stroke-width="2.2" stroke-linecap="round"/>' +
      '<ellipse cx="55" cy="56" rx="2.6" ry="1.8" fill="#a84160"/><path d="M 49 60 Q 52 64 55 60 Q 58 64 61 60" fill="none" stroke="#682d3f" stroke-width="1.8" stroke-linecap="round"/>' +
      '<ellipse cx="38" cy="57" rx="4.2" ry="2.5" fill="#e1839f" opacity="0.65"/><ellipse cx="72" cy="57" rx="4.2" ry="2.5" fill="#e1839f" opacity="0.65"/>' +
      '<g style="transform-origin:31px 82px;transform:rotate(' +
      -clapAngle +
      'deg)"><ellipse cx="22" cy="76" rx="8.5" ry="5.5" transform="rotate(-35 22 76)" fill="#f2cfd9" stroke="#73394a" stroke-width="2"/><path d="M 14 64 L 16 68 L 20 68 L 17 71 L 18 75 L 14 72 L 10 75 L 11 71 L 8 68 L 12 68 Z" fill="#e5b869"/></g>' +
      '<g style="transform-origin:79px 82px;transform:rotate(' +
      clapAngle +
      'deg)"><ellipse cx="88" cy="76" rx="8.5" ry="5.5" transform="rotate(35 88 76)" fill="#f2cfd9" stroke="#73394a" stroke-width="2"/></g>' +
      '<ellipse cx="43" cy="111" rx="8.5" ry="5.5" fill="#e7b6c5" stroke="#73394a" stroke-width="2"/><ellipse cx="67" cy="111" rx="8.5" ry="5.5" fill="#e7b6c5" stroke="#73394a" stroke-width="2"/>' +
      '</svg>' +
      '</div></div>'
    );
  }

  function mountExperienceScene() {
    const SMALL_CANDLES = [
      { id: 0, x: 108, h: 33, stripe: '#f178a1' },
      { id: 1, x: 132, h: 37, stripe: '#f178a1' },
      { id: 2, x: 188, h: 37, stripe: '#f178a1' },
      { id: 3, x: 212, h: 33, stripe: '#f178a1' },
    ];
    const FLOATING_HEARTS = [
      { id: 0, cls: 'heart-pos-0', delay: '0s', gradId: 'floatingHeartGrad0' },
      { id: 1, cls: 'heart-pos-1', delay: '0.55s', gradId: 'floatingHeartGrad1' },
      { id: 2, cls: 'heart-pos-2', delay: '0.3s', gradId: 'floatingHeartGrad2' },
      { id: 3, cls: 'heart-pos-3', delay: '0.85s', gradId: 'floatingHeartGrad3' },
    ];
    const phrases = buildHappyBirthdayPhrases(CONFIG.birthdayPerson);
    const ringRadius = 32;
    const ringCircumference = 2 * Math.PI * ringRadius;

    function buildCakeSvgInner() {
      const smallHtml = SMALL_CANDLES.map(function (c) {
        const topY = 108 - c.h;
        return (
          '<g id="small-candle-' +
          c.id +
          '" data-testid="small-candle-' +
          c.id +
          '" data-candle-lit="true">' +
          '<rect x="' +
          (c.x - 3.6) +
          '" y="' +
          topY +
          '" width="7.2" height="' +
          c.h +
          '" rx="3" fill="#fff9f5" stroke="#ebcad6" stroke-width="1"/>' +
          '<line x1="' +
          (c.x - 3.2) +
          '" y1="' +
          (topY + 9) +
          '" x2="' +
          (c.x + 3.2) +
          '" y2="' +
          (topY + 14) +
          '" stroke="' +
          c.stripe +
          '" stroke-width="2.1"/>' +
          '<line x1="' +
          (c.x - 3.2) +
          '" y1="' +
          (topY + 19) +
          '" x2="' +
          (c.x + 3.2) +
          '" y2="' +
          (topY + 24) +
          '" stroke="' +
          c.stripe +
          '" stroke-width="2.1"/>' +
          '<line x1="' +
          c.x +
          '" y1="' +
          topY +
          '" x2="' +
          c.x +
          '" y2="' +
          (topY - 5) +
          '" stroke="#4a2831" stroke-width="1.4" stroke-linecap="round"/>' +
          '<g id="small-flame-' +
          c.id +
          '">' +
          '<circle cx="' +
          c.x +
          '" cy="' +
          (topY - 13) +
          '" r="14" fill="url(#flameGlow)" class="animate-flame-halo"/>' +
          '<path d="M ' +
          c.x +
          ' ' +
          (topY - 22) +
          ' C ' +
          (c.x + 5.5) +
          ' ' +
          (topY - 14.5) +
          ', ' +
          (c.x + 4.8) +
          ' ' +
          (topY - 6) +
          ', ' +
          c.x +
          ' ' +
          (topY - 5) +
          ' C ' +
          (c.x - 4.8) +
          ' ' +
          (topY - 6) +
          ', ' +
          (c.x - 5.5) +
          ' ' +
          (topY - 14.5) +
          ', ' +
          c.x +
          ' ' +
          (topY - 22) +
          ' Z" fill="#ff9e2c" class="animate-flame-sway" style="animation-delay:' +
          (c.id * 0.18).toFixed(2) +
          's"/>' +
          '<path d="M ' +
          c.x +
          ' ' +
          (topY - 17) +
          ' C ' +
          (c.x + 2.8) +
          ' ' +
          (topY - 12) +
          ', ' +
          (c.x + 2.4) +
          ' ' +
          (topY - 7) +
          ', ' +
          c.x +
          ' ' +
          (topY - 6) +
          ' C ' +
          (c.x - 2.4) +
          ' ' +
          (topY - 7) +
          ', ' +
          (c.x - 2.8) +
          ' ' +
          (topY - 12) +
          ', ' +
          c.x +
          ' ' +
          (topY - 17) +
          ' Z" fill="#fff3a8"/>' +
          '</g>' +
          '<g id="small-smoke-' +
          c.id +
          '" class="scene-hidden">' +
          '<circle cx="' +
          c.x +
          '" cy="' +
          (topY - 5) +
          '" r="1.5" fill="#e85d3f" opacity="0.65"/>' +
          '<path d="M ' +
          c.x +
          ' ' +
          (topY - 6) +
          ' C ' +
          (c.x - 5) +
          ' ' +
          (topY - 16) +
          ', ' +
          (c.x + 6) +
          ' ' +
          (topY - 26) +
          ', ' +
          (c.x - 2) +
          ' ' +
          (topY - 38) +
          ' C ' +
          (c.x - 7) +
          ' ' +
          (topY - 46) +
          ', ' +
          (c.x + 4) +
          ' ' +
          (topY - 56) +
          ', ' +
          (c.x + 2) +
          ' ' +
          (topY - 64) +
          '" fill="none" stroke="rgba(130, 96, 108, 0.52)" stroke-width="1.9" stroke-linecap="round" class="animate-smoke-rise"/>' +
          '</g>' +
          '</g>'
        );
      }).join('');

      const cx = 160;
      const topY = 54;
      const centerHtml =
        '<g id="center-large-candle" data-testid="center-large-candle" data-candle-lit="true">' +
        '<rect x="' + (cx - 6.2) + '" y="' + topY + '" width="12.4" height="54" rx="4.2" fill="#fff9f5" stroke="#e6bccb" stroke-width="1.2"/>' +
        '<rect x="' + (cx - 6.2) + '" y="' + (topY + 4) + '" width="12.4" height="3.5" rx="1.5" fill="#efd29b"/>' +
        '<line x1="' + (cx - 5.4) + '" y1="' + (topY + 14) + '" x2="' + (cx + 5.4) + '" y2="' + (topY + 21) + '" stroke="#d6336c" stroke-width="2.9"/>' +
        '<line x1="' + (cx - 5.4) + '" y1="' + (topY + 28) + '" x2="' + (cx + 5.4) + '" y2="' + (topY + 35) + '" stroke="#d6336c" stroke-width="2.9"/>' +
        '<line x1="' + (cx - 5.4) + '" y1="' + (topY + 42) + '" x2="' + (cx + 5.4) + '" y2="' + (topY + 49) + '" stroke="#d6336c" stroke-width="2.9"/>' +
        '<line x1="' + cx + '" y1="' + topY + '" x2="' + cx + '" y2="' + (topY - 7) + '" stroke="#4a2831" stroke-width="1.9" stroke-linecap="round"/>' +
        '<g id="center-flame-wrap" style="transform-origin:' + cx + 'px ' + (topY - 7) + 'px;transition:transform 160ms ease-out">' +
        '<circle cx="' + cx + '" cy="' + (topY - 19) + '" r="22" fill="url(#flameGlow)" class="animate-flame-halo"/>' +
        '<path id="center-flame-body" d="M 160 22 C 168.5 33, 167.5 46, 160 47 C 152.5 46, 151.5 33, 160 22 Z" fill="#ff9e2c" class="animate-flame-sway"/>' +
        '<path d="M 160 30 C 164.2 37.5, 163.6 45, 160 46 C 156.4 45, 155.8 37.5, 160 30 Z" fill="#fff3a8"/>' +
        '</g>' +
        '<g id="center-smoke-wrap" class="scene-hidden">' +
        '<circle cx="160" cy="47" r="2" fill="#e85d3f" opacity="0.7"/>' +
        '<path d="M 160 46 C 152 32, 169 18, 157 2 C 150 -8, 165 -20, 162 -30" fill="none" stroke="rgba(130, 96, 108, 0.56)" stroke-width="2.4" stroke-linecap="round" class="animate-smoke-rise"/>' +
        '</g>' +
        '</g>';

      return (
        '<defs>' +
        '<linearGradient id="spongeBottom" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#6b414a"/><stop offset="50%" stop-color="#83535e"/><stop offset="100%" stop-color="#5f3740"/></linearGradient>' +
        '<linearGradient id="spongeMid" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#b0657c"/><stop offset="50%" stop-color="#ca8499"/><stop offset="100%" stop-color="#a0566d"/></linearGradient>' +
        '<linearGradient id="spongeTop" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#ead0d8"/><stop offset="50%" stop-color="#f8e8ed"/><stop offset="100%" stop-color="#e2c2cc"/></linearGradient>' +
        '<linearGradient id="icingCream" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fffaf7"/><stop offset="100%" stop-color="#f8eae8"/></linearGradient>' +
        '<radialGradient id="flameGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="rgba(255, 224, 130, 0.74)"/><stop offset="60%" stop-color="rgba(255, 168, 92, 0.28)"/><stop offset="100%" stop-color="rgba(255, 168, 92, 0)"/></radialGradient>' +
        '</defs>' +
        '<g class="animate-cake-plate"><ellipse cx="160" cy="248" rx="112" ry="12" fill="rgba(130,36,68,0.12)"/><path d="M 134 236 L 186 236 L 196 247 L 124 247 Z" fill="#f4dce4" stroke="#ddb7c5" stroke-width="1.2"/><ellipse cx="160" cy="232" rx="126" ry="14" fill="#fffaf7" stroke="#e2c0cc" stroke-width="1.5"/><ellipse cx="160" cy="230" rx="108" ry="8" fill="none" stroke="#f0d3dc" stroke-width="1"/></g>' +
        '<g class="animate-cake-layer-1"><rect x="62" y="186" width="196" height="42" rx="12" fill="url(#spongeBottom)"/><ellipse cx="160" cy="186" rx="98" ry="10" fill="#9d5967"/><path d="M 62 206 Q 160 214 258 206" fill="none" stroke="#ffe9f0" stroke-width="3.5" stroke-linecap="round"/></g>' +
        '<g class="animate-cake-layer-2"><rect x="76" y="148" width="168" height="38" rx="11" fill="url(#spongeMid)"/><ellipse cx="160" cy="148" rx="84" ry="9" fill="#eb8ba9"/><path d="M 76 167 Q 160 174 244 167" fill="none" stroke="#fff2f6" stroke-width="3" stroke-linecap="round"/></g>' +
        '<g class="animate-cake-layer-3"><rect x="92" y="112" width="136" height="36" rx="10" fill="url(#spongeTop)"/><ellipse cx="160" cy="112" rx="68" ry="8" fill="#fff0f4"/></g>' +
        '<g class="animate-cake-icing"><path d="M 90 112 C 90 102, 230 102, 230 112 L 230 124 C 224 134, 214 134, 210 122 C 206 116, 198 118, 195 130 C 192 142, 180 142, 177 125 C 173 116, 165 118, 162 135 C 158 148, 146 146, 144 126 C 140 116, 131 118, 128 131 C 124 141, 114 139, 111 124 C 107 117, 98 118, 94 127 C 91 132, 90 126, 90 122 Z" fill="url(#icingCream)" stroke="#f2c9d7" stroke-width="1.2"/><circle cx="116" cy="113" r="3" fill="#e9497e"/><circle cx="140" cy="110" r="2.6" fill="#f7c873"/><circle cx="160" cy="114" r="3.2" fill="#e9497e"/><circle cx="182" cy="110" r="2.6" fill="#f7c873"/><circle cx="204" cy="113" r="3" fill="#e9497e"/></g>' +
        '<g class="animate-cake-candles">' + smallHtml + centerHtml + '</g>'
      );
    }

    const heartsLayerHtml = FLOATING_HEARTS.map(function (h) {
      return (
        '<button type="button" id="floating-heart-' +
        h.id +
        '" data-testid="floating-heart-' +
        h.id +
        '" aria-label="Pop floating heart ' +
        (h.id + 1) +
        ' to extinguish small candle ' +
        (h.id + 1) +
        '" style="animation-delay:' +
        h.delay +
        '" class="floating-heart-btn animate-cake-heart ' +
        h.cls +
        '">' +
        '<span aria-hidden="true" class="floating-heart-aura"></span>' +
        '<svg viewBox="0 0 40 38" class="floating-heart-svg" aria-hidden="true">' +
        '<defs><radialGradient id="' +
        h.gradId +
        '" cx="38%" cy="32%" r="68%"><stop offset="0%" stop-color="#ffc7da"/><stop offset="45%" stop-color="#eb5e8c"/><stop offset="100%" stop-color="#b02a58"/></radialGradient></defs>' +
        '<path d="M 20 35.2 C 20 35.2 4 24.4 4 12.8 C 4 7.1 8.5 2.8 14 2.8 C 17.3 2.8 19.1 4.6 20 6.4 C 20.9 4.6 22.7 2.8 26 2.8 C 31.5 2.8 36 7.1 36 12.8 C 36 24.4 20 35.2 20 35.2 Z" fill="url(#' +
        h.gradId +
        ')" stroke="#fff7fa" stroke-width="1.4"/>' +
        '<ellipse cx="13.2" cy="11.2" rx="3.4" ry="1.9" transform="rotate(-32 13.2 11.2)" fill="rgba(255, 250, 252, 0.65)"/>' +
        '</svg>' +
        '</button>'
      );
    }).join('');

    appEl.innerHTML =
      '<section id="scene-experience" aria-label="Romantic Birthday Cake Wish Scene" data-testid="scene-experience" data-celebration-phase="idle" class="scene-experience">' +
      '<div aria-hidden="true" class="exp-glow-layer">' +
      '<div id="exp-glow-top" class="exp-glow-top"></div>' +
      '<div id="exp-glow-bottom" class="exp-glow-bottom"></div>' +
      '</div>' +
      renderBuntingSvg('bunting-left bunting-soft', '#b87e90', ['#cf8da1', '#ead0d7', '#b3617a']) +
      renderBuntingSvg('bunting-right bunting-soft', '#b87e90', ['#ead0d7', '#cf8da1', '#b3617a']) +
      '<canvas id="exp-canvas" class="exp-canvas" aria-hidden="true"></canvas>' +
      '<div id="exp-main" class="experience-main">' +
      '<div id="exp-header" class="w-full" style="display:flex;flex-direction:column;align-items:center">' +
      '<p class="exp-kicker animate-text-reveal" style="animation-delay:0.12s">Make a Birthday Wish</p>' +
      '<h2 aria-label="For ' +
      escapeHtml(CONFIG.birthdayPerson) +
      '" class="for-badge animate-badge-expand" style="animation-delay:0.32s">' +
      '<span class="gold-star-warm" aria-hidden="true">✦</span>' +
      '<span>For ' +
      renderSplitLettersHtml(CONFIG.birthdayPerson, 0.48, 0.05) +
      '</span>' +
      '<span class="gold-star-warm" aria-hidden="true">✦</span>' +
      '</h2>' +
      '</div>' +
      '<div id="cake-stage-wrap" class="cake-stage-wrap">' +
      '<div id="floating-hearts-layer" aria-label="Floating hearts for the four small candles" class="floating-hearts-layer">' +
      heartsLayerHtml +
      '</div>' +
      '<div id="cake-area" data-testid="cake-area" class="cake-area">' +
      '<div id="cake-warm-glow" aria-hidden="true" class="cake-warm-glow" style="opacity:0.97"></div>' +
      '<svg viewBox="0 0 320 275" class="cake-svg" role="img" aria-label="Layered dusty-rose and cream birthday cake with four small candles around one large center candle">' +
      buildCakeSvgInner() +
      '</svg>' +
      '</div>' +
      '</div>' +
      '<div id="exp-controls-area" class="exp-controls-area">' +
      '<div id="hearts-progress-gate" data-testid="hearts-progress-gate" class="hearts-progress-gate">' +
      '<div id="hearts-gate-icons" class="hearts-gate-icons" aria-hidden="true">' +
      [0, 1, 2, 3]
        .map(function (i) {
          return '<span id="gate-heart-' + i + '" class="hearts-gate-icon">' + ICONS.heartFilled + '</span>';
        })
        .join('') +
      '</div>' +
      '<div class="text-left">' +
      '<span id="hearts-gate-count" class="hearts-gate-title">Hearts Popped: 0 / 4</span>' +
      '<span class="hearts-gate-sub">Pop all 4 hearts to unlock center candle</span>' +
      '</div>' +
      '</div>' +
      '<button type="button" id="cake-hold-btn" data-testid="cake-hold-btn" aria-label="Press and hold for 2 seconds to blow out the large center birthday candle" class="cake-hold-btn scene-hidden">' +
      '<div class="cake-hold-ring-wrap">' +
      '<svg viewBox="0 0 76 76" class="cake-hold-ring-svg" aria-hidden="true">' +
      '<circle cx="38" cy="38" r="' +
      ringRadius +
      '" fill="none" stroke="#eed8df" stroke-width="5"/>' +
      '<circle id="cake-hold-ring-progress" cx="38" cy="38" r="' +
      ringRadius +
      '" fill="none" stroke="#9e405c" stroke-width="5" stroke-linecap="round" stroke-dasharray="' +
      ringCircumference +
      '" stroke-dashoffset="' +
      ringCircumference +
      '"/>' +
      '</svg>' +
      '<span id="cake-hold-sparkle" class="cake-hold-sparkle" aria-hidden="true">' +
      ICONS.sparkles +
      '</span>' +
      '</div>' +
      '<div class="text-left">' +
      '<span id="cake-hold-title" class="cake-hold-title">Press &amp; Hold</span>' +
      '<span class="cake-hold-sub">Hold for 2 seconds for big candle</span>' +
      '</div>' +
      '</button>' +
      '<p id="cake-hint-text" data-testid="cake-hint-text" aria-live="polite" class="cake-hint-line animate-text-reveal" style="animation-delay:0.92s">Pop the 4 floating hearts around the cake to make your wishes ♡</p>' +
      '</div>' +
      '</div>' +
      '</section>';

    const sceneEl = document.getElementById('scene-experience');
    const expMainEl = document.getElementById('exp-main');
    const glowTopEl = document.getElementById('exp-glow-top');
    const glowBottomEl = document.getElementById('exp-glow-bottom');
    const canvas = document.getElementById('exp-canvas');
    const ctx = canvas.getContext('2d');
    const stageWrapEl = document.getElementById('cake-stage-wrap');
    const heartsLayerEl = document.getElementById('floating-hearts-layer');
    const cakeAreaEl = document.getElementById('cake-area');
    const cakeWarmGlowEl = document.getElementById('cake-warm-glow');
    const gateEl = document.getElementById('hearts-progress-gate');
    const gateCountEl = document.getElementById('hearts-gate-count');
    const holdBtnEl = document.getElementById('cake-hold-btn');
    const holdRingProgressEl = document.getElementById('cake-hold-ring-progress');
    const holdSparkleEl = document.getElementById('cake-hold-sparkle');
    const holdTitleEl = document.getElementById('cake-hold-title');
    const hintEl = document.getElementById('cake-hint-text');

    let smallCandlesLit = [true, true, true, true];
    const poppingHearts = [false, false, false, false];
    const poppedHearts = [false, false, false, false];
    let holdProgress = 0;
    let isHolding = false;
    let candlesBlown = false;
    let holdRaf = 0;
    let holdStart = null;
    let blownTriggered = false;
    let celebrationRaf = 0;
    let canvasRaf = 0;
    let particles = [];
    const timers = [];

    function scheduleTimer(fn, ms) {
      const id = window.setTimeout(fn, ms);
      timers.push(id);
      return id;
    }

    function setHint(text) {
      if (hintEl) hintEl.textContent = text;
    }

    const petalColors = ['#dfb1bf', '#edd0d9', '#cf93a6', '#f7e4ea'];
    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (particles.length === 0) {
        const count = w < 768 ? 22 : 34;
        for (let i = 0; i < count; i++) {
          const isFirefly = i % 2 === 0;
          particles.push({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: isFirefly ? (Math.random() - 0.5) * 14 : (Math.random() - 0.5) * 16,
            vy: isFirefly ? -6 - Math.random() * 14 : 12 + Math.random() * 16,
            size: isFirefly ? 2.2 + Math.random() * 2.4 : 4.5 + Math.random() * 4.5,
            alpha: isFirefly ? 0.5 + Math.random() * 0.45 : 0.45 + Math.random() * 0.35,
            color: isFirefly ? '#ffd98a' : petalColors[i % petalColors.length],
            phase: Math.random() * Math.PI * 2,
            kind: isFirefly ? 'firefly' : 'petal',
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 1.3,
          });
        }
      }
    }

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    let lastTime = performance.now();

    function frameCanvas(now) {
      const dt = Math.min(0.04, (now - lastTime) / 1000);
      lastTime = now;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const remaining = [];
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.phase += dt * 2.8;
        p.rotation += p.vRot * dt;

        if (p.kind === 'confetti') {
          p.x += p.vx * dt + Math.sin(p.phase * 1.4) * 18 * dt;
          p.y += p.vy * dt;
          p.vy += 120 * dt;
          p.alpha -= dt * 0.28;
          if (p.alpha <= 0.03 || p.y > h + 30) continue;
        } else if (p.kind === 'balloon') {
          p.x += p.vx * dt + Math.sin(p.phase * 0.9) * 16 * dt;
          p.y += p.vy * dt;
          if (p.y < -95) continue;
        } else if (p.kind === 'sparkle') {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.alpha -= dt * 0.55;
          if (p.alpha <= 0.02) continue;
        } else if (p.kind === 'heartSpark') {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 45 * dt;
          p.alpha -= dt * 0.95;
          if (p.alpha <= 0.02) continue;
        } else if (p.kind === 'petal') {
          p.x += p.vx * dt + Math.sin(p.phase) * 12 * dt;
          p.y += p.vy * dt;
          if (p.y > h + 16) { p.y = -14; p.x = Math.random() * w; }
          if (p.x < -16) p.x = w + 16;
          if (p.x > w + 16) p.x = -16;
        } else {
          p.x += p.vx * dt + Math.cos(p.phase * 0.8) * 10 * dt;
          p.y += p.vy * dt;
          if (p.y < -14) { p.y = h + 14; p.x = Math.random() * w; }
          if (p.x < -14) p.x = w + 14;
          if (p.x > w + 14) p.x = -14;
        }

        const glow = p.kind === 'firefly' ? 0.45 + 0.55 * Math.sin(p.phase) : 1;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha * glow);
        ctx.fillStyle = p.color;

        if (p.kind === 'confetti') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillRect(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9);
        } else if (p.kind === 'balloon') {
          const rx = p.size * 0.78;
          const ry = p.size;
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.sin(p.phase * 0.7) * 0.08);
          ctx.beginPath();
          ctx.moveTo(0, ry + 3);
          ctx.quadraticCurveTo(Math.sin(p.phase) * 8, ry + 22, -Math.sin(p.phase) * 5, ry + 42);
          ctx.strokeStyle = 'rgba(130, 74, 92, 0.45)';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.beginPath();
          ctx.ellipse(-rx * 0.34, -ry * 0.34, rx * 0.2, ry * 0.32, -0.35, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(-3, ry + 3);
          ctx.lineTo(3, ry + 3);
          ctx.lineTo(0, ry - 1);
          ctx.closePath();
          ctx.fillStyle = p.color;
          ctx.fill();
        } else if (p.kind === 'sparkle') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          const s = p.size;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.quadraticCurveTo(0, 0, s, 0);
          ctx.quadraticCurveTo(0, 0, 0, s);
          ctx.quadraticCurveTo(0, 0, -s, 0);
          ctx.quadraticCurveTo(0, 0, 0, -s);
          ctx.fill();
        } else if (p.kind === 'heartSpark') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          const s = p.size;
          ctx.beginPath();
          ctx.moveTo(0, s * 0.3);
          ctx.bezierCurveTo(-s * 0.1, -s * 0.25, -s, -s * 0.25, -s, s * 0.35);
          ctx.bezierCurveTo(-s, s * 0.8, -s * 0.4, s * 1.05, 0, s * 1.35);
          ctx.bezierCurveTo(s * 0.4, s * 1.05, s, s * 0.8, s, s * 0.35);
          ctx.bezierCurveTo(s, -s * 0.25, s * 0.1, -s * 0.25, 0, s * 0.3);
          ctx.closePath();
          ctx.fill();
        } else if (p.kind === 'petal') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.56, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
        remaining.push(p);
      }

      particles = remaining;
      canvasRaf = requestAnimationFrame(frameCanvas);
    }

    canvasRaf = requestAnimationFrame(frameCanvas);

    function spawnHeartPopBurst(cx, cy) {
      const colors = ['#f06c97', '#ff9ebb', '#ffd98a', '#e83e76', '#fff2f6'];
      for (let i = 0; i < 14; i++) {
        const ang = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.3;
        const spd = 48 + Math.random() * 88;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 24,
          size: i % 2 === 0 ? 4 + Math.random() * 2.5 : 3.5 + Math.random() * 2.5,
          alpha: 0.96,
          color: colors[i % colors.length],
          phase: Math.random() * Math.PI * 2,
          kind: i % 2 === 0 ? 'heartSpark' : 'sparkle',
          rotation: (Math.random() - 0.5) * 0.6,
          vRot: (Math.random() - 0.5) * 3,
        });
      }
    }

    function spawnCelebrationConfetti(amount) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = w * 0.5;
      const cy = h * 0.42;
      const colors = ['#c75479', '#e9c47c', '#84b8d6', '#dfa5b6', '#e88e73', '#b692d6', '#fffaf6'];
      for (let i = 0; i < amount; i++) {
        const ang = -Math.PI * 0.96 + Math.random() * Math.PI * 0.92;
        const spd = 140 + Math.random() * 260;
        particles.push({
          x: cx + (Math.random() - 0.5) * Math.min(260, w * 0.5),
          y: cy + (Math.random() - 0.5) * 60,
          vx: Math.cos(ang) * spd + (Math.random() - 0.5) * 80,
          vy: Math.sin(ang) * spd - 60,
          size: 4 + Math.random() * 4.5,
          alpha: 0.98,
          color: colors[i % colors.length],
          phase: Math.random() * Math.PI * 2,
          kind: 'confetti',
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 8,
        });
      }
    }

    function spawnCelebrationBalloons(count, immediate) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const balloonColors = ['#d87493', '#ecc886', '#f0b5c7', '#9bc3db', '#e59c87', '#cbb0da'];
      for (let i = 0; i < count; i++) {
        const onLeft = i % 2 === 0;
        const laneX = onLeft ? w * (0.06 + Math.random() * 0.24) : w * (0.7 + Math.random() * 0.24);
        particles.push({
          x: laneX,
          y: immediate ? h * (0.62 + Math.random() * 0.36) : h + 30 + Math.random() * 110,
          vx: (Math.random() - 0.5) * 14,
          vy: -76 - Math.random() * 46,
          size: 20 + Math.random() * 11,
          alpha: 0.9,
          color: balloonColors[i % balloonColors.length],
          phase: Math.random() * Math.PI * 2,
          kind: 'balloon',
          rotation: 0,
          vRot: 0,
        });
      }
    }

    function spawnCelebrationSparkles(count) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const sparkleColors = ['#ffe5a3', '#fffaf6', '#f7bfd0', '#efd29b'];
      for (let i = 0; i < count; i++) {
        particles.push({
          x: w * (0.14 + Math.random() * 0.72),
          y: h * (0.16 + Math.random() * 0.62),
          vx: (Math.random() - 0.5) * 18,
          vy: -12 - Math.random() * 24,
          size: 5 + Math.random() * 7,
          alpha: 0.95,
          color: sparkleColors[i % sparkleColors.length],
          phase: Math.random() * Math.PI * 2,
          kind: 'sparkle',
          rotation: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 2.5,
        });
      }
    }

    function popFloatingHeart(idx, btnEl) {
      if (blownTriggered || poppingHearts[idx] || poppedHearts[idx] || !smallCandlesLit[idx]) return;
      registerFirstInteraction();

      const res = extinguishSmallCandleAt(smallCandlesLit, idx);
      if (!res.changed) return;
      smallCandlesLit = res.next;
      poppingHearts[idx] = true;

      const rect = btnEl.getBoundingClientRect();
      spawnHeartPopBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
      playSoftChime('open', state.soundEnabled);

      btnEl.disabled = true;
      btnEl.classList.remove('animate-cake-heart');
      btnEl.classList.add('animate-heart-pop');

      const candleEl = document.getElementById('small-candle-' + idx);
      const flameEl = document.getElementById('small-flame-' + idx);
      const smokeEl = document.getElementById('small-smoke-' + idx);
      const gateIcon = document.getElementById('gate-heart-' + idx);

      if (candleEl) candleEl.setAttribute('data-candle-lit', 'false');
      if (flameEl) flameEl.classList.add('animate-flame-extinguish');
      if (smokeEl) smokeEl.classList.remove('scene-hidden');
      if (gateIcon) gateIcon.classList.add('is-popped');

      const poppedCount = smallCandlesLit.filter(function (lit) { return !lit; }).length;
      const remainingCount = 4 - poppedCount;
      if (gateCountEl) gateCountEl.textContent = 'Hearts Popped: ' + poppedCount + ' / 4';

      if (remainingCount === 0) {
        setHint('All 4 little candles are out! Now press & hold for the big center candle ♡');
        if (gateEl) gateEl.classList.add('scene-hidden');
        if (holdBtnEl) {
          holdBtnEl.classList.remove('scene-hidden');
          holdBtnEl.classList.add('animate-celebration-in');
        }
        if (cakeAreaEl) cakeAreaEl.classList.add('is-ready-hold');
      } else {
        setHint(
          remainingCount +
            ' little candle' +
            (remainingCount === 1 ? '' : 's') +
            ' left — pop the remaining hearts ♡'
        );
      }

      scheduleTimer(function () {
        poppedHearts[idx] = true;
        btnEl.classList.add('scene-hidden');
        if (flameEl) flameEl.classList.add('scene-hidden');
      }, 360);
    }

    FLOATING_HEARTS.forEach(function (h) {
      const btn = document.getElementById('floating-heart-' + h.id);
      if (btn) {
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          popFloatingHeart(h.id, btn);
        });
      }
    });

    function updateHoldVisuals() {
      const offset = ringCircumference * (1 - holdProgress);
      if (holdRingProgressEl) holdRingProgressEl.setAttribute('stroke-dashoffset', String(offset));
      if (holdTitleEl) {
        holdTitleEl.textContent = isHolding
          ? 'Blowing... ' + Math.round(holdProgress * 100) + '%'
          : 'Press & Hold';
      }
      if (holdSparkleEl) holdSparkleEl.classList.toggle('is-holding', isHolding);
      if (cakeWarmGlowEl) {
        cakeWarmGlowEl.style.opacity = isHolding
          ? String(Math.max(0.25, 1 - holdProgress * 0.7))
          : '0.65';
      }
      const centerFlameWrap = document.getElementById('center-flame-wrap');
      const centerFlameBody = document.getElementById('center-flame-body');
      if (centerFlameWrap) {
        centerFlameWrap.style.transform = isHolding
          ? 'rotate(12deg) scale(' + (1 - holdProgress * 0.28) + ')'
          : 'rotate(0deg) scale(1)';
      }
      if (centerFlameBody) {
        centerFlameBody.classList.toggle('animate-flame-flutter', isHolding);
        centerFlameBody.classList.toggle('animate-flame-sway', !isHolding);
      }
    }

    function showFinaleCard() {
      state.isSecretCakeFinished = true;
      setFinaleSongPlaying(false);
      if (sceneEl) {
        sceneEl.dataset.celebrationPhase = 'finished';
        sceneEl.classList.add('is-finished');
      }
      spawnCelebrationConfetti(48);
      spawnCelebrationBalloons(6, true);
      spawnCelebrationSparkles(22);

      const primaryBtnHtml = state.isSecretUnlocked
        ? '<button type="button" id="open-secret-message-btn" data-testid="open-secret-message-btn" class="btn-primary">' +
          ICONS.mail +
          '<span>Open Your Secret Message</span>' +
          '</button>'
        : '<button type="button" id="replay-from-cake-btn" data-testid="replay-from-cake-btn" class="btn-primary">' +
          ICONS.rotateCcw +
          '<span>Replay From Start ♡</span>' +
          '</button>';

      const secretReplayBtn = state.isSecretUnlocked
        ? '<button type="button" id="replay-from-cake-btn" data-testid="replay-from-cake-btn" class="btn-secondary">' +
          ICONS.rotateCcw +
          '<span>Replay From Start</span>' +
          '</button>'
        : '';

      expMainEl.innerHTML =
        '<div data-testid="final-celebration-ending" class="finale-card animate-celebration-in">' +
        '<div aria-hidden="true" class="wax-circle" style="margin:0 auto 1rem"><span class="icon-xl animate-heart-pulse">' +
        ICONS.heartFilled +
        '</span></div>' +
        '<p class="letter-kicker animate-text-reveal" style="animation-delay:0.1s">A Little Surprise, Made With Love ♡</p>' +
        '<h2 aria-label="Happy Birthday ' +
        escapeHtml(CONFIG.birthdayPerson) +
        '" class="finale-heading">' +
        '<span class="finale-script animate-text-reveal" style="animation-delay:0.22s">Happy Birthday, </span>' +
        '<span class="finale-name">' +
        renderSplitLettersHtml(CONFIG.birthdayPerson, 0.38, 0.055) +
        '</span>' +
        '</h2>' +
        '<p data-testid="cake-hint-text" class="finale-subcopy animate-text-reveal" style="animation-delay:0.72s">May your year bloom with endless love, laughter, and every dream your heart holds ♡</p>' +
        '<div class="mt-5">' +
        buildCharactersHtml('finished', 0, 0) +
        '</div>' +
        '<div class="finale-actions animate-text-reveal" style="animation-delay:0.92s">' +
        primaryBtnHtml +
        '<div class="btn-row-wrap">' +
        secretReplayBtn +
        '<button type="button" id="cake-back-to-letter-btn" data-testid="cake-back-to-letter-btn" class="btn-secondary">' +
        ICONS.mail +
        '<span>Read Letter Again</span>' +
        '</button>' +
        '<button type="button" id="cake-view-tree-btn" class="btn-secondary">' +
        ICONS.trees +
        '<span>Blossom Tree</span>' +
        '</button>' +
        '</div>' +
        '</div>' +
        '</div>';

      const secretMsgBtn = document.getElementById('open-secret-message-btn');
      if (secretMsgBtn) {
        secretMsgBtn.addEventListener('click', function () {
          navigateTo('secret-letter');
        });
      }
      const replayBtn = document.getElementById('replay-from-cake-btn');
      if (replayBtn) {
        replayBtn.addEventListener('click', handleReplay);
      }
      document.getElementById('cake-back-to-letter-btn').addEventListener('click', function () {
        navigateTo('letter');
      });
      document.getElementById('cake-view-tree-btn').addEventListener('click', function () {
        navigateTo('tree');
      });
    }

    function enterCelebratingView() {
      const headerEl = document.getElementById('exp-header');
      const controlsEl = document.getElementById('exp-controls-area');
      const cakeSvgEl = document.querySelector('#cake-area .cake-svg');

      if (cakeSvgEl) {
        cakeSvgEl.setAttribute(
          'aria-label',
          'Birthday cake with all five candles extinguished and rising smoke wisps'
        );
      }
      if (stageWrapEl) stageWrapEl.classList.add('is-celebrating');
      if (cakeAreaEl) cakeAreaEl.classList.add('is-celebrating');
      if (heartsLayerEl) heartsLayerEl.classList.add('scene-hidden');
      if (cakeWarmGlowEl) cakeWarmGlowEl.classList.add('scene-hidden');
      if (sceneEl) sceneEl.dataset.celebrationPhase = 'celebrating';

      if (headerEl) {
        headerEl.innerHTML =
          '<div data-testid="birthday-lyrics" class="lyrics-stage animate-celebration-in">' +
          '<div class="lyrics-badge">' +
          ICONS.music +
          '<span>Now Singing For ' +
          escapeHtml(CONFIG.birthdayPerson) +
          '</span>' +
          '</div>' +
          '<div class="lyrics-card">' +
          '<p id="active-lyric-phrase" class="lyrics-phrase animate-text-reveal">' +
          escapeHtml(phrases[0].text) +
          '</p>' +
          '<p class="lyrics-sub">&ldquo;Happy Birthday to You, Happy Birthday to You...&rdquo;</p>' +
          '<div class="lyrics-progress-track"><div id="lyrics-progress-fill" class="lyrics-progress-fill"></div></div>' +
          '</div>' +
          '</div>';
      }

      if (controlsEl) {
        controlsEl.innerHTML =
          '<div class="characters-stage animate-celebration-in">' +
          '<div id="characters-slot">' +
          buildCharactersHtml('celebrating', 0, 0) +
          '</div>' +
          '<p data-testid="cake-hint-text" aria-live="polite" class="cake-hint-singing">Your wish is made, ' +
          escapeHtml(CONFIG.birthdayPerson) +
          ' ♡</p>' +
          '</div>';
      }

      const activePhraseEl = document.getElementById('active-lyric-phrase');
      const progressFillEl = document.getElementById('lyrics-progress-fill');
      const charactersSlotEl = document.getElementById('characters-slot');

      const celStartedAt = performance.now();
      let lastBurstSlot = 0;
      let lastUiAt = 0;
      let lastPhraseIdx = 0;
      let finishedDispatched = false;

      function tickCelebration(now) {
        const elapsed = Math.max(0, now - celStartedAt);
        const snap = getSongTimelineSnapshot(elapsed, HAPPY_BIRTHDAY_TOTAL_MS);

        if (snap.phase === 'celebrating') {
          if (now - lastUiAt >= 65) {
            lastUiAt = now;
            if (snap.activePhraseIndex !== lastPhraseIdx && activePhraseEl) {
              lastPhraseIdx = snap.activePhraseIndex;
              activePhraseEl.textContent = (phrases[snap.activePhraseIndex] || phrases[0]).text;
              activePhraseEl.classList.remove('animate-text-reveal');
              void activePhraseEl.offsetWidth;
              activePhraseEl.classList.add('animate-text-reveal');
            }
            if (progressFillEl) {
              progressFillEl.style.width = Math.round(snap.progress * 100) + '%';
            }
            if (charactersSlotEl) {
              charactersSlotEl.innerHTML = buildCharactersHtml(
                'celebrating',
                snap.beatIndex,
                snap.beatPulse
              );
            }
          }

          const slot = Math.floor(elapsed / 1450);
          if (slot > lastBurstSlot) {
            lastBurstSlot = slot;
            spawnCelebrationConfetti(22);
            spawnCelebrationSparkles(12);
            if (slot % 2 === 1) spawnCelebrationBalloons(4, false);
          }
          celebrationRaf = requestAnimationFrame(tickCelebration);
        } else if (snap.phase === 'finished' && !finishedDispatched) {
          finishedDispatched = true;
          showFinaleCard();
        }
      }

      celebrationRaf = requestAnimationFrame(tickCelebration);
    }

    function completeCandleBlow() {
      if (blownTriggered || !areAllSmallCandlesExtinguished(smallCandlesLit)) return;
      blownTriggered = true;
      cancelAnimationFrame(holdRaf);
      isHolding = false;
      holdProgress = 1;
      candlesBlown = true;

      const centerCandleEl = document.getElementById('center-large-candle');
      const centerFlameWrap = document.getElementById('center-flame-wrap');
      const centerSmokeWrap = document.getElementById('center-smoke-wrap');

      if (centerCandleEl) centerCandleEl.setAttribute('data-candle-lit', 'false');
      if (centerFlameWrap) centerFlameWrap.classList.add('animate-flame-extinguish');
      if (centerSmokeWrap) centerSmokeWrap.classList.remove('scene-hidden');

      scheduleTimer(function () {
        if (centerFlameWrap) centerFlameWrap.classList.add('scene-hidden');
      }, 360);

      playSoftChime('celebrate', state.soundEnabled);
      setFinaleSongPlaying(true);
      scheduleTimer(function () {
        startHappyBirthdaySong(state.soundEnabled);
      }, 340);

      spawnCelebrationConfetti(60);
      spawnCelebrationBalloons(10, true);
      spawnCelebrationSparkles(24);
      enterCelebratingView();
    }

    function startHold(e) {
      if (blownTriggered) return;
      registerFirstInteraction();
      if (!areAllSmallCandlesExtinguished(smallCandlesLit)) {
        setHint('Pop all 4 floating hearts around the cake first ♡');
        return;
      }
      if (e && e.currentTarget && e.pointerId !== undefined) {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch (_err) {}
      }
      cancelAnimationFrame(holdRaf);
      isHolding = true;
      holdStart = performance.now();
      setHint('Keep holding... make your birthday wish ♡');

      function stepHold(now) {
        if (holdStart === null || blownTriggered) return;
        const res = computeHoldProgress(now - holdStart, CANDLE_HOLD_DURATION_MS);
        holdProgress = res.ratio;
        updateHoldVisuals();
        if (res.completed) {
          completeCandleBlow();
          return;
        }
        holdRaf = requestAnimationFrame(stepHold);
      }

      holdRaf = requestAnimationFrame(stepHold);
    }

    function cancelHoldEarly() {
      if (blownTriggered || holdStart === null) return;
      cancelAnimationFrame(holdRaf);
      holdStart = null;
      isHolding = false;
      holdProgress = 0;
      updateHoldVisuals();
      setHint('Hold steadily for 2 seconds to blow out the big candle ♡');
    }

    if (cakeAreaEl) {
      cakeAreaEl.addEventListener('pointerdown', startHold);
      cakeAreaEl.addEventListener('pointerup', cancelHoldEarly);
      cakeAreaEl.addEventListener('pointercancel', cancelHoldEarly);
    }

    if (holdBtnEl) {
      holdBtnEl.addEventListener('pointerdown', startHold);
      holdBtnEl.addEventListener('pointerup', cancelHoldEarly);
      holdBtnEl.addEventListener('pointerleave', cancelHoldEarly);
      holdBtnEl.addEventListener('pointercancel', cancelHoldEarly);
      holdBtnEl.addEventListener('keydown', function (e) {
        if (e.repeat) return;
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          startHold();
        }
      });
      holdBtnEl.addEventListener('keyup', function (e) {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          cancelHoldEarly();
        }
      });
    }

    sceneEl.addEventListener('pointermove', function (e) {
      const nx = (e.clientX / window.innerWidth - 0.5) * 16;
      const ny = (e.clientY / window.innerHeight - 0.5) * 12;
      if (glowTopEl) {
        glowTopEl.style.transform =
          'translate(calc(-50% + ' + nx * 0.8 + 'px), ' + ny * 0.8 + 'px)';
      }
      if (glowBottomEl) {
        glowBottomEl.style.transform =
          'translate(' + -nx * 0.6 + 'px, ' + -ny * 0.6 + 'px)';
      }
    });

    registerCleanup(function () {
      cancelAnimationFrame(holdRaf);
      cancelAnimationFrame(celebrationRaf);
      cancelAnimationFrame(canvasRaf);
      timers.forEach(function (id) {
        window.clearTimeout(id);
      });
      window.removeEventListener('resize', resizeCanvas);
      stopHappyBirthdaySong();
      state.isFinaleSongPlaying = false;
    });
  }

  /* ============================================================================
   * 15. SCENE 7: SECRET LETTER REVEAL (BOTTOM-UP SLIDING ENTRANCE)
   * ============================================================================ */
  function mountSecretLetterScene() {
    playSoftChime('open', state.soundEnabled);

    const secretParagraphs = CONFIG.secretStoryPlaceholder
      .split(/\n\s*\n/)
      .map(function (p) {
        return p.trim();
      })
      .filter(Boolean);

    const secretBodyHtml = secretParagraphs
      .map(function (line, i) {
        if (line === '--something speacial!') {
          return (
            '<div data-testid="secret-special-highlight" class="secret-special-row">' +
            '<span aria-hidden="true" class="secret-hairline"></span>' +
            '<p class="secret-special-text">' +
            escapeHtml(line) +
            '</p>' +
            '<span aria-hidden="true" class="secret-hairline"></span>' +
            '</div>'
          );
        }
        if (line === 'or akhribaat...') {
          return '<p class="secret-preclosing">' + escapeHtml(line) + '</p>';
        }
        if (line === 'Tumhe kabhi khona nehi chahta 🤍') {
          return (
            '<p data-testid="secret-heart-line" class="secret-heart-line">' +
            escapeHtml(line) +
            '</p>'
          );
        }
        if (i === secretParagraphs.length - 1) {
          return (
            '<p data-testid="secret-closing-line" class="secret-closing-prayer">' +
            escapeHtml(line) +
            '</p>'
          );
        }
        return '<p style="white-space:pre-line">' + escapeHtml(line) + '</p>';
      })
      .join('');

    appEl.innerHTML =
      '<section aria-label="Secret Message for ' +
      escapeHtml(CONFIG.birthdayPerson) +
      '" data-testid="scene-secret-letter" class="scene-paper animate-secret-backdrop">' +
      renderAmbientPetalsHtml(0.6) +
      '<div id="secret-letter-clip" class="letter-stage-clip">' +
      '<article id="secret-heart-message" data-testid="secret-heart-message" class="letter-card animate-secret-letter-rise">' +
      '<svg aria-hidden="true" viewBox="0 0 600 44" preserveAspectRatio="none" class="secret-fold-svg">' +
      '<path d="M 16 2 L 300 38 L 584 2" fill="none" stroke="#e5c6d0" stroke-width="1.4"/>' +
      '</svg>' +
      '<span aria-hidden="true" class="secret-corner-sparkle animate-sparkle-float">' +
      ICONS.sparkles +
      '</span>' +
      '<div class="letter-crest-header">' +
      '<div aria-hidden="true" class="wax-circle"><span class="icon-lg">' +
      ICONS.heartFilled +
      '</span></div>' +
      '<p class="letter-kicker">Secret Story Keepsake</p>' +
      '<h2 class="secret-title">' +
      escapeHtml(CONFIG.secretStoryTitle) +
      '</h2>' +
      '</div>' +
      '<div class="secret-keepsake-box"><div class="secret-keepsake-flow">' +
      secretBodyHtml +
      '</div></div>' +
      '<div class="secret-nav-footer">' +
      '<button type="button" id="secret-back-to-letter-btn" data-testid="secret-back-to-letter-btn" class="btn-secondary">' +
      ICONS.mail +
      '<span>Read Birthday Letter</span>' +
      '</button>' +
      '<button type="button" id="secret-tree-btn" class="btn-secondary">' +
      ICONS.trees +
      '<span>Blossom Tree</span>' +
      '</button>' +
      '<button type="button" id="secret-replay-btn" data-testid="secret-replay-btn" class="btn-primary" style="min-height:44px;padding:0.625rem 1.25rem;font-size:0.875rem">' +
      ICONS.rotateCcw +
      '<span>Replay From Start ♡</span>' +
      '</button>' +
      '</div>' +
      '</article>' +
      '</div>' +
      '</section>';

    const clipEl = document.getElementById('secret-letter-clip');
    const articleEl = document.getElementById('secret-heart-message');
    const settleTimer = window.setTimeout(function () {
      if (clipEl) clipEl.classList.add('is-settled');
    }, 1200);

    if (articleEl) {
      articleEl.addEventListener('animationend', function () {
        if (clipEl) clipEl.classList.add('is-settled');
      });
    }

    document.getElementById('secret-back-to-letter-btn').addEventListener('click', function () {
      navigateTo('letter');
    });
    document.getElementById('secret-tree-btn').addEventListener('click', function () {
      navigateTo('tree');
    });
    document.getElementById('secret-replay-btn').addEventListener('click', handleReplay);

    registerCleanup(function () {
      window.clearTimeout(settleTimer);
    });
  }

  /* ============================================================================
   * 16. INITIALIZATION
   * ============================================================================ */
  initBackgroundMusicProbe();
  updateMusicButtonUI();
  navigateTo(getInitialScene());
})();
