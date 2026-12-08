(() => {
  const BUILD_VER = 'v18';
  window.__LILY_BUILD = BUILD_VER;

  const tBoot0 = performance.now();
  let firstFrameMs = null;
  let wasmMem = null;
  let glRef = null;
  let timerExt = null;
  let isWebGL2Timer = false;
  let gpuRenderer = 'Unknown GPU';
  let ctxType = 'WebGL';
  let ctxAttrs = {};

  // 1. Hardware Tier Detection & Exposed Graphics Settings
  const PRESETS = {
    lite:     { name: 'Lite',     dpr: 1.45, density: 80,  ps: 3.95, glow: true, maxZoom: 50, simLevel: 0 },
    note13:   { name: 'Note13',   dpr: 1.50, density: 82,  ps: 3.95, glow: true, maxZoom: 50, simLevel: 0 },
    f14:      { name: 'F14',      dpr: 1.65, density: 84,  ps: 3.90, glow: true, maxZoom: 60, simLevel: 0 },
    balanced: { name: 'Balanced', dpr: 1.65, density: 90,  ps: 3.90, glow: true, maxZoom: 50, simLevel: 0 },
    ultra:    { name: 'Ultra',    dpr: 2.00, density: 100, ps: 3.85, glow: true, maxZoom: 50, simLevel: 0 },
    extreme:  { name: 'Extreme',  dpr: 3.00, density: 100, ps: 4.00, glow: true, maxZoom: 80, simLevel: 0 },
  };

  function detectRecommendedTier(rendererStr) {
    const r = (rendererStr || '').toLowerCase();
    const mem = navigator.deviceMemory || 0;
    if (/mali-g68/.test(r)) return 'f14';
    if (/mali-g57/.test(r)) return 'note13';
    const isLowGpu = /mali-g5[12]|mali-g3|mali-t|adreno \(tm\) [345]|adreno \(tm\) 61[0-9]|powervr|swiftshader|llvmpipe/.test(r);
    const isIntelBasic = r.includes('intel') && !/iris|arc/.test(r);
    const isMidGpu = isIntelBasic || /mali-g7[12678]|adreno \(tm\) 6[2-9]|adreno \(tm\) 7[12]/.test(r);
    const isExtremeGpu = /adreno \(tm\) (750|8[2345]0)|immortalis|apple m[1-9]|apple a1[789]|nvidia|geforce|rtx|gtx|radeon rx|intel\(r\) arc/.test(r);
    if (isLowGpu || (mem > 0 && mem <= 4)) return 'lite';
    if (isMidGpu || (mem > 0 && mem <= 6)) return 'balanced';
    if (isExtremeGpu) return 'extreme';
    return 'ultra';
  }

  const STORAGE_KEY = 'grand_lilies_gfx_v9';
  let recTier = detectRecommendedTier('');
  let gfxState = { ...PRESETS[recTier], tier: recTier, manual: false };

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && typeof saved.dpr === 'number') {
      gfxState = { ...gfxState, ...saved, simLevel: 0, manual: true };
    }
  } catch (_) {}

  const gfxListeners = new Set();
  function notifyGfx() {
    for (const fn of gfxListeners) {
      try { fn(gfxState); } catch (_) {}
    }
  }

  window.__LILY_GFX = {
    get: () => gfxState,
    getRecTier: () => recTier,
    getRecPreset: () => PRESETS[recTier],
    presets: PRESETS,
    onChange: (fn) => { gfxListeners.add(fn); },
    setPreset: (tierKey) => {
      const p = PRESETS[tierKey] || PRESETS[recTier];
      const keepSim = gfxState.simLevel || 0;
      gfxState = { ...p, simLevel: keepSim, tier: tierKey, manual: tierKey !== recTier || keepSim > 0 };
      try {
        if (gfxState.manual && !gfxState.simLevel) localStorage.setItem(STORAGE_KEY, JSON.stringify(gfxState));
        else localStorage.removeItem(STORAGE_KEY);
      } catch (_) {}
      notifyGfx();
    },
    patch: (partial) => {
      gfxState = { ...gfxState, ...partial, tier: 'custom', manual: true };
      try {
        if (!gfxState.simLevel) localStorage.setItem(STORAGE_KEY, JSON.stringify(gfxState));
      } catch (_) {}
      notifyGfx();
    },
    resetRec: () => {
      gfxState = { ...PRESETS[recTier], tier: recTier, manual: false, simLevel: 0 };
      try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
      notifyGfx();
    },
  };

  // 2. Hook Wasm Memory & WebGL2 Context + Hardware Timer Query Extension
  const wrapInst = (orig) => orig && async function (...args) {
    const res = await orig.apply(this, args);
    const inst = res?.instance || res;
    if (inst?.exports?.memory) wasmMem = inst.exports.memory;
    return res;
  };
  WebAssembly.instantiateStreaming = wrapInst(WebAssembly.instantiateStreaming);
  WebAssembly.instantiate = wrapInst(WebAssembly.instantiate);

  let updateTuneBadges = () => {};
  const origGetCtx = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, attrs) {
    const ctx = origGetCtx.apply(this, arguments);
    if (ctx && (type === 'webgl' || type === 'webgl2') && !glRef) {
      glRef = ctx;
      ctxType = type.toUpperCase();
      ctxAttrs = attrs || {};
      const ext2 = ctx.getExtension('EXT_disjoint_timer_query_webgl2');
      if (ext2) {
        timerExt = ext2;
        isWebGL2Timer = true;
      } else {
        timerExt = ctx.getExtension('EXT_disjoint_timer_query') || null;
        isWebGL2Timer = false;
      }
      const dbg = ctx.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        gpuRenderer = ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || gpuRenderer;
        recTier = detectRecommendedTier(gpuRenderer);
        if (!gfxState.manual) {
          gfxState = { ...PRESETS[recTier], tier: recTier, manual: false };
          notifyGfx();
        }
        updateTuneBadges();
      }
    }
    return ctx;
  };

  // 3. Static VRAM, Per-Pass Geometry, Fill-Rate & Hardware GPU Timer Telemetry
  let vramBytes = 0;
  const vramBufs = [];
  let frameDraws = 0;
  let frameVerts = 0;
  let lastDraws = 0;
  let lastVerts = 0;
  let activePass = 'Other';
  let openTimerQuery = null;

  const PASS_ORDER = ['PtsHero', 'PtsBot', 'Conn', 'Const', 'Glow', 'Fireflies'];
  const passStats = {};
  for (const name of PASS_ORDER) {
    passStats[name] = { draws: 0, verts: 0, lastVerts: 0, gpuNsSum: 0, gpuSamples: 0, lastGpuMs: 0, pointMul: 1.0 };
  }
  const pendingQueries = [];

  function closeActiveTimerQuery() {
    if (!timerExt || !openTimerQuery || !glRef) return;
    if (isWebGL2Timer) {
      glRef.endQuery(timerExt.TIME_ELAPSED_EXT);
    } else {
      timerExt.endQueryEXT(timerExt.TIME_ELAPSED_EXT);
    }
    pendingQueries.push(openTimerQuery);
    openTimerQuery = null;
  }

  function pollTimerQueries() {
    if (!timerExt || !glRef || pendingQueries.length === 0) return;
    const disjoint = glRef.getParameter(timerExt.GPU_DISJOINT_EXT);
    while (pendingQueries.length > 0) {
      const item = pendingQueries[0];
      const avail = isWebGL2Timer
        ? glRef.getQueryParameter(item.q, glRef.QUERY_RESULT_AVAILABLE)
        : timerExt.getQueryObjectEXT(item.q, timerExt.QUERY_RESULT_AVAILABLE_EXT);
      if (!avail) break;
      pendingQueries.shift();
      if (!disjoint) {
        const ns = isWebGL2Timer
          ? glRef.getQueryParameter(item.q, glRef.QUERY_RESULT)
          : timerExt.getQueryObjectEXT(item.q, timerExt.QUERY_RESULT_EXT);
        const st = passStats[item.pass];
        if (st && ns >= 0 && ns < 2e8) {
          st.gpuNsSum += ns;
          st.gpuSamples++;
          st.lastGpuMs = ns / 1e6;
        }
      }
      if (isWebGL2Timer) {
        glRef.deleteQuery(item.q);
      } else {
        timerExt.deleteQueryEXT(item.q);
      }
    }
  }

  window.__LILY_BENCH_PASS = (name, pointMul = 1.0) => {
    if (!hudVisible) return;
    closeActiveTimerQuery();
    activePass = name || 'Other';
    if (!passStats[activePass]) {
      passStats[activePass] = { draws: 0, verts: 0, lastVerts: 0, gpuNsSum: 0, gpuSamples: 0, lastGpuMs: 0, pointMul };
    }
    passStats[activePass].pointMul = pointMul;
    if (timerExt && glRef && queryThisFrame && pendingQueries.length < 48) {
      if (isWebGL2Timer) {
        const q = glRef.createQuery();
        glRef.beginQuery(timerExt.TIME_ELAPSED_EXT, q);
        openTimerQuery = { pass: activePass, q };
      } else {
        const q = timerExt.createQueryEXT();
        timerExt.beginQueryEXT(timerExt.TIME_ELAPSED_EXT, q);
        openTimerQuery = { pass: activePass, q };
      }
    }
  };

  let curBloom = 0.0, curZoom = 1.0, curIntro = true;
  window.__LILY_BENCH_STATE = (bloomVal, zoomVal, isIntro) => {
    curBloom = bloomVal;
    curZoom = zoomVal;
    curIntro = isIntro;
  };

  function installGLHooks(Proto) {
    if (!Proto) return;
    const origBuf = Proto.bufferData;
    Proto.bufferData = function (target, data, usage) {
      if (usage === this.STATIC_DRAW && data?.byteLength) {
        vramBytes += data.byteLength;
        vramBufs.push(data.byteLength);
      }
      return origBuf.apply(this, arguments);
    };
    const origDraw = Proto.drawArrays;
    Proto.drawArrays = function (mode, first, count) {
      frameDraws++;
      frameVerts += count;
      if (hudVisible && passStats[activePass]) {
        passStats[activePass].draws++;
        passStats[activePass].verts += count;
      }
      return origDraw.apply(this, arguments);
    };
  }
  installGLHooks(window.WebGLRenderingContext?.prototype);
  installGLHooks(window.WebGL2RenderingContext?.prototype);

  // 4. Interaction, Stage & Rolling Metrics
  let activePointers = 0;
  let lastTouchTs = 0;
  window.addEventListener('pointerdown', () => { activePointers++; lastTouchTs = performance.now(); }, { capture: true, passive: true });
  window.addEventListener('pointerup', () => { activePointers = Math.max(0, activePointers - 1); lastTouchTs = performance.now(); }, { capture: true, passive: true });
  window.addEventListener('pointercancel', () => { activePointers = 0; }, { capture: true, passive: true });

  const rollingDt = [], rollingCpu = [], allDt = [];
  let vsync60 = 0, vsync30 = 0, vsyncSub30 = 0;
  const phaseStats = { idle: { n: 0, dtSum: 0 }, touch: { n: 0, dtSum: 0 } };
  const stageStats = {
    bud: { n: 0, dtSum: 0 },
    bloom: { n: 0, dtSum: 0 },
    grand: { n: 0, dtSum: 0 },
    zoomed: { n: 0, dtSum: 0 },
  };
  let sessionStartTs = performance.now();

  function resetStats() {
    rollingDt.length = 0; rollingCpu.length = 0; allDt.length = 0;
    vsync60 = 0; vsync30 = 0; vsyncSub30 = 0;
    phaseStats.idle = { n: 0, dtSum: 0 };
    phaseStats.touch = { n: 0, dtSum: 0 };
    stageStats.bud = { n: 0, dtSum: 0 };
    stageStats.bloom = { n: 0, dtSum: 0 };
    stageStats.grand = { n: 0, dtSum: 0 };
    stageStats.zoomed = { n: 0, dtSum: 0 };
    for (const k of Object.keys(passStats)) {
      passStats[k].gpuNsSum = 0;
      passStats[k].gpuSamples = 0;
      passStats[k].lastGpuMs = 0;
    }
    sessionStartTs = performance.now();
  }

  function fmtBucket(b) {
    return b.n ? `${(1000 / (b.dtSum / b.n)).toFixed(1)} FPS (${b.n}f)` : 'N/A';
  }

  function buildReport() {
    const durSec = ((performance.now() - sessionStartTs) / 1000).toFixed(1);
    const sorted = [...allDt].sort((a, b) => a - b);
    const n = sorted.length || 1;
    const avgDt = allDt.reduce((a, b) => a + b, 0) / n;
    const variance = allDt.reduce((acc, x) => acc + (x - avgDt) * (x - avgDt), 0) / n;
    const stdDev = Math.sqrt(variance);
    const p50 = sorted[Math.floor(n * 0.50)] || 0;
    const p90 = sorted[Math.floor(n * 0.90)] || 0;
    const p95 = sorted[Math.floor(n * 0.95)] || 0;
    const p99 = sorted[Math.min(n - 1, Math.floor(n * 0.98))] || 0;
    const maxDt = sorted[n - 1] || 0;
    const avgCpu = rollingCpu.length ? rollingCpu.reduce((a, b) => a + b, 0) / rollingCpu.length : 0;

    const cv = glRef?.canvas;
    const cw = cv ? cv.width : 0, ch = cv ? cv.height : 0;
    const mpix = ((cw * ch) / 1e6).toFixed(2);
    const effDpr = cv && window.innerWidth ? (cw / window.innerWidth).toFixed(2) : '?';

    const jsHeap = performance.memory ? (performance.memory.usedJSHeapSize / 1048576).toFixed(1) + ' MB' : 'N/A';
    const wasmMb = wasmMem ? (wasmMem.buffer.byteLength / 1048576).toFixed(1) + ' MB' : '0.0 MB';
    const genStr = window.__BUILD_MS !== undefined ? `${window.__BUILD_MS.toFixed(1)} ms` : 'N/A';
    const bootStr = firstFrameMs !== null ? `${firstFrameMs.toFixed(0)} ms` : 'N/A';
    const ramStr = navigator.deviceMemory ? ` (${navigator.deviceMemory}GB RAM)` : '';
    const recName = PRESETS[recTier].name;
    const simStr = gfxState.simLevel === 2 ? ' | Note13Sim:ON' : gfxState.simLevel === 1 ? ' | F14Sim:ON' : '';

    let totHwGpuMs = 0;
    let hasHwTimer = false;
    const basePx = Math.max(2.6, Math.min(ch, cw * 1.2) / 900 * (gfxState.ps || 3.85)) * 0.87;
    const passLines = [];
    for (const name of PASS_ORDER) {
      const st = passStats[name];
      if (!st || st.lastVerts === 0) continue;
      const hwAvg = st.gpuSamples > 0 ? (st.gpuNsSum / st.gpuSamples) / 1e6 : null;
      if (hwAvg !== null) {
        hasHwTimer = true;
        totHwGpuMs += hwAvg;
      }
      const isLinePass = name === 'Conn' || name === 'Const';
      const dia = basePx * (st.pointMul || 1.0);
      const mpShaded = isLinePass
        ? ((st.lastVerts * 0.5 * 35) / 1e6).toFixed(2)
        : ((st.lastVerts * 0.7854 * dia * dia) / 1e6).toFixed(2);
      const gpuStr = hwAvg !== null ? `${hwAvg.toFixed(2)} ms HW (${st.gpuSamples}s)` : `~${mpShaded} MPix fill`;
      passLines.push(`  ${name.padEnd(9)}: ${st.lastVerts.toLocaleString().padStart(7)} v | ${gpuStr} [${mpShaded} MPix]`);
    }

    const gpuLine = hasHwTimer
      ? `CPU/GPU  : CPU ${avgCpu.toFixed(2)} ms | GPU HW ${totHwGpuMs.toFixed(2)} ms | Vsync/Wait ${Math.max(0, avgDt - avgCpu - totHwGpuMs).toFixed(2)} ms`
      : `CPU/GPU  : CPU ${avgCpu.toFixed(2)} ms | Frame-CPU ${Math.max(0, avgDt - avgCpu).toFixed(2)} ms (no EXT_timer)`;

    return [
      `=== GRAND LILIES WASM PROFILER [${BUILD_VER}] (${durSec}s | ${allDt.length} frames) ===`,
      `Engine   : RUST + WASM | ${ctxType} (AA:${ctxAttrs.antialias ? 'on' : 'off'}) | Timer:${timerExt ? (isWebGL2Timer ? 'HW-GL2' : 'HW-GL1') : 'none'}`,
      `GPU      : ${gpuRenderer}${ramStr}`,
      `Gfx Mode : ${gfxState.tier.toUpperCase()} (Rec: ${recName}) | DPR ${gfxState.dpr}x | Dens ${gfxState.density}% | uPs ${gfxState.ps.toFixed(2)} | Glow:${gfxState.glow ? 'on' : 'off'}${simStr}`,
      `Viewport : ${window.innerWidth}x${window.innerHeight} CSS | Canvas: ${cw}x${ch} (${mpix} MP @ ${effDpr}x DPR)`,
      `FPS      : ${(1000 / avgDt).toFixed(1)} avg | 1% low: ${(1000 / (p99 || 1)).toFixed(1)} | P50: ${(1000 / (p50 || 1)).toFixed(1)}`,
      `Frame ms : ${avgDt.toFixed(2)} avg (±${stdDev.toFixed(2)}ms) | P50: ${p50.toFixed(2)} | P90: ${p90.toFixed(2)} | P95: ${p95.toFixed(2)} | P99: ${p99.toFixed(2)} | Max: ${maxDt.toFixed(1)}`,
      gpuLine,
      `Vsync    : <=16.7ms: ${((vsync60 / n) * 100).toFixed(0)}% (${vsync60}f) | 16.7-33.3ms: ${((vsync30 / n) * 100).toFixed(0)}% (${vsync30}f) | >33.3ms: ${((vsyncSub30 / n) * 100).toFixed(0)}% (${vsyncSub30}f)`,
      `Phases   : Idle: ${fmtBucket(phaseStats.idle)} | Touch/Interact: ${fmtBucket(phaseStats.touch)}`,
      `Stages   : Bud: ${fmtBucket(stageStats.bud)} | Bloom: ${fmtBucket(stageStats.bloom)} | Grand: ${fmtBucket(stageStats.grand)} | Zoom>2.6x: ${fmtBucket(stageStats.zoomed)}`,
      `Startup  : Wasm Gen ${genStr} | First Frame ${bootStr}`,
      `Memory   : WASM ${wasmMb} | JS Heap ${jsHeap} | VRAM ${(vramBytes / 1048576).toFixed(2)} MB (${vramBufs.length} bufs)`,
      `Geometry : ${lastDraws} draws | ${lastVerts.toLocaleString()} verts/frame`,
      ...passLines,
    ].join('\n');
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {}
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0;';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  }

  // 5. Environment Visibility (Auto on localhost / ?hud=1 / triple-tap top-right)
  const _h = location.hostname;
  const _isLocal = location.protocol === 'file:' || _h === 'localhost' || _h === '127.0.0.1' || _h === '0.0.0.0' || _h.endsWith('.local') || /^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[01])\./.test(_h);
  let hudVisible = _isLocal || new URLSearchParams(location.search).has('hud');

  // 6. Floating HUD + Interactive Graphics Tuning Drawer
  const hud = document.createElement('div');
  hud.style.cssText = [
    'position:fixed;top:10px;right:10px;z-index:9999;max-width:334px',
    'background:rgba(8,12,20,0.93)',
    'border:1px solid rgba(255,255,255,0.18);border-radius:10px',
    'padding:8px 10px;color:#e8f2ff;font:10.5px/1.42 ui-monospace,SFMono-Regular,Menlo,monospace',
    'box-shadow:0 6px 20px rgba(0,0,0,0.65);user-select:none',
    `display:${hudVisible ? 'block' : 'none'}`
  ].join(';');

  const toast = document.createElement('div');
  toast.style.cssText = [
    'position:fixed;top:12px;right:12px;z-index:9998;pointer-events:none',
    'background:rgba(8,12,20,0.82);border:1px solid rgba(255,255,255,0.2)',
    'border-radius:8px;padding:6px 10px;color:#cfe3ff;font:10.5px ui-monospace,monospace',
    'opacity:0;transition:opacity 0.25s ease'
  ].join(';');
  toast.textContent = 'HUD hidden • Triple-tap top-right to reopen';

  let toastTimer = 0;
  function setHudVisible(show) {
    hudVisible = show;
    hud.style.display = show ? 'block' : 'none';
    if (!show) {
      toast.style.opacity = '1';
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toast.style.opacity = '0'; }, 1800);
    } else {
      toast.style.opacity = '0';
    }
  }

  let cornerTaps = 0, cornerTimer = 0;
  window.addEventListener('pointerdown', (e) => {
    if (e.clientX > window.innerWidth - 80 && e.clientY < 80) {
      cornerTaps++;
      clearTimeout(cornerTimer);
      cornerTimer = setTimeout(() => { cornerTaps = 0; }, 650);
      if (cornerTaps >= 3) {
        cornerTaps = 0;
        setHudVisible(!hudVisible);
      }
    }
  }, { capture: true, passive: true });

  const pre = document.createElement('div');
  pre.style.cssText = 'white-space:pre;pointer-events:none;';
  pre.textContent = `HUD READY [${BUILD_VER}] (booting...)`;

  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex;gap:4px;margin-top:6px;pointer-events:auto;';

  const mkBtn = (label, bg) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = `flex:1;background:${bg};color:#fff;border:1px solid rgba(255,255,255,0.24);border-radius:6px;padding:4px 4px;font:600 9.5px ui-monospace,monospace;cursor:pointer;white-space:nowrap;`;
    return b;
  };
  const copyBtn = mkBtn('Copy', 'rgba(46,125,210,0.55)');
  const shareBtn = mkBtn('Share', 'rgba(124,77,255,0.55)');
  const tuneBtn = mkBtn('⚙ Tune', 'rgba(255,255,255,0.14)');
  const resetBtn = mkBtn('Reset', 'rgba(255,255,255,0.10)');
  const hideBtn = mkBtn('✕', 'rgba(239,68,68,0.28)');
  hideBtn.style.flex = '0 0 26px';

  const tuneBox = document.createElement('div');
  tuneBox.style.cssText = 'display:none;margin-top:8px;padding-top:7px;border-top:1px solid rgba(255,255,255,0.15);font-size:10px;';

  const recBanner = document.createElement('div');
  recBanner.style.cssText = 'color:#9ad0ff;margin-bottom:6px;white-space:normal;';
  tuneBox.appendChild(recBanner);

  const presetRow = document.createElement('div');
  presetRow.style.cssText = 'display:flex;gap:3px;margin-bottom:7px;';
  const presetBtns = {};
  for (const key of ['lite', 'note13', 'f14', 'balanced', 'ultra', 'extreme']) {
    const b = mkBtn(PRESETS[key].name, 'rgba(255,255,255,0.10)');
    b.addEventListener('click', (e) => { e.stopPropagation(); window.__LILY_GFX.setPreset(key); });
    presetBtns[key] = b;
    presetRow.appendChild(b);
  }
  tuneBox.appendChild(presetRow);

  function mkPillRow(title, options, key, fmt) {
    const wrap = document.createElement('div');
    wrap.style.cssText = 'margin-bottom:6px;';
    const lbl = document.createElement('div');
    lbl.style.cssText = 'display:flex;justify-content:space-between;color:#cfe3ff;margin-bottom:3px;';
    const recSpan = document.createElement('span');
    recSpan.style.color = '#7dd3fc';
    lbl.innerHTML = `<span>${title}</span>`;
    lbl.appendChild(recSpan);
    wrap.appendChild(lbl);

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:3px;';
    const btns = options.map((val) => {
      const b = mkBtn(fmt(val), 'rgba(255,255,255,0.08)');
      b.style.padding = '3px 3px';
      b.addEventListener('click', (e) => { e.stopPropagation(); window.__LILY_GFX.patch({ [key]: val }); });
      row.appendChild(b);
      return { val, b };
    });
    wrap.appendChild(row);
    tuneBox.appendChild(wrap);
    return { btns, recSpan };
  }

  const dprRow = mkPillRow('Resolution (DPR)', [1.0, 1.45, 1.50, 1.65, 2.0, 3.0], 'dpr', (v) => v + 'x');
  const densRow = mkPillRow('Petal Density', [50, 67, 82, 90, 100], 'density', (v) => v + '%');

  const psWrap = document.createElement('div');
  psWrap.style.cssText = 'margin-bottom:6px;';
  const psLbl = document.createElement('div');
  psLbl.style.cssText = 'display:flex;justify-content:space-between;color:#cfe3ff;margin-bottom:2px;';
  psWrap.appendChild(psLbl);
  const psSlider = document.createElement('input');
  psSlider.type = 'range'; psSlider.min = '2.60'; psSlider.max = '4.50'; psSlider.step = '0.05';
  psSlider.style.cssText = 'width:100%;accent-color:#60a5fa;cursor:pointer;';
  psSlider.addEventListener('input', (e) => {
    e.stopPropagation();
    window.__LILY_GFX.patch({ ps: parseFloat(psSlider.value) });
  });
  psWrap.appendChild(psSlider);
  tuneBox.appendChild(psWrap);

  const togRow = document.createElement('div');
  togRow.style.cssText = 'display:flex;gap:4px;margin-bottom:6px;';
  const glowBtn = mkBtn('Glow', 'rgba(255,255,255,0.12)');
  glowBtn.addEventListener('click', (e) => { e.stopPropagation(); window.__LILY_GFX.patch({ glow: !gfxState.glow }); });
  togRow.appendChild(glowBtn);
  tuneBox.appendChild(togRow);

  const simRow = document.createElement('div');
  simRow.style.cssText = 'display:flex;gap:4px;';
  const f14SimBtn = mkBtn('F14 Sim: OFF', 'rgba(245,158,11,0.22)');
  const n13SimBtn = mkBtn('Note13 Sim: OFF', 'rgba(236,72,153,0.22)');
  const recResetBtn = mkBtn('↺ Rec', 'rgba(34,160,90,0.35)');
  recResetBtn.style.flex = '0 0 54px';
  f14SimBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    gfxState = { ...gfxState, simLevel: gfxState.simLevel === 1 ? 0 : 1 };
    notifyGfx();
    resetStats();
  });
  n13SimBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    gfxState = { ...gfxState, simLevel: gfxState.simLevel === 2 ? 0 : 2 };
    notifyGfx();
    resetStats();
  });
  recResetBtn.addEventListener('click', (e) => { e.stopPropagation(); window.__LILY_GFX.resetRec(); resetStats(); });
  simRow.appendChild(f14SimBtn);
  simRow.appendChild(n13SimBtn);
  simRow.appendChild(recResetBtn);
  tuneBox.appendChild(simRow);

  updateTuneBadges = () => {
    const rec = PRESETS[recTier];
    recBanner.textContent = `Rec for GPU: ${rec.name} (DPR ${rec.dpr}x, ${rec.density}% dens)`;
    for (const key of ['lite', 'note13', 'f14', 'balanced', 'ultra', 'extreme']) {
      const isRec = key === recTier;
      const isAct = gfxState.tier === key;
      presetBtns[key].textContent = isRec ? `★${PRESETS[key].name}` : PRESETS[key].name;
      presetBtns[key].style.background = isAct ? 'rgba(59,130,246,0.75)' : 'rgba(255,255,255,0.10)';
    }
    dprRow.recSpan.textContent = `Rec: ${rec.dpr}x`;
    dprRow.btns.forEach(({ val, b }) => {
      b.style.background = Math.abs(gfxState.dpr - val) < 0.01 ? 'rgba(59,130,246,0.75)' : 'rgba(255,255,255,0.08)';
    });
    densRow.recSpan.textContent = `Rec: ${rec.density}%`;
    densRow.btns.forEach(({ val, b }) => {
      b.style.background = gfxState.density === val ? 'rgba(59,130,246,0.75)' : 'rgba(255,255,255,0.08)';
    });
    psSlider.value = gfxState.ps.toFixed(2);
    psLbl.innerHTML = `<span>Dot Size (uPs): <b>${gfxState.ps.toFixed(2)}</b></span><span style="color:#7dd3fc">Rec: ${rec.ps.toFixed(2)}</span>`;
    glowBtn.textContent = `Glow:${gfxState.glow ? 'ON' : 'OFF'}`;
    glowBtn.style.background = gfxState.glow ? 'rgba(59,130,246,0.55)' : 'rgba(255,255,255,0.08)';
    f14SimBtn.textContent = `F14 Sim: ${gfxState.simLevel === 1 ? 'ON' : 'OFF'}`;
    f14SimBtn.style.background = gfxState.simLevel === 1 ? 'rgba(245,158,11,0.78)' : 'rgba(245,158,11,0.22)';
    n13SimBtn.textContent = `Note13 Sim: ${gfxState.simLevel === 2 ? 'ON' : 'OFF'}`;
    n13SimBtn.style.background = gfxState.simLevel === 2 ? 'rgba(236,72,153,0.78)' : 'rgba(236,72,153,0.22)';
  };
  updateTuneBadges();
  gfxListeners.add(updateTuneBadges);

  const stopAll = (e) => e.stopPropagation();
  ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend'].forEach(ev => hud.addEventListener(ev, stopAll));

  copyBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    const ok = await copyText(buildReport());
    copyBtn.textContent = ok ? 'Copied ✓' : 'Failed';
    copyBtn.style.background = ok ? 'rgba(34,160,90,0.75)' : 'rgba(200,50,50,0.75)';
    setTimeout(() => { copyBtn.textContent = 'Copy'; copyBtn.style.background = 'rgba(46,125,210,0.55)'; }, 1600);
  });

  shareBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    const report = buildReport();
    await copyText(report);

    if (navigator.share) {
      try {
        await navigator.share({ title: `Grand Lilies — Wasm Profiler [${BUILD_VER}]`, text: report });
        shareBtn.textContent = 'Shared ✓';
        shareBtn.style.background = 'rgba(34,160,90,0.75)';
      } catch (_) {
        shareBtn.textContent = 'Copied ✓';
      }
    } else if (_isLocal) {
      shareBtn.textContent = 'Copied ✓';
      shareBtn.style.background = 'rgba(34,160,90,0.75)';
    } else {
      const title = encodeURIComponent(`[Benchmark ${BUILD_VER}] ${gpuRenderer} (${gfxState.tier.toUpperCase()})`);
      const body = encodeURIComponent('```\n' + report + '\n```');
      window.open(`https://github.com/justkshitiz/GrandLilies/issues/new?title=${title}&body=${body}`, '_blank', 'noopener');
      shareBtn.textContent = 'Opened ✓';
      shareBtn.style.background = 'rgba(34,160,90,0.75)';
    }
    setTimeout(() => { shareBtn.textContent = 'Share'; shareBtn.style.background = 'rgba(124,77,255,0.55)'; }, 1800);
  });

  let tuneOpen = false;
  tuneBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    tuneOpen = !tuneOpen;
    tuneBox.style.display = tuneOpen ? 'block' : 'none';
    tuneBtn.style.background = tuneOpen ? 'rgba(59,130,246,0.70)' : 'rgba(255,255,255,0.14)';
  });

  resetBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    resetStats();
    resetBtn.textContent = 'Reset ✓';
    setTimeout(() => { resetBtn.textContent = 'Reset'; }, 900);
  });

  hideBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setHudVisible(false);
  });

  bar.appendChild(copyBtn);
  bar.appendChild(shareBtn);
  bar.appendChild(tuneBtn);
  bar.appendChild(resetBtn);
  bar.appendChild(hideBtn);
  hud.appendChild(pre);
  hud.appendChild(bar);
  hud.appendChild(tuneBox);

  const attachHud = () => {
    document.body.appendChild(hud);
    document.body.appendChild(toast);
  };
  if (document.body) attachHud();
  else document.addEventListener('DOMContentLoaded', attachHud);

  // 7. Hook requestAnimationFrame
  let prevNow = 0, lastUi = 0, frameCounter = 0, queryThisFrame = false;
  const origRAF = window.requestAnimationFrame;
  window.requestAnimationFrame = function (cb) {
    return origRAF.call(window, function (now) {
      frameCounter++;
      queryThisFrame = hudVisible && ((frameCounter & 7) === 0);
      frameDraws = 0;
      frameVerts = 0;
      for (const k of Object.keys(passStats)) {
        passStats[k].draws = 0;
        passStats[k].verts = 0;
      }

      const c0 = performance.now();
      cb(now);
      closeActiveTimerQuery();
      const cpuMs = performance.now() - c0;

      if (firstFrameMs === null) firstFrameMs = performance.now() - tBoot0;
      lastDraws = frameDraws;
      lastVerts = frameVerts;
      for (const k of Object.keys(passStats)) {
        passStats[k].lastVerts = passStats[k].verts;
      }

      if (prevNow > 0) {
        const dt = now - prevNow;
        if (dt > 1 && dt < 250) {
          rollingDt.push(dt); rollingCpu.push(cpuMs); allDt.push(dt);
          if (rollingDt.length > 90) { rollingDt.shift(); rollingCpu.shift(); }

          if (dt <= 16.8) vsync60++;
          else if (dt <= 33.5) vsync30++;
          else vsyncSub30++;

          const isInteracting = activePointers > 0 || (now - lastTouchTs) < 400;
          const bucket = isInteracting ? phaseStats.touch : phaseStats.idle;
          bucket.n++; bucket.dtSum += dt;

          const stBucket = curBloom < 0.22 ? stageStats.bud : curBloom <= 0.84 ? stageStats.bloom : stageStats.grand;
          stBucket.n++; stBucket.dtSum += dt;
          if (curZoom > 2.6) {
            stageStats.zoomed.n++;
            stageStats.zoomed.dtSum += dt;
          }
        }
      }
      prevNow = now;

      if (hudVisible && now - lastUi > 350 && rollingDt.length > 5) {
        lastUi = now;
        pollTimerQueries();
        const avgDt = rollingDt.reduce((a, b) => a + b, 0) / rollingDt.length;
        const sortedDt = [...rollingDt].sort((a, b) => b - a);
        const worstDt = sortedDt[Math.max(0, Math.floor(sortedDt.length * 0.02))];
        const avgCpu = rollingCpu.reduce((a, b) => a + b, 0) / rollingCpu.length;
        const wasmMb = wasmMem ? (wasmMem.buffer.byteLength / 1048576).toFixed(1) : '0.0';
        const simTag = gfxState.simLevel === 2 ? ' [N13-HW]' : gfxState.simLevel === 1 ? ' [F14-HW]' : '';

        let topPass = '';
        let topMs = -1;
        for (const name of PASS_ORDER) {
          const st = passStats[name];
          if (st && st.gpuSamples > 0) {
            const m = (st.gpuNsSum / st.gpuSamples) / 1e6;
            if (m > topMs) { topMs = m; topPass = `${name} ${m.toFixed(1)}ms`; }
          }
        }
        const geomExtra = topPass ? ` | Top:${topPass}` : '';

        pre.textContent =
          `FPS  : ${(1000 / avgDt).toFixed(1)} (1% low: ${(1000 / worstDt).toFixed(1)}) [${BUILD_VER}]${simTag}\n` +
          `FRAME: ${avgDt.toFixed(2)} ms | CPU: ${avgCpu.toFixed(2)} ms\n` +
          `GFX  : ${gfxState.tier.toUpperCase()} (${gfxState.dpr}x | ${gfxState.density}% | Rec:${PRESETS[recTier].name})\n` +
          `MEM  : WASM ${wasmMb}MB | VRAM ${(vramBytes / 1048576).toFixed(1)}MB\n` +
          `GEOM : ${lastDraws} draws | ${lastVerts.toLocaleString()} v/f${geomExtra}`;
      }
    });
  };

  // 8. Silent Adaptive FPS Governor (protects auto-detected budget phones in power-saver/thermal load)
  let govStep = 0;
  setInterval(() => {
    if (gfxState.manual || gfxState.tier === 'ultra' || gfxState.tier === 'extreme' || rollingDt.length < 60) return;
    const avgDt = rollingDt.reduce((a, b) => a + b, 0) / rollingDt.length;
    if (avgDt > 21.8 && govStep < 2) {
      govStep++;
      const nextDpr = Math.max(1.25, +(gfxState.dpr - 0.22).toFixed(2));
      const nextDens = Math.max(70, gfxState.density - 12);
      gfxState = { ...gfxState, dpr: nextDpr, density: nextDens, ps: +(gfxState.ps + 0.06).toFixed(2) };
      notifyGfx();
      rollingDt.length = 0;
    }
  }, 2600);
})();
