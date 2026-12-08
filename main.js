import init, { SceneEngine } from './pkg/grand_lilies.js?v=18';

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);

const SECRET_AY = 0.42;
const SECRET_AX = 0.06;
const MAX_FF = 160;
const STRIDE_U32 = 12;
const STRIDE_BYTES = 48;


function showLoader() {
  if (!document.getElementById('archivo-black-font')) {
    const link = document.createElement('link');
    link.id = 'archivo-black-font';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Archivo+Black&display=swap';
    document.head.appendChild(link);
  }

  const style = document.createElement('style');
  style.textContent = `
    #lily-loader {
      position: fixed; inset: 0; z-index: 9990;
      display: flex; align-items: center; justify-content: center;
      background: #000000;
      overflow: hidden;
      opacity: 1;
      will-change: opacity;
      transition: opacity 1.15s cubic-bezier(0.22, 1, 0.36, 1);
      user-select: none; -webkit-user-select: none;
    }
    #lily-confetti-cvs {
      position: absolute; inset: 0;
      width: 100%; height: 100%;
      pointer-events: none;
      z-index: 1;
      will-change: contents;
    }
    .lily-bday-slide {
      position: absolute;
      inset: 0;
      z-index: 2;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 28px;
      opacity: 0;
      transform: translate3d(0, 14px, 0) scale(0.97);
      will-change: opacity, transform;
      transition:
        opacity 1.05s cubic-bezier(0.22, 1, 0.36, 1),
        transform 1.15s cubic-bezier(0.22, 1, 0.36, 1);
      pointer-events: none;
    }
    .lily-bday-slide.active {
      opacity: 1;
      transform: translate3d(0, 0, 0) scale(1);
    }
    .lily-bday-slide.exit {
      opacity: 0;
      transform: translate3d(0, -12px, 0) scale(1.015);
    }
    .lily-s1-title {
      font: 900 clamp(34px, 9.2vw, 68px)/1.06 'Archivo Black', 'Arial Black', Impact, sans-serif;
      color: #ffffff;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      text-shadow: 0 0 24px rgba(255, 77, 141, 0.35);
    }
    .lily-s1-title span {
      display: inline-block;
      color: #ff6fa5;
      text-shadow: 0 0 28px rgba(255, 77, 141, 0.65);
    }
    .lily-s2-kicker {
      font: 900 clamp(10px, 2.5vw, 12px)/1 'Archivo Black', 'Arial Black', sans-serif;
      color: #ff85b3;
      letter-spacing: 0.2em;
      text-transform: uppercase;
      margin-bottom: 14px;
    }
    .lily-s2-title {
      font: 900 clamp(22px, 5.8vw, 42px)/1.25 'Archivo Black', 'Arial Black', Impact, sans-serif;
      color: rgba(255, 255, 255, 0.94);
      letter-spacing: 0.04em;
      text-transform: uppercase;
      max-width: 17ch;
    }
    .lily-s3-pill {
      display: inline-block;
      background: #ff4d8d;
      color: #000000;
      border: 2px solid #ffffff;
      border-radius: 999px;
      padding: 5px 15px;
      font: 900 clamp(10px, 2.6vw, 12px)/1 'Archivo Black', 'Arial Black', sans-serif;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      box-shadow: 4px 4px 0px #ffffff;
      margin-bottom: 18px;
    }
    .lily-s3-hero {
      font: 900 clamp(38px, 10.5vw, 82px)/0.98 'Archivo Black', 'Arial Black', Impact, sans-serif;
      color: #ffffff;
      letter-spacing: -0.01em;
      text-transform: uppercase;
      text-shadow:
        4px 4px 0px #ff4d8d,
        8px 8px 0px rgba(255, 209, 102, 0.42);
    }
    .lily-s3-name {
      display: block;
      margin-top: 6px;
      color: #ffd166;
      text-shadow:
        4px 4px 0px #ff4d8d,
        8px 8px 0px #000000;
    }
    .lily-s3-sub {
      margin-top: 20px;
      font: 900 clamp(11px, 2.8vw, 14px)/1.35 'Archivo Black', 'Arial Black', sans-serif;
      color: rgba(255, 240, 246, 0.85);
      letter-spacing: 0.14em;
      text-transform: uppercase;
    }
    .lily-s4-pill {
      display: inline-block;
      background: rgba(255, 209, 102, 0.14);
      color: #ffd166;
      border: 1.5px solid rgba(255, 209, 102, 0.55);
      border-radius: 999px;
      padding: 5px 14px;
      font: 900 clamp(10px, 2.5vw, 11.5px)/1 'Archivo Black', 'Arial Black', sans-serif;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      margin-bottom: 16px;
    }
    .lily-s4-title {
      font: 900 clamp(22px, 5.8vw, 40px)/1.2 'Archivo Black', 'Arial Black', Impact, sans-serif;
      color: #ffffff;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      max-width: 17ch;
    }
    .lily-s4-clue {
      margin-top: 16px;
      font: 900 clamp(11.5px, 3vw, 14px)/1.45 'Archivo Black', 'Arial Black', sans-serif;
      color: #ff85b3;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      max-width: 26ch;
    }
    #lily-explore-whisper {
      position: fixed;
      top: 18px;
      left: 50%;
      transform: translate3d(-50%, -8px, 0);
      z-index: 25;
      width: max-content;
      max-width: 90vw;
      padding: 8px 16px;
      border-radius: 999px;
      background: rgba(14, 12, 16, 0.86);
      border: 1px solid rgba(255, 209, 102, 0.35);
      color: rgba(255, 246, 238, 0.94);
      font: 700 10.5px/1.3 'Archivo Black', -apple-system, sans-serif;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      text-align: center;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.65);
      opacity: 0;
      will-change: opacity, transform;
      pointer-events: none;
      transition: opacity 0.85s ease, transform 0.85s ease;
    }
    #lily-explore-whisper.show {
      opacity: 1;
      transform: translate3d(-50%, 0, 0);
    }
    .bloom-dock {
      opacity: 0;
      will-change: opacity;
      transition: opacity 1.05s ease;
    }
    .bloom-dock.revealed {
      opacity: 1;
    }
  `;
  document.head.appendChild(style);

  const el = document.createElement('div');
  el.id = 'lily-loader';
  el.innerHTML = `
    <canvas id="lily-confetti-cvs"></canvas>
    <div class="lily-bday-slide" id="lily-slide-1">
      <div class="lily-s1-title">HEYY! <span>SHREYA</span></div>
    </div>
    <div class="lily-bday-slide" id="lily-slide-2">
      <div class="lily-s2-kicker">✦ FOR YOU ✦</div>
      <div class="lily-s2-title">I MADE THIS FLOWER<br>GARDEN FOR YOU...</div>
    </div>
    <div class="lily-bday-slide" id="lily-slide-3">
      <div class="lily-s3-pill">✦ CELEBRATING YOU ✦</div>
      <div class="lily-s3-hero">HAPPY<br>BIRTHDAY<span class="lily-s3-name">SHREYA!</span></div>
      <div class="lily-s3-sub">MAY YOUR YEAR BLOOM IN SILK &amp; GOLD</div>
    </div>
    <div class="lily-bday-slide" id="lily-slide-4">
      <div class="lily-s4-pill">✦ BEFORE IT BLOOMS ✦</div>
      <div class="lily-s4-title">MOVE AROUND<br>&amp; ENJOY</div>
      <div class="lily-s4-clue">ZOOM CLOSELY ON ANY DOT TO DISCOVER A SECRET ✨</div>
    </div>
  `;
  document.body.appendChild(el);

  const whisper = document.createElement('div');
  whisper.id = 'lily-explore-whisper';
  whisper.textContent = 'MOVE AROUND · ZOOM ON ANY DOT FOR A SECRET ✨';
  document.body.appendChild(whisper);

  const cvs = document.getElementById('lily-confetti-cvs');
  const ctx = cvs.getContext('2d', { alpha: true });
  let cw = 0, ch = 0, cdpr = 1;

  function resizeConfetti() {
    if (!cvs) return;
    cdpr = Math.min(1.5, window.devicePixelRatio || 1);
    cw = window.innerWidth;
    ch = window.innerHeight;
    cvs.width = Math.round(cw * cdpr);
    cvs.height = Math.round(ch * cdpr);
    ctx.setTransform(cdpr, 0, 0, cdpr, 0, 0);
  }
  resizeConfetti();
  window.addEventListener('resize', resizeConfetti, { passive: true });

  const CONFETTI_COLORS = ['#ff4d8d', '#ffd166', '#ffffff', '#ff85b3', '#39d353', '#c084fc', '#fde68a'];
  const POOL_SIZE = 160;
  const pool = new Array(POOL_SIZE);
  for (let i = 0; i < POOL_SIZE; i++) {
    pool[i] = {
      active: false,
      x: 0, y: 0, vx: 0, vy: 0,
      w: 8, h: 5,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      rot: 0, vRot: 0,
      flip: 0, vFlip: 0,
      drag: 0.98, grav: 220,
      swayPhase: 0,
      isPetal: (i % 3) === 0,
    };
  }

  let activeCount = 0;
  let confettiWarmed = false;
  let confettiActive = false;
  let needsClear = false;

  function warmUpConfettiEngine() {
    if (confettiWarmed || !ctx) return;
    confettiWarmed = true;
    ctx.globalAlpha = 0.01;
    ctx.fillStyle = '#ff4d8d';
    ctx.fillRect(-20, -20, 8, 5);
    ctx.beginPath();
    ctx.ellipse(-20, -20, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1.0;
    ctx.clearRect(0, 0, cw, ch);
  }

  function spawnBurst(originX, originY, count, spreadRad, speedMin, speedMax, centerAngle) {
    let spawned = 0;
    for (let i = 0; i < POOL_SIZE && spawned < count; i++) {
      const p = pool[i];
      if (p.active) continue;
      const ang = centerAngle + (Math.random() - 0.5) * spreadRad;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      p.active = true;
      p.x = originX;
      p.y = originY;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd;
      p.w = 6 + Math.random() * 6.5;
      p.h = 4 + Math.random() * 4.5;
      p.color = CONFETTI_COLORS[(Math.random() * CONFETTI_COLORS.length) | 0];
      p.rot = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 10;
      p.flip = Math.random() * Math.PI * 2;
      p.vFlip = 5 + Math.random() * 7;
      p.drag = 0.982 - Math.random() * 0.01;
      p.grav = 185 + Math.random() * 120;
      p.swayPhase = Math.random() * Math.PI * 2;
      p.isPetal = Math.random() < 0.35;
      spawned++;
      activeCount++;
    }
  }

  function launchCelebrationConfetti() {
    confettiActive = true;
    spawnBurst(cw * 0.12, ch * 0.72, 46, 0.95, 350, 740, -Math.PI * 0.36);
    spawnBurst(cw * 0.88, ch * 0.72, 46, 0.95, 350, 740, -Math.PI * 0.64);
    spawnBurst(cw * 0.50, ch * 0.14, 42, Math.PI * 0.9, 120, 360, Math.PI * 0.5);
  }

  el.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (confettiActive) {
      spawnBurst(e.clientX, e.clientY, 28, Math.PI * 2, 140, 460, 0);
    }
  });

  let lastCts = performance.now();
  let running = true;
  function tickConfetti(now) {
    if (!running || !document.getElementById('lily-loader')) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastCts) * 0.001));
    lastCts = now;

    if (activeCount > 0 || needsClear) {
      ctx.setTransform(cdpr, 0, 0, cdpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      needsClear = activeCount > 0;

      const damp = Math.pow(0.98, dt * 60);
      for (let i = 0; i < POOL_SIZE; i++) {
        const p = pool[i];
        if (!p.active) continue;

        p.vx *= damp;
        p.vy = p.vy * damp + p.grav * dt;
        p.swayPhase += dt * 4.5;
        p.x += (p.vx + Math.sin(p.swayPhase) * 26) * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;
        p.flip += p.vFlip * dt;

        if (p.y > ch + 28) {
          p.active = false;
          activeCount--;
          continue;
        }

        const c = Math.cos(p.rot) * cdpr;
        const s = Math.sin(p.rot) * cdpr;
        const sy = Math.max(0.18, Math.abs(Math.cos(p.flip)));
        ctx.setTransform(c, s, -s * sy, c * sy, p.x * cdpr, p.y * cdpr);
        ctx.fillStyle = p.color;

        if (p.isPetal) {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.w * 0.65, p.h * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
        }
      }
    }
    requestAnimationFrame(tickConfetti);
  }
  requestAnimationFrame(tickConfetti);

  const s1 = document.getElementById('lily-slide-1');
  const s2 = document.getElementById('lily-slide-2');
  const s3 = document.getElementById('lily-slide-3');
  const s4 = document.getElementById('lily-slide-4');

  let wasmReady = false;
  let timelineReady = false;
  let revealed = false;

  function tryRevealLilies() {
    if (revealed || !wasmReady || !timelineReady) return;
    revealed = true;
    if (typeof window.__LILY_ON_INTRO_REVEAL === 'function') {
      window.__LILY_ON_INTRO_REVEAL();
    }
    const dockEl = document.getElementById('dock');
    if (dockEl) dockEl.classList.add('revealed');
    el.style.opacity = '0';
    const instantBlack = document.getElementById('lily-instant-black');
    if (instantBlack) {
      instantBlack.style.opacity = '0';
      setTimeout(() => instantBlack.remove(), 1200);
    }

    setTimeout(() => {
      if (whisper) whisper.classList.add('show');
    }, 1600);
    setTimeout(() => {
      if (whisper) {
        whisper.classList.remove('show');
        setTimeout(() => whisper.remove(), 950);
      }
    }, 16000);

    setTimeout(() => {
      running = false;
      window.removeEventListener('resize', resizeConfetti);
      el.remove();
    }, 1200);
  }

  setTimeout(() => { if (s1) s1.classList.add('active'); }, 200);
  setTimeout(warmUpConfettiEngine, 550);
  setTimeout(() => { if (s1) { s1.classList.remove('active'); s1.classList.add('exit'); } }, 3600);

  setTimeout(() => { if (s2) s2.classList.add('active'); }, 4600);
  setTimeout(() => { if (s2) { s2.classList.remove('active'); s2.classList.add('exit'); } }, 8600);

  setTimeout(() => {
    if (s3) s3.classList.add('active');
    launchCelebrationConfetti();
  }, 9600);

  setTimeout(() => {
    if (!revealed) {
      spawnBurst(cw * 0.28, ch * 0.24, 24, Math.PI, 90, 300, Math.PI * 0.5);
      spawnBurst(cw * 0.72, ch * 0.24, 24, Math.PI, 90, 300, Math.PI * 0.5);
    }
  }, 11600);

  setTimeout(() => {
    if (!revealed) {
      spawnBurst(cw * 0.50, ch * 0.20, 28, Math.PI, 100, 320, Math.PI * 0.5);
    }
  }, 13400);

  setTimeout(() => { if (s3) { s3.classList.remove('active'); s3.classList.add('exit'); } }, 15200);

  setTimeout(() => { if (s4) s4.classList.add('active'); }, 16200);

  setTimeout(() => {
    timelineReady = true;
    tryRevealLilies();
  }, 21200);

  return {
    done() {
      wasmReady = true;
      tryRevealLilies();
    },
  };
}

