/* EE 301 — Phòng Thí Nghiệm Ảo v2 (Full Lucas-Nülle 0.3 kW & ActiveServo Workbench)
 * 4-Stage Workflow per Lab: 1. Đấu dây & Preset · 2. Vận hành & ActiveServo · 3. Câu hỏi đánh giá · 4. Phiếu Báo Cáo & In PDF
 * 100% Offline · Zero Dependencies · Light / Sepia / Dark Theme Aware
 */
(function () {
  "use strict";

  const APP_ID = "vlabApp";
  const TABS = [
    { id: "lab1", short: "Lab 1", label: "MBA 1φ & 3φ", guide: "lab01_mba.html" },
    { id: "lab2", short: "Lab 2", label: "Máy điện DC", guide: "lab02_dc.html" },
    { id: "lab3", short: "Lab 3", label: "Động cơ 1φ", guide: "lab03_1pha.html" },
    { id: "lab4", short: "Lab 4", label: "KĐB 3φ (P1)", guide: "lab04_kdb1.html" },
    { id: "lab5", short: "Lab 5", label: "KĐB 3φ (P2)", guide: "lab05_kdb2.html" },
    { id: "lab6", short: "Lab 6", label: "Đồng bộ 3φ", guide: "lab06_db.html" },
    { id: "lab7", short: "Lab 7", label: "Khí cụ bảo vệ", guide: "lab07_khicu.html" },
  ];

  const BENCH = {
    activeLab: "lab1",
    activeStage: "run", // wiring | run | quiz | report
    guidedOn: false,
    guidedStep: 0,
    powerOn: true,
    tripped: false,
    tripReason: "",
    rubricSafety: 10,
    time: 0,
    angle: 0,
    lastTs: 0,
    rafId: 0,
    hintOpen: false,
    wires: {},
    wiringOk: {},
    presetDone: {},
    wireMsg: {},
    selNode: null,
    quizState: {},
    safetyChecked: {
      lab1: [false, false, false], lab2: [false, false, false], lab3: [false, false, false],
      lab4: [false, false, false], lab5: [false, false, false], lab6: [false, false, false], lab7: [false, false, false],
    },
    logs: {
      lab1: [], lab2: [], lab3: [], lab4: [], lab5: [], lab6: [], lab7: [],
    },
  };

  const STATE = {
    lab1: { mode: "OC", u1: 230, loadPct: 60, vecGroup: "Yy0", balance: "sym" },
    lab2: { mode: "motor", chartView: "nM", ua: 220, ifA: 0.28, rAdd: 0, mLoad: 0.6, nDrive: 1600, rLoad: 250, polRev: false, genIfPct: 100 },
    lab3: { mode: "cap", chartView: "mI", u: 220, capUf: 12, nSet: 3250, mLoad: 0.55, loadProfile: "pump", revAux: false, f3CaOpen: false },
    lab4: { conn: "Y", chartView: "ms", phaseSeq: 1, loadType: "fly1000", mLoad: 0.5, compCap: 1, uLine: 400 },
    lab5: { subMode: "dahlander", dahConn: "D", dahLoad: "pump", twCoil: 1, rExt: 0, mLoad: 0.9, faultId: "sw2", mysteryId: null, mysteryGuess: "", mysteryMsg: "" },
    lab6: { subMode: "vcurve", ikt: 0.5, mMotor: 0.6, revSync: false, nGen: 1500, rGen: 1500, ug: 400, fg: 50.25, phaseOk: true, lampMode: "dark", thetaDeg: 0, synced: false },
    lab7: {
      subMode: "cb", ir: 1.0, multiple: 1.8, mLoad: 1.9,
      mStep1: 0.8, mStep2: 1.8, mStep3: 2.5,
      chI: true, chM: true, chN: true, chT: true,
      running: false, speedMult: 5, tSim: 0, tempC: 30, tripTime: null, history: [], lastSampleT: -1,
    },
  };

  function $(id) { return document.getElementById(id); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function safeDiv(a, b, fb) { return Math.abs(b) < 1e-9 ? (fb || 0) : a / b; }
  function fmt(v, d) { return Number.isFinite(v) ? v.toFixed(d === undefined ? 2 : d) : "—"; }
  function escHtml(s) {
    return String(s === undefined || s === null ? "" : s).replace(/[&<>"']/g, (c) => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
    ));
  }

  function getSubKey(lab) {
    if (lab === "lab1") return STATE.lab1.mode;
    if (lab === "lab2") return STATE.lab2.mode;
    if (lab === "lab3") return STATE.lab3.mode;
    if (lab === "lab4") return STATE.lab4.conn;
    if (lab === "lab5") return STATE.lab5.subMode;
    if (lab === "lab6") return STATE.lab6.subMode;
    return STATE.lab7.subMode;
  }

  function getCurrentSpec(lab) {
    const all = window.EE301_VLAB_SPECS || {};
    const labSpec = all[lab];
    if (!labSpec) return null;
    const subKey = getSubKey(lab);
    return { labSpec, subKey, sub: (labSpec.subExps && labSpec.subExps[subKey]) || null };
  }

  function themePalette() {
    const cls = document.body.classList;
    if (cls.contains("theme-dark")) {
      return { bg: "#0f172a", panel: "#111827", grid: "#243045", axis: "#94a3b8", text: "#e2e8f0", muted: "#94a3b8", blue: "#38bdf8", teal: "#2dd4bf", amber: "#fbbf24", red: "#f87171", green: "#4ade80", purple: "#a78bfa", steel: "#64748b" };
    }
    if (cls.contains("theme-sepia")) {
      return { bg: "#fbf5e6", panel: "#f4ecd8", grid: "#dfd1b0", axis: "#5c4a32", text: "#3d3121", muted: "#78664e", blue: "#0f4c81", teal: "#0f625a", amber: "#b45309", red: "#9e2a2b", green: "#2e6b3e", purple: "#6d28d9", steel: "#7c6a52" };
    }
    return { bg: "#ffffff", panel: "#f8fafc", grid: "#e2e8f0", axis: "#475569", text: "#1e293b", muted: "#64748b", blue: "#0f4c81", teal: "#0f766e", amber: "#d97706", red: "#dc2626", green: "#16a34a", purple: "#7c3aed", steel: "#64748b" };
  }

  function setupCanvas(canvas) {
    if (!canvas) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(260, Math.round(rect.width || canvas.clientWidth || 440));
    const h = Math.max(220, Math.round(rect.height || canvas.clientHeight || 295));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h, p: themePalette() };
  }

  function drawAxes(ctx, w, h, pad, xLabel, yLabel, xMin, xMax, yMin, yMax, p, opts) {
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const xMap = (x) => pad.l + ((x - xMin) / (xMax - xMin || 1)) * pw;
    const yMap = (y) => pad.t + ph - ((y - yMin) / (yMax - yMin || 1)) * ph;
    ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = p.grid; ctx.lineWidth = 1;
    ctx.font = "11px 'Segoe UI', sans-serif"; ctx.fillStyle = p.muted;
    const nx = (opts && opts.nx) || 5, ny = (opts && opts.ny) || 5;
    for (let i = 0; i <= nx; i++) {
      const xv = xMin + (i * (xMax - xMin)) / nx, x = xMap(xv);
      ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + ph); ctx.stroke();
      ctx.textAlign = "center"; ctx.fillText(Math.abs(xMax - xMin) >= 50 ? Math.round(xv).toString() : xv.toFixed(1), x, pad.t + ph + 15);
    }
    for (let i = 0; i <= ny; i++) {
      const yv = yMin + (i * (yMax - yMin)) / ny, y = yMap(yv);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + pw, y); ctx.stroke();
      ctx.textAlign = "right"; ctx.fillText(Math.abs(yMax - yMin) >= 50 ? Math.round(yv).toString() : yv.toFixed(1), pad.l - 6, y + 4);
    }
    ctx.strokeStyle = p.axis; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, pad.t + ph); ctx.lineTo(pad.l + pw, pad.t + ph); ctx.stroke();
    ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif";
    ctx.textAlign = "center"; ctx.fillText(xLabel, pad.l + pw / 2, h - 6);
    ctx.save(); ctx.translate(14, pad.t + ph / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(yLabel, 0, 0); ctx.restore();
    return { xMap, yMap, pw, ph };
  }

  function drawLegend(ctx, x, y, items, p) {
    if (!items || !items.length) return;
    ctx.save();
    ctx.font = "11px 'Segoe UI', sans-serif";
    let maxW = 0;
    items.forEach(([label]) => { maxW = Math.max(maxW, ctx.measureText(label).width); });
    const boxW = maxW + 28, boxH = items.length * 14 + 8;
    ctx.fillStyle = p.bg;
    ctx.globalAlpha = 0.88;
    ctx.fillRect(x - 6, y - 12, boxW, boxH);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = p.grid;
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 6, y - 12, boxW, boxH);
    items.forEach(([label, col], idx) => {
      const yy = y + idx * 14;
      ctx.fillStyle = col; ctx.fillRect(x, yy - 4, 12, 3);
      ctx.fillStyle = p.text; ctx.textAlign = "left"; ctx.fillText(label, x + 16, yy);
    });
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, width, label) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    if (len < 3) return;
    const ang = Math.atan2(dy, dx);
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width || 2.2;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    const hl = Math.min(10, Math.max(6, len * 0.25));
    ctx.beginPath(); ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hl * Math.cos(ang - 0.42), y2 - hl * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - hl * Math.cos(ang + 0.42), y2 - hl * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
    if (label) { ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "left"; ctx.fillText(label, x2 + 6 * Math.cos(ang), y2 + 6 * Math.sin(ang) + 4); }
    ctx.restore();
  }

  function drawRotorSchematic(ctx, cx, cy, r, rotorAng, fieldAng, p, title, subtitle) {
    ctx.save();
    ctx.strokeStyle = p.steel; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = p.axis; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, r - 9, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.strokeStyle = i % 2 === 0 ? p.blue : p.amber; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(cx + (r - 12) * Math.cos(a), cy + (r - 12) * Math.sin(a)); ctx.lineTo(cx + (r - 2) * Math.cos(a), cy + (r - 2) * Math.sin(a)); ctx.stroke();
    }
    if (fieldAng !== null && fieldAng !== undefined) {
      drawArrow(ctx, cx, cy, cx + (r - 20) * Math.cos(fieldAng), cy + (r - 20) * Math.sin(fieldAng), p.blue, 2.5, "Bs");
    }
    const rr = r * 0.56;
    ctx.fillStyle = p.panel; ctx.strokeStyle = p.teal; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = rotorAng + (i * Math.PI) / 2;
      ctx.strokeStyle = i === 0 ? p.red : p.teal; ctx.lineWidth = i === 0 ? 3.5 : 2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + (rr - 6) * Math.cos(a), cy + (rr - 6) * Math.sin(a)); ctx.stroke();
    }
    ctx.fillStyle = p.text; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
    if (title) { ctx.fillStyle = p.text; ctx.font = "bold 12px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText(title, cx, cy + r + 22); }
    if (subtitle) { ctx.fillStyle = p.muted; ctx.font = "11px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText(subtitle, cx, cy + r + 38); }
    ctx.restore();
  }

  function triggerTrip(reason, penalty) {
    if (!BENCH.tripped) {
      BENCH.tripped = true; BENCH.powerOn = false; BENCH.tripReason = reason;
      BENCH.rubricSafety = Math.max(0, BENCH.rubricSafety - (penalty || 0));
      syncPowerBarUI();
    }
  }

  function resetBench() {
    BENCH.tripped = false; BENCH.tripReason = ""; BENCH.powerOn = true; BENCH.rubricSafety = 10;
    STATE.lab6.synced = false;
    STATE.lab7.running = false; STATE.lab7.tSim = 0; STATE.lab7.tempC = 30; STATE.lab7.tripTime = null; STATE.lab7.history = []; STATE.lab7.lastSampleT = -1;
    if (STATE.lab1.mode === "SC" && STATE.lab1.u1 > 25) STATE.lab1.u1 = 15;
    if (STATE.lab2.mode !== "gen" && STATE.lab2.ifA < 0.1) STATE.lab2.ifA = 0.28;
    syncPowerBarUI(); renderActiveView();
  }

  // Exact Lab 5 Part 3 (8 fault switches × 15 pairs)
  const FAULT_DB = {
    sw2:  { label: "Sw 2 — Hở cuộn U1–U2",        u: "∞",    v: "32.4", w: "32.4", uv: "∞",   uw: "∞",   vw: "∞",   u2v2: "∞",    u2w2: "∞",    v2w2: "∞",    pe: ["∞","∞","∞","∞","∞","∞"],        i: [0.0, 1.24, 1.24], n: 1320, lvl: "warn",   msg: "Sw 2: Hở mạch cuộn U (U1–U2 = ∞ Ω)." },
    sw5:  { label: "Sw 5 — Hở cuộn V1–V2",        u: "32.4", v: "∞",    w: "32.4", uv: "∞",   uw: "∞",   vw: "∞",   u2v2: "∞",    u2w2: "∞",    v2w2: "∞",    pe: ["∞","∞","∞","∞","∞","∞"],        i: [1.22, 0.0, 1.22], n: 1330, lvl: "warn",   msg: "Sw 5: Hở mạch cuộn V (V1–V2 = ∞ Ω)." },
    sw11: { label: "Sw 11 — Chạm vỏ pha W (PE)",  u: "32.4", v: "32.4", w: "32.4", uv: "∞",   uw: "∞",   vw: "∞",   u2v2: "∞",    u2w2: "∞",    v2w2: "∞",    pe: ["∞","∞","0.4","∞","∞","32.6"],   i: [0.82, 0.82, 1.95], n: 1380, lvl: "danger", msg: "Sw 11: Chạm vỏ cuộn W (W1–PE = 0.4 Ω)!" },
    sw14: { label: "Sw 1&4 — Chập cách điện U–V", u: "32.4", v: "32.4", w: "32.4", uv: "0.3", uw: "∞",   vw: "∞",   u2v2: "64.8", u2w2: "∞",    v2w2: "∞",    pe: ["∞","∞","∞","∞","∞","∞"],        i: [2.35, 2.25, 0.82], n: 980,  lvl: "danger", msg: "Sw 1&4: Chập cách điện U1–V1 = 0.3 Ω!" },
    sw36: { label: "Sw 3&6 — Chập cách điện V–W", u: "32.4", v: "32.4", w: "32.4", uv: "∞",   uw: "∞",   vw: "0.3", u2v2: "∞",    u2w2: "∞",    v2w2: "64.8", pe: ["∞","∞","∞","∞","∞","∞"],        i: [0.82, 2.30, 2.30], n: 960,  lvl: "danger", msg: "Sw 3&6: Chập cách điện V1–W1 = 0.3 Ω!" },
    sw45: { label: "Sw 4&5 — Hở 2 pha V–W",       u: "32.4", v: "∞",    w: "∞",    uv: "∞",   uw: "∞",   vw: "∞",   u2v2: "∞",    u2w2: "∞",    v2w2: "∞",    pe: ["∞","∞","∞","∞","∞","∞"],        i: [0.0, 0.0, 0.0],    n: 0,    lvl: "danger", msg: "Sw 4&5: Hở cả hai cuộn V và W → dừng hẳn!" },
    sw58: { label: "Sw 5&8 — Hở V + Chạm đất U",  u: "32.4", v: "∞",    w: "32.4", uv: "∞",   uw: "∞",   vw: "∞",   u2v2: "∞",    u2w2: "∞",    v2w2: "∞",    pe: ["0.5","∞","∞","32.9","∞","∞"],   i: [1.85, 0.0, 1.32], n: 1120, lvl: "danger", msg: "Sw 5&8: Lỗi kép — Hở V + chạm vỏ pha U!" },
    all:  { label: "Tất cả — Hỏng toàn bộ",       u: "0.2",  v: "∞",    w: "0.2",  uv: "0.4", uw: "0.4", vw: "∞",   u2v2: "∞",    u2w2: "0.6",  v2w2: "∞",    pe: ["0.3","∞","0.3","0.5","∞","0.5"],i: [3.2, 0.0, 3.2],    n: 0,    lvl: "danger", msg: "Tất cả công tắc lỗi bật: cháy cách điện & chạm vỏ!" },
  };

  // ==================== PHYSICS CALCULATORS ====================
  function calcLab1() {
    const s = STATE.lab1, a = 1311 / 1364, rEq = 14.0, xEq = 18.5, rC = 2900, xM = 1650;
    const u1 = BENCH.powerOn ? s.u1 : 0;
    if (s.mode === "SC" && BENCH.powerOn && s.u1 > 25) {
      triggerTrip("Ngắn mạch MBA ở U1 = " + s.u1 + " V > 25 V làm cháy cầu chì (Rubric −2đ)!", 2);
      return calcLab1();
    }
    if (!BENCH.powerOn) return { u1: 0, i1: 0, u2: 0, i2: 0, i0mA: 0, p1: 0, p2: 0, s01: 0, pf: 0, vr: 0, eta: 0, ir: 0, ix: 0, rFe: rC, xH: xM, phiDeg: 0, thetaHat: 0, hHat: 0, u0Theo: 0, un: 0, unr: 0, unx: 0, level: "warn", msg: "Nguồn đang NGẮT — bật ⚡ Đóng nguồn để tiến hành đo." };

    const u0Theo = 4.44 * 1.3 * 5.5e-4 * 50 * 1364; // Exact Lab 1.1 formula (~216.5 V)
    if (s.mode === "OC" || s.mode === "IRON") {
      const sat = u1 > 120 ? 1 + Math.pow((u1 - 120) / 105, 2.3) * 0.65 : 1.0;
      const iR = safeDiv(u1, rC, 0), iX = safeDiv(u1, xM, 0) * sat;
      const i0 = Math.hypot(iR, iX), pCore = safeDiv(u1 * u1, rC, 0) * (u1 > 160 ? 1.15 : 1.0);
      const s01 = u1 * i0, pf = clamp(safeDiv(pCore, Math.max(s01, 1e-4), 0), 0, 1);
      const rFe = safeDiv(u1, Math.max(iR, 1e-5), rC), xH = safeDiv(u1, Math.max(iX, 1e-5), xM);
      const thetaHat = i0 * Math.SQRT2 * 1311, hHat = thetaHat / 0.16;
      return { u1, i1: i0, i0mA: i0 * 1000, u2: u1 / a, i2: 0, p1: pCore, p2: 0, s01, pf, vr: 0, eta: 0, ir: iR * 1000, ix: iX * 1000, rFe, xH, thetaHat, hHat, u0Theo, phiDeg: -Math.acos(pf) * 180 / Math.PI, level: "ok", msg: s.mode === "IRON" ? "Mục 1.4: IR=" + fmt(iR * 1000, 1) + " mA, IX=" + fmt(iX * 1000, 1) + " mA → RFe=" + fmt(rFe, 0) + " Ω, XH=" + fmt(xH, 0) + " Ω" : "Bảng 1.2: U0=" + fmt(u1, 0) + " V → I0=" + fmt(i0 * 1000, 1) + " mA (N₁/N₂ = 0.961)." };
    }
    if (s.mode === "SC") {
      const zEq = Math.hypot(rEq, xEq), i1 = safeDiv(u1, zEq, 0), p1 = i1 * i1 * rEq, pf = clamp(safeDiv(rEq, zEq, 0), 0, 1);
      return { u1, i1, i0mA: i1 * 1000, u2: 0, i2: i1 * a, p1, p2: 0, s01: u1 * i1, pf, vr: 0, eta: 0, rEq, xEq, zEq, u0Theo, un: (0.145 * zEq / 230) * 100, unr: (0.145 * rEq / 230) * 100, unx: (0.145 * xEq / 230) * 100, phiDeg: -Math.acos(pf) * 180 / Math.PI, level: u1 > 18 ? "warn" : "ok", msg: "Mục 1.5 SC (Iđm=0.145 A): Req=" + fmt(rEq, 1) + " Ω, Xeq=" + fmt(xEq, 1) + " Ω, un%=" + fmt(0.145 * zEq / 230 * 100, 2) + "%." };
    }
    if (s.mode === "3P") {
      const g = { Yy0: { r: 1, s: 0, n: false }, YNy0: { r: 1, s: 0, n: true }, Yz11: { r: 0.866, s: -30, n: true }, Dy5: { r: 0.577, s: -150, n: true } }[s.vecGroup] || { r: 1, s: 0, n: false };
      const uB = (u1 / Math.sqrt(3)) * g.r / a;
      let u2P = [uB, uB, uB], i1P = [0.22 * s.loadPct / 60, 0.22 * s.loadPct / 60, 0.22 * s.loadPct / 60];
      if (s.balance === "unb1") { u2P = g.n ? [uB * 0.96, uB * 1.01, uB * 1.01] : [uB * 0.72, uB * 1.18, uB * 1.14]; i1P = g.n ? [0.36, 0.20, 0.20] : [0.34, 0.16, 0.16]; }
      if (s.balance === "unb2") { u2P = g.n ? [uB * 0.95, uB * 0.96, uB * 1.02] : [uB * 0.68, uB * 0.76, uB * 1.38]; i1P = g.n ? [0.35, 0.34, 0.14] : [0.33, 0.31, 0.08]; }
      const uAvg = (u2P[0] + u2P[1] + u2P[2]) / 3, iAvg = (i1P[0] + i1P[1] + i1P[2]) / 3;
      return { u1, i1: iAvg, u2: uAvg, i2: iAvg * 0.95, i0mA: iAvg * 1000, p1: 3 * (u1 / Math.sqrt(3)) * iAvg * 0.88, p2: 3 * uAvg * iAvg * 0.82, pf: 0.88, vr: safeDiv(uB - uAvg, Math.max(uAvg, 1), 0) * 100, eta: 87.5, phiDeg: g.s, u2P, i1P, u0Theo, level: (!g.n && s.balance !== "sym") ? "warn" : "ok", msg: "MBA 3φ " + s.vecGroup + " · U2U/V/W = " + fmt(u2P[0], 0) + "/" + fmt(u2P[1], 0) + "/" + fmt(u2P[2], 0) + " V" + ((!g.n && s.balance !== "sym") ? " (⚠ Dịch điểm trung tính!)" : " (✓ Ổn định).") };
    }
    const phiLoad = s.mode === "R" ? 0 : s.mode === "L" ? 0.6435 : -0.6435;
    const i2 = 1.25 * (s.loadPct / 100), i2p = i2 / a, u2Ideal = u1 / a;
    const u2 = Math.max(0, u2Ideal - (i2p * (rEq * Math.cos(phiLoad) + xEq * Math.sin(phiLoad))) / a);
    const p2 = u2 * i2 * Math.cos(phiLoad), p1 = p2 + safeDiv(u1 * u1, rC, 0) + i2p * i2p * rEq;
    const i1 = Math.hypot(i2p * Math.cos(phiLoad) + safeDiv(u1, rC, 0), i2p * Math.sin(phiLoad) + safeDiv(u1, xM, 0));
    const pf = clamp(safeDiv(p1, Math.max(u1 * i1, 1e-4), 0), 0, 1), vr = safeDiv(u2Ideal - u2, Math.max(u2, 0.1), 0) * 100;
    return { u1, i1, i0mA: i1 * 1000, u2, i2, p1, p2, s01: u1 * i1, pf, vr, eta: safeDiv(p2, Math.max(p1, 0.1), 0) * 100, u0Theo, phiDeg: -phiLoad * 180 / Math.PI, level: s.loadPct > 105 ? "warn" : "ok", msg: "Bảng 1.3 Tải " + s.mode + ": Usec=" + fmt(u2, 1) + " V, Isec=" + fmt(i2 * 1000, 0) + " mA, VR%=" + fmt(vr, 2) + "%." };
  }

  function calcLab2() {
    const s = STATE.lab2, ra = 8.2, kPhiMax = 1.32;
    const kPhi = kPhiMax * (1 - Math.exp(-s.ifA / 0.14)) / (1 - Math.exp(-0.28 / 0.14));
    if (!BENCH.powerOn) return { ua: 0, ia: 0, ifA: 0, ea: 0, n: 0, m: 0, p1: 0, p2: 0, eta: 0, level: "warn", msg: "Nguồn đang NGẮT." };
    if (s.mode === "motor" || s.mode === "speed") {
      if (s.ua > 40 && s.ifA < 0.04) {
        triggerTrip("HỞ MẠCH KÍCH TỪ ĐỘNG CƠ DC (If ≈ 0) — Vọt tốc nguy hiểm! Rubric −6đ!", 6);
        return { ua: 0, ia: 0, ifA: 0, ea: 0, n: 0, m: 0, p1: 0, p2: 0, eta: 0, level: "danger", msg: BENCH.tripReason };
      }
      const ia = safeDiv(s.mLoad + 0.12, Math.max(kPhi, 0.08), 0);
      const ea = Math.max(0, s.ua - ia * (ra + s.rAdd)), omega = safeDiv(ea, Math.max(kPhi, 0.08), 0);
      const n = (omega * 60) / (2 * Math.PI), p1 = s.ua * ia + s.ua * s.ifA * 0.25, p2 = s.mLoad * omega;
      return { ua: s.ua, ia, ifA: s.ifA, ea, n, m: s.mLoad, p1, p2, eta: p1 > 1 ? clamp(p2 / p1 * 100, 0, 99) : 0, level: ia > 2 || n > 2400 ? "warn" : "ok", msg: "Động cơ DC: Ua=" + s.ua + " V, Ikt=" + fmt(s.ifA * 1000, 0) + " mA → n=" + fmt(n, 0) + " rpm, Ia=" + fmt(ia, 2) + " A." };
    }
    const omega = (s.nDrive * 2 * Math.PI) / 60, ifEff = s.ifA * (s.genIfPct / 100);
    const kPhiG = kPhiMax * (1 - Math.exp(-ifEff / 0.11)) / (1 - Math.exp(-0.28 / 0.11));
    const eMag = s.ifA < 0.005 ? 4.2 * (s.nDrive / 1500) : (kPhiG * omega + 4.0);
    const sign = s.polRev ? -1 : 1, ia = safeDiv(eMag, ra + Math.max(s.rLoad, 20), 0), uTerm = ia * s.rLoad, p2 = uTerm * ia;
    return { ua: sign * uTerm, ia, ifA: ifEff, ea: sign * eMag, n: s.nDrive, m: kPhiG * ia, p1: (kPhiG * ia + 0.12) * omega, p2, eta: clamp(safeDiv(p2, (kPhiG * ia + 0.12) * omega, 0) * 100, 0, 99), level: ia > 1.9 ? "warn" : "ok", msg: "Máy phát DC (" + s.genIfPct + "% Ikt" + (s.polRev ? ", ĐẢO CỰC" : "") + "): UG=" + fmt(sign * uTerm, 1) + " V, IG=" + fmt(ia, 2) + " A." };
  }

  function calcLab3TorqueAt(sVal, sObj) {
    const uRatio = sObj.u / 220;
    if (sObj.mode === "univ_dc" || sObj.mode === "univ_ac") {
      const t = (sObj.mode === "univ_dc" ? 1.55 : 1.22) * uRatio * uRatio * Math.max(0.05, 1.38 - ((1 - sVal) * 4000) / 3800);
      return { tf: t, tb: 0, tnet: t };
    }
    const sf = clamp(sVal, 0.005, 1.995), sb = clamp(2 - sVal, 0.005, 1.995);
    const tc = (sl) => (1.8 * uRatio * uRatio * (0.28 / sl)) / (Math.pow(0.16 + 0.28 / sl, 2) + 0.35 * 0.35);
    let tAux = 0;
    if (sObj.mode === "split") tAux = 0.58 * uRatio * uRatio * Math.exp(-Math.pow((1 - sVal) / 0.55, 2));
    else if (sObj.mode === "cap" && !sObj.f3CaOpen) tAux = Math.max(0, 1.05 * clamp(sObj.capUf / 14, 0, 1.35) * uRatio * uRatio * (1.2 - 0.5 * (1 - sVal)));
    return { tf: tc(sf), tb: -tc(sb), tnet: (tc(sf) - tc(sb)) + (sObj.revAux ? -1 : 1) * tAux };
  }

  function calcLab3() {
    const s = STATE.lab3, uRatio = s.u / 220;
    if (!BENCH.powerOn) return { u: 0, i: 0, n: 0, m: 0, tStart: 0, p1: 0, p2: 0, eta: 0, stalled: false, level: "warn", msg: "Nguồn đang NGẮT." };
    if (s.mode === "univ_dc" || s.mode === "univ_ac") {
      const m = (s.mode === "univ_dc" ? 1.55 : 1.22) * uRatio * uRatio * Math.max(0.08, 1.35 - s.nSet / 3900);
      const i = (0.45 + 0.85 * m) * uRatio * (s.mode === "univ_dc" ? 0.92 : 1.08), p2 = m * (s.nSet * 2 * Math.PI / 60);
      const p1 = Math.max(p2 + 28, s.u * i * (s.mode === "univ_dc" ? 1 : 0.78));
      return { u: s.u, i, n: s.nSet, m, tStart: m * 1.6, p1, p2, eta: clamp(p2 / p1 * 100, 0, 88), stalled: false, level: "ok", msg: (s.mode === "univ_dc" ? "Bảng 4.2 (DC)" : "Bảng 4.3 (AC)") + ": n=" + s.nSet + " rpm, I=" + fmt(i, 2) + " A, M=" + fmt(m, 2) + " N·m, P2=" + fmt(p2, 1) + " W." };
    }
    if (s.mode === "cap" && (s.f3CaOpen || s.capUf < 0.5)) {
      return { u: s.u, i: 3.6 * uRatio, n: 0, m: 0, tStart: 0, p1: s.u * 1.8, p2: 0, eta: 0, stalled: true, level: "danger", msg: "⚠ Ngắt cầu nối F3–CA (mất tụ khởi động) → Tst = 0! Rotor kẹt cứng!" };
    }
    const dir = s.revAux ? -1 : 1, ns = 3000;
    const n = s.mode === "cap" ? clamp(s.nSet, 2870, 2980) : Math.max(2550, Math.round(ns * (1 - clamp(s.mLoad * 0.045, 0.01, 0.14))));
    const slip = clamp((ns - n) / ns, 0.005, 0.25);
    const m = s.mode === "cap" ? clamp((slip / 0.043) * 0.92 * uRatio * uRatio, 0.08, 1.8) : s.mLoad;
    const i = (0.72 + 1.25 * m) * uRatio, p2 = m * (n * 2 * Math.PI / 60), p1 = Math.max(p2 + 30, s.u * i * 0.84);
    return { u: s.u, i, n: n * dir, m, tStart: Math.abs(calcLab3TorqueAt(1, s).tnet), p1, p2, eta: clamp(p2 / p1 * 100, 0, 88), stalled: false, level: "ok", msg: "Bảng 4.7 (" + (s.loadProfile === "pump" ? "Pump/Fan" : "Hoist Drive") + "): n=" + (n * dir) + " rpm, I=" + fmt(i, 2) + " A, M=" + fmt(m, 2) + " N·m." };
  }

  function imTheveninTorque(sl, vPh, r1, x1, r2, x2, xm, poles, freq) {
    const ns = (120 * freq) / poles, ws = (2 * Math.PI * ns) / 60;
    const vTh = vPh * (xm / Math.max(Math.hypot(r1, x1 + xm), 1e-6));
    const rTh = r1 * Math.pow(xm / Math.max(x1 + xm, 1e-6), 2), sEff = Math.max(sl, 0.002);
    const tau = safeDiv(3 * vTh * vTh * (r2 / sEff), Math.max(ws * (Math.pow(rTh + r2 / sEff, 2) + Math.pow(x1 + x2, 2)), 1e-6), 0);
    const i2 = safeDiv(vTh, Math.hypot(rTh + r2 / sEff, x1 + x2), 0);
    return { tau, i2, ns, ws, vTh, rTh, xTh: x1 };
  }

  function calcLab4() {
    const s = STATE.lab4;
    if (!BENCH.powerOn) return { uLine: 0, uPh: 0, iLine: 0, n: 0, s: 1, t: 0, p1: 0, p2: 0, q: 0, qMotor: 0, sApp: 0, pf: 0, eta: 0, level: "warn", msg: "Nguồn đang NGẮT." };
    const vPh = s.conn === "Y" ? s.uLine / Math.sqrt(3) : s.uLine;
    const st = imTheveninTorque(1.0, vPh, 36, 42, 31, 42, 520, 4, 50);
    const sm = 31 / Math.hypot(st.rTh, st.xTh + 42), tMax = imTheveninTorque(sm, vPh, 36, 42, 31, 42, 520, 4, 50).tau;
    let mEff = s.mLoad;
    if (s.loadType === "cal4") mEff = 0.85;
    if (s.loadType === "cal8") mEff = 1.55;
    let slip = 0.06, tOut = 0, stalled = false;
    if (mEff > tMax) { slip = 1; stalled = true; tOut = st.tau; }
    else { let best = 1e9; for (let sl = 0.004; sl <= sm; sl += 0.003) { const r = imTheveninTorque(sl, vPh, 36, 42, 31, 42, 520, 4, 50); if (Math.abs(r.tau - mEff) < best) { best = Math.abs(r.tau - mEff); slip = sl; tOut = r.tau; } } }
    const op = imTheveninTorque(slip, vPh, 36, 42, 31, 42, 520, 4, 50), n = st.ns * (1 - slip) * s.phaseSeq;
    const p2 = stalled ? 0 : tOut * (Math.abs(n) * 2 * Math.PI / 60), p1 = Math.max(p2 + 24 * Math.pow(vPh / 230, 2) + 3 * op.i2 * op.i2 * 67 + 12, 10);
    const qMotor = 3 * vPh * (vPh / 520) + 3 * op.i2 * op.i2 * 84;
    const qCap = 3 * (2 * Math.PI * 50) * (s.compCap * 1e-6) * s.uLine * s.uLine * 0.55;
    const qNet = qMotor - qCap, sApp = Math.hypot(p1, qNet), pf = clamp(safeDiv(p1, sApp, 0), 0, 1);
    return { uLine: s.uLine, uPh: vPh, iLine: safeDiv(sApp, Math.sqrt(3) * 400, 0), n, s: slip, t: tOut, p1, p2, q: qNet, qMotor, qCap, sApp, pf, eta: stalled ? 0 : clamp(p2 / p1 * 100, 0, 90), stalled, level: stalled ? "danger" : (qNet < 0 ? "warn" : "ok"), msg: (s.conn === "Y" ? "Sao Y" : "Tam giác Δ") + " · n=" + fmt(n, 0) + " rpm · s=" + fmt(slip * 100, 1) + "% · Q=" + fmt(qNet, 1) + " var · cosφ=" + fmt(pf, 3) + (qNet < 0 ? " (⚠ Bù thừa — phát Q lên lưới!)" : "") };
  }

  function calcLab5() {
    const s = STATE.lab5;
    if (!BENCH.powerOn && s.subMode !== "fault") return { i1: 0, i2: 0, i3: 0, n: 0, t: 0, s: 1, tMax: 0, sMax: 0, level: "warn", msg: "Nguồn đang NGẮT." };
    if (s.subMode === "fault") {
      const f = FAULT_DB[s.mysteryId || s.faultId] || FAULT_DB.sw2;
      return { i1: f.i[0], i2: f.i[1], i3: f.i[2], n: f.n, t: f.n ? 0.85 : 0, s: safeDiv(1500 - f.n, 1500, 0), tMax: 3, sMax: 0.22, fault: f, level: s.mysteryId ? "warn" : f.lvl, msg: s.mysteryId ? "🎯 CHẾ ĐỘ LỖI ẨN: Đọc 3 bảng Ohmmeter / Megohmmeter bên dưới rồi đoán công tắc lỗi!" : f.msg };
    }
    const poles = s.subMode === "dahlander" ? (s.dahConn === "D" ? 4 : 2) : (s.subMode === "two_wind" ? (s.twCoil === 1 ? 4 : 2) : 4);
    const r2 = s.subMode === "wound" ? (20 + s.rExt * 6.5) : 26;
    const st = imTheveninTorque(1, 230, 30, 38, r2, 38, 480, poles, 50), sm = clamp(r2 / Math.hypot(st.rTh, st.xTh + 38), 0.05, 1);
    const tMax = imTheveninTorque(sm, 230, 30, 38, r2, 38, 480, poles, 50).tau;
    const mReq = s.subMode === "dahlander" ? (s.dahLoad === "pump" ? (s.dahConn === "D" ? 0.42 : 1.65) : 0.9) : s.mLoad;
    let slip = 0.06, tOut = mReq, best = 1e9;
    for (let sl = 0.004; sl <= sm; sl += 0.003) { const r = imTheveninTorque(sl, 230, 30, 38, r2, 38, 480, poles, 50); if (Math.abs(r.tau - mReq) < best) { best = Math.abs(r.tau - mReq); slip = sl; tOut = r.tau; } }
    const op = imTheveninTorque(slip, 230, 30, 38, r2, 38, 480, poles, 50), i = clamp(op.i2 * 1.15, 0.3, 3.4);
    return { i1: i, i2: i, i3: i, n: st.ns * (1 - slip), t: tOut, s: slip, tMax, sMax: sm, level: "ok", msg: (s.subMode === "dahlander" ? "Dahlander " + s.dahConn + " (" + (s.dahLoad === "pump" ? "Pump/Fan → M₂/M₁ ≈ 3.9×" : "Lifting → M₂/M₁ ≈ 1.0×") + ")" : s.subMode === "two_wind" ? "2 cuộn dây — Cuộn " + s.twCoil : "Rotor dây quấn R_phụ=" + s.rExt + " Ω") + ": n=" + fmt(st.ns * (1 - slip), 0) + " rpm." };
  }

  function calcLab6() {
    const s = STATE.lab6;
    if (!BENCH.powerOn) return { vPh: 0, ea: 0, ia: 0, u2: 0, sApp: 0, deltaDeg: 0, pf: 0, pfType: "—", p: 0, q: 0, n: 0, level: "warn", msg: "Nguồn đang NGẮT." };
    if (s.subMode === "vcurve") {
      const vPh = 230, xs = 320, ea = 520 * s.ikt, pVal = Math.max(15, s.mMotor * 157.08);
      const sd = safeDiv((pVal / 3) * xs, Math.max(vPh * ea, 1), 0);
      if (sd > 0.992) return { vPh, ea, ia: 2.5, deltaDeg: 90, pf: 0.4, pfType: "Mất đồng bộ!", p: pVal, q: 0, n: 0, pullOut: true, level: "danger", msg: "⚠ Mất đồng bộ (δ > 90°)! Tăng Ikt hoặc giảm tải M!" };
      const delta = Math.asin(sd), iaRe = (ea * Math.sin(delta)) / xs, iaIm = -(vPh - ea * Math.cos(delta)) / xs;
      return { vPh, ea, ia: Math.hypot(iaRe, iaIm), iaRe, iaIm, deltaDeg: delta * 180 / Math.PI, pf: clamp(Math.cos(Math.atan2(iaIm, iaRe)), 0, 1), pfType: Math.abs(iaIm) < 0.015 ? "Unity (1.0)" : iaIm > 0 ? "Leading (phát Q)" : "Lagging (nhận Q)", p: pVal, q: -3 * vPh * iaIm, n: s.revSync ? -1500 : 1500, pullOut: false, level: delta > 1.25 ? "warn" : "ok", msg: "ĐCĐB (" + (s.revSync ? "ĐẢO CHIỀU Hình 6.11" : "Thuận Hình 6.10") + "): Ikt=" + fmt(s.ikt, 2) + " A, M=" + fmt(s.mMotor, 1) + " N·m." };
    }
    if (s.subMode === "gen") {
      const e0 = 490 * (1 - Math.exp(-s.ikt / 0.55)) * (s.nGen / 1500), i = safeDiv(e0, Math.sqrt(3) * (s.rGen + 85), 0), u2 = Math.max(0, e0 - Math.sqrt(3) * i * 85);
      return { vPh: u2 / Math.sqrt(3), ea: e0, u2, ia: i, sApp: Math.sqrt(3) * u2 * i, deltaDeg: 0, pf: 1, pfType: "Tải R", p: Math.sqrt(3) * u2 * i, q: 0, n: s.nGen, level: "ok", msg: "MFĐB Bảng 6.4–6.6: U2=" + fmt(u2, 1) + " V, I=" + fmt(i, 3) + " A, S=" + fmt(Math.sqrt(3) * u2 * i, 1) + " VA." };
    }
    const dU = Math.abs(s.ug - 400), dF = Math.abs(s.fg - 50), thN = ((s.thetaDeg % 360) + 360) % 360, dTh = Math.min(thN, 360 - thN);
    const ready = dU <= 12 && dF <= 0.35 && s.phaseOk && dTh <= 15;
    if (s.synced) {
      const pSup = 62.8, qSup = (s.ikt - 0.55) * 260, pf = clamp(safeDiv(pSup, Math.hypot(pSup, qSup), 1), 0, 1);
      return { vPh: 230, ea: 520 * s.ikt, ia: safeDiv(Math.hypot(pSup, qSup), Math.sqrt(3) * 400, 0), deltaDeg: 18, pf, pfType: qSup >= 0 ? "Quá kích từ" : "Thiếu kích từ", p: pSup, q: qSup, n: 1500, dU, dF, dTh, ready: true, level: "ok", msg: "Mục 3.2 (Đã hòa lưới, M=−0.4 N·m): P=" + fmt(pSup, 1) + " W, Q=" + fmt(qSup, 1) + " var, cosφ=" + fmt(pf, 3) + "." };
    }
    return { vPh: s.ug / Math.sqrt(3), ea: s.ug, ia: 0, deltaDeg: dTh, pf: 1, pfType: ready ? "Sẵn sàng" : "Chưa đạt", p: 0, q: 0, n: s.fg * 30, dU, dF, dTh, ready, level: ready ? "ok" : "warn", msg: ready ? "✓ ĐỦ 4 ĐIỀU KIỆN HÒA LƯỚI! Nhấn ⚡ ĐÓNG CẦU DAO!" : "Chưa đạt: |ΔU|=" + fmt(dU, 0) + "V · |Δf|=" + fmt(dF, 2) + "Hz · " + (s.phaseOk ? "Pha đúng" : "NGƯỢC PHA!") + " · |Δθ|=" + fmt(dTh, 0) + "°" };
  }

  function lab7TorqueAt(t) {
    const s = STATE.lab7;
    if (s.subMode === "ptc") return s.mLoad + (t < 20 ? 0.9 * Math.exp(-t / 12) : 0);
    return t < 30 ? s.mStep1 : t < 65 ? s.mStep2 : s.mStep3;
  }

  function stepLab7(dt) {
    const s = STATE.lab7;
    if (!s.running || !BENCH.powerOn || s.tripTime !== null) return;
    const effDt = dt * s.speedMult;
    s.tSim = Math.min(100, s.tSim + effDt);
    const mNow = lab7TorqueAt(s.tSim);
    let iCurr = 0.55 + mNow * 0.55, rPtc = 100;
    if (s.subMode === "cb") {
      iCurr = Math.max(s.ir * s.multiple * (mNow / Math.max(s.mStep2, 0.5)), 0.4);
      if (iCurr / s.ir >= 6.0 && s.tSim >= 0.08) { s.tripTime = s.tSim; s.running = false; }
      else if (iCurr / s.ir > 1.13) { s.tempC += ((30 + 95 * Math.pow(iCurr / s.ir, 1.5)) - s.tempC) * (effDt / 16); if (s.tempC >= 115) { s.tripTime = s.tSim; s.running = false; } }
      else s.tempC += (45 - s.tempC) * (effDt / 20);
    } else if (s.subMode === "ol") {
      s.tempC += ((30 + 78 * Math.pow(iCurr / s.ir, 2) * 1.15) - s.tempC) * (effDt / 24);
      if (s.tempC >= 115) { s.tripTime = s.tSim; s.running = false; }
    } else {
      iCurr = (0.65 + s.mLoad * 0.45) + (s.tSim < 22 ? 1.55 * Math.exp(-s.tSim / 12) : 0);
      s.tempC += ((35 + iCurr * iCurr * 58) - s.tempC) * (effDt / 22);
      rPtc = s.tempC < 100 ? 85 + s.tempC * 0.65 : Math.min(12000, 150 * Math.exp((s.tempC - 100) * 0.24));
      if (rPtc >= 4000) { s.tripTime = s.tSim; s.running = false; }
    }
    const nNow = s.tripTime !== null ? 0 : Math.max(950, 1480 - mNow * 65);
    if (s.tSim - s.lastSampleT >= 5.0 || s.lastSampleT < 0 || s.tripTime !== null) {
      s.lastSampleT = s.tSim;
      s.history.push({ t: s.tSim, i: iCurr, m: mNow, n: nNow, temp: s.tempC, rptc: rPtc });
      if (s.history.length > 60) s.history.shift();
    }
    if (s.tSim >= 100) s.running = false;
  }

  function calcLab7() {
    const s = STATE.lab7, mNow = lab7TorqueAt(s.tSim);
    const iCurr = s.subMode === "ptc" ? (0.65 + s.mLoad * 0.45) + (s.tSim < 22 ? 1.55 * Math.exp(-s.tSim / 12) : 0) : (s.subMode === "cb" ? s.ir * s.multiple * (mNow / Math.max(s.mStep2, 0.5)) : 0.55 + mNow * 0.55);
    const rPtc = s.tempC < 100 ? 85 + s.tempC * 0.65 : Math.min(12000, 150 * Math.exp((s.tempC - 100) * 0.24));
    const nNow = s.tripTime !== null ? 0 : Math.max(950, 1480 - mNow * 65);
    return { t: s.tSim, i: iCurr, m: mNow, n: nNow, temp: s.tempC, rptc: rPtc, tripped: s.tripTime !== null, level: s.tripTime !== null ? "danger" : s.tempC > 95 ? "warn" : "ok", msg: s.tripTime !== null ? "🔴 ĐÃ CẮT BẢO VỆ tại t = " + fmt(s.tripTime, 2) + " s!" : "Timing Diagram 100 s RMS — chỉnh biên dạng tải 3 bậc M(t) rồi nhấn ▶ Chạy 100 s." };
  }

  // ==================== CANVAS RENDERERS ====================
  function drawLab1() {
    const d = calcLab1(), s = STATE.lab1, c1 = setupCanvas($("vlabC1")), c2 = setupCanvas($("vlabC2"));
    if (c1) {
      const { ctx, w, h, p } = c1; ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2 - 8;
      if (s.mode === "3P") {
        const r = Math.min(w, h) * 0.34;
        ctx.strokeStyle = p.grid; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        ctx.font = "11px 'Segoe UI', sans-serif"; ctx.fillStyle = p.muted; ctx.textAlign = "center";
        for (let k = 0; k < 12; k++) { const a = -Math.PI / 2 + k * Math.PI / 6; ctx.fillText(k === 0 ? "12" : String(k), cx + (r + 14) * Math.cos(a), cy + (r + 14) * Math.sin(a) + 4); }
        drawArrow(ctx, cx, cy, cx, cy - r * 0.85, p.blue, 3, "U1");
        const sr = -Math.PI / 2 + (-d.phiDeg * Math.PI) / 180;
        drawArrow(ctx, cx, cy, cx + r * 0.72 * Math.cos(sr), cy + r * 0.72 * Math.sin(sr), p.teal, 3, "U2");
      } else {
        const cw = 148, ch = 114, x0 = 32, y0 = cy - ch / 2;
        ctx.strokeStyle = p.steel; ctx.lineWidth = 18; ctx.strokeRect(x0, y0, cw, ch);
        if (BENCH.powerOn && s.u1 > 5) {
          const fp = (BENCH.time * 0.8) % 1, pm = 2 * (cw + ch);
          for (let k = 0; k < 6; k++) { const ds = ((fp + k / 6) % 1) * pm; const px = ds < cw ? x0 + ds : ds < cw + ch ? x0 + cw : ds < 2 * cw + ch ? x0 + cw - (ds - cw - ch) : x0; const py = ds < cw ? y0 : ds < cw + ch ? y0 + (ds - cw) : ds < 2 * cw + ch ? y0 + ch : y0 + ch - (ds - 2 * cw - ch); ctx.fillStyle = p.amber; ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fill(); }
        }
        const px0 = Math.max(x0 + cw + 72, w * 0.68), py0 = cy + 6;
        drawArrow(ctx, px0, py0, px0 + clamp(d.u2 / 260 * 70, 28, 72), py0, p.blue, 2.5, "U2");
        drawArrow(ctx, px0, py0, px0 + 50 * Math.cos(d.phiDeg * Math.PI / 180), py0 - 50 * Math.sin(d.phiDeg * Math.PI / 180), p.amber, 2.5, s.mode === "OC" || s.mode === "IRON" ? "I0" : "I2");
      }
    }
    if (c2) {
      const { ctx, w, h, p } = c2, pad = { l: 50, r: 18, t: 26, b: 36 };
      if (s.mode === "OC" || s.mode === "IRON") {
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Dòng I0 (mA)", "U0 (V)", 0, 240, 0, 250, p);
        ctx.strokeStyle = p.blue; ctx.lineWidth = 2.6; ctx.beginPath();
        [0, 30, 60, 90, 120, 150, 180, 210, 230].forEach((u, idx) => { const sat = u > 120 ? 1 + Math.pow((u - 120) / 105, 2.3) * 0.65 : 1; const i0 = Math.hypot(u / 2900, (u / 1650) * sat) * 1000; if (idx === 0) ctx.moveTo(xMap(i0), yMap(u)); else ctx.lineTo(xMap(i0), yMap(u)); });
        ctx.stroke(); ctx.fillStyle = p.amber; ctx.beginPath(); ctx.arc(xMap(clamp(d.i0mA, 0, 240)), yMap(clamp(d.u1, 0, 250)), 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText("Bảng 1.2: Đặc tính từ hóa U0(I0)", w / 2, 15);
      } else {
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Dòng tải I2 (A)", "U2 (V)", 0, 1.5, 190, 265, p);
        [["C", p.green], ["R", p.blue], ["L", p.red]].forEach(([md, col]) => {
          ctx.strokeStyle = col; ctx.lineWidth = s.mode === md ? 3 : 1.6; ctx.beginPath();
          for (let pct = 0; pct <= 120; pct += 10) { const i2 = 1.25 * pct / 100, a = 1311 / 1364, phi = md === "R" ? 0 : md === "L" ? 0.6435 : -0.6435; const u2 = (s.u1 / a) - ((i2 / a) * (14 * Math.cos(phi) + 18.5 * Math.sin(phi))) / a; if (pct === 0) ctx.moveTo(xMap(i2), yMap(clamp(u2, 190, 265))); else ctx.lineTo(xMap(i2), yMap(clamp(u2, 190, 265))); }
          ctx.stroke();
        });
        if (BENCH.powerOn && (s.mode === "R" || s.mode === "L" || s.mode === "C")) { ctx.fillStyle = p.amber; ctx.beginPath(); ctx.arc(xMap(clamp(d.i2, 0, 1.5)), yMap(clamp(d.u2, 190, 265)), 5.5, 0, Math.PI * 2); ctx.fill(); }
        drawLegend(ctx, pad.l + 8, pad.t + 10, [["Tải C (VR âm)", p.green], ["Tải R", p.blue], ["Tải L", p.red]], p);
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText("Đặc tính ngoài U2(I2) — R / L / C", w / 2, 15);
      }
    }
  }

  function drawLab2() {
    const d = calcLab2(), s = STATE.lab2, c1 = setupCanvas($("vlabC1")), c2 = setupCanvas($("vlabC2"));
    if (c1) {
      const { ctx, w, h, p } = c1; ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      drawRotorSchematic(ctx, w * 0.44, h * 0.48, Math.min(w, h) * 0.31, BENCH.angle * (d.n / 1500) * 0.9, 0, p, s.mode === "gen" ? "Máy phát DC" : "Động cơ DC 0.3 kW", "n=" + fmt(d.n, 0) + " rpm | Ia=" + fmt(d.ia, 2) + " A");
      const gx = w - 64, gy = 46, gh = h - 102;
      ctx.fillStyle = p.panel; ctx.strokeStyle = p.grid; ctx.fillRect(gx, gy, 24, gh); ctx.strokeRect(gx, gy, 24, gh);
      ctx.fillStyle = s.ifA < 0.04 ? p.red : p.blue; ctx.fillRect(gx + 2, gy + gh * (1 - clamp(s.ifA / 0.45, 0, 1)), 20, gh * clamp(s.ifA / 0.45, 0, 1));
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText("If", gx + 12, gy - 10); ctx.fillText(fmt(s.ifA * 1000, 0) + "mA", gx + 12, gy + gh + 16);
    }
    if (c2) {
      const { ctx, w, h, p } = c2, pad = { l: 50, r: 18, t: 26, b: 36 };
      if (s.mode === "gen") {
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "IG (A)", "UG (V)", 0, 1.6, 0, 260, p);
        [1, 0.5].forEach((fr, idx) => { const e0 = 490 * (1 - Math.exp(-(s.ifA * fr) / 0.11)) * (s.nDrive / 1500); ctx.strokeStyle = idx === 0 ? p.blue : p.amber; ctx.lineWidth = 2.4; ctx.beginPath(); for (let ig = 0; ig <= 1.6; ig += 0.1) { const u = Math.max(0, e0 - ig * 8.2); if (ig === 0) ctx.moveTo(xMap(ig), yMap(clamp(u, 0, 260))); else ctx.lineTo(xMap(ig), yMap(clamp(u, 0, 260))); } ctx.stroke(); });
        drawLegend(ctx, pad.l + 8, pad.t + 10, [["100% Ikt (Bảng 2.6)", p.blue], ["50% Ikt (Bảng 2.7)", p.amber]], p);
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText("Đặc tính ngoài UG(IG) — Máy phát DC", w / 2, 15);
      } else if (s.chartView === "4ch") {
        // Mục 1.3: 4-channel normalized load characteristics (η, P2, Ia, n)
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Mô-men tải M (N·m)", "Chuẩn hóa (%) / Tốc độ", 0, 1.6, 0, 100, p);
        const kPhi = 1.32 * (1 - Math.exp(-Math.max(s.ifA, 0.05) / 0.14)) / (1 - Math.exp(-0.28 / 0.14));
        const curves = [
          ["η (%)", p.green, (m) => { const ia = (m + 0.12) / kPhi, n = Math.max(0, (s.ua - ia * (8.2 + s.rAdd)) / kPhi * 60 / (2 * Math.PI)), p2 = m * n * 2 * Math.PI / 60; return clamp(p2 / Math.max(s.ua * ia + 15, 1) * 100, 0, 100); }],
          ["P2 (/3W)", p.blue, (m) => { const ia = (m + 0.12) / kPhi, w = Math.max(0, (s.ua - ia * (8.2 + s.rAdd)) / kPhi); return clamp(m * w / 3, 0, 100); }],
          ["Ia (×40)", p.red, (m) => clamp(((m + 0.12) / kPhi) * 40, 0, 100)],
          ["n (/20)", p.amber, (m) => { const ia = (m + 0.12) / kPhi, n = Math.max(0, (s.ua - ia * (8.2 + s.rAdd)) / kPhi * 60 / (2 * Math.PI)); return clamp(n / 20, 0, 100); }],
        ];
        curves.forEach(([lbl, col, fn]) => { ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.beginPath(); for (let m = 0; m <= 1.6; m += 0.08) { if (m === 0) ctx.moveTo(xMap(m), yMap(fn(m))); else ctx.lineTo(xMap(m), yMap(fn(m))); } ctx.stroke(); });
        drawLegend(ctx, pad.l + 8, pad.t + 10, curves.map((c) => [c[0], c[1]]), p);
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText("Mục 1.3 ActiveServo: 4 kênh η, P2, Ia, n theo M", w / 2, 15);
      } else {
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "M (N·m)", "n (rpm)", 0, 2.0, 0, 2400, p);
        const kPhi = 1.32 * (1 - Math.exp(-Math.max(s.ifA, 0.05) / 0.14)) / (1 - Math.exp(-0.28 / 0.14));
        [[220, p.blue], [190, p.teal], [160, p.amber]].forEach(([u, col]) => { ctx.strokeStyle = col; ctx.lineWidth = Math.abs(s.ua - u) < 12 ? 2.8 : 1.5; ctx.beginPath(); for (let m = 0; m <= 2.0; m += 0.1) { const n = Math.max(0, ((u - ((m + 0.12) / kPhi) * (8.2 + s.rAdd)) / kPhi) * 60 / (2 * Math.PI)); if (m === 0) ctx.moveTo(xMap(m), yMap(clamp(n, 0, 2400))); else ctx.lineTo(xMap(m), yMap(clamp(n, 0, 2400))); } ctx.stroke(); });
        ctx.fillStyle = p.green; ctx.beginPath(); ctx.arc(xMap(clamp(d.m, 0, 2)), yMap(clamp(d.n, 0, 2400)), 5.5, 0, Math.PI * 2); ctx.fill();
        drawLegend(ctx, pad.l + 8, pad.t + 10, [["220 V", p.blue], ["190 V", p.teal], ["160 V", p.amber]], p);
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText("Bảng 2.2/2.3: Đặc tính cơ n(M)", w / 2, 15);
      }
    }
  }

  function drawLab3() {
    const d = calcLab3(), s = STATE.lab3, c1 = setupCanvas($("vlabC1")), c2 = setupCanvas($("vlabC2"));
    if (c1) {
      const { ctx, w, h, p } = c1; ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      drawRotorSchematic(ctx, w / 2, h * 0.47, Math.min(w, h) * 0.31, d.stalled ? Math.sin(BENCH.time * 30) * 0.04 : BENCH.angle * (d.n / 2000), null, p, s.mode === "cap" ? "ĐC 1φ tụ (F3–CA: " + (s.f3CaOpen ? "HỞ" : "ĐÓNG") + ")" : s.mode === "split" ? "ĐC 1φ tách pha" : "Vạn năng (" + (s.mode === "univ_dc" ? "DC" : "AC") + ")", d.stalled ? "KẸT ROTOR (Tst=0)" : "n=" + fmt(d.n, 0) + " rpm | P2=" + fmt(d.p2, 0) + " W");
    }
    if (c2) {
      const { ctx, w, h, p } = c2, pad = { l: 48, r: 18, t: 26, b: 36 };
      const { xMap, yMap } = drawAxes(ctx, w, h, pad, "n (rpm)", s.chartView === "mP2" ? "M (N·m) / P2 (÷250W)" : "M (N·m) / I (A)", s.mode.startsWith("univ") ? 1900 : 0, s.mode.startsWith("univ") ? 3600 : 3000, 0, 2.5, p);
      ctx.strokeStyle = p.teal; ctx.lineWidth = 2.6; ctx.beginPath();
      const n0 = s.mode.startsWith("univ") ? 2000 : 0, n1 = s.mode.startsWith("univ") ? 3500 : 2980;
      for (let n = n0; n <= n1; n += 80) { const m = s.mode.startsWith("univ") ? (s.mode === "univ_dc" ? 1.55 : 1.22) * Math.pow(s.u / 220, 2) * Math.max(0.08, 1.35 - n / 3900) : Math.abs(calcLab3TorqueAt(1 - n / 3000, s).tnet); if (n === n0) ctx.moveTo(xMap(n), yMap(clamp(m, 0, 2.5))); else ctx.lineTo(xMap(n), yMap(clamp(m, 0, 2.5))); }
      ctx.stroke();
      ctx.strokeStyle = s.chartView === "mP2" ? p.blue : p.amber; ctx.lineWidth = 2.1; ctx.beginPath();
      for (let n = n0; n <= n1; n += 80) { const m = s.mode.startsWith("univ") ? (s.mode === "univ_dc" ? 1.55 : 1.22) * Math.pow(s.u / 220, 2) * Math.max(0.08, 1.35 - n / 3900) : Math.abs(calcLab3TorqueAt(1 - n / 3000, s).tnet); const val = s.chartView === "mP2" ? (m * n * 2 * Math.PI / 60) / 250 : (0.45 + 0.9 * m); if (n === n0) ctx.moveTo(xMap(n), yMap(clamp(val, 0, 2.5))); else ctx.lineTo(xMap(n), yMap(clamp(val, 0, 2.5))); }
      ctx.stroke();
      drawLegend(ctx, pad.l + 8, pad.t + 10, [["M(n)", p.teal], [s.chartView === "mP2" ? "P2(n) ÷ 250W" : "I(n)", s.chartView === "mP2" ? p.blue : p.amber]], p);
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText(s.chartView === "mP2" ? "Mục 1.1.3 / 2.1: M(n) & P2(n)" : "Bảng 4.2/4.3/4.7: M(n) & I(n)", w / 2, 15);
    }
  }

  function drawLab4() {
    const d = calcLab4(), s = STATE.lab4, c1 = setupCanvas($("vlabC1")), c2 = setupCanvas($("vlabC2"));
    if (c1) {
      const { ctx, w, h, p } = c1; ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      drawRotorSchematic(ctx, w * 0.34, h * 0.48, Math.min(w, h) * 0.28, BENCH.angle * (1 - d.s) * s.phaseSeq, BENCH.angle * s.phaseSeq, p, "KĐB 3φ (" + s.conn + ")", "n=" + fmt(d.n, 0) + " rpm | s=" + fmt(d.s * 100, 1) + "%");
      const ox = w * 0.62, oy = h * 0.68, sc = Math.min(w * 0.31, 130) / Math.max(d.p1, d.qMotor, 250);
      drawArrow(ctx, ox, oy, ox + d.p1 * sc, oy, p.blue, 2.5, "P");
      drawArrow(ctx, ox + d.p1 * sc, oy, ox + d.p1 * sc, oy - d.qMotor * sc, p.red, 1.4, "");
      drawArrow(ctx, ox + d.p1 * sc, oy, ox + d.p1 * sc, oy - Math.max(d.q, -120) * sc, p.teal, 2.4, "Q");
      drawArrow(ctx, ox, oy, ox + d.p1 * sc, oy - Math.max(d.q, -120) * sc, p.amber, 2.5, "S");
    }
    if (c2) {
      const { ctx, w, h, p } = c2, pad = { l: 48, r: 18, t: 26, b: 36 };
      const vPh = s.conn === "Y" ? 400 / Math.sqrt(3) : 400;
      if (s.chartView === "p2eta") {
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "n (rpm)", "η (%) / cosφ (%) / P2 (/4W)", 0, 1500, 0, 100, p);
        let etaMax = 0, nAtMax = 0;
        const pts = [];
        for (let n = 0; n <= 1480; n += 30) {
          const sl = Math.max(0.006, (1500 - n) / 1500), op = imTheveninTorque(sl, vPh, 36, 42, 31, 42, 520, 4, 50);
          const p2 = op.tau * n * 2 * Math.PI / 60, p1 = p2 + 24 + 3 * op.i2 * op.i2 * 67 + 12, q = 3 * vPh * (vPh / 520) + 3 * op.i2 * op.i2 * 84;
          const eta = clamp(p2 / p1 * 100, 0, 99), pf = clamp(p1 / Math.hypot(p1, q) * 100, 0, 100);
          if (eta > etaMax) { etaMax = eta; nAtMax = n; }
          pts.push({ n, eta, pf, p2: clamp(p2 / 4, 0, 100) });
        }
        [["eta", p.green], ["pf", p.amber], ["p2", p.blue]].forEach(([k, col]) => { ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.beginPath(); pts.forEach((pt, i) => { if (i === 0) ctx.moveTo(xMap(pt.n), yMap(pt[k])); else ctx.lineTo(xMap(pt.n), yMap(pt[k])); }); ctx.stroke(); });
        drawLegend(ctx, pad.l + 8, pad.t + 10, [["ηmax=" + fmt(etaMax, 1) + "% @" + nAtMax + "rpm", p.green], ["cosφ (%)", p.amber], ["P2 ÷ 4W", p.blue]], p);
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText("Mục 1.2: P2(n), η(n) & cosφ(n)", w / 2, 15);
      } else if (s.chartView === "trans") {
        // Mục 1.3: Y→Δ transient n(t), I(t), M(t)
        const swN = s.loadType === "fly500" ? 500 : s.loadType === "fly1500" ? 1500 : s.loadType === "cal4" ? 1150 : s.loadType === "cal8" ? 1320 : 1000;
        const tSw = clamp(swN / 1500 * 6.5, 1.8, 7.2);
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Thời gian t (s)", "n (/15) · I (×15) · M (×20)", 0, 10, 0, 110, p);
        const ns = [], is = [], ms = [];
        for (let t = 0; t <= 10; t += 0.2) {
          const n = 1440 * (1 - Math.exp(-t / 2.2));
          const isD = t >= tSw;
          const spike = Math.abs(t - tSw) < 0.45 ? (1 - swN / 1800) * 3.8 * Math.exp(-Math.abs(t - tSw) * 5) : 0;
          const i = (isD ? 1.05 : 0.72) + (t < 1.2 ? 1.8 * Math.exp(-t) : 0) + spike;
          const m = (isD ? 1.6 : 0.65) + spike * 0.45;
          ns.push([t, clamp(n / 15, 0, 108)]); is.push([t, clamp(i * 15, 0, 108)]); ms.push([t, clamp(m * 20, 0, 108)]);
        }
        [[ns, p.blue], [is, p.red], [ms, p.green]].forEach(([arr, col]) => { ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.beginPath(); arr.forEach(([t, y], i) => { if (i === 0) ctx.moveTo(xMap(t), yMap(y)); else ctx.lineTo(xMap(t), yMap(y)); }); ctx.stroke(); });
        ctx.strokeStyle = p.amber; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(xMap(tSw), yMap(0)); ctx.lineTo(xMap(tSw), yMap(110)); ctx.stroke(); ctx.setLineDash([]);
        drawLegend(ctx, pad.l + 8, pad.t + 10, [["n(t)", p.blue], ["I(t) — xung Y→Δ", p.red], ["M(t)", p.green]], p);
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText("Mục 1.3 Quá độ Y→Δ tại " + swN + " rpm (" + s.loadType + ")", w / 2, 15);
      } else if (s.chartView === "comp") {
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "n (rpm)", "P1 / Q / S (÷5 VA)", 1000, 1500, -30, 100, p);
        const pts = [];
        for (let n = 1000; n <= 1480; n += 25) {
          const sl = Math.max(0.01, (1500 - n) / 1500), op = imTheveninTorque(sl, vPh, 36, 42, 31, 42, 520, 4, 50);
          const p1 = op.tau * n * 2 * Math.PI / 60 + 24 + 3 * op.i2 * op.i2 * 67 + 12;
          const q = 3 * vPh * (vPh / 520) + 3 * op.i2 * op.i2 * 84 - 3 * (2 * Math.PI * 50) * (s.compCap * 1e-6) * 400 * 400 * 0.55;
          pts.push({ n, p1: clamp(p1 / 5, -30, 100), q: clamp(q / 5, -30, 100), s: clamp(Math.hypot(p1, q) / 5, -30, 100) });
        }
        [["s", p.amber], ["p1", p.blue], ["q", p.teal]].forEach(([k, col]) => { ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.beginPath(); pts.forEach((pt, i) => { if (i === 0) ctx.moveTo(xMap(pt.n), yMap(pt[k])); else ctx.lineTo(xMap(pt.n), yMap(pt[k])); }); ctx.stroke(); });
        drawLegend(ctx, pad.l + 8, pad.t + 10, [["S(n)", p.amber], ["P1(n)", p.blue], ["Q(n) sau bù " + s.compCap + " μF", p.teal]], p);
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText("Mục 1.4 Bù Q: S, P1, Q (" + s.compCap + " μF/pha)", w / 2, 15);
      } else {
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "n (rpm)", "M (N·m) / s (÷20%)", 0, 1500, 0, 6.8, p);
        [["Y", p.blue], ["D", p.red]].forEach(([cn, col]) => { const vp = cn === "Y" ? 400 / Math.sqrt(3) : 400; ctx.strokeStyle = col; ctx.lineWidth = s.conn === cn ? 3 : 1.5; ctx.beginPath(); for (let n = 0; n <= 1490; n += 30) { const tau = imTheveninTorque(Math.max(0.005, (1500 - n) / 1500), vp, 36, 42, 31, 42, 520, 4, 50).tau; if (n === 0) ctx.moveTo(xMap(n), yMap(clamp(tau, 0, 6.8))); else ctx.lineTo(xMap(n), yMap(clamp(tau, 0, 6.8))); } ctx.stroke(); });
        ctx.strokeStyle = p.purple; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(xMap(0), yMap(5)); ctx.lineTo(xMap(1500), yMap(0)); ctx.stroke(); ctx.setLineDash([]);
        drawLegend(ctx, pad.l + 8, pad.t + 12, [["M(n) — Sao Y", p.blue], ["M(n) — Tam giác Δ", p.red], ["Trượt s(n)", p.purple]], p);
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText("Mục 1.2: M(n) & s(n) — So sánh Y vs Δ", w / 2, 15);
      }
    }
  }

  function drawLab5() {
    const d = calcLab5(), s = STATE.lab5, c1 = setupCanvas($("vlabC1")), c2 = setupCanvas($("vlabC2"));
    if (c1) {
      const { ctx, w, h, p } = c1; ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      if (s.subMode === "fault" && d.fault) {
        const f = d.fault;
        const rows = [["U1–U2", f.u], ["V1–V2", f.v], ["W1–W2", f.w], ["U1–V1", f.uv], ["U1–W1", f.uw], ["V1–W1", f.vw], ["U2–V2", f.u2v2], ["U2–W2", f.u2w2], ["V2–W2", f.v2w2], ["U1–PE", f.pe[0]], ["V1–PE", f.pe[1]], ["W1–PE", f.pe[2]]];
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(s.mysteryId ? "Ohmmeter / Megohmmeter (LỖI ẨN — Hãy chẩn đoán!)" : "Ohmmeter — " + f.label, w / 2, 18);
        rows.forEach((r, idx) => {
          const col = idx % 3, row = Math.floor(idx / 3), bw = (w - 44) / 3, x = 14 + col * (bw + 8), y = 30 + row * 60;
          const bad = r[1].startsWith("∞") && idx < 3 || (idx >= 3 && parseFloat(r[1]) < 1.0);
          ctx.fillStyle = p.panel; ctx.strokeStyle = bad ? p.red : p.green; ctx.lineWidth = 1.6;
          ctx.fillRect(x, y, bw, 52); ctx.strokeRect(x, y, bw, 52);
          ctx.fillStyle = p.muted; ctx.font = "bold 10px 'Segoe UI', sans-serif"; ctx.fillText(r[0], x + bw / 2, y + 18);
          ctx.fillStyle = bad ? p.red : p.green; ctx.font = "bold 13px 'Segoe UI', sans-serif"; ctx.fillText(r[1] + " Ω", x + bw / 2, y + 39);
        });
      } else {
        [d.i1, d.i2, d.i3].forEach((v, idx) => { const x = 42 + idx * 72, bh = clamp(v / 3.5, 0, 1) * (h - 110); ctx.fillStyle = p.panel; ctx.fillRect(x, 48, 44, h - 110); ctx.fillStyle = v > 2 ? p.red : [p.amber, p.green, p.blue][idx]; ctx.fillRect(x + 2, h - 62 - bh, 40, bh); ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText(fmt(v, 2) + "A", x + 22, h - 68 - bh); ctx.fillText(["I1", "I2", "I3"][idx], x + 22, h - 44); });
        drawRotorSchematic(ctx, w - 92, h * 0.45, 52, BENCH.angle * (d.n / 1500), null, p, "n=" + fmt(d.n, 0) + " rpm", "M=" + fmt(d.t, 2) + " N·m");
      }
    }
    if (c2) {
      const { ctx, w, h, p } = c2, pad = { l: 48, r: 18, t: 26, b: 36 };
      if (s.subMode === "fault") {
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Pha", "Dòng dự kiến khi cấp áp (A)", 0, 4, 0, 3.6, p, { nx: 4, ny: 4 });
        [d.i1, d.i2, d.i3].forEach((iv, idx) => { ctx.fillStyle = iv > 1.8 ? p.red : iv < 0.05 ? p.steel : p.blue; ctx.fillRect(xMap(idx + 1) - 18, yMap(clamp(iv, 0, 3.6)), 36, yMap(0) - yMap(clamp(iv, 0, 3.6))); });
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText("Bảng 5.10–5.12: Phản ứng dòng 3 pha", w / 2, 15);
      } else {
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "n (rpm)", "M (N·m) / P2 (÷150W)", 0, s.subMode === "wound" ? 1500 : 3000, 0, 3.2, p);
        const set = s.subMode === "wound" ? [[4, 20 + s.rExt * 6.5, p.amber]] : [[4, 26, p.blue], [2, 26, p.teal]];
        set.forEach(([poles, r2, col]) => {
          const ns = poles === 4 ? 1500 : 3000;
          ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.beginPath();
          for (let n = 0; n <= ns - 20; n += 50) { const tau = imTheveninTorque((ns - n) / ns, 230, 30, 38, r2, 38, 480, poles, 50).tau; if (n === 0) ctx.moveTo(xMap(n), yMap(clamp(tau, 0, 3.2))); else ctx.lineTo(xMap(n), yMap(clamp(tau, 0, 3.2))); }
          ctx.stroke();
          ctx.strokeStyle = col; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.5; ctx.beginPath();
          for (let n = 0; n <= ns - 20; n += 50) { const tau = imTheveninTorque((ns - n) / ns, 230, 30, 38, r2, 38, 480, poles, 50).tau; const p2 = (tau * n * 2 * Math.PI / 60) / 150; if (n === 0) ctx.moveTo(xMap(n), yMap(clamp(p2, 0, 3.2))); else ctx.lineTo(xMap(n), yMap(clamp(p2, 0, 3.2))); }
          ctx.stroke(); ctx.setLineDash([]);
        });
        drawLegend(ctx, pad.l + 8, pad.t + 10, [["Đường liền: M(n)", p.blue], ["Đường đứt: P2(n) ÷ 150W", p.teal]], p);
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText("Đặc tính kép M(n) & P2(n)", w / 2, 15);
      }
    }
  }

  function drawLab6() {
    const d = calcLab6(), s = STATE.lab6, c1 = setupCanvas($("vlabC1")), c2 = setupCanvas($("vlabC2"));
    if (s.subMode === "vcurve") {
      if (c1) { const { ctx, w, h, p } = c1; ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h); const ox = w * 0.25, oy = h * 0.45, sc = 0.44; drawArrow(ctx, ox, oy, ox + 230 * sc, oy, p.blue, 2.6, "V"); if (BENCH.powerOn && !d.pullOut) { const del = -d.deltaDeg * Math.PI / 180; const ex = ox + d.ea * sc * Math.cos(del), ey = oy - d.ea * sc * Math.sin(del); drawArrow(ctx, ox, oy, ex, ey, p.teal, 2.6, "EA"); drawArrow(ctx, ex, ey, ox + 230 * sc, oy, p.amber, 2, "jIaXs"); drawArrow(ctx, ox, oy, ox + d.iaRe * 140, oy - d.iaIm * 140, p.red, 2.4, "Ia"); } ctx.fillStyle = p.text; ctx.font = "bold 12px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText("Giản đồ Pha ĐCĐB (δ = " + fmt(d.deltaDeg, 1) + "°)", w / 2, h - 14); }
      if (c2) { const { ctx, w, h, p } = c2; const { xMap, yMap } = drawAxes(ctx, w, h, { l: 48, r: 18, t: 26, b: 36 }, "Ikt (A)", "Ia (A)", 0.1, 1.0, 0, 1.4, p); [[0.6, p.blue], [1.2, p.teal], [2.0, p.amber]].forEach(([mV, col]) => { const pPh = mV * 157.08 / 3; ctx.strokeStyle = col; ctx.lineWidth = Math.abs(s.mMotor - mV) < 0.25 ? 2.8 : 1.4; ctx.beginPath(); let st = false; for (let ik = 0.1; ik <= 1.0; ik += 0.02) { const ea = 520 * ik, sd = (pPh * 320) / (230 * ea); if (sd > 0.99) continue; const del = Math.asin(sd), ia = Math.hypot(230 - ea * Math.cos(-del), -ea * Math.sin(-del)) / 320; if (!st) { ctx.moveTo(xMap(ik), yMap(clamp(ia, 0, 1.4))); st = true; } else ctx.lineTo(xMap(ik), yMap(clamp(ia, 0, 1.4))); } ctx.stroke(); }); if (BENCH.powerOn && !d.pullOut) { ctx.fillStyle = p.red; ctx.beginPath(); ctx.arc(xMap(clamp(s.ikt, 0.1, 1)), yMap(clamp(d.ia, 0, 1.4)), 5.5, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText("Bảng 6.3a/b/c: V-Curve (M = 0.6 / 1.2 / 2.0 N·m)", w / 2, 15); }
      return;
    }
    if (s.subMode === "gen") {
      if (c1) { const { ctx, w, h, p } = c1; ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h); drawRotorSchematic(ctx, w / 2, h * 0.47, Math.min(w, h) * 0.31, BENCH.angle * s.nGen / 1500, 0, p, "Máy phát đồng bộ 3φ", "U2=" + fmt(d.u2, 1) + " V | S=" + fmt(d.sApp, 1) + " VA"); }
      if (c2) { const { ctx, w, h, p } = c2; const { xMap, yMap } = drawAxes(ctx, w, h, { l: 48, r: 18, t: 26, b: 36 }, "Ikt (A)", "U2 (V)", 0.1, 1.0, 0, 460, p); ctx.strokeStyle = p.blue; ctx.lineWidth = 2.6; ctx.beginPath(); for (let ik = 0.2; ik <= 0.96; ik += 0.05) { const u = 490 * (1 - Math.exp(-ik / 0.55)) * s.nGen / 1500; if (ik === 0.2) ctx.moveTo(xMap(ik), yMap(clamp(u, 0, 460))); else ctx.lineTo(xMap(ik), yMap(clamp(u, 0, 460))); } ctx.stroke(); ctx.fillStyle = p.amber; ctx.beginPath(); ctx.arc(xMap(clamp(s.ikt, 0.1, 1)), yMap(clamp(d.u2, 0, 460)), 5.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText("Bảng 6.4: Đặc tính không tải U2(Ikt)", w / 2, 15); }
      return;
    }
    // Synchronizer: 3 modes (dark / bright / darkbright) + Classical Dual V & Dual Hz gauges (Hình 6.15)
    const th = s.thetaDeg * Math.PI / 180;
    const lampAngles = s.lampMode === "dark" ? [th, th, th]
      : s.lampMode === "bright" ? [th + Math.PI, th + Math.PI, th + Math.PI]
        : [th, th + 2 * Math.PI / 3, th - 2 * Math.PI / 3];
    if (c1) {
      const { ctx, w, h, p } = c1; ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      ["H1", "H2", "H3"].forEach((lbl, idx) => {
        const lx = w * (0.25 + idx * 0.25), ly = 48;
        const glow = BENCH.powerOn && !s.synced ? Math.pow(Math.abs(Math.sin(lampAngles[idx] / 2)), 0.9) : 0;
        if (glow > 0.1) { ctx.fillStyle = "rgba(251,191,36," + (glow * 0.45).toFixed(2) + ")"; ctx.beginPath(); ctx.arc(lx, ly, 28, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = "rgb(" + Math.round(70 + glow * 185) + "," + Math.round(70 + glow * 160) + "," + Math.round(60 - glow * 30) + ")";
        ctx.strokeStyle = p.axis; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(lx, ly, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText(lbl, lx, ly + 28);
      });
      // Classical Dual Voltmeter & Dual Freq bars (Hình 6.15)
      const drawBar = (x, title, v1, v2, mn, mx, unit) => {
        ctx.fillStyle = p.panel; ctx.strokeStyle = p.grid; ctx.fillRect(x, 118, 92, 126); ctx.strokeRect(x, 118, 92, 126);
        const h1 = clamp((v1 - mn) / (mx - mn), 0, 1) * 78, h2 = clamp((v2 - mn) / (mx - mn), 0, 1) * 78;
        ctx.fillStyle = p.blue; ctx.fillRect(x + 18, 222 - h1, 20, h1);
        ctx.fillStyle = p.amber; ctx.fillRect(x + 54, 222 - h2, 20, h2);
        ctx.fillStyle = p.text; ctx.font = "bold 10px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(title, x + 46, 134); ctx.fillText(fmt(v1, unit === "Hz" ? 1 : 0) + "/" + fmt(v2, unit === "Hz" ? 1 : 0), x + 46, 238);
      };
      drawBar(18, "Vôn kế kép (V)", 400, s.synced ? 400 : s.ug, 340, 440, "V");
      drawBar(w - 110, "Tần số kép (Hz)", 50, s.synced ? 50 : s.fg, 47, 53, "Hz");
      // Center Synchroscope
      const sx = w / 2, sy = 180, sr = 48;
      ctx.strokeStyle = p.axis; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = p.green; ctx.beginPath(); ctx.arc(sx, sy - sr, 5, 0, Math.PI * 2); ctx.fill();
      drawArrow(ctx, sx, sy, sx + (sr - 9) * Math.cos(-Math.PI / 2 + (s.synced ? 0 : th)), sy + (sr - 9) * Math.sin(-Math.PI / 2 + (s.synced ? 0 : th)), d.ready || s.synced ? p.green : p.red, 3, "");
      ctx.fillStyle = p.text; ctx.font = "bold 10px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText("Hình 6.15: Cổ điển", sx, h - 10);
    }
    if (c2) {
      const { ctx, w, h, p } = c2; const { xMap, yMap } = drawAxes(ctx, w, h, { l: 44, r: 16, t: 26, b: 30 }, "ms", "V", 0, 40, -600, 600, p);
      ctx.strokeStyle = p.blue; ctx.lineWidth = 2.2; ctx.beginPath(); for (let ms = 0; ms <= 40; ms += 0.5) { const v = 400 * Math.SQRT2 * Math.sin(2 * Math.PI * 50 * ms / 1000); if (ms === 0) ctx.moveTo(xMap(ms), yMap(v)); else ctx.lineTo(xMap(ms), yMap(v)); } ctx.stroke();
      ctx.strokeStyle = p.amber; ctx.lineWidth = 2.2; ctx.beginPath(); for (let ms = 0; ms <= 40; ms += 0.5) { const v = (s.synced ? 400 : s.ug) * Math.SQRT2 * Math.sin(2 * Math.PI * (s.synced ? 50 : s.fg) * ms / 1000 + (s.synced ? 0 : th)); if (ms === 0) ctx.moveTo(xMap(ms), yMap(clamp(v, -600, 600))); else ctx.lineTo(xMap(ms), yMap(clamp(v, -600, 600))); } ctx.stroke();
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText("Lưới (xanh) vs Máy phát (vàng)", w / 2, 15);
    }
  }

  function drawLab7() {
    const d = calcLab7(), s = STATE.lab7, c1 = setupCanvas($("vlabC1")), c2 = setupCanvas($("vlabC2"));
    if (c1) {
      const { ctx, w, h, p } = c1; ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h); const cx = w / 2;
      if (s.subMode === "cb") {
        ctx.strokeStyle = p.axis; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(40, 110); ctx.lineTo(130, 110); ctx.moveTo(w - 130, 110); ctx.lineTo(w - 40, 110); ctx.stroke();
        ctx.strokeStyle = d.tripped ? p.red : p.green; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(130, 110); ctx.lineTo(d.tripped ? 195 : w - 130, d.tripped ? 58 : 110); ctx.stroke();
        ctx.strokeStyle = p.blue; ctx.lineWidth = 2.4; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(cx - 40 + k * 20, 175, 10, 0, Math.PI * 2); ctx.stroke(); }
        ctx.fillStyle = p.text; ctx.font = "bold 12px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText(d.tripped ? "CB ĐÃ CẮT MẠCH!" : "CB ĐANG ĐÓNG (I=" + fmt(d.i, 2) + " A)", cx, 36);
      } else if (s.subMode === "ol") {
        const bend = clamp((d.temp - 30) / 85, 0, 1.1) * 44;
        ctx.fillStyle = p.blue; ctx.fillRect(cx - 10, 62, 10, 120);
        ctx.strokeStyle = d.tripped ? p.red : p.amber; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(cx + 2, 182); ctx.quadraticCurveTo(cx + 2 + bend * 0.4, 120, cx + 2 + bend, 64); ctx.stroke();
        ctx.fillStyle = d.tripped ? p.red : p.green; ctx.beginPath(); ctx.arc(cx + 68, 70, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = p.text; ctx.font = "bold 12px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText(d.tripped ? "Tiếp điểm 95–96 ĐÃ MỞ!" : "Phiến lưỡng kim (T=" + fmt(d.temp, 1) + " °C)", cx, 34);
      } else {
        const tx = w * 0.32, rx = w * 0.68, ty = 52, th = 148;
        ctx.fillStyle = p.panel; ctx.strokeStyle = p.axis; ctx.lineWidth = 2; ctx.fillRect(tx - 16, ty, 32, th); ctx.strokeRect(tx - 16, ty, 32, th);
        ctx.fillStyle = d.temp > 110 ? p.red : d.temp > 90 ? p.amber : p.teal; ctx.fillRect(tx - 13, ty + th * (1 - clamp((d.temp - 20) / 115, 0, 1)), 26, th * clamp((d.temp - 20) / 115, 0, 1));
        ctx.fillRect(rx - 22, ty, 44, th); ctx.strokeRect(rx - 22, ty, 44, th);
        const rf = clamp(Math.log10(Math.max(d.rptc, 80) / 80) / Math.log10(12000 / 80), 0, 1);
        ctx.fillStyle = d.rptc >= 4000 ? p.red : p.blue; ctx.fillRect(rx - 19, ty + th * (1 - rf), 38, th * rf);
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("T=" + fmt(d.temp, 1) + "°C", tx, ty - 10); ctx.fillText("R_PTC=" + fmt(d.rptc, 0) + "Ω", rx, ty - 10);
      }
    }
    if (c2) {
      const { ctx, w, h, p } = c2, pad = { l: 48, r: 18, t: 26, b: 36 };
      const { xMap, yMap } = drawAxes(ctx, w, h, pad, "t (s, bước 5s)", "Đa kênh RMS", 0, 100, 0, 140, p);
      ctx.strokeStyle = p.red; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(xMap(0), yMap(115)); ctx.lineTo(xMap(100), yMap(115)); ctx.stroke(); ctx.setLineDash([]);
      if (s.history.length > 1) {
        const chs = [[s.chT, "temp", p.amber, 1], [s.chI, "i", p.blue, 18], [s.chM, "m", p.green, 35], [s.chN, "n", p.purple, 0.08]];
        chs.forEach(([on, k, col, sc]) => { if (!on) return; ctx.strokeStyle = col; ctx.lineWidth = 2.1; ctx.beginPath(); s.history.forEach((pt, i) => { const y = clamp((pt[k] || 0) * sc, 0, 138); if (i === 0) ctx.moveTo(xMap(pt.t), yMap(y)); else ctx.lineTo(xMap(pt.t), yMap(y)); }); ctx.stroke(); });
      }
      if (s.tripTime !== null) { ctx.strokeStyle = p.red; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(xMap(s.tripTime), yMap(0)); ctx.lineTo(xMap(s.tripTime), yMap(140)); ctx.stroke(); }
      drawLegend(ctx, pad.l + 8, pad.t + 10, [["T(°C)", p.amber], ["I(×18)", p.blue], ["M(×35)", p.green], ["n(÷12)", p.purple]], p);
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText("Timing Diagram 100 s RMS (t=" + fmt(s.tSim, 1) + " s)", w / 2, 15);
    }
  }

  // ==================== UI HELPERS ====================
  function sliderHtml(id, label, min, max, step, val, unit) {
    return '<div class="vlab-control" data-inspect="ctrl:' + escHtml(id) + '"><label for="' + id + '"><span>' + label + '</span><strong id="' + id + '_v">' + val + (unit ? " " + unit : "") + '</strong></label><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '" /></div>';
  }
  function metersHtml(items) {
    return '<div class="vlab-meters">' + items.map((it) => '<div class="vlab-meter" data-inspect="meter:' + escHtml(it[0]) + '"><div class="vlab-meter-lbl">' + it[0] + '</div><div class="vlab-meter-val">' + it[1] + '</div></div>').join("") + '</div>';
  }
  function renderRackStripHtml(lab) {
    const spec = (window.EE301_VLAB_SPECS || {})[lab];
    const cat = window.EE301_VLAB_CATALOG;
    const codes = (spec && spec.rackCodes) || [];
    if (!codes.length || !cat) return "";
    const ledCls = BENCH.powerOn ? (BENCH.tripped ? "trip" : "on") : "off";
    const cards = codes.map((code) => {
      const eq = cat.EQUIPMENT[code] || { code, name: code, category: "Module" };
      return (
        '<div class="vlab-rack-card" data-inspect="eq:' + escHtml(code) + '">' +
          '<div class="vlab-rack-top">' +
            '<span class="vlab-code-pill">' + escHtml(code) + '</span>' +
            '<span class="vlab-rack-right">' +
              '<span class="vlab-led ' + ledCls + '" title="' + (BENCH.powerOn ? "Đang có điện" : "Đang ngắt điện") + '"></span>' +
              '<button type="button" class="vlab-info-btn" data-inspect-open="eq:' + escHtml(code) + '" title="Xem giải thích thiết bị ' + escHtml(code) + '" aria-label="Thông tin ' + escHtml(code) + '">ⓘ</button>' +
            '</span>' +
          '</div>' +
          '<div class="vlab-rack-name">' + escHtml(eq.name) + '</div>' +
        '</div>'
      );
    }).join("");
    return (
      '<div class="vlab-rack-wrap no-print">' +
        '<div class="vlab-rack-head"><span>🧰 Cụm thiết bị thật Lucas-Nülle trên bàn Lab</span><span class="vlab-inspect-hint-inline">Bấm ⓘ / nhấn giữ (máy tính: di chuột / chuột phải) để xem giải thích</span></div>' +
        '<div class="vlab-rack-strip">' + cards + '</div>' +
      '</div>'
    );
  }
  function renderGuidedBar() {
    const bar = $("vlabGuidedBar");
    const btn = $("vlabGuideToggle");
    if (btn) btn.className = "btn " + (BENCH.guidedOn ? "btn-primary" : "");
    document.querySelectorAll(".vlab-guide-pulse").forEach((el) => el.classList.remove("vlab-guide-pulse"));
    if (!bar) return;
    if (!BENCH.guidedOn) { bar.innerHTML = ""; return; }
    const cat = window.EE301_VLAB_CATALOG;
    const steps = (cat && cat.GUIDED_STEPS && cat.GUIDED_STEPS[BENCH.activeLab]) || [];
    if (!steps.length) { bar.innerHTML = ""; return; }
    const idx = clamp(BENCH.guidedStep, 0, steps.length - 1);
    BENCH.guidedStep = idx;
    const st = steps[idx];
    const stageNames = { wiring: "Bước 1 · Đấu dây", run: "Bước 2 · Vận hành", quiz: "Bước 3 · Câu hỏi", report: "Bước 4 · Báo cáo" };
    bar.innerHTML =
      '<div class="vlab-guided-bar">' +
        '<div class="vgb-main">' +
          '<div class="vgb-meta"><span class="vlab-code-pill">Hướng dẫn ' + (idx + 1) + '/' + steps.length + '</span><span class="vgb-stage">' + escHtml(stageNames[st.stage] || st.stage) + '</span></div>' +
          '<div class="vgb-title">' + escHtml(st.title) + '</div>' +
          '<div class="vgb-text">' + escHtml(st.text) + '</div>' +
        '</div>' +
        '<div class="vgb-actions">' +
          '<button type="button" class="btn" id="vgbPrev" ' + (idx === 0 ? "disabled" : "") + '>← Trước</button>' +
          '<button type="button" class="btn btn-primary" id="vgbGo">🎯 Đi tới bước này</button>' +
          '<button type="button" class="btn" id="vgbNext" ' + (idx === steps.length - 1 ? "disabled" : "") + '>Tiếp →</button>' +
          '<button type="button" class="btn" id="vgbClose" title="Đóng hướng dẫn">✕ Tắt</button>' +
        '</div>' +
      '</div>';

    const applyPulse = () => {
      document.querySelectorAll(".vlab-guide-pulse").forEach((el) => el.classList.remove("vlab-guide-pulse"));
      if (BENCH.activeStage !== st.stage || !st.selector) return;
      const target = document.querySelector(st.selector);
      if (target) {
        target.classList.add("vlab-guide-pulse");
      }
    };
    applyPulse();

    const pBtn = $("vgbPrev"), nBtn = $("vgbNext"), gBtn = $("vgbGo"), cBtn = $("vgbClose");
    if (pBtn) pBtn.onclick = () => { BENCH.guidedStep = Math.max(0, idx - 1); renderGuidedBar(); };
    if (nBtn) nBtn.onclick = () => { BENCH.guidedStep = Math.min(steps.length - 1, idx + 1); renderGuidedBar(); };
    if (gBtn) gBtn.onclick = () => {
      if (BENCH.activeStage !== st.stage) {
        BENCH.activeStage = st.stage;
        renderActiveView();
      } else {
        applyPulse();
      }
      setTimeout(() => {
        const tgt = st.selector ? document.querySelector(st.selector) : null;
        if (tgt && tgt.scrollIntoView) tgt.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 60);
    };
    if (cBtn) cBtn.onclick = () => { BENCH.guidedOn = false; renderGuidedBar(); };
  }

  function renderFormulaExtras(lab, d) {
    const slot = $("vlabExtras");
    if (!slot) return;
    if (lab === "lab1" && (STATE.lab1.mode === "OC" || STATE.lab1.mode === "IRON")) {
      slot.innerHTML = '<div class="vlab-formula-strip"><span><strong>Mục 1.1:</strong> Θ̂ = Î₀·N₁ = <strong>' + fmt(d.thetaHat, 1) + ' A·vòng</strong></span><span>Ĥ = Θ̂/lFe = <strong>' + fmt(d.hHat, 0) + ' A/m</strong></span><span>U₀ lý thuyết (4.44·B̂·A·f·N) = <strong>' + fmt(d.u0Theo, 1) + ' V</strong></span><span><strong>Mục 1.4:</strong> RFe = <strong>' + fmt(d.rFe, 0) + ' Ω</strong> · XH = <strong>' + fmt(d.xH, 0) + ' Ω</strong></span></div>';
    } else if (lab === "lab1" && STATE.lab1.mode === "SC") {
      slot.innerHTML = '<div class="vlab-formula-strip"><span><strong>Mục 1.5 SC:</strong> Zeq = <strong>' + fmt(d.zEq, 1) + ' Ω</strong></span><span>Req = <strong>' + fmt(d.rEq, 1) + ' Ω</strong></span><span>Xeq = <strong>' + fmt(d.xEq, 1) + ' Ω</strong></span><span>un% = <strong>' + fmt(d.un, 2) + '%</strong> · unr% = <strong>' + fmt(d.unr, 2) + '%</strong> · unx% = <strong>' + fmt(d.unx, 2) + '%</strong></span></div>';
    } else if (lab === "lab5" && STATE.lab5.subMode === "fault") {
      slot.innerHTML = '<div class="vlab-formula-strip"><strong>🎯 Chẩn đoán lỗi ẩn:</strong> <button type="button" class="btn" id="l5MysteryBtn">🎲 Tạo lỗi ẩn ngẫu nhiên</button>' +
        (STATE.lab5.mysteryId ? ' <select id="l5GuessSel" class="btn">' + Object.keys(FAULT_DB).map((k) => '<option value="' + k + '">' + escHtml(FAULT_DB[k].label) + '</option>').join("") + '</select> <button type="button" class="btn btn-primary" id="l5GuessBtn">Kiểm tra</button>' : '') +
        (STATE.lab5.mysteryMsg ? ' <span>' + escHtml(STATE.lab5.mysteryMsg) + '</span>' : '') + '</div>';
      const mb = $("l5MysteryBtn"); if (mb) mb.onclick = () => { const keys = Object.keys(FAULT_DB); STATE.lab5.mysteryId = keys[Math.floor(Math.random() * keys.length)]; STATE.lab5.mysteryMsg = "Đã tạo lỗi ẩn — đọc Ohmmeter ở biểu đồ trái và chọn đáp án!"; renderMetersAndStatus(); };
      const gb = $("l5GuessBtn"); if (gb) gb.onclick = () => { const g = $("l5GuessSel").value; STATE.lab5.mysteryMsg = g === STATE.lab5.mysteryId ? "✅ CHÍNH XÁC! (" + FAULT_DB[g].label + ")" : "✗ Sai rồi! Thử đối chiếu lại cặp điện trở ∞ / 0 Ω."; if (g === STATE.lab5.mysteryId) STATE.lab5.mysteryId = null; renderMetersAndStatus(); };
    } else {
      slot.innerHTML = "";
    }
  }

  function renderChartToolbar(lab) {
    const slot = $("vlabChartTabs");
    if (!slot) return;
    let opts = null, cur = "", onPick = null;
    if (lab === "lab2" && STATE.lab2.mode !== "gen") {
      opts = [["nM", "n(M) Ua=220/190/160V"], ["4ch", "Mục 1.3: 4 kênh η, P2, Ia, n"]];
      cur = STATE.lab2.chartView; onPick = (k) => { STATE.lab2.chartView = k; };
    } else if (lab === "lab3") {
      opts = [["mI", "M(n) & I(n)"], ["mP2", "M(n) & P2(n)"]];
      cur = STATE.lab3.chartView; onPick = (k) => { STATE.lab3.chartView = k; };
    } else if (lab === "lab4") {
      opts = [["ms", "1.2 M(n) & s(n)"], ["p2eta", "1.2 P2, η & cosφ"], ["trans", "1.3 Quá độ Y→Δ"], ["comp", "1.4 Bù Q (S/P1/Q)"]];
      cur = STATE.lab4.chartView; onPick = (k) => { STATE.lab4.chartView = k; };
    }
    if (!opts) { slot.innerHTML = ""; return; }
    slot.innerHTML = '<div class="vlab-chart-tabs">' + opts.map(([k, l]) => '<button type="button" class="btn' + (cur === k ? " btn-primary" : "") + '" data-cv="' + k + '">' + l + '</button>').join("") + '</div>';
    slot.querySelectorAll("[data-cv]").forEach((b) => { b.onclick = () => { onPick(b.dataset.cv); renderChartToolbar(lab); drawActiveLab(); }; });
  }

  function getLogRow(lab) {
    if (lab === "lab1") { const d = calcLab1(); return (STATE.lab1.mode === "3P" && d.u2P) ? { To: STATE.lab1.vecGroup, Tai: STATE.lab1.balance, U2U: fmt(d.u2P[0], 1), U2V: fmt(d.u2P[1], 1), U2W: fmt(d.u2P[2], 1), I1U: fmt(d.i1P[0], 2), I1V: fmt(d.i1P[1], 2), I1W: fmt(d.i1P[2], 2) } : { Mode: STATE.lab1.mode, U1_V: fmt(d.u1, 1), I1_mA: fmt(d.i0mA, 1), U2_V: fmt(d.u2, 1), I2_mA: fmt(d.i2 * 1000, 0), P1_W: fmt(d.p1, 1), PF: fmt(d.pf, 3), VR_pct: fmt(d.vr, 2) }; }
    if (lab === "lab2") { const d = calcLab2(); return { Mode: STATE.lab2.mode, U_V: fmt(d.ua, 1), I_A: fmt(d.ia, 2), Ikt_mA: fmt(d.ifA * 1000, 0), n_rpm: fmt(d.n, 0), M_Nm: fmt(d.m, 2), P2_W: fmt(d.p2, 1) }; }
    if (lab === "lab3") { const d = calcLab3(); return { Mode: STATE.lab3.mode, U_V: fmt(d.u, 0), n_rpm: fmt(d.n, 0), I_A: fmt(d.i, 2), M_Nm: fmt(d.m, 2), P2_W: fmt(d.p2, 1), Eta_pct: fmt(d.eta, 1) }; }
    if (lab === "lab4") { const d = calcLab4(); return { Conn: STATE.lab4.conn, M_Nm: fmt(d.t, 2), n_rpm: fmt(d.n, 0), I_A: fmt(d.iLine, 2), Upha_V: fmt(d.uPh, 0), Q_var: fmt(d.q, 1), PF: fmt(d.pf, 3), Eta_pct: fmt(d.eta, 1) }; }
    if (lab === "lab5") { const d = calcLab5(); return (STATE.lab5.subMode === "fault" && d.fault) ? { CongTac: d.fault.label, U1_U2: d.fault.u, V1_V2: d.fault.v, W1_W2: d.fault.w, U1_V1: d.fault.uv, U1_W1: d.fault.uw, V1_W1: d.fault.vw, U1_PE: d.fault.pe[0], W1_PE: d.fault.pe[2] } : { Mode: STATE.lab5.subMode, n_rpm: fmt(d.n, 0), M_Nm: fmt(d.t, 2), I_A: fmt(d.i1, 2), s_pct: fmt(d.s * 100, 1) }; }
    if (lab === "lab6") { const d = calcLab6(); return STATE.lab6.subMode === "gen" ? { Ikt_A: fmt(STATE.lab6.ikt, 2), n_rpm: STATE.lab6.nGen, R_Ohm: STATE.lab6.rGen, U2_V: fmt(d.u2, 1), I_A: fmt(d.ia, 3), S_VA: fmt(d.sApp, 1) } : STATE.lab6.subMode === "sync" && STATE.lab6.synced ? { Bang6_7: "M=-0.4Nm", Ikt_A: fmt(STATE.lab6.ikt, 2), P_W: fmt(d.p, 1), Q_var: fmt(d.q, 1), PF: fmt(d.pf, 3) } : { Bang: "6.1-6.3", M_Nm: fmt(STATE.lab6.mMotor, 2), Ikt_A: fmt(STATE.lab6.ikt, 2), Ia_A: fmt(d.ia, 3), PF: fmt(d.pf, 3), Type: d.pfType }; }
    const d = calcLab7(); return { Mode: STATE.lab7.subMode, t_s: fmt(d.t, 1), I_A: fmt(d.i, 2), M_Nm: fmt(d.m, 2), n_rpm: fmt(d.n, 0), T_C: fmt(d.temp, 1), R_PTC_Ohm: fmt(d.rptc, 0), Trip: d.tripped ? "YES" : "NO" };
  }

  function autoSweep(lab) {
    if (!BENCH.powerOn) { BENCH.powerOn = true; BENCH.tripped = false; syncPowerBarUI(); }
    const log = [];
    if (lab === "lab1") { const s = STATE.lab1; if (s.mode === "OC" || s.mode === "IRON") { const p = s.u1; [0, 30, 60, 90, 120, 150, 180, 210, 230].forEach((u) => { s.u1 = u; log.push(getLogRow("lab1")); }); s.u1 = p; } else if (s.mode === "3P") { const p = s.balance; ["sym", "unb1", "unb2"].forEach((b) => { s.balance = b; log.push(getLogRow("lab1")); }); s.balance = p; } else { const p = s.mode; ["OC", "R", "C", "L"].forEach((m) => { s.mode = m; log.push(getLogRow("lab1")); }); s.mode = p; } }
    else if (lab === "lab2") { const s = STATE.lab2; if (s.mode === "gen") { const pn = s.nDrive, pi = s.ifA; [2000, 1800, 1600, 1400, 1200].forEach((n) => { const row = { n_rpm: n }; [0.04, 0.07, 0.09, 0.13].forEach((ik) => { s.nDrive = n; s.ifA = ik; row["Ikt_" + Math.round(ik * 1000) + "mA_V"] = fmt(Math.abs(calcLab2().ua), 1); }); log.push(row); }); s.nDrive = pn; s.ifA = pi; } else if (s.mode === "speed") { const p = s.ua; [220, 190, 160].forEach((u) => { s.ua = u; log.push(getLogRow("lab2")); }); s.ua = p; } else { const p = s.mLoad; [0.2, 0.4, 0.6, 0.8, 1.0, 1.2].forEach((m) => { s.mLoad = m; log.push(getLogRow("lab2")); }); s.mLoad = p; } }
    else if (lab === "lab3") { const s = STATE.lab3, p = s.nSet; (s.mode.startsWith("univ") ? [3500, 3250, 3000, 2750, 2500, 2250, 2000] : [2980, 2950, 2930, 2900, 2870]).forEach((n) => { s.nSet = n; log.push(getLogRow("lab3")); }); s.nSet = p; }
    else if (lab === "lab4") { const s = STATE.lab4, p = s.mLoad; (s.conn === "Y" ? [0, 0.1, 0.3, 0.5, 0.7, 0.9] : [0, 0.5, 1, 1.5, 2, 2.5]).forEach((m) => { s.mLoad = m; log.push(getLogRow("lab4")); }); s.mLoad = p; }
    else if (lab === "lab5") { const s = STATE.lab5; if (s.subMode === "fault") { const p = s.faultId; Object.keys(FAULT_DB).forEach((id) => { s.faultId = id; log.push(getLogRow("lab5")); }); s.faultId = p; } else if (s.subMode === "wound") { const p = s.rExt; [0, 2, 4, 6, 9, 12].forEach((r) => { s.rExt = r; log.push(getLogRow("lab5")); }); s.rExt = p; } else { const p = s.dahConn; ["D", "YY"].forEach((c) => { s.dahConn = c; log.push(getLogRow("lab5")); }); s.dahConn = p; } }
    else if (lab === "lab6") { const s = STATE.lab6, p = s.ikt; [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.95].forEach((ik) => { s.ikt = ik; log.push(getLogRow("lab6")); }); s.ikt = p; }
    else { STATE.lab7.history.forEach((pt) => log.push({ Mode: STATE.lab7.subMode, t_s: fmt(pt.t, 1), I_A: fmt(pt.i, 2), M_Nm: fmt(pt.m, 2), n_rpm: fmt(pt.n, 0), T_C: fmt(pt.temp, 1), R_PTC_Ohm: fmt(pt.rptc, 0), Trip: STATE.lab7.tripTime !== null && pt.t >= STATE.lab7.tripTime - 0.1 ? "YES" : "NO" })); if (!log.length) log.push(getLogRow("lab7")); }
    BENCH.logs[lab] = BENCH.logs[lab].concat(log);
    renderLogTable(lab);
  }

  function exportCsv(lab) {
    const rows = BENCH.logs[lab];
    if (!rows.length) { alert("Bảng đo đang trống!"); return; }
    const keys = Object.keys(rows[0]);
    const csv = "\ufeff" + [keys.join(",")].concat(rows.map((r) => keys.map((k) => '"' + String(r[k]).replace(/"/g, '""') + '"').join(","))).join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" })); a.download = "EE301_" + lab + "_EIU_Report.csv";
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 200);
  }

  function renderLogTable(lab) {
    const wrap = $("vlabLogWrap"); if (!wrap) return;
    const rows = BENCH.logs[lab];
    if (!rows.length) { wrap.innerHTML = '<div style="font-size:0.84rem;color:var(--text-muted);padding:8px 0;">Chưa có dữ liệu. Nhấn <strong>⚡ Đo theo bảng báo cáo EIU</strong> để điền tự động đúng mốc trong PDF.</div>'; return; }
    const keys = Object.keys(rows[0]);
    wrap.innerHTML = '<div class="table-wrap"><table class="vlab-log-table"><thead><tr><th>#</th>' + keys.map((k) => "<th>" + escHtml(k) + "</th>").join("") + '</tr></thead><tbody>' + rows.map((r, i) => "<tr><td>" + (i + 1) + "</td>" + keys.map((k) => "<td>" + escHtml(r[k]) + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>";
  }

  function syncPowerBarUI() {
    const pBtn = $("vlabPowerBtn"), rBadge = $("vlabRubric"), pLed = $("vlabPowerLed");
    if (pBtn) { pBtn.textContent = BENCH.powerOn ? "⏻ Ngắt nguồn" : "⚡ Đóng nguồn"; pBtn.className = "btn " + (BENCH.powerOn ? "btn-done-active" : "btn-primary"); }
    if (pLed) {
      const stateCls = BENCH.tripped ? "trip" : (BENCH.powerOn ? "on" : "off");
      pLed.className = "vlab-power-status " + stateCls;
      pLed.innerHTML = '<span class="vlab-led ' + stateCls + '"></span><span>' + (BENCH.tripped ? "TRIP" : (BENCH.powerOn ? "POWER ON" : "OFF")) + '</span>';
    }
    if (rBadge) { rBadge.textContent = "🛡 Rubric an toàn: " + BENCH.rubricSafety + "/10đ"; rBadge.className = "vlab-rubric " + (BENCH.rubricSafety >= 10 ? "ok" : BENCH.rubricSafety >= 6 ? "warn" : "danger"); }
    document.querySelectorAll(".vlab-rack-card .vlab-led").forEach((el) => {
      el.className = "vlab-led " + (BENCH.tripped ? "trip" : (BENCH.powerOn ? "on" : "off"));
    });
  }

  function updateStageBadges() {
    const lab = BENCH.activeLab, spec = (window.EE301_VLAB_SPECS || {})[lab];
    const bW = $("vstWireBadge"), bQ = $("vstQuizBadge");
    if (bW) bW.textContent = BENCH.wiringOk[lab] ? "✓" : "○";
    if (bQ && spec && spec.quiz) bQ.textContent = spec.quiz.length + " câu";
    document.querySelectorAll(".vlab-stage-tab").forEach((t) => t.classList.toggle("active", t.dataset.stage === BENCH.activeStage));
  }

  function renderMetersAndStatus() {
    const lab = BENCH.activeLab, stBox = $("vlabStatus"), mBox = $("vlabMeters");
    if (!stBox || !mBox) return;
    let d, items;
    if (lab === "lab1") { d = calcLab1(); items = (STATE.lab1.mode === "3P" && d.u2P) ? [["U2U (V)", fmt(d.u2P[0], 1)], ["U2V (V)", fmt(d.u2P[1], 1)], ["U2W (V)", fmt(d.u2P[2], 1)], ["I1U (A)", fmt(d.i1P[0], 2)], ["I1V (A)", fmt(d.i1P[1], 2)], ["I1W (A)", fmt(d.i1P[2], 2)]] : [["U1 (V)", fmt(d.u1, 1)], ["I0/I1 (mA)", fmt(d.i0mA, 1)], ["U2 (V)", fmt(d.u2, 1)], ["I2 (mA)", fmt(d.i2 * 1000, 0)], ["P1 (W)", fmt(d.p1, 1)], ["cosφ", fmt(d.pf, 3)], ["VR (%)", fmt(d.vr, 2)], ["η (%)", fmt(d.eta, 1)]]; }
    else if (lab === "lab2") { d = calcLab2(); items = [["Ua/UG (V)", fmt(d.ua, 1)], ["Ia/IG (A)", fmt(d.ia, 2)], ["Ikt (mA)", fmt(d.ifA * 1000, 0)], ["E0 (V)", fmt(d.ea, 1)], ["n (rpm)", fmt(d.n, 0)], ["M (N·m)", fmt(d.m, 2)], ["P2 (W)", fmt(d.p2, 1)], ["η (%)", fmt(d.eta, 1)]]; }
    else if (lab === "lab3") { d = calcLab3(); items = [["U (V)", fmt(d.u, 0)], ["I (A)", fmt(d.i, 2)], ["n (rpm)", fmt(d.n, 0)], ["M (N·m)", fmt(d.m, 2)], ["Tst (N·m)", fmt(d.tStart, 2)], ["P2 (W)", fmt(d.p2, 1)], ["η (%)", fmt(d.eta, 1)]]; }
    else if (lab === "lab4") { d = calcLab4(); items = [["U dây (V)", fmt(d.uLine, 0)], ["I dây (A)", fmt(d.iLine, 2)], ["n (rpm)", fmt(d.n, 0)], ["s (%)", fmt(d.s * 100, 1)], ["M (N·m)", fmt(d.t, 2)], ["Q (var)", fmt(d.q, 1)], ["cosφ", fmt(d.pf, 3)], ["η (%)", fmt(d.eta, 1)]]; }
    else if (lab === "lab5") { d = calcLab5(); items = (STATE.lab5.subMode === "fault" && d.fault) ? [["U1–U2", d.fault.u + " Ω"], ["V1–V2", d.fault.v + " Ω"], ["W1–W2", d.fault.w + " Ω"], ["U1–V1", d.fault.uv + " Ω"], ["V1–W1", d.fault.vw + " Ω"], ["U1–PE", d.fault.pe[0] + " Ω"], ["W1–PE", d.fault.pe[2] + " Ω"]] : [["I1 (A)", fmt(d.i1, 2)], ["I2 (A)", fmt(d.i2, 2)], ["I3 (A)", fmt(d.i3, 2)], ["n (rpm)", fmt(d.n, 0)], ["M (N·m)", fmt(d.t, 2)], ["Tmax", fmt(d.tMax, 2)], ["smax", fmt(d.sMax, 2)]]; }
    else if (lab === "lab6") { d = calcLab6(); items = STATE.lab6.subMode === "gen" ? [["Ikt (A)", fmt(STATE.lab6.ikt, 2)], ["n (rpm)", STATE.lab6.nGen], ["U2 (V)", fmt(d.u2, 1)], ["I (A)", fmt(d.ia, 3)], ["S (VA)", fmt(d.sApp, 1)]] : (STATE.lab6.subMode === "sync" && !STATE.lab6.synced) ? [["U lưới", "400 V"], ["U phát", fmt(STATE.lab6.ug, 0) + " V"], ["f lưới", "50.00 Hz"], ["f phát", fmt(STATE.lab6.fg, 2) + " Hz"], ["|Δθ|", fmt(d.dTh || 0, 1) + "°"], ["Trạng thái", d.pfType]] : [["Ikt (A)", fmt(STATE.lab6.ikt, 2)], ["P (W)", fmt(d.p, 1)], ["Q (var)", fmt(d.q, 1)], ["Ia (A)", fmt(d.ia, 3)], ["δ (°)", fmt(d.deltaDeg, 1)], ["cosφ", fmt(d.pf, 3)]]; }
    else { d = calcLab7(); items = [["t (s)", fmt(d.t, 1)], ["I (A)", fmt(d.i, 2)], ["M (N·m)", fmt(d.m, 2)], ["n (rpm)", fmt(d.n, 0)], ["T (°C)", fmt(d.temp, 1)], ["R_PTC (Ω)", fmt(d.rptc, 0)]]; }
    mBox.innerHTML = metersHtml(items);
    const showTrip = BENCH.tripped && BENCH.tripReason;
    stBox.className = "vlab-status " + (showTrip ? "danger" : d.level || "ok");
    stBox.textContent = showTrip ? "🛑 " + BENCH.tripReason : d.msg;
    renderFormulaExtras(lab, d);
  }

  function renderControls(lab) {
    const cBox = $("vlabControls"); if (!cBox) return;
    const s = STATE[lab]; let html = "";
    if (lab === "lab1") {
      html += '<div class="vlab-control" data-inspect="ctrl:l1_mode"><label><span>Mục thí nghiệm (1. TRANSFORMER.pdf)</span></label><select id="l1_mode"><option value="OC">1.1–1.2 Không tải (OC — Bảng 1.2)</option><option value="R">1.3 Tải bóng đèn (R)</option><option value="L">1.3 Tải cuộn dây (L)</option><option value="C">1.3 Tải tụ điện (C — VR âm)</option><option value="IRON">1.4 Tổn hao sắt từ (RFe, XH)</option><option value="SC">1.5 Ngắn mạch (Iđm=0.145 A)</option><option value="3P">2.1–2.3 MBA 3 pha (Yy0/YNy0/Yz11/Dy5)</option></select></div>';
      html += sliderHtml("l1_u1", "Điện áp sơ cấp U1", 0, s.mode === "SC" ? 40 : 230, 1, s.u1, "V");
      if (s.mode === "R" || s.mode === "L" || s.mode === "C" || s.mode === "3P") html += sliderHtml("l1_load", "Mức mang tải", 0, 120, 5, s.loadPct, "%");
      if (s.mode === "3P") {
        html += '<div class="vlab-control" data-inspect="ctrl:l1_vec"><label><span>Tổ đấu dây</span></label><select id="l1_vec"><option value="Yy0">Yy0</option><option value="YNy0">YNy0</option><option value="Yz11">Yz11</option><option value="Dy5">Dy5</option></select></div>';
        html += '<div class="vlab-control" data-inspect="ctrl:l1_bal"><label><span>Tình trạng tải</span></label><select id="l1_bal"><option value="sym">Đối xứng</option><option value="unb1">1 pha lệch</option><option value="unb2">2 pha lệch</option></select></div>';
      }
    } else if (lab === "lab2") {
      html += '<div class="vlab-control" data-inspect="ctrl:l2_mode"><label><span>Mục thí nghiệm</span></label><select id="l2_mode"><option value="motor">1.1 / 1.3 Động cơ DC (Bảng 2.2)</option><option value="speed">1.2 Điều khiển tốc độ (Bảng 2.3/2.4)</option><option value="gen">2.1–2.3 Máy phát DC (Bảng 2.5–2.7)</option></select></div>';
      html += sliderHtml("l2_if", "Dòng kích từ If", 0, 0.45, 0.01, s.ifA, "A");
      if (s.mode === "gen") { html += sliderHtml("l2_n", "Tốc độ n", 1200, 2000, 100, s.nDrive, "rpm") + sliderHtml("l2_rl", "R tải", 100, 1000, 20, s.rLoad, "Ω") + '<div class="vlab-control" data-inspect="ctrl:l2_if"><label><span>Mức kích từ</span></label><select id="l2_pct"><option value="100">100% Ikt</option><option value="50">50% Ikt</option></select></div><div class="vlab-control vlab-checks" data-inspect="ctrl:l2_pol"><label><input type="checkbox" id="l2_pol" ' + (s.polRev ? "checked" : "") + '/> Đảo cực kích từ (Hình 2.6)</label></div>'; }
      else { html += sliderHtml("l2_ua", "Điện áp Ua", 0, 220, 10, s.ua, "V") + sliderHtml("l2_m", "Mô-men M", 0, 1.8, 0.1, s.mLoad, "N·m"); if (s.mode === "speed") html += sliderHtml("l2_radd", "R_phụ", 0, 40, 2, s.rAdd, "Ω"); }
    } else if (lab === "lab3") {
      html += '<div class="vlab-control" data-inspect="ctrl:l3_mode"><label><span>Mục thí nghiệm</span></label><select id="l3_mode"><option value="cap">2. Tụ khởi động/chạy (Bảng 4.7)</option><option value="split">Dây quấn phụ điện trở</option><option value="univ_dc">1.1.1 Vạn năng DC (Bảng 4.2)</option><option value="univ_ac">1.1.2 Vạn năng AC (Bảng 4.3)</option></select></div>';
      html += sliderHtml("l3_u", "Điện áp U", 120, 230, 5, s.u, "V");
      if (s.mode.startsWith("univ")) html += sliderHtml("l3_nset", "Speed Control n", 2000, 3500, 250, s.nSet, "rpm");
      else if (s.mode === "cap") { html += sliderHtml("l3_nset", "Speed Control n", 2870, 2980, 10, clamp(s.nSet, 2870, 2980), "rpm") + sliderHtml("l3_cap", "Tụ C", 0, 25, 1, s.capUf, "μF") + '<div class="vlab-control" data-inspect="ctrl:l3_lp"><label><span>Loại tải (Mục 2.3)</span></label><select id="l3_lp"><option value="pump">Pump / Fan</option><option value="hoist">Hoist Drive</option></select></div><div class="vlab-control vlab-checks" data-inspect="ctrl:l3_f3"><label><input type="checkbox" id="l3_f3" ' + (s.f3CaOpen ? "checked" : "") + '/> Ngắt cầu nối F3–CA</label></div>'; }
      else html += sliderHtml("l3_m", "Mô-men M", 0.1, 1.5, 0.05, s.mLoad, "N·m");
      if (s.mode === "cap" || s.mode === "split") html += '<div class="vlab-control vlab-checks" data-inspect="ctrl:l3_rev"><label><input type="checkbox" id="l3_rev" ' + (s.revAux ? "checked" : "") + '/> Đảo cực cuộn phụ (Hình 4.12)</label></div>';
    } else if (lab === "lab4") {
      html += '<div class="vlab-control" data-inspect="ctrl:l4_conn"><label><span>Kiểu đấu</span></label><select id="l4_conn"><option value="Y">Sao (Y — Bảng 5.2a)</option><option value="D">Tam giác (Δ — Bảng 5.2b)</option></select></div>';
      html += '<div class="vlab-control" data-inspect="ctrl:l4_load"><label><span>Tải động ActiveServo (Mục 1.3)</span></label><select id="l4_load"><option value="torque">Torque Control</option><option value="fly500">Flywheel — 500 rpm</option><option value="fly1000">Flywheel — 1000 rpm</option><option value="fly1500">Flywheel — 1500 rpm</option><option value="cal4">Calender L1 = 4</option><option value="cal8">Calender L1 = 8</option></select></div>';
      html += sliderHtml("l4_m", "Mô-men cản M", 0, 2.5, 0.1, s.mLoad, "N·m");
      html += '<div class="vlab-control" data-inspect="ctrl:l4_cap"><label><span>Tụ bù Q (Mục 1.4)</span></label><select id="l4_cap"><option value="0">0 μF/pha</option><option value="1">1 μF/pha</option><option value="2">2 μF/pha</option></select></div>';
      html += '<div class="vlab-control vlab-checks" data-inspect="ctrl:l4_rev"><label><input type="checkbox" id="l4_rev" ' + (s.phaseSeq < 0 ? "checked" : "") + '/> Đảo thứ tự 2 pha</label></div>';
    } else if (lab === "lab5") {
      html += '<div class="vlab-control" data-inspect="ctrl:l5_sub"><label><span>Mục thí nghiệm</span></label><select id="l5_sub"><option value="dahlander">1. Dahlander Δ–YY (20đ)</option><option value="two_wind">2. Hai cuộn dây riêng (20đ)</option><option value="wound">Rotor dây quấn</option><option value="fault">3. Mô phỏng 8 lỗi (10đ)</option></select></div>';
      if (s.subMode === "dahlander") html += '<div class="vlab-control" data-inspect="ctrl:l5_dah"><label><span>Cấp tốc độ</span></label><select id="l5_dah"><option value="D">Δ — 4 cực</option><option value="YY">YY — 2 cực</option></select></div><div class="vlab-control" data-inspect="ctrl:l5_dload"><label><span>Dạng tải</span></label><select id="l5_dload"><option value="pump">Pump/Fan (Bảng 3.4c)</option><option value="lift">Lifting Drive (Bảng 5.4d)</option></select></div>';
      else if (s.subMode === "two_wind") html += '<div class="vlab-control" data-inspect="ctrl:l5_tw"><label><span>Cuộn dây</span></label><select id="l5_tw"><option value="1">Cuộn 1 — 4 cực</option><option value="2">Cuộn 2 — 2 cực</option></select></div>' + sliderHtml("l5_m", "Mô-men M", 0.2, 1.8, 0.05, s.mLoad, "N·m");
      else if (s.subMode === "wound") html += sliderHtml("l5_rext", "Biến trở rotor R_phụ", 0, 12, 1, s.rExt, "Ω") + sliderHtml("l5_m", "Mô-men M", 0.2, 2.0, 0.05, s.mLoad, "N·m");
      else html += '<div class="vlab-control" data-inspect="ctrl:l5_fault"><label><span>8 công tắc lỗi (Bảng 5.10–5.12)</span></label><select id="l5_fault">' + Object.keys(FAULT_DB).map((k) => '<option value="' + k + '">' + escHtml(FAULT_DB[k].label) + '</option>').join("") + '</select></div>';
    } else if (lab === "lab6") {
      html += '<div class="vlab-control" data-inspect="ctrl:l6_sub"><label><span>Mục thí nghiệm</span></label><select id="l6_sub"><option value="vcurve">1. ĐCĐB &amp; V-Curve (20đ)</option><option value="gen">2. Máy phát ĐB (10đ)</option><option value="sync">3. Hòa đồng bộ &amp; Cấp P/Q</option></select></div>';
      if (s.subMode === "vcurve") html += sliderHtml("l6_ikt", "Dòng kích từ Ikt", 0.1, 0.95, 0.05, s.ikt, "A") + sliderHtml("l6_m", "Mô-men tải M", 0.1, 2.0, 0.1, s.mMotor, "N·m") + '<div class="vlab-control vlab-checks" data-inspect="eq:LN-SYNC"><label><input type="checkbox" id="l6_rev" ' + (s.revSync ? "checked" : "") + '/> Đảo chiều quay ĐCĐB (Hình 6.11)</label></div>';
      else if (s.subMode === "gen") html += sliderHtml("l6_ikt", "Ikt (Bảng 6.4)", 0.2, 0.95, 0.05, s.ikt, "A") + sliderHtml("l6_ng", "Tốc độ n (Bảng 6.5)", 500, 1500, 250, s.nGen, "rpm") + sliderHtml("l6_rg", "Tải R (Bảng 6.6)", 1100, 2000, 100, s.rGen, "Ω");
      else if (!s.synced) html += sliderHtml("l6_ug", "Ug", 350, 430, 1, s.ug, "V") + sliderHtml("l6_fg", "fg", 48, 52, 0.05, s.fg, "Hz") + '<div class="vlab-control" data-inspect="ctrl:l6_lamp"><label><span>Kiểu 3 đèn</span></label><select id="l6_lamp"><option value="dark">Đèn tối (Hình 6.14)</option><option value="bright">Đèn sáng</option><option value="darkbright">Sáng–Tối</option></select></div><div class="vlab-control vlab-checks" data-inspect="ctrl:l6_seq"><label><input type="checkbox" id="l6_seq" ' + (s.phaseOk ? "checked" : "") + '/> Đúng thứ tự pha lưới</label></div><button class="btn btn-primary" id="l6_syncBtn" data-inspect="ctrl:l6_syncBtn" type="button" style="width:100%;justify-content:center;">⚡ ĐÓNG CẦU DAO HÒA LƯỚI</button>';
      else html += sliderHtml("l6_ikt", "Ikt (Bảng 6.7, M=−0.4)", 0.2, 0.95, 0.05, s.ikt, "A") + '<button class="btn" id="l6_unsyncBtn" type="button" style="width:100%;justify-content:center;">⏻ Cắt khỏi lưới</button>';
    } else {
      html += '<div class="vlab-control" data-inspect="ctrl:l7_sub"><label><span>Khí cụ bảo vệ (7. APPARATUS.pdf)</span></label><select id="l7_sub"><option value="cb">1. CB bảo vệ động cơ (20đ)</option><option value="ol">2. Rơ-le nhiệt (15đ)</option><option value="ptc">3. Thermistor PTC + Flywheel (15đ)</option></select></div>';
      html += sliderHtml("l7_ir", "Dòng chỉnh định Ir", 0.6, 1.6, 0.05, s.ir, "A");
      if (s.subMode === "cb") html += sliderHtml("l7_mult", "Bội số ngắn mạch/SC (I/Ir)", 1.0, 8.0, 0.1, s.multiple, "×Ir");
      if (s.subMode === "ptc") html += sliderHtml("l7_m", "Mô-men tải M", 0.6, 2.8, 0.1, s.mLoad, "N·m");
      else html += '<div class="vlab-control" data-inspect="eq:CO3213-7X"><label><span>Biên dạng M(t) 3 bậc (Hình 5.2/5.4)</span></label><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;"><input class="btn" type="number" id="l7_m1" step="0.1" value="' + s.mStep1 + '" title="0-30s" /><input class="btn" type="number" id="l7_m2" step="0.1" value="' + s.mStep2 + '" title="30-65s" /><input class="btn" type="number" id="l7_m3" step="0.1" value="' + s.mStep3 + '" title="65-100s" /></div></div>';
      html += '<div class="vlab-control vlab-checks" data-inspect="eq:SO3636-6V" style="display:flex;gap:10px;flex-wrap:wrap;"><label><input type="checkbox" id="l7_cT" ' + (s.chT ? "checked" : "") + '/> T</label><label><input type="checkbox" id="l7_cI" ' + (s.chI ? "checked" : "") + '/> I</label><label><input type="checkbox" id="l7_cM" ' + (s.chM ? "checked" : "") + '/> M</label><label><input type="checkbox" id="l7_cN" ' + (s.chN ? "checked" : "") + '/> n</label></div>';
      html += '<div style="display:flex;gap:6px;flex-wrap:wrap;"><button class="btn btn-primary" id="l7_playBtn" data-inspect="ctrl:l7_playBtn" type="button">' + (s.running ? "⏸ Tạm dừng" : "▶ Chạy 100 s") + '</button><button class="btn" id="l7_rstBtn" type="button">↺ t=0</button><select id="l7_spd" class="btn"><option value="1">1×</option><option value="5">5×</option><option value="10">10×</option></select></div>';
    }
    cBox.innerHTML = html;

    const bindSel = (id, o, k, reb, num) => { const el = $(id); if (!el) return; el.value = String(o[k]); el.onchange = () => { o[k] = num ? Number(el.value) : el.value; if (lab === "lab7" && k === "subMode") { s.tSim = 0; s.tempC = 30; s.tripTime = null; s.history = []; s.lastSampleT = -1; s.running = false; } if (reb) renderActiveView(); else { renderChartToolbar(lab); renderMetersAndStatus(); } }; };
    const bindRng = (id, o, k, u) => { const el = $(id); if (!el) return; el.oninput = () => { o[k] = Number(el.value); const l = $(id + "_v"); if (l) l.textContent = el.value + (u ? " " + u : ""); renderMetersAndStatus(); }; };
    const bindChk = (id, o, k) => { const el = $(id); if (!el) return; el.onchange = () => { o[k] = el.checked; renderMetersAndStatus(); }; };

    if (lab === "lab1") { bindSel("l1_mode", s, "mode", true); bindSel("l1_vec", s, "vecGroup", false); bindSel("l1_bal", s, "balance", false); bindRng("l1_u1", s, "u1", "V"); bindRng("l1_load", s, "loadPct", "%"); }
    else if (lab === "lab2") { bindSel("l2_mode", s, "mode", true); bindSel("l2_pct", s, "genIfPct", false, true); bindRng("l2_if", s, "ifA", "A"); bindRng("l2_ua", s, "ua", "V"); bindRng("l2_m", s, "mLoad", "N·m"); bindRng("l2_radd", s, "rAdd", "Ω"); bindRng("l2_n", s, "nDrive", "rpm"); bindRng("l2_rl", s, "rLoad", "Ω"); bindChk("l2_pol", s, "polRev"); }
    else if (lab === "lab3") { bindSel("l3_mode", s, "mode", true); bindSel("l3_lp", s, "loadProfile", false); bindRng("l3_u", s, "u", "V"); bindRng("l3_nset", s, "nSet", "rpm"); bindRng("l3_cap", s, "capUf", "μF"); bindRng("l3_m", s, "mLoad", "N·m"); bindChk("l3_f3", s, "f3CaOpen"); bindChk("l3_rev", s, "revAux"); }
    else if (lab === "lab4") { bindSel("l4_conn", s, "conn", true); bindSel("l4_load", s, "loadType", false); bindSel("l4_cap", s, "compCap", false, true); bindRng("l4_m", s, "mLoad", "N·m"); const rv = $("l4_rev"); if (rv) rv.onchange = () => { s.phaseSeq = rv.checked ? -1 : 1; renderMetersAndStatus(); }; }
    else if (lab === "lab5") { bindSel("l5_sub", s, "subMode", true); bindSel("l5_dah", s, "dahConn", false); bindSel("l5_dload", s, "dahLoad", false); bindSel("l5_tw", s, "twCoil", false, true); bindSel("l5_fault", s, "faultId", false); bindRng("l5_rext", s, "rExt", "Ω"); bindRng("l5_m", s, "mLoad", "N·m"); }
    else if (lab === "lab6") {
      bindSel("l6_sub", s, "subMode", true); bindSel("l6_lamp", s, "lampMode", false); bindRng("l6_ikt", s, "ikt", "A"); bindRng("l6_m", s, "mMotor", "N·m"); bindRng("l6_ng", s, "nGen", "rpm"); bindRng("l6_rg", s, "rGen", "Ω"); bindRng("l6_ug", s, "ug", "V"); bindRng("l6_fg", s, "fg", "Hz"); bindChk("l6_seq", s, "phaseOk"); bindChk("l6_rev", s, "revSync");
      const sb = $("l6_syncBtn"); if (sb) sb.onclick = () => { if (calcLab6().ready) { s.synced = true; renderActiveView(); } else { triggerTrip("Đóng cầu dao hòa lưới SAI ĐIỀU KIỆN (Rubric −2đ)!", 2); renderMetersAndStatus(); } };
      const ub = $("l6_unsyncBtn"); if (ub) ub.onclick = () => { s.synced = false; renderActiveView(); };
    } else {
      bindSel("l7_sub", s, "subMode", true); bindSel("l7_spd", s, "speedMult", false, true); bindRng("l7_ir", s, "ir", "A"); bindRng("l7_mult", s, "multiple", "×Ir"); bindRng("l7_m", s, "mLoad", "N·m");
      bindChk("l7_cT", s, "chT"); bindChk("l7_cI", s, "chI"); bindChk("l7_cM", s, "chM"); bindChk("l7_cN", s, "chN");
      [["l7_m1", "mStep1"], ["l7_m2", "mStep2"], ["l7_m3", "mStep3"]].forEach(([id, k]) => { const el = $(id); if (el) el.onchange = () => { s[k] = clamp(Number(el.value) || 0, 0.2, 4.0); }; });
      const pb = $("l7_playBtn"); if (pb) pb.onclick = () => { if (!BENCH.powerOn) { BENCH.powerOn = true; BENCH.tripped = false; syncPowerBarUI(); } s.running = !s.running; pb.textContent = s.running ? "⏸ Tạm dừng" : "▶ Chạy 100 s"; };
      const rb = $("l7_rstBtn"); if (rb) rb.onclick = () => { s.running = false; s.tSim = 0; s.tempC = 30; s.tripTime = null; s.history = []; s.lastSampleT = -1; renderActiveView(); };
    }
  }

  function renderRunStage(body) {
    const lab = BENCH.activeLab;
    const info = getCurrentSpec(lab);
    const hintText = info && info.sub ? info.sub.analysisHint : "";
    body.innerHTML =
      renderRackStripHtml(lab) +
      '<div class="vlab-status ok" id="vlabStatus">Sẵn sàng vận hành bàn thử nghiệm 0.3 kW.</div>' +
      '<div class="vlab-grid">' +
        '<div class="vlab-panel"><h3 class="vlab-panel-title">🎛 Bảng điều khiển thiết bị</h3><div id="vlabControls"></div></div>' +
        '<div class="vlab-panel vlab-lcd-panel" data-inspect="eq:SO5127-1Z">' +
          '<div class="vlab-lcd-head"><h3 class="vlab-panel-title" style="margin:0;">📟 Đồng hồ đa năng RMS</h3><span class="vlab-code-pill">SO5127-1Z</span></div>' +
          '<div id="vlabMeters"></div><div id="vlabExtras"></div>' +
        '</div>' +
      '</div>' +
      '<div id="vlabChartTabs"></div>' +
      '<div class="vlab-canvas-grid">' +
        '<div class="vlab-canvas-card" data-inspect="eq:SO3636-7A"><div class="vlab-scope-head"><span>ActiveServo · PC Mode · Biểu đồ đặc tính</span><span class="vlab-code-pill">SO3636-7A</span></div><canvas id="vlabC1" height="295"></canvas></div>' +
        '<div class="vlab-canvas-card" data-inspect="eq:SO3636-7A"><div class="vlab-scope-head"><span>ActiveServo · Mô phỏng trực quan / Dao động ký</span><span class="vlab-code-pill">PC Mode</span></div><canvas id="vlabC2" height="295"></canvas></div>' +
      '</div>' +
      '<div class="vlab-panel" style="margin-top:14px;">' +
        '<div class="vlab-log-head">' +
          '<h3 class="vlab-panel-title" style="margin:0;">📋 Bảng số liệu báo cáo Lab EIU (ActiveServo Logger)</h3>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-primary" id="vlabSweepBtn" data-inspect="ctrl:vlabSweepBtn">⚡ Đo theo bảng báo cáo EIU</button>' +
            '<button type="button" class="btn" id="vlabLogBtn" data-inspect="ctrl:vlabLogBtn">📋 Ghi điểm đo</button>' +
            '<button type="button" class="btn" id="vlabHintBtn">💡 Gợi ý nhận xét</button>' +
            '<button type="button" class="btn" id="vlabClearBtn">🗑 Xóa bảng</button>' +
            '<button type="button" class="btn" id="vlabCsvBtn">📥 Xuất CSV</button>' +
          '</div>' +
        '</div>' +
        '<div class="vlab-hint-box" id="vlabHintBox" style="display:' + (BENCH.hintOpen ? "block" : "none") + ';">' + escHtml(hintText) + '</div>' +
        '<div id="vlabLogWrap"></div>' +
      '</div>';

    $("vlabLogBtn").onclick = () => { BENCH.logs[lab].push(getLogRow(lab)); renderLogTable(lab); };
    $("vlabSweepBtn").onclick = () => autoSweep(lab);
    $("vlabHintBtn").onclick = () => { BENCH.hintOpen = !BENCH.hintOpen; $("vlabHintBox").style.display = BENCH.hintOpen ? "block" : "none"; };
    $("vlabClearBtn").onclick = () => { BENCH.logs[lab] = []; renderLogTable(lab); };
    $("vlabCsvBtn").onclick = () => exportCsv(lab);
    renderControls(lab); renderChartToolbar(lab); renderMetersAndStatus(); renderLogTable(lab); drawActiveLab();
  }

  function renderActiveView() {
    const lab = BENCH.activeLab, meta = TABS.find((t) => t.id === lab) || TABS[0];
    document.querySelectorAll(".vlab-tab").forEach((b) => b.classList.toggle("active", b.dataset.lab === lab));
    const gl = $("vlabGuideLink"); if (gl) { gl.href = meta.guide; gl.textContent = "📘 Xem bài " + meta.short + " →"; }
    updateStageBadges();
    const body = $("vlabStageBody"); if (!body) return;
    const spec = (window.EE301_VLAB_SPECS || {})[lab];
    const mods = window.EE301_VLAB_MODULES;

    if (BENCH.activeStage === "wiring" && mods && spec) {
      const info = getCurrentSpec(lab);
      mods.renderWiringStage(body, lab, spec, BENCH, {
        getCadHtml: () => info && info.sub ? '<figure class="ebook-figure vlab-cad-fig"><img src="' + escHtml(info.sub.cadImg) + '" alt="' + escHtml(info.sub.cadCaption) + '" /><figcaption>' + escHtml(info.sub.cadCaption) + ' <em>(bấm phóng to)</em></figcaption></figure>' : "",
        onHazard: (msg, pen) => { triggerTrip(msg, pen); },
        onChange: updateStageBadges,
      });
    } else if (BENCH.activeStage === "quiz" && mods && spec) {
      mods.renderQuizStage(body, lab, spec, BENCH.quizState, updateStageBadges);
    } else if (BENCH.activeStage === "report" && mods && spec) {
      const info = getCurrentSpec(lab);
      mods.renderReportStage(body, lab, spec, BENCH, BENCH.logs[lab], BENCH.quizState, {
        getHint: () => (info && info.sub ? info.sub.analysisHint : ""),
        onExportCsv: () => exportCsv(lab),
      });
    } else {
      renderRunStage(body);
    }
    renderGuidedBar();
  }

  function drawActiveLab() {
    if (BENCH.activeStage !== "run") return;
    const lab = BENCH.activeLab;
    if (lab === "lab1") drawLab1();
    else if (lab === "lab2") drawLab2();
    else if (lab === "lab3") drawLab3();
    else if (lab === "lab4") drawLab4();
    else if (lab === "lab5") drawLab5();
    else if (lab === "lab6") drawLab6();
    else if (lab === "lab7") drawLab7();
  }

  function selectLab(id, updateHash) {
    if (!TABS.some((t) => t.id === id)) id = "lab1";
    BENCH.activeLab = id;
    BENCH.guidedStep = 0;
    if (window.EE301_VLAB_CATALOG && window.EE301_VLAB_CATALOG.hideInspector) window.EE301_VLAB_CATALOG.hideInspector();
    if (updateHash && window.history && window.history.replaceState) window.history.replaceState(null, "", "#" + id);
    renderActiveView();
  }

  function tick(ts) {
    if (!BENCH.lastTs) BENCH.lastTs = ts;
    const dt = Math.min(0.05, (ts - BENCH.lastTs) / 1000);
    BENCH.lastTs = ts;
    if (BENCH.powerOn && BENCH.activeStage === "run") {
      BENCH.time += dt; BENCH.angle += dt * 4.2;
      if (BENCH.activeLab === "lab6" && STATE.lab6.subMode === "sync" && !STATE.lab6.synced) {
        STATE.lab6.thetaDeg += (STATE.lab6.fg - 50) * 360 * dt;
        renderMetersAndStatus();
      }
      if (BENCH.activeLab === "lab7" && STATE.lab7.running) {
        stepLab7(dt); renderMetersAndStatus();
        if (!STATE.lab7.running && $("l7_playBtn")) $("l7_playBtn").textContent = "▶ Chạy 100 s";
      }
      drawActiveLab();
    }
    BENCH.rafId = window.requestAnimationFrame(tick);
  }

  function mount() {
    const app = $(APP_ID); if (!app) return;
    app.innerHTML =
      '<div class="vlab-powerbar no-print">' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
          '<span class="vlab-power-status on" id="vlabPowerLed"><span class="vlab-led on"></span><span>POWER ON</span></span>' +
          '<button type="button" class="btn btn-done-active" id="vlabPowerBtn" data-inspect="ctrl:vlabPowerBtn">⏻ Ngắt nguồn</button>' +
          '<button type="button" class="btn vlab-estop" id="vlabEstopBtn" data-inspect="ctrl:vlabEstopBtn">🛑 E-STOP</button>' +
          '<button type="button" class="btn" id="vlabResetBtn" data-inspect="ctrl:vlabResetBtn">🔄 Reset</button>' +
          '<button type="button" class="btn" id="vlabGuideToggle">🧭 Hướng dẫn từng bước</button>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
          '<span class="vlab-rubric ok" id="vlabRubric">🛡 Rubric an toàn: 10/10đ</span>' +
          '<a class="btn" id="vlabGuideLink" href="lab01_mba.html">📘 Xem bài Lab 1 →</a>' +
        '</div>' +
      '</div>' +
      '<div class="vlab-tabs no-print" role="tablist">' + TABS.map((t) => '<button type="button" class="vlab-tab" data-lab="' + t.id + '"><strong>' + t.short + '</strong><span>' + t.label + '</span></button>').join("") + '</div>' +
      '<div class="vlab-stage-tabs no-print" role="tablist">' +
        '<button type="button" class="vlab-stage-tab" data-stage="wiring">🔌 1. Đấu dây &amp; Preset <span class="vst-badge" id="vstWireBadge">○</span></button>' +
        '<button type="button" class="vlab-stage-tab active" data-stage="run">🎛 2. Vận hành &amp; ActiveServo</button>' +
        '<button type="button" class="vlab-stage-tab" data-stage="quiz">✅ 3. Câu hỏi đánh giá <span class="vst-badge" id="vstQuizBadge"></span></button>' +
        '<button type="button" class="vlab-stage-tab" data-stage="report">📄 4. Phiếu Báo Cáo &amp; In PDF</button>' +
      '</div>' +
      '<div id="vlabGuidedBar" class="no-print"></div>' +
      '<div id="vlabStageBody"></div>';

    app.querySelectorAll(".vlab-tab").forEach((b) => { b.onclick = () => selectLab(b.dataset.lab, true); });
    app.querySelectorAll(".vlab-stage-tab").forEach((b) => { b.onclick = () => { BENCH.activeStage = b.dataset.stage; if (window.EE301_VLAB_CATALOG && window.EE301_VLAB_CATALOG.hideInspector) window.EE301_VLAB_CATALOG.hideInspector(); renderActiveView(); }; });
    $("vlabGuideToggle").onclick = () => { BENCH.guidedOn = !BENCH.guidedOn; renderGuidedBar(); };
    if (window.EE301_VLAB_CATALOG && window.EE301_VLAB_CATALOG.initInspector) window.EE301_VLAB_CATALOG.initInspector(app);
    $("vlabPowerBtn").onclick = () => { if (BENCH.tripped) BENCH.tripped = false; BENCH.powerOn = !BENCH.powerOn; syncPowerBarUI(); if (BENCH.activeStage === "run") renderMetersAndStatus(); };
    $("vlabEstopBtn").onclick = () => { BENCH.powerOn = false; STATE.lab7.running = false; syncPowerBarUI(); renderActiveView(); };
    $("vlabResetBtn").onclick = resetBench;

    new MutationObserver(() => drawActiveLab()).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("resize", () => drawActiveLab());
    window.addEventListener("hashchange", () => { const h = (location.hash || "").replace("#", ""); if (TABS.some((t) => t.id === h)) selectLab(h, false); });
    const initHash = (location.hash || "").replace("#", "");
    syncPowerBarUI();
    selectLab(TABS.some((t) => t.id === initHash) ? initHash : "lab1", false);
    BENCH.rafId = window.requestAnimationFrame(tick);
  }

  document.addEventListener("DOMContentLoaded", mount);
})();