async function boot() {
  const loader = showLoader();
  await new Promise(r => requestAnimationFrame(r));

  const wasm = await init({ module_or_path: './pkg/grand_lilies_bg.wasm?v=18' });
  const t0 = performance.now();
  const engine = new SceneEngine();
  window.__BUILD_MS = performance.now() - t0;

  const cv = document.getElementById('gl');
  const gl = cv.getContext('webgl2', {
    antialias: false,
    alpha: false,
    depth: true,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance',
  });
  gl.disable(gl.DITHER);

  function createEngravingTexture() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';

    const label = 'Shreya';
    ctx.font = 'italic 700 58px Georgia, "Times New Roman", serif';
    const measured = ctx.measureText(label).width || 180;
    const targetW = 192;
    const scaleX = Math.min(1.06, targetW / measured);

    ctx.translate(size * 0.5, size * 0.47);
    ctx.scale(scaleX, 1.0);
    ctx.fillText(label, 0, 0);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-54, 34);
    ctx.quadraticCurveTo(0, 44, 54, 34);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.beginPath();
    ctx.moveTo(0, 45);
    ctx.lineTo(4.5, 50);
    ctx.lineTo(0, 55);
    ctx.lineTo(-4.5, 50);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
    return tex;
  }

  const VS_SHARED = `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec4 aColMode;
layout(location = 2) in vec4 aBudSz;
layout(location = 3) in vec4 aVecSeed;
layout(location = 4) in vec4 aCenterGrp;
layout(location = 5) in vec4 aAxisPt;
layout(location = 6) in vec2 aMetaUL;

uniform mat3 uR;
uniform float uT, uBaseF, uZoom, uAsp, uPs, uPointMul, uSoft, uAlpha, uBias, uHair, uTouchAmt, uBloom, uConstAlign, uEngraveScale, uMaliSim;
uniform vec2 uPan, uTouchNDC, uTouchVel, uTilt;

out vec4 vC0;
out vec4 vGlowCol;
out vec4 vFx; // x: isPoint, y: baseGlow, z: uSoft, w: engraveFade

const vec3 ROOT = vec3(0.0, -2.65, 0.0);
const vec3 TIE = vec3(0.0, -1.68, 0.0);

vec3 fastSin3(vec3 x) {
  vec3 t = fract(x * 0.15915494 + 0.5) * 2.0 - 1.0;
  vec3 y = 4.0 * t * (1.0 - abs(t));
  return y * (0.775 + 0.225 * abs(y));
}

vec3 fastFlow(vec3 p, float t){
  vec3 a = fastSin3(vec3(p.y*1.9 + t*0.55, p.x*2.2 + t*0.47 + 1.7, p.x*2.9 + p.y*1.1 + t*0.43));
  vec3 b = fastSin3(vec3(p.z*3.1 + p.x*1.3 + t*0.37, p.z*2.7 - t*0.41 + p.y*0.9, p.y*2.5 - t*0.52));
  return a + 0.6 * b;
}

vec3 branchShiftFallback(vec3 center, float sOff) {
  return vec3(center.x, (center.y + 2.65) * 0.22, center.z) * sOff;
}

vec3 morphFlowerFallback(vec3 pos, vec3 center, vec3 ax, float u, float L, float partType, float localOpen, float localGrand, float budScale) {
  vec3 rel = pos - center;
  float h = dot(rel, ax);
  vec3 radVec = rel - ax * h;
  float r = length(radVec);
  vec3 radDir = (r > 0.0001) ? (radVec / r) : vec3(1.0, 0.0, 0.0);
  vec3 tangDir = cross(ax, radDir);

  if (partType < 1.5) {
    float uc = clamp(u, 0.0, 1.0);
    float hBud = uc * L * 0.88;
    float rBud = L * budScale * pow(max(0.0, sin(3.14159265 * pow(uc, 0.72))), 0.80);
    float wrapAng = uc * 0.68;
    vec3 wDir = radDir * cos(wrapAng) + tangDir * sin(wrapAng);
    vec3 pBud = center + ax * hBud + wDir * rBud;

    float petalOpen = smoothstep(uc * 0.28, 0.65 + uc * 0.35, localOpen);
    vec3 p = mix(pBud, pos, petalOpen);

    if (localGrand > 0.001) {
      p += radDir * (0.14 * L * localGrand * uc);
      p -= ax * (0.06 * L * localGrand * uc * uc);
    }
    return p;
  } else {
    float uc = clamp(u, 0.0, 1.0);
    vec3 pBud = center + ax * (h * 0.72) + radVec * 0.12;
    float stOpen = smoothstep(0.14, 0.96, localOpen);
    vec3 p = mix(pBud, pos, stOpen);
    if (localGrand > 0.001) {
      p += (radVec * 0.15 + ax * (0.08 * L * uc)) * localGrand;
    }
    return p;
  }
}

vec3 morphRibbon(vec3 pos, vec3 aVec, float partType, float u, float openT, float grandT) {
  float scale = 0.74 + 0.26 * openT + 0.22 * grandT;
  vec3 tieWorld = ROOT + vec3(0.0, (TIE.y - ROOT.y) * (0.78 + 0.22 * scale), 0.0);
  float waistScale = 0.82 + 0.18 * openT + 0.14 * grandT;

  float side = aVec.x;
  float param = aVec.y;
  float v = aVec.z;

  float edgeSpan = max(2.8, 3.6 / max(0.45, uAsp));

  if (partType < 5.05) {
    vec3 tied = tieWorld + vec3((pos.x - TIE.x) * waistScale, pos.y - TIE.y, (pos.z - TIE.z) * waistScale);
    vec3 edgePos = vec3(
      side * (0.30 + param * edgeSpan),
      tieWorld.y + v * 0.065 + sin(param * 4.5 + uT * 1.4) * 0.05,
      0.22 + 0.10 * cos(param * 3.5)
    );
    float wrapIn = smoothstep(param * 0.36, 0.30 + param * 0.36, uBloom);
    return mix(edgePos, tied, wrapIn);
  } else if (partType < 5.15) {
    float knotT = smoothstep(0.24, 0.48, uBloom);
    vec3 rel = pos - vec3(0.0, TIE.y, 0.176);
    vec3 kAnchor = tieWorld + vec3(0.0, 0.0, 0.176 * waistScale);
    return kAnchor + rel * (0.08 + 0.92 * knotT + 0.10 * grandT);
  } else if (partType < 5.25) {
    float bowT = smoothstep(0.30, 0.68, uBloom);
    float grandBoost = 1.0 + 0.14 * grandT;
    vec3 rel = pos - vec3(0.0, TIE.y, 0.176);
    vec3 kAnchor = tieWorld + vec3(0.0, 0.0, 0.176 * waistScale);
    vec3 p = kAnchor + rel * (0.04 + 0.96 * bowT * grandBoost);
    p.y += sin(uT * 1.8 + side * 1.5 + param * 3.0) * 0.018 * param * bowT;
    p.z += cos(uT * 1.5 + param * 2.5) * 0.014 * param * bowT;
    return p;
  } else if (partType < 5.35) {
    vec3 rel = pos - vec3(0.0, TIE.y, 0.176);
    vec3 kAnchor = tieWorld + vec3(0.0, 0.0, 0.176 * waistScale);
    vec3 tiedTail = kAnchor + vec3(rel.x * (0.92 + 0.14 * grandT), rel.y, rel.z);
    tiedTail.x += sin(uT * 1.6 + u * 4.5 + side) * 0.022 * u;
    tiedTail.z += cos(uT * 1.4 + u * 3.8) * 0.020 * u;

    vec3 edgeTail = vec3(
      side * (0.36 + u * edgeSpan),
      tieWorld.y - 0.04 - u * 0.28 + sin(u * 5.0 + uT * 1.5) * 0.06,
      0.24 + 0.08 * sin(u * 4.0)
    );
    float tailIn = smoothstep(0.08 + u * 0.28, 0.44 + u * 0.24, uBloom);
    return mix(edgeTail, tiedTail, tailIn);
  } else {
    float sealT = smoothstep(0.28, 0.52, uBloom);
    vec3 pivot = tieWorld + vec3(0.0, -0.015, 0.214 * waistScale);
    vec3 rel = pos - vec3(0.0, TIE.y - 0.015, 0.214);
    float sway = sin(uT * 2.0) * 0.075 + cos(uT * 1.3) * 0.03;
    float cs = cos(sway), sn = sin(sway);
    vec3 swung = vec3(rel.x * cs - rel.y * sn, rel.x * sn + rel.y * cs, rel.z + sin(uT * 1.7) * 0.012 * param);
    return pivot + swung * (0.05 + 0.95 * sealT);
  }
}

vec3 evalButterflyCenter(float t, vec3 home, vec3 orb, float bSeed, float openT, float grandT) {
  float p0 = bSeed * 6.2831853;
  float p1 = bSeed * 17.13 + 1.2;
  float p2 = bSeed * 29.71 + 2.4;
  float w = orb.z;
  float spread = 0.78 + 0.22 * openT + 0.18 * grandT;
  float dx = orb.x * spread * (sin(t * w + p0) + 0.28 * sin(t * w * 2.0 + p1));
  float dy = orb.y * spread * (sin(t * w * 1.6 + p1) + 0.32 * cos(t * w * 0.7 + p2));
  float dz = orb.x * spread * (cos(t * w + p0) + 0.28 * cos(t * w * 2.0 + p2));
  return home * (0.82 + 0.18 * openT + 0.14 * grandT) + vec3(dx, dy, dz);
}

void main(){
  vec3 aCol = aColMode.rgb;
  float mode = aColMode.a * 255.0 - 2.0;
  vec3 aBudCol = aBudSz.rgb;
  float sz = aBudSz.a * 2.5;
  vec3 aVec = aVecSeed.xyz;
  float s = aVecSeed.w;
  vec3 aCenter = aCenterGrp.xyz;
  float group = aCenterGrp.w;
  vec3 aAxis = aAxisPt.xyz;
  float partType = aAxisPt.w;
  float u = aMetaUL.x;
  float L = aMetaUL.y;

  float tip = (mode > 0.5 && mode < 1.5) ? 1.0 : 0.0;
  float openT = clamp(uBloom / 0.62, 0.0, 1.0);
  float grandT = smoothstep(0.62, 1.0, uBloom);
  float localOpen = (group > 0.5) ? smoothstep(0.62, 0.98, uBloom) : openT;
  float localGrand = (group > 0.5) ? smoothstep(0.82, 1.0, uBloom) * 0.6 : grandT;

  float a = uAlpha * (1.0 - 0.45 * tip);
  if (mode > -1.5 && mode < -0.5) a *= (0.35 + 0.65 * openT + 0.20 * grandT);
  if (mode > 1.5 && mode < 2.5) a *= (0.55 + 0.45 * sin(uT * 3.2 + s * 50.0)) * localOpen;
  if (partType > 3.5 && partType < 4.5) a *= (0.30 + 0.70 * openT);
  if (partType > 5.05 && partType < 5.15) a *= smoothstep(0.20, 0.34, uBloom);
  if (partType > 5.15 && partType < 5.25) a *= smoothstep(0.26, 0.40, uBloom);
  if (partType > 5.35 && partType < 5.5) a *= smoothstep(0.26, 0.44, uBloom);
  if (partType > 5.6 && partType < 6.5) {
    if (mode < -0.5) {
      a = (0.14 + 0.56 * uConstAlign) * (0.35 + 0.65 * openT);
    } else {
      a *= (0.55 + 0.45 * openT) * (0.85 + 0.15 * uConstAlign);
    }
  }
  if (partType > 6.5 && partType < 7.5) {
    a = u;
  }
  if (partType > 7.5) {
    float bVis = 0.42 + 0.58 * smoothstep(0.10, 0.62, openT);
    if (group > 0.5) bVis *= smoothstep(0.58, 0.92, uBloom);
    a = uAlpha * bVis * (0.86 + 0.14 * sin(uT * 3.5 + s * 31.0));
  }
  if (a < 0.004) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    vC0 = vec4(0.0);
    vGlowCol = vec4(0.0);
    vFx = vec4(0.0);
    return;
  }

  float isPoint = (mode > -0.2 && mode < 0.2 || mode > 1.5 || mode < -1.5) ? 1.0 : 0.0;
  float sOff = (group < 0.5) ? (-0.26 + 0.26 * openT + 0.22 * grandT) : (-0.32 + 0.16 * openT + 0.26 * grandT);

  vec3 p = aPos;
  float dewFade = 1.0;

  if (partType < -0.5) {
    p *= (0.84 + 0.16 * openT + 0.20 * grandT);
  } else if (partType < 0.25) {
    p += aAxis * sOff;
  } else if (partType < 0.75) {
    float leafDelta = -0.24 + 0.24 * openT + 0.18 * grandT;
    p += aCenter * leafDelta + aAxis * sOff;
  } else if (partType < 2.5) {
    bool isPrecalcFlower = abs(partType - 1.2) > 0.05 && abs(partType - 0.9) > 0.05;
    if (isPrecalcFlower) {
      float openFrac = (partType < 1.5)
        ? smoothstep(clamp(u, 0.0, 1.0) * 0.28, 0.65 + clamp(u, 0.0, 1.0) * 0.35, localOpen)
        : smoothstep(0.14, 0.96, localOpen);
      p = mix(aCenter, p, openFrac) + aVec * sOff;
      if (localGrand > 0.001) {
        p += aAxis * localGrand;
      }
    } else {
      float rawPt = abs(partType - 0.9) < 0.05 ? 1.0 : partType;
      vec3 dC = branchShiftFallback(aCenter, sOff);
      p = morphFlowerFallback(p, aCenter, aAxis, u, L, rawPt, localOpen, localGrand, 0.145) + dC;
      if (partType > 1.1 && partType < 1.35) {
        float canSlide = aVec.z;
        if (canSlide > 0.5 && localGrand > 0.05) {
          float cycle = fract(uT * 0.18 + s * 7.3) * localGrand;
          p += vec3(aVec.x * 0.14, aVec.y * 0.14 - 0.08 * cycle, 0.0) * cycle;
          dewFade = 1.0 - smoothstep(0.68, 0.98, cycle);
        }
        a *= smoothstep(0.35, 0.85, localOpen) * dewFade;
      }
    }
  } else if (partType < 4.5) {
    float ps = aVec.x;
    float spinRate = aVec.y;
    float fallRate = aVec.z;
    vec3 rel = p - aCenter;
    float ang = uT * spinRate + ps * 24.0;
    float tilt = sin(uT * 0.72 + ps * 17.0) * 0.46;
    float ca = cos(ang), sa = sin(ang);
    float ct = cos(tilt), st = sin(tilt);
    vec3 r1 = vec3(rel.x, rel.y * ct - rel.z * st, rel.y * st + rel.z * ct);
    vec3 rotRel = vec3(r1.x * ca - r1.z * sa, r1.y, r1.x * sa + r1.z * ca);
    float fall = mod(uT * fallRate + ps * 6.0, 5.2) - 2.6;
    vec3 breeze = vec3(
      sin(uT * 0.50 + ps * 31.0) * 0.34,
      -fall,
      cos(uT * 0.44 + ps * 19.0) * 0.34
    );
    p = aCenter + rotRel + breeze;
  } else if (partType < 5.6) {
    p = morphRibbon(p, aVec, partType, u, openT, grandT);
  } else if (partType < 7.5) {
    p = aPos;
  } else {
    float bSeed = aVec.x;
    float wingRole = aVec.y;
    float S = u;
    float trailLag = (wingRole > 1.75) ? aPos.z : 0.0;
    float tEval = uT - trailLag;

    vec3 cNow = evalButterflyCenter(tEval, aCenter, aAxis, bSeed, openT, grandT);
    if (wingRole > 1.75) {
      vec3 drift = vec3(
        sin(uT * 2.4 + s * 31.0) * 0.015,
        trailLag * 0.055 + cos(uT * 2.1 + s * 19.0) * 0.012,
        cos(uT * 2.2 + s * 23.0) * 0.015
      );
      p = cNow + vec3(aPos.x, aPos.y, 0.0) + drift;
    } else {
      vec3 c0 = evalButterflyCenter(tEval - 0.04, aCenter, aAxis, bSeed, openT, grandT);
      vec3 c1 = evalButterflyCenter(tEval + 0.04, aCenter, aAxis, bSeed, openT, grandT);
      vec3 vel = c1 - c0;
      float vLen = length(vel);
      vec3 fwd = (vLen > 0.0001) ? (vel / vLen) : vec3(cos(bSeed * 6.283), 0.2, sin(bSeed * 6.283));
      fwd = normalize(fwd + vec3(0.0, 0.30, 0.0));
      vec3 upRef = normalize(vec3(
        0.22 * sin(tEval * 1.1 + bSeed * 13.0),
        1.0,
        0.22 * cos(tEval * 0.9 + bSeed * 19.0)
      ));
      vec3 right = normalize(cross(fwd, upRef));
      vec3 up = cross(right, fwd);

      vec3 lp = aPos;
      if (wingRole > 0.5) {
        float side = (lp.x >= 0.0) ? 1.0 : -1.0;
        float hinge = 0.042 * S;
        float span = max(0.0, abs(lp.x) - hinge);
        float lag = (wingRole > 1.25) ? -0.38 : 0.0;
        float freq = 8.8 + 3.4 * fract(bSeed * 7.31);
        float phase = uT * freq + bSeed * 31.4159 + lag;
        float glide = 0.68 + 0.32 * sin(uT * 0.72 + bSeed * 19.7);
        float wave = sin(phase) + 0.20 * sin(2.0 * phase - 0.55);
        float flex = 1.0 + 0.18 * (span / max(0.001, S));
        float theta = (0.16 + 0.78 * wave * glide) * flex;
        float ct = cos(theta), st = sin(theta);
        float wx = hinge + span * ct - lp.z * st;
        float wz = span * st + lp.z * ct;
        lp.x = side * wx;
        lp.z = wz;
      }
      p = cNow + right * lp.x + fwd * lp.y + up * lp.z;
    }
  }

  if (mode > 1.5 && mode < 2.5) {
    p += 0.065 * vec3(sin(uT*1.6 + s*41.0), cos(uT*1.3 + s*29.0) + 0.5*sin(uT*0.9 + s*17.0), cos(uT*1.5 + s*37.0));
  } else if (mode < -1.5) {
    p += 0.015 * fastFlow(p * 1.4, uT * 0.8);
  } else if (partType < 2.5) {
    float motionAmp = 0.65 + 0.35 * openT + 0.20 * grandT;
    p += 0.044 * motionAmp * fastFlow(p, uT);
    if (uZoom > 2.2) {
      p += 0.012 * motionAmp * fastFlow(p*3.7 + 4.0, uT*1.9);
      p += 0.0035 * fastSin3(vec3(uT*2.3 + s*90.0, uT*2.9 + s*70.0 + 1.5707963, uT*1.7 + s*50.0));
    }
  }
  if (uMaliSim > 0.5) {
    int vIters = (uMaliSim > 1.5) ? 34 : 18;
    vec3 vAcc = p;
    for (int k = 0; k < 36; k++) {
      if (k >= vIters) break;
      vAcc = sin(vAcc * 2.13 + vec3(float(k) * 0.19, uT * 0.07, s)) * 0.5 + vAcc * 0.5;
    }
    p += (vAcc - p) * 0.000001;
  } else if (partType < 4.5) {
    p += 0.010 * fastFlow(p * 1.5, uT * 0.85);
  } else if (partType < 5.6) {
    p += 0.011 * fastFlow(p * 1.2, uT * 0.75);
  }

  if (tip > 0.5) {
    float hairVis = (partType > 0.75 && partType < 2.5) ? (0.24 + 0.76 * localOpen + 0.18 * localGrand) : (0.55 + 0.45 * openT);
    vec3 hv = aVec * uHair * hairVis * (0.7 + 0.5*sin(uT*1.4 + s*40.0));
    hv += length(aVec) * hairVis * 0.38 * fastSin3(vec3(uT*2.1 + s*61.0, uT*1.7 + s*47.0 + 1.5707963, uT*1.3 + s*29.0));
    p += hv;
  }

  vec3 q = uR * p;
  if (mode > -1.5 && mode < -0.5) q.z -= 0.30;

  float depthPlane = clamp((q.z + 2.4) / 4.2, -0.65, 1.15);
  q.x += uTilt.x * (0.30 * depthPlane - 0.08);
  q.y += uTilt.y * (0.24 * depthPlane - 0.06);

  float f = uBaseF * uZoom;
  float w = 9.2 - q.z;

  float baseGlow = 0.075 + 0.035 * grandT;
  if (partType > 1.1 && partType < 1.35) {
    baseGlow = 0.36 + 0.22 * sin(uT * 3.8 + s * 31.0);
  } else if (partType > 0.75 && partType < 1.5) {
    baseGlow += 0.08 * smoothstep(0.65, 1.0, u) * (0.35 + 0.65 * localOpen);
  } else if (partType > 1.75 && partType < 2.5) {
    baseGlow += 0.15 * (0.4 + 0.6 * localOpen);
  } else if (partType > 3.5 && partType < 4.5) {
    baseGlow += 0.11 * (0.45 + 0.55 * openT);
  } else if (partType > 4.5 && partType < 5.6) {
    baseGlow += 0.13 * (0.4 + 0.6 * openT);
  } else if (partType > 5.6 && partType < 6.5) {
    baseGlow = 0.22 + 0.35 * uConstAlign + 0.08 * sin(uT * 2.4 + s * 23.0);
  } else if (partType > 6.5 && partType < 7.5) {
    baseGlow = 0.45 + 0.20 * sin(uT * 5.0 + s * 40.0);
  } else if (partType > 7.5) {
    baseGlow = aVec.z + 0.13 * sin(uT * 4.4 + s * 37.0);
  }
  baseGlow *= (0.90 + 0.10 * fastSin3(vec3(uT * 1.5 + s * 14.0, 0.0, 0.0)).x);

  if (uTouchAmt > 0.001) {
    vec2 ndc = vec2((q.x + uPan.x) * f / uAsp, (q.y + 0.22 + uPan.y) * f) / w;
    if (partType < 5.6) {
      vec2 diff = (ndc - uTouchNDC) * vec2(uAsp, 1.0);
      float d2 = dot(diff, diff);
      float brush = uTouchAmt * exp(-d2 * 13.0);
      float damp = 1.0 / max(1.0, uZoom * 0.45);
      vec2 flutter = vec2(sin(uT * 2.8 + p.y * 3.5), cos(uT * 2.4 + p.x * 3.5)) * 0.016;
      q.xy += (uTouchVel * 0.24 + flutter) * brush * damp * (1.0 + 1.35 * tip);
      q.z -= brush * 0.045 * damp;
      w = 9.2 - q.z;
      baseGlow += brush * 0.28;
    } else if (partType > 7.5) {
      vec2 diff = (ndc - uTouchNDC) * vec2(uAsp, 1.0);
      float brush = uTouchAmt * exp(-dot(diff, diff) * 14.0);
      baseGlow += brush * 0.36;
    }
  }

  gl_Position = vec4((q.x + uPan.x) * f / uAsp, (q.y + 0.22 + uPan.y) * f, (-q.z * 0.13 - uBias) * w, w);
  if (partType < 1.1 && sz > 1.05 && uZoom > 2.4) {
    sz = mix(sz, 1.0, smoothstep(2.4, 5.5, uZoom));
  }
  float ptSz = clamp(uPs * uPointMul * uZoom * sz * 8.0 / w, 1.0, 165.0);
  gl_PointSize = ptSz;

  vec3 col = aCol;
  if (partType > 0.75 && partType < 1.1 && (mode < 0.5 || mode > 1.5)) {
    col = mix(col, aBudCol, (1.0 - localOpen) * 0.86);
  }
  col *= (1.03 + 0.05 * grandT);

  float engraveFade = smoothstep(14.0 * uEngraveScale, 32.0 * uEngraveScale, ptSz);
  vec3 glowTint = mix(col, vec3(1.0, 0.82, 0.74), 0.28);
  float effGlow = baseGlow * (1.0 - 0.55 * engraveFade);
  vC0 = vec4(col, a);
  vGlowCol = vec4(glowTint * effGlow, 0.0);
  vFx = vec4(isPoint, effGlow, uSoft, engraveFade);
}`;

  const VS_BOTANICAL = `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec4 aColMode;
layout(location = 2) in vec4 aBudSz;
layout(location = 3) in vec4 aVecSeed;
layout(location = 4) in vec4 aCenterGrp;
layout(location = 5) in vec4 aAxisPt;
layout(location = 6) in vec2 aMetaUL;

uniform mat3 uR;
uniform float uT, uBaseF, uZoom, uAsp, uPs, uPointMul, uAlpha, uBias, uTouchAmt, uBloom, uEngraveScale, uMaliSim;
uniform vec2 uPan, uTouchNDC, uTouchVel, uTilt;

out vec4 vC0;
out vec4 vGlowCol;
out vec4 vFx;

vec3 fastSin3(vec3 x) {
  vec3 t = fract(x * 0.15915494 + 0.5) * 2.0 - 1.0;
  vec3 y = 4.0 * t * (1.0 - abs(t));
  return y * (0.775 + 0.225 * abs(y));
}

vec3 fastFlow(vec3 p, float t){
  vec3 a = fastSin3(vec3(p.y*1.9 + t*0.55, p.x*2.2 + t*0.47 + 1.7, p.x*2.9 + p.y*1.1 + t*0.43));
  vec3 b = fastSin3(vec3(p.z*3.1 + p.x*1.3 + t*0.37, p.z*2.7 - t*0.41 + p.y*0.9, p.y*2.5 - t*0.52));
  return a + 0.6 * b;
}

void main(){
  vec3 col = aColMode.rgb;
  vec3 aBudCol = aBudSz.rgb;
  float sz = aBudSz.a * 2.5;
  vec3 aVec = aVecSeed.xyz;
  float s = aVecSeed.w;
  vec3 aCenter = aCenterGrp.xyz;
  float group = aCenterGrp.w;
  vec3 aAxis = aAxisPt.xyz;
  float partType = aAxisPt.w;
  float u = aMetaUL.x;

  float openT = clamp(uBloom / 0.62, 0.0, 1.0);
  float grandT = smoothstep(0.62, 1.0, uBloom);
  float localOpen = (group > 0.5) ? smoothstep(0.62, 0.98, uBloom) : openT;
  float localGrand = (group > 0.5) ? smoothstep(0.82, 1.0, uBloom) * 0.6 : grandT;
  float sOff = (group < 0.5) ? (-0.26 + 0.26 * openT + 0.22 * grandT) : (-0.32 + 0.16 * openT + 0.26 * grandT);

  vec3 p = aPos;
  if (partType < 0.25) {
    p += aAxis * sOff;
  } else if (partType < 0.75) {
    float leafDelta = -0.24 + 0.24 * openT + 0.18 * grandT;
    p += aCenter * leafDelta + aAxis * sOff;
  } else {
    float uc = clamp(u, 0.0, 1.0);
    float openFrac = smoothstep(uc * 0.28, 0.65 + uc * 0.35, localOpen);
    p = mix(aCenter, p, openFrac) + aVec * sOff + aAxis * localGrand;
    col = mix(col, aBudCol, (1.0 - localOpen) * 0.86);
  }

  float motionAmp = 0.65 + 0.35 * openT + 0.20 * grandT;
  p += 0.044 * motionAmp * fastFlow(p, uT);
  if (uZoom > 2.2) {
    p += 0.012 * motionAmp * fastFlow(p * 3.7 + 4.0, uT * 1.9);
    p += 0.0035 * fastSin3(vec3(uT * 2.3 + s * 90.0, uT * 2.9 + s * 70.0 + 1.5707963, uT * 1.7 + s * 50.0));
  }

  // Emulate 2-core Mali-G68 MP2 vertex throughput (~3.5x slower than Adreno 810) when F14 Sim is ON
  if (uMaliSim > 0.5) {
    int vIters = (uMaliSim > 1.5) ? 34 : 18;
    vec3 vAcc = p;
    for (int k = 0; k < 36; k++) {
      if (k >= vIters) break;
      vAcc = sin(vAcc * 2.13 + vec3(float(k) * 0.19, uT * 0.07, s)) * 0.5 + vAcc * 0.5;
    }
    p += (vAcc - p) * 0.000001;
  }

  vec3 q = uR * p;
  float depthPlane = clamp((q.z + 2.4) / 4.2, -0.65, 1.15);
  q.x += uTilt.x * (0.30 * depthPlane - 0.08);
  q.y += uTilt.y * (0.24 * depthPlane - 0.06);

  float f = uBaseF * uZoom;
  float w = 9.2 - q.z;

  float baseGlow = 0.075 + 0.035 * grandT;
  if (partType > 0.75) {
    baseGlow += 0.08 * smoothstep(0.65, 1.0, u) * (0.35 + 0.65 * localOpen);
  }
  baseGlow *= (0.90 + 0.10 * fastSin3(vec3(uT * 1.5 + s * 14.0, 0.0, 0.0)).x);

  if (uTouchAmt > 0.001) {
    vec2 ndc = vec2((q.x + uPan.x) * f / uAsp, (q.y + 0.22 + uPan.y) * f) / w;
    vec2 diff = (ndc - uTouchNDC) * vec2(uAsp, 1.0);
    float d2 = dot(diff, diff);
    float brush = uTouchAmt * exp(-d2 * 13.0);
    float damp = 1.0 / max(1.0, uZoom * 0.45);
    vec2 flutter = vec2(sin(uT * 2.8 + p.y * 3.5), cos(uT * 2.4 + p.x * 3.5)) * 0.016;
    q.xy += (uTouchVel * 0.24 + flutter) * brush * damp;
    q.z -= brush * 0.045 * damp;
    w = 9.2 - q.z;
    baseGlow += brush * 0.28;
  }

  gl_Position = vec4((q.x + uPan.x) * f / uAsp, (q.y + 0.22 + uPan.y) * f, (-q.z * 0.13 - uBias) * w, w);
  if (partType < 1.1 && sz > 1.05 && uZoom > 2.4) {
    sz = mix(sz, 1.0, smoothstep(2.4, 5.5, uZoom));
  }
  float ptSz = clamp(uPs * uPointMul * uZoom * sz * 8.0 / w, 1.0, 165.0);
  gl_PointSize = ptSz;

  col *= (1.03 + 0.05 * grandT);
  float engraveFade = smoothstep(14.0 * uEngraveScale, 32.0 * uEngraveScale, ptSz);
  vec3 glowTint = mix(col, vec3(1.0, 0.82, 0.74), 0.28);
  float effGlow = baseGlow * (1.0 - 0.55 * engraveFade);
  vC0 = vec4(col, uAlpha);
  vGlowCol = vec4(glowTint * effGlow, 0.0);
  vFx = vec4(1.0, effGlow, 0.0, engraveFade);
}`;

  const FS_PT_FAST = `#version 300 es
precision mediump float;
in vec4 vC0;
in vec4 vGlowCol;
in vec4 vFx;
out vec4 fragColor;
void main(){
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(c, c);
  if (r2 > 1.0) discard;
  float shade = 1.08 - 0.32 * r2;
  float halo = 1.0 / (1.0 + r2 * (2.5 + 3.125 * r2));
  fragColor = vec4(vC0.rgb * shade + vGlowCol.rgb * halo, vC0.a);
}`;

  const FS_PT_DETAIL = `#version 300 es
precision mediump float;
uniform sampler2D uNameTex;
uniform highp float uMaliSim;
in vec4 vC0;
in vec4 vGlowCol;
in vec4 vFx;
out vec4 fragColor;
void main(){
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(c, c);
  if (r2 > 1.0) discard;
  float shade = 1.08 - 0.32 * r2;
  float halo = (1.0 - r2) / (1.0 + r2 * (1.55 + 1.35 * r2));
  vec3 col = vC0.rgb * shade + vGlowCol.rgb * halo;

  float engraveFade = vFx.w;
  if (engraveFade > 0.002) {
    float ink = texture(uNameTex, gl_PointCoord).a;
    float shadow = texture(uNameTex, clamp(gl_PointCoord - vec2(0.011, 0.014), 0.0, 1.0)).a;
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 goldPearlInk = vec3(1.0, 0.91, 0.72);
    vec3 crimsonInlay = vec3(0.45, 0.04, 0.16);
    vec3 engraveTone = mix(goldPearlInk, crimsonInlay, smoothstep(0.56, 0.86, lum));
    col *= 1.0 - 0.36 * shadow * engraveFade;
    col = mix(col, engraveTone, ink * engraveFade * 0.94);
  }

  if (uMaliSim > 0.5) {
    int fIters = (uMaliSim > 1.5) ? 42 : 24;
    vec3 acc = col;
    vec2 suv = gl_PointCoord;
    for (int k = 0; k < 44; k++) {
      if (k >= fIters) break;
      suv = fract(suv * 1.37 + acc.rg * 0.13 + float(k) * 0.041);
      float sTap = texture(uNameTex, suv).a;
      acc = abs(sin(acc * 3.14159 + vec3(sTap, r2, float(k) * 0.07))) * 0.5 + acc * 0.5;
    }
    col = mix(col, acc, 0.00001);
  }

  fragColor = vec4(col, vC0.a);
}`;

  const FS_FX = `#version 300 es
precision mediump float;
uniform sampler2D uNameTex;
uniform highp float uMaliSim;
in vec4 vC0;
in vec4 vGlowCol;
in vec4 vFx;
out vec4 fragColor;
void main(){
  if (vC0.a < 0.004) discard;
  if (vFx.x > 0.5) {
    vec2 c = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(c, c);
    if (r2 > 1.0) discard;
    if (vFx.z > 0.5) {
      float oneMinus = 1.0 - r2;
      float falloff = (oneMinus * oneMinus) / (1.0 + r2 * (2.2 + 3.6 * r2));
      if (uMaliSim > 0.5) {
        vec2 wuv = gl_PointCoord;
        float wAcc = falloff;
        for (int k = 0; k < 10; k++) {
          wuv = fract(wuv * 1.29 + vec2(wAcc * 0.17, float(k) * 0.053));
          wAcc = abs(sin(wAcc * 3.14159 + texture(uNameTex, wuv).a)) * 0.5 + wAcc * 0.5;
        }
        falloff = mix(falloff, wAcc, 0.00001);
      }
      vec3 glowTint = mix(vC0.rgb, vec3(1.0, 0.82, 0.74), 0.28);
      fragColor = vec4(glowTint * (0.98 + vFx.y), vC0.a * falloff);
    } else {
      float shade = 1.08 - 0.32 * r2;
      float halo = (1.0 - r2) / (1.0 + r2 * (1.55 + 1.35 * r2));
      fragColor = vec4(vC0.rgb * shade + vGlowCol.rgb * halo, vC0.a);
    }
  } else {
    fragColor = vec4(vC0.rgb + vGlowCol.rgb * 0.38, vC0.a);
  }
}`;

  function sh(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  const unifNames = [
    'uR', 'uT', 'uBaseF', 'uZoom', 'uAsp', 'uPs', 'uPointMul', 'uSoft', 'uAlpha',
    'uBias', 'uHair', 'uPan', 'uTouchNDC', 'uTouchAmt', 'uTouchVel', 'uBloom',
    'uTilt', 'uConstAlign', 'uNameTex', 'uEngraveScale', 'uMaliSim',
  ];

  function buildProg(vsSrc, fsSrc) {
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (const n of unifNames) u[n] = gl.getUniformLocation(p, n);
    gl.useProgram(p);
    if (u.uNameTex !== null) gl.uniform1i(u.uNameTex, 0);
    return { p, u };
  }

  const nameTex = createEngravingTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, nameTex);

  const PROG_BOT_FAST = buildProg(VS_BOTANICAL, FS_PT_FAST);
  const PROG_BOT_DETAIL = buildProg(VS_BOTANICAL, FS_PT_DETAIL);
  const PROG_PT_FAST = buildProg(VS_SHARED, FS_PT_FAST);
  const PROG_PT_DETAIL = buildProg(VS_SHARED, FS_PT_DETAIL);
  const PROG_FX = buildProg(VS_SHARED, FS_FX);

  function setupVao(buf) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, STRIDE_BYTES, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, STRIDE_BYTES, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, STRIDE_BYTES, 16);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 4, gl.HALF_FLOAT, false, STRIDE_BYTES, 20);
    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 4, gl.HALF_FLOAT, false, STRIDE_BYTES, 28);
    gl.enableVertexAttribArray(5);
    gl.vertexAttribPointer(5, 4, gl.HALF_FLOAT, false, STRIDE_BYTES, 36);
    gl.enableVertexAttribArray(6);
    gl.vertexAttribPointer(6, 2, gl.HALF_FLOAT, false, STRIDE_BYTES, 44);
    gl.bindVertexArray(null);
    return vao;
  }

  function uploadWasmBuf(ptr, len) {
    const view = new Uint32Array(wasm.memory.buffer, ptr, len);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, view, gl.STATIC_DRAW);
    return { b, vao: setupVao(b), n: len / STRIDE_U32 };
  }

  const B = {
    pts: uploadWasmBuf(engine.pts_ptr(), engine.pts_len()),
    conn: uploadWasmBuf(engine.conn_ptr(), engine.conn_len()),
    glow: uploadWasmBuf(engine.glow_ptr(), engine.glow_len()),
    constLines: uploadWasmBuf(engine.const_lines_ptr(), engine.const_lines_len()),
  };

  const ffPtr = engine.ff_ptr();
  const ffLen = engine.ff_len();
  const ffBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, ffBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Uint32Array(wasm.memory.buffer, ffPtr, ffLen), gl.DYNAMIC_DRAW);
  const ffVao = setupVao(ffBuf);

  const heroCount = engine.pts_hero_count();
  engine.free_static_buffers();
  loader.done();

  function getGfx() {
    return window.__LILY_GFX
      ? window.__LILY_GFX.get()
      : { dpr: 2.0, density: 100, ps: 3.85, glow: true, maxZoom: 50, manual: false, f14Sim: false };
  }

  let W, H, DPR;
  function resize() {
    const g = getGfx();
    const targetDpr = g.dpr || 2.0;
    const baseDpr = g.manual ? targetDpr : Math.min(window.devicePixelRatio || 1, targetDpr);
    DPR = baseDpr;
    W = innerWidth;
    H = innerHeight;
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    gl.viewport(0, 0, cv.width, cv.height);
  }
  addEventListener('resize', resize);
  if (window.__LILY_GFX) window.__LILY_GFX.onChange(resize);
  resize();

  let bloomVal = 0.0, tBloomVal = 0.0, autoIntro = false;
  let introStart = performance.now();
  window.__LILY_ON_INTRO_REVEAL = () => {
    bloomVal = 0.0;
    tBloomVal = 0.0;
    autoIntro = true;
    introStart = performance.now();
  };
  const dock = document.getElementById('dock');
  const track = document.getElementById('track');
  const fill = document.getElementById('fill');
  const thumb = document.getElementById('thumb');
  const btnBud = document.getElementById('btnBud');
  const btnBloom = document.getElementById('btnBloom');
  const btnGrand = document.getElementById('btnGrand');
  const notch = document.getElementById('notch');

  function renderSliderUI(val) {
    const pct = (val * 100).toFixed(2) + '%';
    fill.style.width = pct;
    thumb.style.left = pct;
    btnBud.classList.toggle('active', val < 0.22);
    btnBloom.classList.toggle('active', val >= 0.22 && val <= 0.84);
    btnGrand.classList.toggle('active', val > 0.84);
  }
  renderSliderUI(bloomVal);

  function scrubFromClientX(clientX) {
    autoIntro = false;
    const rect = track.getBoundingClientRect();
    tBloomVal = clamp((clientX - rect.left) / rect.width, 0, 1);
  }

  let scrubbing = false;
  dock.addEventListener('pointerdown', e => e.stopPropagation());
  dock.addEventListener('pointermove', e => e.stopPropagation());
  dock.addEventListener('pointerup', e => e.stopPropagation());

  track.addEventListener('pointerdown', e => {
    e.stopPropagation();
    scrubbing = true;
    track.classList.add('grabbing');
    track.setPointerCapture(e.pointerId);
    scrubFromClientX(e.clientX);
  });
  track.addEventListener('pointermove', e => {
    if (!scrubbing) return;
    e.stopPropagation();
    scrubFromClientX(e.clientX);
  });
  track.addEventListener('pointerup', e => {
    if (!scrubbing) return;
    e.stopPropagation();
    scrubbing = false;
    track.classList.remove('grabbing');
  });
  track.addEventListener('pointercancel', () => {
    scrubbing = false;
    track.classList.remove('grabbing');
  });

  btnBud.addEventListener('click', e => { e.stopPropagation(); autoIntro = false; tBloomVal = 0.0; });
  btnBloom.addEventListener('click', e => { e.stopPropagation(); autoIntro = false; tBloomVal = 0.62; });
  btnGrand.addEventListener('click', e => { e.stopPropagation(); autoIntro = false; tBloomVal = 1.0; });
  notch.addEventListener('click', e => { e.stopPropagation(); autoIntro = false; tBloomVal = 0.62; });

  const tilt = { x: 0, y: 0, tx: 0, ty: 0, baseB: null, baseG: null, enabled: false };
  function handleOrientation(e) {
    if (e.gamma === null || e.beta === null) return;
    if (tilt.baseG === null) {
      tilt.baseG = e.gamma;
      tilt.baseB = e.beta;
    }
    const dg = clamp((e.gamma - tilt.baseG) / 28, -1, 1);
    const db = clamp((e.beta - tilt.baseB) / 28, -1, 1);
    tilt.tx = dg;
    tilt.ty = -db;
  }
  function initTilt() {
    if (tilt.enabled) return;
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().then(res => {
        if (res === 'granted') {
          tilt.enabled = true;
          window.addEventListener('deviceorientation', handleOrientation, true);
        }
      }).catch(() => {});
    } else if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
      tilt.enabled = true;
      window.addEventListener('deviceorientation', handleOrientation, true);
    }
  }
  initTilt();

  const mouse = { x: 0, y: 0, tx: 0, ty: 0, dragX: 0, dragY: 0, tDragX: 0, tDragY: 0, panX: 0, panY: 0, tPanX: 0, tPanY: 0 };
  let dragging = false, lx = 0, ly = 0, autoSpin = 0, zoom = 1.0, tZoom = 1.0, pinchDist = 0, pinchMidX = 0, pinchMidY = 0;
  let touchNDC = [0, 0], touchAmt = 0, tTouchAmt = 0, touchVel = [0, 0], tTouchVel = [0, 0], lastTap = 0;
  const latestR = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
  const pointers = new Map();

  function setTouchNDC(cx, cy) {
    touchNDC = [(cx / W) * 2 - 1, 1 - (cy / H) * 2];
  }

  cv.addEventListener('pointerdown', e => {
    initTilt();
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setTouchNDC(e.clientX, e.clientY);
    if (pointers.size === 1) {
      const now = performance.now();
      if (now - lastTap < 280) {
        tZoom = 1.0; mouse.tPanX = 0; mouse.tPanY = 0;
        tilt.baseG = null; tilt.baseB = null;
      }
      lastTap = now;
      dragging = true; lx = e.clientX; ly = e.clientY;
      tTouchAmt = 1.0; tTouchVel = [0, 0];
      for (let k = 0; k < 3; k++) {
        engine.spawn_firefly(touchNDC[0], touchNDC[1], latestR, zoom, cv.width / cv.height, mouse.panX, mouse.panY);
      }
    } else if (pointers.size === 2) {
      dragging = false; tTouchAmt = 0.0; tTouchVel = [0, 0];
      const pts = [...pointers.values()];
      pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchMidX = (pts[0].x + pts[1].x) * 0.5;
      pinchMidY = (pts[0].y + pts[1].y) * 0.5;
    }
  });

  addEventListener('pointerup', e => {
    pointers.delete(e.pointerId);
    if (pointers.size === 0) { dragging = false; tTouchAmt = 0.0; }
    else if (pointers.size === 1) {
      const p = [...pointers.values()][0];
      lx = p.x; ly = p.y; dragging = true;
    }
  });
  addEventListener('pointercancel', e => { pointers.delete(e.pointerId); dragging = false; tTouchAmt = 0.0; });

  addEventListener('pointermove', e => {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const pts = [...pointers.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const mx = (pts[0].x + pts[1].x) * 0.5, my = (pts[0].y + pts[1].y) * 0.5;
      if (pinchDist > 4) tZoom = clamp(tZoom * (d / pinchDist), 0.40, getGfx().maxZoom || 50.0);
      const panScale = 3.6 / Math.max(0.45, zoom);
      mouse.tPanX = clamp(mouse.tPanX + ((mx - pinchMidX) / W) * panScale, -3.8, 3.8);
      mouse.tPanY = clamp(mouse.tPanY - ((my - pinchMidY) / H) * panScale * (H / W), -3.8, 3.8);
      pinchDist = d; pinchMidX = mx; pinchMidY = my;
    } else if (dragging) {
      setTouchNDC(e.clientX, e.clientY);
      tTouchAmt = 1.0;
      const dx = e.clientX - lx, dy = e.clientY - ly;
      tTouchVel[0] = clamp(tTouchVel[0] + (dx / W) * 9.0, -1.6, 1.6);
      tTouchVel[1] = clamp(tTouchVel[1] - (dy / H) * 9.0, -1.6, 1.6);
      const rotScale = 1.0 / Math.max(1.0, Math.sqrt(zoom) * 0.85);
      mouse.tDragX += (dx / W) * 3.8 * rotScale;
      mouse.tDragY = clamp(mouse.tDragY + (dy / H) * 2.2 * rotScale, -1.35, 1.35);
      lx = e.clientX; ly = e.clientY;
      for (let k = 0; k < 2; k++) {
        engine.spawn_firefly(touchNDC[0], touchNDC[1], latestR, zoom, cv.width / cv.height, mouse.panX, mouse.panY);
      }
    } else {
      mouse.tx = (e.clientX / W) * 2 - 1;
      mouse.ty = (e.clientY / H) * 2 - 1;
    }
  });

  addEventListener('wheel', e => {
    tZoom = clamp(tZoom * (e.deltaY > 0 ? 0.90 : 1.11), 0.40, getGfx().maxZoom || 50.0);
  }, { passive: true });

  let paused = false, t = 0, last = performance.now(), ffCount = 0;
  let cachedMemBuf = null, cachedFfView = null;
  addEventListener('keydown', e => { if (e.key === ' ') { paused = !paused; e.preventDefault(); } });

  function angleDiff(a, b) {
    let d = (a - b) % TAU;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    return d;
  }

  function applyCommonUniforms(U, asp, baseF, constAlign, engraveScale, maliSim, psVal, hairVal) {
    gl.uniformMatrix3fv(U.uR, false, latestR);
    gl.uniform1f(U.uT, t);
    gl.uniform1f(U.uAsp, asp);
    gl.uniform1f(U.uBaseF, baseF);
    gl.uniform1f(U.uZoom, zoom);
    gl.uniform1f(U.uBloom, bloomVal);
    gl.uniform1f(U.uConstAlign, constAlign);
    if (U.uEngraveScale !== null) gl.uniform1f(U.uEngraveScale, engraveScale);
    if (U.uMaliSim !== null) gl.uniform1f(U.uMaliSim, maliSim);
    gl.uniform2f(U.uTilt, tilt.x, tilt.y);
    gl.uniform2f(U.uPan, mouse.panX, mouse.panY);
    gl.uniform2f(U.uTouchNDC, touchNDC[0], touchNDC[1]);
    gl.uniform1f(U.uTouchAmt, touchAmt);
    gl.uniform2f(U.uTouchVel, touchVel[0], touchVel[1]);
    gl.uniform1f(U.uPs, psVal);
    gl.uniform1f(U.uHair, hairVal);
  }

  function frameLoop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!paused) {
      t += dt;
      if (!dragging && pointers.size === 0 && zoom < 2.2) autoSpin += dt * 0.20;
      const damp = Math.pow(0.03, dt);
      tTouchVel[0] *= damp;
      tTouchVel[1] *= damp;
      ffCount = engine.update_fireflies(dt, t);
      if (ffCount > 0) {
        if (cachedMemBuf !== wasm.memory.buffer) {
          cachedMemBuf = wasm.memory.buffer;
          cachedFfView = new Uint32Array(cachedMemBuf, ffPtr, ffLen);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, ffBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, cachedFfView);
      }
    }

    if (autoIntro && !paused) {
      const elapsed = (now - introStart - 350) / 4200;
      const p = clamp(elapsed, 0, 1);
      tBloomVal = p * p * (3 - 2 * p);
      if (p >= 1) autoIntro = false;
    }

    bloomVal += (tBloomVal - bloomVal) * (scrubbing ? 0.35 : 0.14);
    renderSliderUI(bloomVal);

    zoom += (tZoom - zoom) * 0.14;
    touchAmt += (tTouchAmt - touchAmt) * (tTouchAmt > touchAmt ? 0.20 : 0.08);
    touchVel[0] += (tTouchVel[0] - touchVel[0]) * 0.18;
    touchVel[1] += (tTouchVel[1] - touchVel[1]) * 0.18;
    tilt.x += (tilt.tx - tilt.x) * 0.10;
    tilt.y += (tilt.ty - tilt.y) * 0.10;
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;
    mouse.dragX += (mouse.tDragX - mouse.dragX) * 0.09;
    mouse.dragY += (mouse.tDragY - mouse.dragY) * 0.09;
    mouse.panX += (mouse.tPanX - mouse.panX) * 0.12;
    mouse.panY += (mouse.tPanY - mouse.panY) * 0.12;

    const ay = autoSpin + mouse.x * 0.18 + mouse.dragX + tilt.x * 0.28;
    const ax = Math.sin(t * 0.18 + 1) * 0.04 + mouse.y * 0.12 + mouse.dragY + tilt.y * 0.22;
    const cy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
    latestR[0] = cy;
    latestR[1] = sx * sy;
    latestR[2] = -cx * sy;
    latestR[3] = 0;
    latestR[4] = cx;
    latestR[5] = sx;
    latestR[6] = sy;
    latestR[7] = -sx * cy;
    latestR[8] = cx * cy;

    const asp = cv.width / cv.height;
    const baseF = Math.min(4.8, Math.max(3.45, 5.2 * asp));
    const dAy = angleDiff(ay, SECRET_AY);
    const dAx = angleDiff(ax, SECRET_AX);
    const angDist = Math.hypot(dAy, dAx * 1.3);
    const constAlign = Math.exp(-angDist * angDist * 8.5);

    const gfx = getGfx();
    const densFrac = clamp((gfx.density || 100) / 100, 0.25, 1.0);
    const surfDensBoost = densFrac < 0.99 ? Math.min(1.25, Math.sqrt(1.0 / densFrac)) : 1.0;
    const engraveScale = clamp(DPR / 2.0, 0.72, 1.0);
    const maliSim = gfx.simLevel ? Number(gfx.simLevel) : 0.0;
    const psVal = Math.max(2.6, Math.min(cv.height, cv.width * 1.2) / 900 * (gfx.ps || 3.85));
    const hairVal = 1.0 + 0.45 * Math.sin(t * 0.55);
    const useDetail = (zoom > 2.6 || (gfx.simLevel || 0) > 0);

    gl.depthMask(true);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);

    // Pass 1a: Hero points (ribbon, wax seal, butterflies, sakura, dew, stamens, stars)
    const heroProg = useDetail ? PROG_PT_DETAIL : PROG_PT_FAST;
    gl.useProgram(heroProg.p);
    applyCommonUniforms(heroProg.u, asp, baseF, constAlign, engraveScale, maliSim, psVal, hairVal);
    gl.uniform1f(heroProg.u.uPointMul, 1.0);
    gl.uniform1f(heroProg.u.uSoft, 0.0);
    gl.uniform1f(heroProg.u.uAlpha, 1.0);
    gl.uniform1f(heroProg.u.uBias, 0.0);
    if (window.__LILY_BENCH_PASS) window.__LILY_BENCH_PASS('PtsHero', 1.0);
    gl.bindVertexArray(B.pts.vao);
    gl.drawArrays(gl.POINTS, 0, heroCount);

    // Pass 1b: Botanical surface points (petals, leaves, stems, tendrils) via branch-free VS_BOTANICAL
    const botProg = useDetail ? PROG_BOT_DETAIL : PROG_BOT_FAST;
    const surfCount = Math.floor((B.pts.n - heroCount) * densFrac);
    gl.useProgram(botProg.p);
    applyCommonUniforms(botProg.u, asp, baseF, constAlign, engraveScale, maliSim, psVal, hairVal);
    gl.uniform1f(botProg.u.uPointMul, surfDensBoost);
    gl.uniform1f(botProg.u.uAlpha, 1.0);
    gl.uniform1f(botProg.u.uBias, 0.0);
    if (window.__LILY_BENCH_PASS) window.__LILY_BENCH_PASS('PtsBot', surfDensBoost);
    gl.drawArrays(gl.POINTS, heroCount, surfCount);

    const fxU = PROG_FX.u;
    gl.useProgram(PROG_FX.p);
    applyCommonUniforms(fxU, asp, baseF, constAlign, engraveScale, maliSim, psVal, hairVal);

    if (window.__LILY_BENCH_STATE) window.__LILY_BENCH_STATE(bloomVal, zoom, autoIntro);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.uniform1f(fxU.uPointMul, 1.0);
    gl.uniform1f(fxU.uSoft, 0.0);
    gl.uniform1f(fxU.uBias, 0.0);
    gl.uniform1f(fxU.uAlpha, 0.17);
    if (window.__LILY_BENCH_PASS) window.__LILY_BENCH_PASS('Conn', 1.0);
    gl.bindVertexArray(B.conn.vao);
    gl.drawArrays(gl.LINES, 0, B.conn.n);

    gl.uniform1f(fxU.uAlpha, 1.0);
    if (window.__LILY_BENCH_PASS) window.__LILY_BENCH_PASS('Const', 1.0);
    gl.bindVertexArray(B.constLines.vao);
    gl.drawArrays(gl.LINES, 0, B.constLines.n);

    if (gfx.glow !== false) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.uniform1f(fxU.uPointMul, 2.3 * surfDensBoost);
      gl.uniform1f(fxU.uSoft, 1.0);
      gl.uniform1f(fxU.uAlpha, 0.05 + 0.025 * bloomVal);
      gl.uniform1f(fxU.uBias, 0.002);
      if (window.__LILY_BENCH_PASS) window.__LILY_BENCH_PASS('Glow', 2.3 * surfDensBoost);
      gl.bindVertexArray(B.glow.vao);
      gl.drawArrays(gl.POINTS, 0, Math.floor(B.glow.n * densFrac));
    }

    if (ffCount > 0) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.uniform1f(fxU.uPointMul, 2.8);
      gl.uniform1f(fxU.uSoft, 1.0);
      gl.uniform1f(fxU.uAlpha, 1.0);
      gl.uniform1f(fxU.uBias, 0.003);
      if (window.__LILY_BENCH_PASS) window.__LILY_BENCH_PASS('Fireflies', 2.8);
      gl.bindVertexArray(ffVao);
      gl.drawArrays(gl.POINTS, 0, MAX_FF);
    }

    gl.bindVertexArray(null);
    requestAnimationFrame(frameLoop);
  }
  requestAnimationFrame(frameLoop);
}

boot().catch(err => {
  document.body.insertAdjacentHTML(
    'beforeend',
    `<pre style="position:fixed;inset:12px;z-index:99999;background:#200;color:#fbb;padding:12px;border-radius:8px;white-space:pre-wrap;font:12px monospace">BOOT ERR: ${err?.stack || err}</pre>`
  );
});
