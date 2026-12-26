/* EE 301 — Phòng Thí Nghiệm Ảo (Grounded in EIU Lab Reports 1–7 · Lucas-Nülle 0.3 kW & ActiveServo)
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

  // Global bench state
  const BENCH = {
    activeLab: "lab1",
    powerOn: true,
    tripped: false,
    tripReason: "",
    rubricSafety: 10,
    time: 0,
    angle: 0,
    lastTs: 0,
    rafId: 0,
    hintOpen: false,
    safetyChecked: {
      lab1: [false, false, false],
      lab2: [false, false, false],
      lab3: [false, false, false],
      lab4: [false, false, false],
      lab5: [false, false, false],
      lab6: [false, false, false],
      lab7: [false, false, false],
    },
    logs: {
      lab1: [], lab2: [], lab3: [], lab4: [], lab5: [], lab6: [], lab7: [],
    },
  };

  // Per-lab control state
  const STATE = {
    lab1: {
      mode: "OC", // OC | R | L | C | IRON | SC | 3P
      u1: 230,
      loadPct: 60,
      vecGroup: "Yy0", // Yy0 | YNy0 | Yz11 | Dy5
      balance: "sym", // sym | unb1 | unb2
    },
    lab2: {
      mode: "motor", // motor | speed | gen
      ua: 220,
      ifA: 0.28,
      rAdd: 0,
      mLoad: 0.6,
      nDrive: 1600,
      rLoad: 250,
      polRev: false,
      genIfPct: 100, // 100 | 50
    },
    lab3: {
      mode: "cap", // univ_dc | univ_ac | split | cap
      u: 220,
      capUf: 12,
      nSet: 3250,
      mLoad: 0.55,
      loadProfile: "pump", // pump | hoist
      revAux: false,
      f3CaOpen: false,
    },
    lab4: {
      conn: "Y", // Y | D
      phaseSeq: 1, // 1 | -1
      loadType: "torque", // torque | fly500 | fly1000 | fly1500 | cal4 | cal8
      mLoad: 0.5,
      compCap: 0, // 0 | 1 | 2 uF per phase
      uLine: 400,
    },
    lab5: {
      subMode: "dahlander", // dahlander | two_wind | wound | fault
      dahConn: "D", // D (4-pole 1500) | YY (2-pole 3000)
      dahLoad: "pump", // pump | lift
      twCoil: 1, // 1 (4-pole 1500) | 2 (2-pole 3000)
      rExt: 0,
      mLoad: 0.9,
      faultId: "sw2", // sw2 | sw5 | sw11 | sw14 | sw36 | sw45 | sw58 | all
    },
    lab6: {
      subMode: "vcurve", // vcurve | gen | sync
      ikt: 0.5,
      pLoad: 150,
      mMotor: 0.6,
      // Generator
      nGen: 1500,
      rGen: 1500,
      // Synchronizer + M=-0.4 Nm power mode
      ug: 400,
      fg: 50.25,
      phaseOk: true,
      lampMode: "dark", // dark | rotating
      thetaDeg: 0,
      synced: false,
      syncMsg: "",
    },
    lab7: {
      subMode: "cb", // cb | ol | ptc
      ir: 1.0,
      multiple: 1.8,
      mLoad: 1.9,
      running: false,
      speedMult: 5,
      tSim: 0,
      tempC: 30,
      tripTime: null,
      history: [],
      lastSampleT: -1,
    },
  };

  // DOM helpers
  function $(id) { return document.getElementById(id); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function safeDiv(a, b, fb) { return Math.abs(b) < 1e-9 ? (fb || 0) : a / b; }
  function fmt(v, d) {
    if (!Number.isFinite(v)) return "—";
    return v.toFixed(d === undefined ? 2 : d);
  }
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
    const sub = (labSpec.subExps && labSpec.subExps[subKey]) || null;
    return { labSpec, subKey, sub };
  }

  function themePalette() {
    const cls = document.body.classList;
    if (cls.contains("theme-dark")) {
      return {
        bg: "#0f172a", panel: "#111827", grid: "#243045", axis: "#94a3b8", text: "#e2e8f0", muted: "#94a3b8",
        blue: "#38bdf8", teal: "#2dd4bf", amber: "#fbbf24", red: "#f87171", green: "#4ade80", purple: "#a78bfa", steel: "#64748b",
      };
    }
    if (cls.contains("theme-sepia")) {
      return {
        bg: "#fbf5e6", panel: "#f4ecd8", grid: "#dfd1b0", axis: "#5c4a32", text: "#3d3121", muted: "#78664e",
        blue: "#0f4c81", teal: "#0f625a", amber: "#b45309", red: "#9e2a2b", green: "#2e6b3e", purple: "#6d28d9", steel: "#7c6a52",
      };
    }
    return {
      bg: "#ffffff", panel: "#f8fafc", grid: "#e2e8f0", axis: "#475569", text: "#1e293b", muted: "#64748b",
      blue: "#0f4c81", teal: "#0f766e", amber: "#d97706", red: "#dc2626", green: "#16a34a", purple: "#7c3aed", steel: "#64748b",
    };
  }

  function setupCanvas(canvas) {
    if (!canvas) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(260, Math.round(rect.width || canvas.clientWidth || 440));
    const h = Math.max(220, Math.round(rect.height || canvas.clientHeight || 285));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h, p: themePalette() };
  }

  function drawAxes(ctx, w, h, pad, xLabel, yLabel, xMin, xMax, yMin, yMax, p, opts) {
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;
    const xMap = (x) => pad.l + ((x - xMin) / (xMax - xMin || 1)) * pw;
    const yMap = (y) => pad.t + ph - ((y - yMin) / (yMax - yMin || 1)) * ph;

    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = p.grid;
    ctx.lineWidth = 1;
    ctx.font = "11px 'Segoe UI', sans-serif";
    ctx.fillStyle = p.muted;

    const nx = (opts && opts.nx) || 5;
    const ny = (opts && opts.ny) || 5;
    for (let i = 0; i <= nx; i++) {
      const xv = xMin + (i * (xMax - xMin)) / nx;
      const x = xMap(xv);
      ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + ph); ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillText(Math.abs(xMax - xMin) >= 50 ? Math.round(xv).toString() : xv.toFixed(1), x, pad.t + ph + 15);
    }
    for (let i = 0; i <= ny; i++) {
      const yv = yMin + (i * (yMax - yMin)) / ny;
      const y = yMap(yv);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + pw, y); ctx.stroke();
      ctx.textAlign = "right";
      ctx.fillText(Math.abs(yMax - yMin) >= 50 ? Math.round(yv).toString() : yv.toFixed(1), pad.l - 6, y + 4);
    }

    ctx.strokeStyle = p.axis; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, pad.t + ph); ctx.lineTo(pad.l + pw, pad.t + ph); ctx.stroke();

    ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif";
    ctx.textAlign = "center"; ctx.fillText(xLabel, pad.l + pw / 2, h - 6);
    ctx.save(); ctx.translate(14, pad.t + ph / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(yLabel, 0, 0); ctx.restore();
    return { xMap, yMap, pw, ph };
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, width, label) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    if (len < 3) return;
    const ang = Math.atan2(dy, dx);
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width || 2.2;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    const hl = Math.min(10, Math.max(6, len * 0.25));
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hl * Math.cos(ang - 0.42), y2 - hl * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - hl * Math.cos(ang + 0.42), y2 - hl * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
    if (label) {
      ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "left";
      ctx.fillText(label, x2 + 6 * Math.cos(ang), y2 + 6 * Math.sin(ang) + 4);
    }
    ctx.restore();
  }

  function drawRotorSchematic(ctx, cx, cy, r, rotorAng, fieldAng, p, title, subtitle) {
    ctx.save();
    ctx.strokeStyle = p.steel; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = p.axis; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, r - 9, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.strokeStyle = i % 2 === 0 ? p.blue : p.amber; ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx + (r - 12) * Math.cos(a), cy + (r - 12) * Math.sin(a));
      ctx.lineTo(cx + (r - 2) * Math.cos(a), cy + (r - 2) * Math.sin(a));
      ctx.stroke();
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
      BENCH.tripped = true;
      BENCH.powerOn = false;
      BENCH.tripReason = reason;
      BENCH.rubricSafety = Math.max(0, BENCH.rubricSafety - (penalty || 0));
      syncPowerBarUI();
    }
  }

  function resetBench() {
    BENCH.tripped = false;
    BENCH.tripReason = "";
    BENCH.powerOn = true;
    BENCH.rubricSafety = 10;
    STATE.lab6.synced = false;
    STATE.lab6.syncMsg = "";
    STATE.lab7.running = false;
    STATE.lab7.tSim = 0;
    STATE.lab7.tempC = 30;
    STATE.lab7.tripTime = null;
    STATE.lab7.history = [];
    STATE.lab7.lastSampleT = -1;
    if (STATE.lab1.mode === "SC" && STATE.lab1.u1 > 25) STATE.lab1.u1 = 15;
    if (STATE.lab2.mode !== "gen" && STATE.lab2.ifA < 0.1) STATE.lab2.ifA = 0.28;
    syncPowerBarUI();
    renderActiveLabUI();
  }

  // ==================== PHYSICS MODELS ====================

  // Exact Lab 5 Part 3 (8 fault switches from 5. THREE PHASE ASYNCHRONOUS MOTOR (PART 2).pdf)
  const FAULT_DB = {
    sw2:  { label: "Sw 2 — Hở cuộn U1–U2",        u: "∞",    v: "32.4", w: "32.4", uv: "∞",    uw: "∞",    vw: "∞",    u2v2: "∞",    u2w2: "∞",    v2w2: "∞",    pe: ["∞","∞","∞","∞","∞","∞"], i: [0.0, 1.24, 1.24], n: 1320, lvl: "warn",   msg: "Sw 2: Hở mạch cuộn dây pha U (U1–U2 = ∞ Ω). Cách điện pha–pha và pha–vỏ vẫn bình thường." },
    sw5:  { label: "Sw 5 — Hở cuộn V1–V2",        u: "32.4", v: "∞",    w: "32.4", uv: "∞",    uw: "∞",    vw: "∞",    u2v2: "∞",    u2w2: "∞",    v2w2: "∞",    pe: ["∞","∞","∞","∞","∞","∞"], i: [1.22, 0.0, 1.22], n: 1330, lvl: "warn",   msg: "Sw 5: Hở mạch cuộn dây pha V (V1–V2 = ∞ Ω). Mất dòng pha V." },
    sw11: { label: "Sw 11 — Chạm vỏ pha W (PE)",  u: "32.4", v: "32.4", w: "32.4", uv: "∞",    uw: "∞",    vw: "∞",    u2v2: "∞",    u2w2: "∞",    v2w2: "∞",    pe: ["∞","∞","0.4","∞","∞","32.6"], i: [0.82, 0.82, 1.95], n: 1380, lvl: "danger", msg: "Sw 11: Rò/chạm vỏ cuộn W xuống đất (W1–PE ≈ 0.4 Ω)! Nguy hiểm giật điện — CB/RCD phải cắt." },
    sw14: { label: "Sw 1&4 — Chập cách điện U–V", u: "32.4", v: "32.4", w: "32.4", uv: "0.3",  uw: "∞",    vw: "∞",    u2v2: "64.8", u2w2: "∞",    v2w2: "∞",    pe: ["∞","∞","∞","∞","∞","∞"], i: [2.35, 2.25, 0.82], n: 980,  lvl: "danger", msg: "Sw 1&4: Ngắn mạch/hỏng cách điện giữa cuộn U và V (U1–V1 ≈ 0.3 Ω)!" },
    sw36: { label: "Sw 3&6 — Chập cách điện V–W", u: "32.4", v: "32.4", w: "32.4", uv: "∞",    uw: "∞",    vw: "0.3",  u2v2: "∞",    u2w2: "∞",    v2w2: "64.8", pe: ["∞","∞","∞","∞","∞","∞"], i: [0.82, 2.30, 2.30], n: 960,  lvl: "danger", msg: "Sw 3&6: Hỏng cách điện giữa pha V và W (V1–W1 ≈ 0.3 Ω)! Dòng tăng vọt mất cân bằng." },
    sw45: { label: "Sw 4&5 — Hở 2 pha V–W",       u: "32.4", v: "∞",    w: "∞",    uv: "∞",    uw: "∞",    vw: "∞",    u2v2: "∞",    u2w2: "∞",    v2w2: "∞",    pe: ["∞","∞","∞","∞","∞","∞"], i: [0.0, 0.0, 0.0],    n: 0,    lvl: "danger", msg: "Sw 4&5: Hở mạch 2 pha (V và W đều = ∞ Ω) → không có từ trường quay, động cơ dừng hẳn." },
    sw58: { label: "Sw 5&8 — Hở V + Chạm đất U",  u: "32.4", v: "∞",    w: "32.4", uv: "∞",    uw: "∞",    vw: "∞",    u2v2: "∞",    u2w2: "∞",    v2w2: "∞",    pe: ["0.5","∞","∞","32.9","∞","∞"], i: [1.85, 0.0, 1.32], n: 1120, lvl: "danger", msg: "Sw 5&8: Lỗi kép — Hở cuộn V (∞ Ω) đồng thời chạm vỏ pha U (U1–PE ≈ 0.5 Ω)!" },
    all:  { label: "Tất cả — Hỏng toàn bộ",       u: "0.2",  v: "∞",    w: "0.2",  uv: "0.4",  uw: "0.4",  vw: "∞",    u2v2: "∞",    u2w2: "0.6",  v2w2: "∞",    pe: ["0.3","∞","0.3","0.5","∞","0.5"], i: [3.2, 0.0, 3.2], n: 0, lvl: "danger", msg: "Tất cả công tắc lỗi bật: cháy cách điện, ngắn mạch giữa các pha và chạm vỏ đất nghiêm trọng!" },
  };

  function calcLab1() {
    const s = STATE.lab1;
    const a = 1311 / 1364; // ~0.961
    const rEq = 14.0, xEq = 18.5;
    const rC = 2900, xM = 1650;
    const u1 = BENCH.powerOn ? s.u1 : 0;

    if (s.mode === "SC" && BENCH.powerOn && s.u1 > 25) {
      triggerTrip("Ngắn mạch MBA ở U1 = " + s.u1 + " V > 25 V làm cháy cầu chì (Rubric −2đ)!", 2);
      return calcLab1();
    }
    if (!BENCH.powerOn) {
      return { u1: 0, i1: 0, u2: 0, i2: 0, i0mA: 0, p1: 0, p2: 0, s01: 0, pf: 0, vr: 0, eta: 0, ir: 0, ix: 0, rFe: rC, xH: xM, phiDeg: 0, u2P: [0,0,0], i1P: [0,0,0], level: "warn", msg: "Nguồn đang NGẮT — kiểm tra an toàn rồi bật ⚡ Đóng nguồn." };
    }

    if (s.mode === "OC" || s.mode === "IRON") {
      // Nonlinear magnetizing saturation curve near 180-230V (matches Lab 1 Table 1.2)
      const satFactor = u1 > 120 ? 1 + Math.pow((u1 - 120) / 105, 2.3) * 0.65 : 1.0;
      const iR = safeDiv(u1, rC, 0);
      const iX = safeDiv(u1, xM, 0) * satFactor;
      const i0 = Math.hypot(iR, iX);
      const pCore = safeDiv(u1 * u1, rC, 0) * (u1 > 160 ? 1.15 : 1.0);
      const s01 = u1 * i0;
      const pf = clamp(safeDiv(pCore, Math.max(s01, 1e-4), 0), 0, 1);
      const rFe = safeDiv(u1, Math.max(iR, 1e-5), rC);
      const xH = safeDiv(u1, Math.max(iX, 1e-5), xM);
      const u2 = u1 / a;
      return {
        u1, i1: i0, i0mA: i0 * 1000, u2, i2: 0, p1: pCore, p2: 0, s01, pf, vr: 0, eta: 0,
        ir: iR * 1000, ix: iX * 1000, rFe, xH,
        phiDeg: -Math.acos(pf) * 180 / Math.PI,
        level: "ok",
        msg: s.mode === "IRON"
          ? "Mục 1.4 Tổn hao sắt từ: IR = " + fmt(iR * 1000, 1) + " mA, IX = " + fmt(iX * 1000, 1) + " mA → RFe ≈ " + fmt(rFe, 0) + " Ω, XH ≈ " + fmt(xH, 0) + " Ω."
          : "Bảng 1.2 Không tải: U0 = " + fmt(u1, 0) + " V → I0 = " + fmt(i0 * 1000, 1) + " mA (U2 ≈ " + fmt(u2, 1) + " V, N1/N2 = 0.961).",
      };
    }

    if (s.mode === "SC") {
      const zEq = Math.hypot(rEq, xEq);
      const i1 = safeDiv(u1, zEq, 0);
      const i2 = i1 * a;
      const p1 = i1 * i1 * rEq;
      const pf = clamp(safeDiv(rEq, zEq, 0), 0, 1);
      const uNom = 230;
      const iNom = 0.145;
      const un = (iNom * zEq / uNom) * 100;
      const unr = (iNom * rEq / uNom) * 100;
      const unx = (iNom * xEq / uNom) * 100;
      return {
        u1, i1, i0mA: i1 * 1000, u2: 0, i2, p1, p2: 0, s01: u1 * i1, pf, vr: 0, eta: 0,
        un, unr, unx, rEq, xEq, zEq,
        phiDeg: -Math.acos(pf) * 180 / Math.PI,
        level: u1 > 18 ? "warn" : "ok",
        msg: "Mục 1.5 SC (Iđm = 0.145 A): Req=" + fmt(rEq, 1) + " Ω, Xeq=" + fmt(xEq, 1) + " Ω | un%=" + fmt(un, 2) + "%, unr%=" + fmt(unr, 2) + "%, unx%=" + fmt(unx, 2) + "%.",
      };
    }

    if (s.mode === "3P") {
      const grpMap = {
        Yy0:  { ratio: 1.0, shift: 0, hasN: false },
        YNy0: { ratio: 1.0, shift: 0, hasN: true },
        Yz11: { ratio: 0.866, shift: -30, hasN: true },
        Dy5:  { ratio: 0.577, shift: -150, hasN: true },
      };
      const g = grpMap[s.vecGroup] || grpMap.Yy0;
      const uBase = (u1 / Math.sqrt(3)) * g.ratio / a;
      let u2P = [uBase, uBase, uBase];
      let i1P = [0.22 * s.loadPct / 60, 0.22 * s.loadPct / 60, 0.22 * s.loadPct / 60];
      if (s.balance === "unb1") {
        if (!g.hasN) { u2P = [uBase * 0.72, uBase * 1.18, uBase * 1.14]; i1P = [0.34, 0.16, 0.16]; }
        else { u2P = [uBase * 0.96, uBase * 1.01, uBase * 1.01]; i1P = [0.36, 0.20, 0.20]; }
      } else if (s.balance === "unb2") {
        if (!g.hasN) { u2P = [uBase * 0.68, uBase * 0.76, uBase * 1.38]; i1P = [0.33, 0.31, 0.08]; }
        else { u2P = [uBase * 0.95, uBase * 0.96, uBase * 1.02]; i1P = [0.35, 0.34, 0.14]; }
      }
      const uAvg = (u2P[0] + u2P[1] + u2P[2]) / 3;
      const iAvg = (i1P[0] + i1P[1] + i1P[2]) / 3;
      return {
        u1, i1: iAvg, u2: uAvg, i2: iAvg * 0.95, i0mA: iAvg * 1000, p1: 3 * (u1 / Math.sqrt(3)) * iAvg * 0.88, p2: 3 * uAvg * iAvg * 0.82,
        pf: 0.88, vr: safeDiv(uBase - uAvg, Math.max(uAvg, 1), 0) * 100, eta: 87.5, phiDeg: g.shift, u2P, i1P,
        level: (!g.hasN && s.balance !== "sym") ? "warn" : "ok",
        msg: "MBA 3φ " + s.vecGroup + " (" + (s.balance === "sym" ? "Đối xứng" : s.balance === "unb1" ? "1 pha lệch" : "2 pha lệch") + ") → U2U/V/W = " + fmt(u2P[0], 0) + "/" + fmt(u2P[1], 0) + "/" + fmt(u2P[2], 0) + " V" + ((!g.hasN && s.balance !== "sym") ? " (⚠ Dịch điểm trung tính!)" : " (✓ Ổn định áp pha)."),
      };
    }

    // Load R / L / C
    const phiLoad = s.mode === "R" ? 0 : s.mode === "L" ? 0.6435 : -0.6435;
    const i2 = 1.25 * (s.loadPct / 100);
    const i2p = i2 / a;
    const u2Ideal = u1 / a;
    const du = (i2p * (rEq * Math.cos(phiLoad) + xEq * Math.sin(phiLoad))) / a;
    const u2 = Math.max(0, u2Ideal - du);
    const p2 = u2 * i2 * Math.cos(phiLoad);
    const pCore = safeDiv(u1 * u1, rC, 0);
    const pCu = i2p * i2p * rEq;
    const p1 = p2 + pCore + pCu;
    const i1 = Math.hypot(i2p * Math.cos(phiLoad) + safeDiv(u1, rC, 0), i2p * Math.sin(phiLoad) + safeDiv(u1, xM, 0));
    const pf = clamp(safeDiv(p1, Math.max(u1 * i1, 1e-4), 0), 0, 1);
    const vr = safeDiv(u2Ideal - u2, Math.max(u2, 0.1), 0) * 100;
    const eta = safeDiv(p2, Math.max(p1, 0.1), 0) * 100;
    return {
      u1, i1, i0mA: i1 * 1000, u2, i2, p1, p2, s01: u1 * i1, pf, vr, eta, phiDeg: -phiLoad * 180 / Math.PI,
      level: s.loadPct > 105 ? "warn" : "ok",
      msg: "Bảng 1.3 Tải " + s.mode + " (" + s.loadPct + "%): Usec = " + fmt(u2, 1) + " V, Isec = " + fmt(i2 * 1000, 0) + " mA, VR% = " + fmt(vr, 2) + "%." + (s.mode === "C" ? " (VR âm — tăng áp tải dung!)" : ""),
    };
  }

  function calcLab2() {
    const s = STATE.lab2;
    const ra = 8.2;
    const kPhiMax = 1.32;
    const kPhi = kPhiMax * (1 - Math.exp(-s.ifA / 0.14)) / (1 - Math.exp(-0.28 / 0.14));

    if (!BENCH.powerOn) {
      return { ua: 0, ia: 0, ifA: 0, ea: 0, n: 0, m: 0, p1: 0, p2: 0, eta: 0, level: "warn", msg: "Nguồn đang NGẮT — bật ⚡ Đóng nguồn để chạy Lab 2." };
    }

    if (s.mode === "motor" || s.mode === "speed") {
      if (s.ua > 40 && s.ifA < 0.04) {
        triggerTrip("HỞ MẠCH KÍCH TỪ ĐỘNG CƠ DC (If ≈ 0) — Tốc độ tăng vọt (Runaway > 3500 rpm)! Rubric −6đ!", 6);
        return { ua: 0, ia: 0, ifA: 0, ea: 0, n: 0, m: 0, p1: 0, p2: 0, eta: 0, level: "danger", msg: BENCH.tripReason };
      }
      const rTot = ra + s.rAdd;
      const ia = safeDiv(s.mLoad + 0.12, Math.max(kPhi, 0.08), 0);
      const ea = Math.max(0, s.ua - ia * rTot);
      const omega = safeDiv(ea, Math.max(kPhi, 0.08), 0);
      const n = (omega * 60) / (2 * Math.PI);
      const p1 = s.ua * ia + s.ua * s.ifA * 0.25;
      const p2 = s.mLoad * omega;
      const eta = p1 > 1 ? clamp((p2 / p1) * 100, 0, 99) : 0;
      const level = ia > 2.0 || n > 2400 ? "warn" : "ok";
      const msg = s.mode === "speed"
        ? "Bảng 2.3/2.4: Ua = " + fmt(s.ua, 0) + " V, Ikt = " + fmt(s.ifA * 1000, 0) + " mA → n = " + fmt(n, 0) + " rpm, Ia = " + fmt(ia, 2) + " A."
        : "Bảng 2.2: M = " + fmt(s.mLoad, 2) + " N·m → n = " + fmt(n, 0) + " rpm, Ia = " + fmt(ia, 2) + " A (Tốc độ ổn định cứng).";
      return { ua: s.ua, ia, ifA: s.ifA, ea, n, m: s.mLoad, p1, p2, eta, level, msg };
    }

    // Generator mode (with residual magnetism ~4 V at If = 0)
    const omega = (s.nDrive * 2 * Math.PI) / 60;
    const ifEff = s.ifA * (s.genIfPct / 100);
    const kPhiG = kPhiMax * (1 - Math.exp(-ifEff / 0.11)) / (1 - Math.exp(-0.28 / 0.11));
    const eMag = s.ifA < 0.005 ? 4.2 * (s.nDrive / 1500) : (kPhiG * omega + 4.0);
    const sign = s.polRev ? -1 : 1;
    const ia = safeDiv(eMag, ra + Math.max(s.rLoad, 20), 0);
    const uTerm = ia * s.rLoad;
    const p2 = uTerm * ia;
    const p1 = (kPhiG * ia + 0.12) * omega;
    const eta = p1 > 1 ? clamp((p2 / p1) * 100, 0, 99) : 0;
    return {
      ua: sign * uTerm, ia, ifA: ifEff, ea: sign * eMag, n: s.nDrive, m: kPhiG * ia, p1, p2, eta,
      level: ia > 1.9 ? "warn" : "ok",
      msg: (s.ifA < 0.005 ? "Từ dư (Ikt=0): UG ≈ " + fmt(sign * uTerm, 1) + " V do từ tính còn lại! " : "") +
        "Bảng 2.5–2.7 Máy phát DC (" + s.genIfPct + "% Ikt" + (s.polRev ? ", ĐẢO CỰC" : "") + "): UG = " + fmt(sign * uTerm, 1) + " V, IG = " + fmt(ia, 2) + " A, P2 = " + fmt(p2, 1) + " W.",
    };
  }

  function calcLab3TorqueAt(sVal, sObj) {
    const uRatio = sObj.u / 220;
    if (sObj.mode === "univ_dc" || sObj.mode === "univ_ac") {
      const base = sObj.mode === "univ_dc" ? 1.55 : 1.22;
      const n = (1 - sVal) * 4000;
      const t = base * uRatio * uRatio * Math.max(0.05, 1.38 - n / 3800);
      return { tf: t, tb: 0, tnet: t };
    }
    const sf = clamp(sVal, 0.005, 1.995);
    const sb = clamp(2 - sVal, 0.005, 1.995);
    const r2 = 0.28, x2 = 0.35;
    const tCurve = (sl) => (1.8 * uRatio * uRatio * (r2 / sl)) / (Math.pow(0.16 + r2 / sl, 2) + x2 * x2);
    const tfMain = tCurve(sf), tbMain = tCurve(sb);
    let tAux = 0;
    if (sObj.mode === "split") tAux = 0.58 * uRatio * uRatio * Math.exp(-Math.pow((1 - sVal) / 0.55, 2));
    else if (sObj.mode === "cap" && !sObj.f3CaOpen) {
      const cFactor = clamp(sObj.capUf / 14, 0, 1.35);
      tAux = Math.max(0, 1.05 * cFactor * uRatio * uRatio * (1.2 - 0.5 * (1 - sVal)));
    }
    const dir = sObj.revAux ? -1 : 1;
    return { tf: tfMain, tb: -tbMain, tnet: (tfMain - tbMain) + dir * tAux };
  }

  function calcLab3() {
    const s = STATE.lab3;
    if (!BENCH.powerOn) {
      return { u: 0, i: 0, n: 0, s: 1, m: 0, tStart: 0, p1: 0, p2: 0, eta: 0, stalled: false, level: "warn", msg: "Nguồn đang NGẮT — bật ⚡ Đóng nguồn." };
    }
    const uRatio = s.u / 220;
    if (s.mode === "univ_dc" || s.mode === "univ_ac") {
      // Speed Control mode matching Lab 3 Tables 4.2 / 4.3 (n = 3500 -> 2000 rpm)
      const n = s.nSet;
      const m = (s.mode === "univ_dc" ? 1.55 : 1.22) * uRatio * uRatio * Math.max(0.08, 1.35 - n / 3900);
      const i = (0.45 + 0.85 * m) * uRatio * (s.mode === "univ_dc" ? 0.92 : 1.08);
      const p2 = m * (n * 2 * Math.PI / 60);
      const p1 = Math.max(p2 + 28, s.u * i * (s.mode === "univ_dc" ? 1.0 : 0.78));
      const eta = clamp(safeDiv(p2, p1, 0) * 100, 0, 88);
      return { u: s.u, i, n, s: 0, m, tStart: m * 1.6, p1, p2, eta, stalled: false, level: "ok", msg: (s.mode === "univ_dc" ? "Bảng 4.2 (DC)" : "Bảng 4.3 (AC)") + " — Speed Control n = " + n + " rpm → I = " + fmt(i, 2) + " A, M = " + fmt(m, 2) + " N·m." };
    }

    const ns = 3000; // Lab 3 Table 4.7 cap motor is 2-pole (~2980..2870 rpm)
    const dirSign = s.revAux ? -1 : 1;
    const t0 = calcLab3TorqueAt(1.0, s).tnet;
    const noStartCap = s.mode === "cap" && (s.f3CaOpen || s.capUf < 0.5);
    if (noStartCap) {
      return { u: s.u, i: 3.6 * uRatio, n: 0, s: 1, m: 0, tStart: 0, p1: s.u * 1.8, p2: 0, eta: 0, stalled: true, level: "danger", msg: "⚠ Ngắt cầu nối F3–CA (mất tụ khởi động) → Tst = 0! Rotor đứng yên, rung ù và dòng tăng vọt!" };
    }
    const n = s.mode === "cap" ? s.nSet : Math.max(2550, Math.round(ns * (1 - clamp(s.mLoad * 0.045, 0.01, 0.14))));
    const slip = clamp((ns - n) / ns, 0.005, 0.25);
    const m = s.mode === "cap" ? clamp((slip / 0.043) * 0.92 * uRatio * uRatio, 0.08, 1.8) : s.mLoad;
    const i = (0.72 + 1.25 * m) * uRatio;
    const p2 = m * (n * 2 * Math.PI / 60);
    const p1 = Math.max(p2 + 30, s.u * i * 0.84);
    const eta = clamp(safeDiv(p2, p1, 0) * 100, 0, 88);
    return { u: s.u, i, n: n * dirSign, s: slip, m, tStart: Math.abs(t0), p1, p2, eta, stalled: false, level: "ok", msg: "Bảng 4.7 (" + (s.loadProfile === "pump" ? "Pump/Fan" : "Hoist Drive") + ", chiều " + (dirSign > 0 ? "CW" : "CCW") + "): n = " + (n * dirSign) + " rpm, I = " + fmt(i, 2) + " A, M = " + fmt(m, 2) + " N·m." };
  }

  function imTheveninTorque(sl, vPh, r1, x1, r2, x2, xm, poles, freq) {
    const ns = (120 * freq) / poles;
    const ws = (2 * Math.PI * ns) / 60;
    const zThDen = Math.hypot(r1, x1 + xm);
    const vTh = vPh * (xm / Math.max(zThDen, 1e-6));
    const rTh = r1 * Math.pow(xm / Math.max(x1 + xm, 1e-6), 2);
    const xTh = x1;
    const sEff = Math.max(sl, 0.002);
    const tau = safeDiv(3 * vTh * vTh * (r2 / sEff), Math.max(ws * (Math.pow(rTh + r2 / sEff, 2) + Math.pow(xTh + x2, 2)), 1e-6), 0);
    const i2 = safeDiv(vTh, Math.hypot(rTh + r2 / sEff, xTh + x2), 0);
    return { tau, i2, ns, ws, vTh, rTh, xTh };
  }

  function calcLab4() {
    const s = STATE.lab4;
    if (!BENCH.powerOn) {
      return { uLine: 0, uPh: 0, iLine: 0, n: 0, s: 1, t: 0, p1: 0, p2: 0, q: 0, qMotor: 0, sApp: 0, pf: 0, eta: 0, tStart: 0, tMax: 0, iStart: 0, level: "warn", msg: "Nguồn đang NGẮT — bật ⚡ Đóng nguồn." };
    }
    const vPh = s.conn === "Y" ? s.uLine / Math.sqrt(3) : s.uLine;
    const r1 = 36, x1 = 42, r2 = 31, x2 = 42, xm = 520;
    const st = imTheveninTorque(1.0, vPh, r1, x1, r2, x2, xm, 4, 50);
    const iStart = s.conn === "Y" ? st.i2 : st.i2 * Math.sqrt(3);
    const sm = r2 / Math.hypot(st.rTh, st.xTh + x2);
    const tMax = imTheveninTorque(sm, vPh, r1, x1, r2, x2, xm, 4, 50).tau;

    let mEff = s.mLoad;
    if (s.loadType === "cal4") mEff = 0.85;
    if (s.loadType === "cal8") mEff = 1.55;
    if (s.loadType === "fly500") mEff = Math.min(s.mLoad + 0.25, 2.2);
    if (s.loadType === "fly1000") mEff = Math.min(s.mLoad + 0.4, 2.3);
    if (s.loadType === "fly1500") mEff = Math.min(s.mLoad + 0.55, 2.4);

    let slip = 0.06, tOut = 0, stalled = false;
    if (mEff > tMax) { slip = 1.0; stalled = true; tOut = st.tau; }
    else {
      let bestErr = 1e9;
      for (let sl = 0.004; sl <= sm; sl += 0.003) {
        const res = imTheveninTorque(sl, vPh, r1, x1, r2, x2, xm, 4, 50);
        if (Math.abs(res.tau - mEff) < bestErr) { bestErr = Math.abs(res.tau - mEff); slip = sl; tOut = res.tau; }
      }
    }
    const op = imTheveninTorque(slip, vPh, r1, x1, r2, x2, xm, 4, 50);
    const n = st.ns * (1 - slip) * s.phaseSeq;
    const p2 = stalled ? 0 : tOut * (Math.abs(n) * 2 * Math.PI / 60);
    const pCore = 24 * Math.pow(vPh / 230, 2);
    const p1 = Math.max(p2 + pCore + 3 * op.i2 * op.i2 * (r1 + r2) + 12, 10);
    const qMotor = 3 * vPh * (vPh / xm) + 3 * op.i2 * op.i2 * (x1 + x2);
    const qCap = 3 * (2 * Math.PI * 50) * (s.compCap * 1e-6) * s.uLine * s.uLine * 0.55;
    const qNet = Math.max(5, qMotor - qCap);
    const sApp = Math.hypot(p1, qNet);
    const pf = clamp(safeDiv(p1, sApp, 0), 0, 1);
    const iLine = safeDiv(sApp, Math.sqrt(3) * Math.max(s.uLine, 1), 0);
    const eta = stalled ? 0 : clamp(safeDiv(p2, p1, 0) * 100, 0, 90);
    return {
      uLine: s.uLine, uPh: vPh, iLine, n, s: slip, t: tOut, p1, p2, q: qNet, qMotor, qCap, sApp, pf, eta,
      tStart: st.tau, tMax, iStart, stalled,
      level: stalled ? "danger" : (s.conn === "D" ? "warn" : "ok"),
      msg: (s.conn === "Y" ? "Bảng 5.2a (Sao Y)" : "Bảng 5.2b (Tam giác Δ)") + " · Upha=" + fmt(vPh, 0) + " V, I=" + fmt(iLine, 2) + " A, n=" + fmt(n, 0) + " rpm, cosφ=" + fmt(pf, 3) + (s.compCap > 0 ? " (Bù " + s.compCap + " μF)" : ""),
    };
  }

  function calcLab5() {
    const s = STATE.lab5;
    if (!BENCH.powerOn && s.subMode !== "fault") {
      return { i1: 0, i2: 0, i3: 0, n: 0, t: 0, s: 1, p1: 0, tMax: 0, sMax: 0, level: "warn", msg: "Nguồn đang NGẮT — bật ⚡ Đóng nguồn." };
    }
    if (s.subMode === "fault") {
      const f = FAULT_DB[s.faultId] || FAULT_DB.sw2;
      return { i1: f.i[0], i2: f.i[1], i3: f.i[2], n: f.n, t: f.n ? 0.85 : 0, s: safeDiv(1500 - f.n, 1500, 0), p1: 0, tMax: 3.0, sMax: 0.22, fault: f, level: f.lvl, msg: f.msg };
    }
    if (s.subMode === "dahlander") {
      const poles = s.dahConn === "D" ? 4 : 2;
      const r2 = s.dahConn === "D" ? 28 : 26;
      const st = imTheveninTorque(1.0, 230, 30, 38, r2, 38, 480, poles, 50);
      const sm = r2 / Math.hypot(st.rTh, st.xTh + 38);
      const tMax = imTheveninTorque(sm, 230, 30, 38, r2, 38, 480, poles, 50).tau;
      const mReq = s.dahLoad === "pump" ? (s.dahConn === "D" ? 0.42 : 1.35) : 0.9;
      let slip = 0.06, tOut = mReq, bestErr = 1e9;
      for (let sl = 0.005; sl <= sm; sl += 0.003) {
        const res = imTheveninTorque(sl, 230, 30, 38, r2, 38, 480, poles, 50);
        if (Math.abs(res.tau - mReq) < bestErr) { bestErr = Math.abs(res.tau - mReq); slip = sl; tOut = res.tau; }
      }
      const op = imTheveninTorque(slip, 230, 30, 38, r2, 38, 480, poles, 50);
      const n = st.ns * (1 - slip);
      const i = clamp(op.i2 * 1.15, 0.3, 3.2);
      return { i1: i, i2: i, i3: i, n, t: tOut, s: slip, p1: Math.sqrt(3) * 400 * i * 0.78, tMax, sMax: sm, level: "ok", msg: "Bảng 3.4 (" + s.dahConn + ", " + (s.dahLoad === "pump" ? "Pump/Fan" : "Lifting Drive") + "): n=" + fmt(n, 0) + " rpm, M=" + fmt(tOut, 2) + " N·m." };
    }
    if (s.subMode === "two_wind") {
      const poles = s.twCoil === 1 ? 4 : 2;
      const ns = poles === 4 ? 1500 : 3000;
      const st = imTheveninTorque(1.0, 230, 32, 40, 26, 40, 500, poles, 50);
      const sm = 26 / Math.hypot(st.rTh, st.xTh + 40);
      const tMax = imTheveninTorque(sm, 230, 32, 40, 26, 40, 500, poles, 50).tau;
      let slip = 0.05, tOut = s.mLoad, bestErr = 1e9;
      for (let sl = 0.004; sl <= sm; sl += 0.003) {
        const res = imTheveninTorque(sl, 230, 32, 40, 26, 40, 500, poles, 50);
        if (Math.abs(res.tau - s.mLoad) < bestErr) { bestErr = Math.abs(res.tau - s.mLoad); slip = sl; tOut = res.tau; }
      }
      const op = imTheveninTorque(slip, 230, 32, 40, 26, 40, 500, poles, 50);
      const i = clamp(op.i2 * 1.1, 0.25, 3.0);
      return { i1: i, i2: i, i3: i, n: ns * (1 - slip), t: tOut, s: slip, p1: Math.sqrt(3) * 400 * i * 0.8, tMax, sMax: sm, level: "ok", msg: "Bảng 3.6" + (s.twCoil === 1 ? "a (Cuộn 1 — 4 cực)" : "b (Cuộn 2 — 2 cực)") + ": n=" + fmt(ns * (1 - slip), 0) + " rpm, I=" + fmt(i, 2) + " A." };
    }
    // Wound rotor
    const r2Eff = 20 + s.rExt * 6.5;
    const st = imTheveninTorque(1.0, 230, 28, 36, r2Eff, 36, 480, 4, 50);
    const sm = clamp(r2Eff / Math.hypot(st.rTh, st.xTh + 36), 0.05, 1.0);
    const tMax = imTheveninTorque(sm, 230, 28, 36, r2Eff, 36, 480, 4, 50).tau;
    let slip = 0.08, tOut = s.mLoad, bestErr = 1e9;
    for (let sl = 0.005; sl <= sm; sl += 0.004) {
      const res = imTheveninTorque(sl, 230, 28, 36, r2Eff, 36, 480, 4, 50);
      if (Math.abs(res.tau - s.mLoad) < bestErr) { bestErr = Math.abs(res.tau - s.mLoad); slip = sl; tOut = res.tau; }
    }
    const op = imTheveninTorque(slip, 230, 28, 36, r2Eff, 36, 480, 4, 50);
    const i = clamp(op.i2 * 1.15, 0.3, 3.5);
    return { i1: i, i2: i, i3: i, n: 1500 * (1 - slip), t: tOut, s: slip, p1: Math.sqrt(3) * 400 * i * 0.75, tMax, sMax: sm, level: "ok", msg: "Rotor dây quấn (R_phụ=" + s.rExt + " Ω): Tmax giữ nguyên ≈ " + fmt(tMax, 2) + " N·m, smax = " + fmt(sm, 2) + "." };
  }

  function calcLab6() {
    const s = STATE.lab6;
    if (!BENCH.powerOn) {
      return { vPh: 0, ea: 0, ia: 0, u2: 0, sApp: 0, deltaDeg: 0, pf: 0, pfType: "—", p: 0, q: 0, n: 0, level: "warn", msg: "Nguồn đang NGẮT — bật ⚡ Đóng nguồn." };
    }
    if (s.subMode === "vcurve") {
      const vPh = 230, xs = 320;
      const ea = 520 * s.ikt;
      const pVal = Math.max(15, s.mMotor * (1500 * 2 * Math.PI / 60));
      const sinDelta = safeDiv((pVal / 3) * xs, Math.max(vPh * ea, 1), 0);
      if (sinDelta > 0.992) {
        return { vPh, ea, ia: 2.5, deltaDeg: 90, pf: 0.4, pfType: "Mất đồng bộ!", p: pVal, q: 0, n: 0, pullOut: true, level: "danger", msg: "⚠ Mất đồng bộ (Pull-out: δ > 90°)! Tăng Ikt hoặc giảm mô-men tải M!" };
      }
      const delta = Math.asin(sinDelta);
      const iaRe = (ea * Math.sin(delta)) / xs;
      const iaIm = -(vPh - ea * Math.cos(delta)) / xs;
      const ia = Math.hypot(iaRe, iaIm);
      const q = -3 * vPh * iaIm;
      const pf = clamp(Math.cos(Math.atan2(iaIm, iaRe)), 0, 1);
      const pfType = Math.abs(iaIm) < 0.015 ? "Unity (1.0)" : iaIm > 0 ? "Leading (phát Q)" : "Lagging (nhận Q)";
      return { vPh, ea, ia, iaRe, iaIm, deltaDeg: (delta * 180) / Math.PI, pf, pfType, p: pVal, q, n: 1500, pullOut: false, level: delta > 1.25 ? "warn" : "ok", msg: "Bảng 6.1–6.3 ĐCĐB: M=" + fmt(s.mMotor, 2) + " N·m, Ikt=" + fmt(s.ikt, 2) + " A → Ia=" + fmt(ia, 3) + " A, " + pfType + "." };
    }
    if (s.subMode === "gen") {
      // Generator mode (Tables 6.4, 6.5, 6.6)
      const e0 = 490 * (1 - Math.exp(-s.ikt / 0.55)) * (s.nGen / 1500);
      const rInt = 85;
      const i = safeDiv(e0, Math.sqrt(3) * (s.rGen + rInt), 0);
      const u2 = Math.max(0, e0 - Math.sqrt(3) * i * rInt);
      const sApp = Math.sqrt(3) * u2 * i;
      return { vPh: u2 / Math.sqrt(3), ea: e0, u2, ia: i, sApp, deltaDeg: 0, pf: 1, pfType: "Tải trở R", p: sApp, q: 0, n: s.nGen, level: "ok", msg: "Bảng 6.4–6.6 MFĐB: Ikt=" + fmt(s.ikt, 2) + " A, n=" + s.nGen + " rpm, R=" + s.rGen + " Ω → U2=" + fmt(u2, 1) + " V, I=" + fmt(i, 3) + " A, S=" + fmt(sApp, 1) + " VA." };
    }
    // Synchronizer + 3.2 Power supply (M = -0.4 Nm, Table 6.7)
    const dU = Math.abs(s.ug - 400);
    const dF = Math.abs(s.fg - 50);
    const thNorm = ((s.thetaDeg % 360) + 360) % 360;
    const dTh = Math.min(thNorm, 360 - thNorm);
    const ready = dU <= 12 && dF <= 0.35 && s.phaseOk && dTh <= 15;
    if (s.synced) {
      const pSup = 62.8; // |M| = 0.4 Nm at 1500 rpm
      const qSup = (s.ikt - 0.55) * 260;
      const pf = clamp(safeDiv(pSup, Math.hypot(pSup, qSup), 1), 0, 1);
      return { vPh: 230, ea: 520 * s.ikt, ia: safeDiv(Math.hypot(pSup, qSup), Math.sqrt(3) * 400, 0), deltaDeg: 18, pf, pfType: qSup >= 0 ? "Quá kích từ" : "Thiếu kích từ", p: pSup, q: qSup, n: 1500, dU, dF, dTh, ready: true, level: "ok", msg: "Mục 3.2 (Đã hòa lưới, M=−0.4 N·m): Bảng 6.7 → Ikt=" + fmt(s.ikt, 2) + " A, P=" + fmt(pSup, 1) + " W, Q=" + fmt(qSup, 1) + " var, cosφ=" + fmt(pf, 3) + "." };
    }
    return {
      vPh: s.ug / Math.sqrt(3), ea: s.ug, ia: 0, deltaDeg: dTh, pf: 1, pfType: ready ? "Sẵn sàng" : "Chưa đạt", p: 0, q: 0, n: s.fg * 30, dU, dF, dTh, ready,
      level: ready ? "ok" : "warn",
      msg: ready ? "✓ ĐỦ 4 ĐIỀU KIỆN HÒA LƯỚI! Nhấn ⚡ ĐÓNG CẦU DAO HÒA LƯỚI." : "Chưa đủ điều kiện: " + (dU > 12 ? "|ΔU|=" + fmt(dU, 0) + "V " : "") + (dF > 0.35 ? "|Δf|=" + fmt(dF, 2) + "Hz " : "") + (!s.phaseOk ? "NGƯỢC thứ tự pha! " : "") + (dTh > 15 ? "|Δθ|=" + fmt(dTh, 0) + "°" : ""),
    };
  }

  function stepLab7(dt) {
    const s = STATE.lab7;
    if (!s.running || !BENCH.powerOn || s.tripTime !== null) return;
    const effDt = dt * s.speedMult;
    s.tSim = Math.min(100, s.tSim + effDt);

    let iCurr = 0.72, rPtc = 100;
    if (s.subMode === "cb") {
      iCurr = s.ir * s.multiple;
      if (s.multiple >= 6.0 && s.tSim >= 0.08) { s.tripTime = s.tSim; s.running = false; }
      else if (s.multiple > 1.13) {
        const tTrip = clamp(26 / Math.pow(s.multiple - 1.0, 1.8), 1.5, 95);
        s.tempC = 30 + 85 * (s.tSim / tTrip);
        if (s.tSim >= tTrip) { s.tripTime = s.tSim; s.running = false; }
      } else {
        s.tempC = 30 + 30 * (1 - Math.exp(-s.tSim / 20)) * (s.multiple / 1.1);
      }
    } else if (s.subMode === "ol") {
      iCurr = 0.55 + s.mLoad * 0.55;
      const tInf = 30 + 78 * Math.pow(iCurr / s.ir, 2) * 1.15;
      s.tempC += (tInf - s.tempC) * (effDt / 24);
      if (s.tempC >= 115) { s.tripTime = s.tSim; s.running = false; }
    } else {
      // Exact Lab 7 Part 3: Flywheel mass=400, Friction=20, 100s, step 5s
      const accelBoost = s.tSim < 22 ? 1.55 * Math.exp(-s.tSim / 12) : 0;
      iCurr = (0.65 + s.mLoad * 0.45) + accelBoost;
      s.tempC += ((35 + Math.pow(iCurr, 2) * 58) - s.tempC) * (effDt / 22);
      rPtc = s.tempC < 100 ? 85 + s.tempC * 0.65 : Math.min(12000, 150 * Math.exp((s.tempC - 100) * 0.24));
      if (rPtc >= 4000) { s.tripTime = s.tSim; s.running = false; }
    }

    if (s.tSim - s.lastSampleT >= 5.0 || s.lastSampleT < 0 || s.tripTime !== null) {
      s.lastSampleT = s.tSim;
      s.history.push({ t: s.tSim, i: iCurr, temp: s.tempC, rptc: rPtc });
      if (s.history.length > 60) s.history.shift();
    }
    if (s.tSim >= 100) s.running = false;
  }

  function calcLab7() {
    const s = STATE.lab7;
    let iCurr = 0.72, rPtc = 85 + s.tempC * 0.65;
    if (s.subMode === "cb") iCurr = s.ir * s.multiple;
    else if (s.subMode === "ol") iCurr = 0.55 + s.mLoad * 0.55;
    else {
      const accelBoost = s.tSim < 22 ? 1.55 * Math.exp(-s.tSim / 12) : 0;
      iCurr = (0.65 + s.mLoad * 0.45) + accelBoost;
      rPtc = s.tempC < 100 ? 85 + s.tempC * 0.65 : Math.min(12000, 150 * Math.exp((s.tempC - 100) * 0.24));
    }
    const level = s.tripTime !== null ? "danger" : s.tempC > 95 ? "warn" : "ok";
    const msg = s.tripTime !== null
      ? "🔴 ĐÃ CẮT BẢO VỆ tại t = " + fmt(s.tripTime, 2) + " s! (" + (s.subMode === "cb" ? (s.multiple >= 6 ? "Cắt tức thời điện từ" : "Cắt nhiệt CB") : s.subMode === "ol" ? "Mở tiếp điểm 95–96 rơ-le nhiệt" : "R_PTC > 4000 Ω ngắt nguồn") + ")"
      : (s.subMode === "ptc" ? "Flywheel mass=400, Friction=20, 100 s, bước 5 s: nhấn ▶ Chạy mô phỏng để xem PTC cắt khi T > 110 °C." : "Timing Diagram 100 s RMS: nhấn ▶ Chạy mô phỏng để ghi đồ thị.");
    return { t: s.tSim, i: iCurr, temp: s.tempC, rptc: rPtc, tripped: s.tripTime !== null, level, msg };
  }

  // ==================== CANVAS RENDERERS ====================

  function drawLab1() {
    const d = calcLab1(), s = STATE.lab1;
    const c1 = setupCanvas($("vlabC1")), c2 = setupCanvas($("vlabC2"));
    if (c1) {
      const { ctx, w, h, p } = c1;
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2 - 8;
      if (s.mode === "3P") {
        const r = Math.min(w, h) * 0.34;
        ctx.strokeStyle = p.grid; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        ctx.font = "11px 'Segoe UI', sans-serif"; ctx.fillStyle = p.muted; ctx.textAlign = "center";
        for (let k = 0; k < 12; k++) {
          const a = -Math.PI / 2 + (k * Math.PI) / 6;
          ctx.fillText(k === 0 ? "12" : String(k), cx + (r + 14) * Math.cos(a), cy + (r + 14) * Math.sin(a) + 4);
        }
        drawArrow(ctx, cx, cy, cx, cy - r * 0.85, p.blue, 3, "U1");
        const shiftRad = -Math.PI / 2 + (-d.phiDeg * Math.PI) / 180;
        drawArrow(ctx, cx, cy, cx + r * 0.72 * Math.cos(shiftRad), cy + r * 0.72 * Math.sin(shiftRad), p.teal, 3, "U2");
        ctx.fillStyle = p.text; ctx.font = "bold 12px 'Segoe UI', sans-serif";
        ctx.fillText(s.vecGroup + " · " + (s.balance === "sym" ? "Đối xứng" : "Lệch pha"), cx, h - 14);
      } else {
        const cw = 148, ch = 116, x0 = 34, y0 = cy - ch / 2;
        ctx.strokeStyle = p.steel; ctx.lineWidth = 18; ctx.strokeRect(x0, y0, cw, ch);
        if (BENCH.powerOn && s.u1 > 5) {
          const fluxPos = (BENCH.time * 0.8) % 1, perim = 2 * (cw + ch);
          for (let k = 0; k < 6; k++) {
            const dist = ((fluxPos + k / 6) % 1) * perim;
            let px, py;
            if (dist < cw) { px = x0 + dist; py = y0; }
            else if (dist < cw + ch) { px = x0 + cw; py = y0 + (dist - cw); }
            else if (dist < 2 * cw + ch) { px = x0 + cw - (dist - cw - ch); py = y0 + ch; }
            else { px = x0; py = y0 + ch - (dist - 2 * cw - ch); }
            ctx.fillStyle = p.amber; ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fill();
          }
        }
        ctx.strokeStyle = p.blue; ctx.lineWidth = 3;
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x0 - 14, y0 + 24 + i * 18); ctx.lineTo(x0 + 14, y0 + 24 + i * 18); ctx.stroke(); }
        ctx.strokeStyle = p.teal; ctx.lineWidth = 3;
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x0 + cw - 14, y0 + 24 + i * 18); ctx.lineTo(x0 + cw + 14, y0 + 24 + i * 18); ctx.stroke(); }
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("N1=1311", x0, y0 - 16); ctx.fillText("N2=2×682", x0 + cw, y0 - 16);
        const px0 = Math.max(x0 + cw + 70, w * 0.68), py0 = cy + 6;
        ctx.fillStyle = p.muted; ctx.fillText("Giản đồ Pha", px0, y0 - 16);
        drawArrow(ctx, px0, py0, px0 + clamp(d.u2 / 260 * 70, 28, 72), py0, p.blue, 2.5, "U2");
        const ang = (d.phiDeg * Math.PI) / 180;
        drawArrow(ctx, px0, py0, px0 + 50 * Math.cos(ang), py0 - 50 * Math.sin(ang), p.amber, 2.5, s.mode === "OC" || s.mode === "IRON" ? "I0" : "I2");
      }
    }
    if (c2) {
      const { ctx, w, h, p } = c2;
      const pad = { l: 50, r: 18, t: 26, b: 36 };
      if (s.mode === "OC" || s.mode === "IRON") {
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Dòng không tải I0 (mA)", "Điện áp U0 (V)", 0, 240, 0, 250, p);
        ctx.strokeStyle = p.blue; ctx.lineWidth = 2.6; ctx.beginPath();
        [0, 30, 60, 90, 120, 150, 180, 210, 230].forEach((u, idx) => {
          const sat = u > 120 ? 1 + Math.pow((u - 120) / 105, 2.3) * 0.65 : 1;
          const i0 = Math.hypot(u / 2900, (u / 1650) * sat) * 1000;
          if (idx === 0) ctx.moveTo(xMap(i0), yMap(u)); else ctx.lineTo(xMap(i0), yMap(u));
        });
        ctx.stroke();
        ctx.fillStyle = p.amber; ctx.beginPath(); ctx.arc(xMap(clamp(d.i0mA, 0, 240)), yMap(clamp(d.u1, 0, 250)), 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Bảng 1.2: Đường cong từ hóa U0(I0)", w / 2, 15);
      } else {
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Dòng tải I2 (A)", "Điện áp U2 (V)", 0, 1.5, 190, 265, p);
        [["C", p.green], ["R", p.blue], ["L", p.red]].forEach(([md, col]) => {
          ctx.strokeStyle = col; ctx.lineWidth = s.mode === md ? 3 : 1.6; ctx.beginPath();
          for (let pct = 0; pct <= 120; pct += 10) {
            const i2 = 1.25 * (pct / 100), a = 1311 / 1364;
            const phi = md === "R" ? 0 : md === "L" ? 0.6435 : -0.6435;
            const u2 = (s.u1 / a) - ((i2 / a) * (14 * Math.cos(phi) + 18.5 * Math.sin(phi))) / a;
            if (pct === 0) ctx.moveTo(xMap(i2), yMap(clamp(u2, 190, 265))); else ctx.lineTo(xMap(i2), yMap(clamp(u2, 190, 265)));
          }
          ctx.stroke();
        });
        if (BENCH.powerOn && (s.mode === "R" || s.mode === "L" || s.mode === "C")) {
          ctx.fillStyle = p.amber; ctx.beginPath(); ctx.arc(xMap(clamp(d.i2, 0, 1.5)), yMap(clamp(d.u2, 190, 265)), 5.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Đặc tính ngoài U2(I2) — Tải R / L / C", w / 2, 15);
      }
    }
  }

  function drawLab2() {
    const d = calcLab2(), s = STATE.lab2;
    const c1 = setupCanvas($("vlabC1")), c2 = setupCanvas($("vlabC2"));
    if (c1) {
      const { ctx, w, h, p } = c1;
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      drawRotorSchematic(ctx, w * 0.44, h * 0.48, Math.min(w, h) * 0.31, BENCH.angle * (d.n / 1500) * 0.9, 0, p,
        s.mode === "gen" ? "Máy phát DC (kích từ độc lập)" : "Động cơ DC (0.3 kW)", "n = " + fmt(d.n, 0) + " rpm | Ia = " + fmt(d.ia, 2) + " A");
      const gx = w - 64, gy = 46, gh = h - 102;
      ctx.fillStyle = p.panel; ctx.strokeStyle = p.grid; ctx.fillRect(gx, gy, 24, gh); ctx.strokeRect(gx, gy, 24, gh);
      const frac = clamp(s.ifA / 0.45, 0, 1);
      ctx.fillStyle = s.ifA < 0.04 ? p.red : p.blue; ctx.fillRect(gx + 2, gy + gh * (1 - frac), 20, gh * frac);
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("If", gx + 12, gy - 10); ctx.fillText(fmt(s.ifA * 1000, 0) + " mA", gx + 12, gy + gh + 16);
    }
    if (c2) {
      const { ctx, w, h, p } = c2;
      const pad = { l: 50, r: 18, t: 26, b: 36 };
      if (s.mode === "gen") {
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Dòng phần ứng IG (A)", "Điện áp UG (V)", 0, 1.6, 0, 260, p);
        [1.0, 0.5].forEach((frac, idx) => {
          const e0 = 490 * (1 - Math.exp(-(s.ifA * frac) / 0.11)) * (s.nDrive / 1500);
          ctx.strokeStyle = idx === 0 ? p.blue : p.amber; ctx.lineWidth = 2.2; ctx.beginPath();
          for (let ig = 0; ig <= 1.6; ig += 0.1) {
            const u = Math.max(0, e0 - ig * 8.2);
            if (ig === 0) ctx.moveTo(xMap(ig), yMap(clamp(u, 0, 260))); else ctx.lineTo(xMap(ig), yMap(clamp(u, 0, 260)));
          }
          ctx.stroke();
        });
        ctx.fillStyle = p.green; ctx.beginPath(); ctx.arc(xMap(clamp(d.ia, 0, 1.6)), yMap(clamp(Math.abs(d.ua), 0, 260)), 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Bảng 2.6/2.7: UG(IG) ở 100% & 50% Ikt", w / 2, 15);
      } else {
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Mô-men tải M (N·m)", "Tốc độ n (rpm)", 0, 2.0, 0, 2400, p);
        const kPhi = 1.32 * (1 - Math.exp(-Math.max(s.ifA, 0.05) / 0.14)) / (1 - Math.exp(-0.28 / 0.14));
        [[220, p.blue], [190, p.teal], [160, p.amber]].forEach(([u, col]) => {
          ctx.strokeStyle = col; ctx.lineWidth = Math.abs(s.ua - u) < 12 ? 2.8 : 1.5; ctx.beginPath();
          for (let m = 0; m <= 2.0; m += 0.1) {
            const n = Math.max(0, ((u - ((m + 0.12) / kPhi) * (8.2 + s.rAdd)) / kPhi) * 60 / (2 * Math.PI));
            if (m === 0) ctx.moveTo(xMap(m), yMap(clamp(n, 0, 2400))); else ctx.lineTo(xMap(m), yMap(clamp(n, 0, 2400)));
          }
          ctx.stroke();
        });
        ctx.fillStyle = p.green; ctx.beginPath(); ctx.arc(xMap(clamp(d.m, 0, 2.0)), yMap(clamp(d.n, 0, 2400)), 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Bảng 2.2/2.3: n(M) tại Ua = 220 / 190 / 160 V", w / 2, 15);
      }
    }
  }

  function drawLab3() {
    const d = calcLab3(), s = STATE.lab3;
    const c1 = setupCanvas($("vlabC1")), c2 = setupCanvas($("vlabC2"));
    if (c1) {
      const { ctx, w, h, p } = c1;
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      const rotAng = d.stalled ? Math.sin(BENCH.time * 30) * 0.04 : BENCH.angle * (d.n / 2000);
      drawRotorSchematic(ctx, w / 2, h * 0.47, Math.min(w, h) * 0.31, rotAng, null, p,
        s.mode === "cap" ? "Động cơ 1φ tụ điện (F3–CA: " + (s.f3CaOpen ? "HỞ" : "ĐÓNG") + ")" :
          s.mode === "split" ? "Động cơ 1φ tách pha điện trở" : s.mode === "univ_dc" ? "Vạn năng — DC" : "Vạn năng — AC 50 Hz",
        d.stalled ? "KẸT ROTOR (Tst = 0)" : "n = " + fmt(d.n, 0) + " rpm | M = " + fmt(d.m, 2) + " N·m");
    }
    if (c2) {
      const { ctx, w, h, p } = c2;
      const pad = { l: 48, r: 18, t: 26, b: 36 };
      if (s.mode.startsWith("univ")) {
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Tốc độ n (rpm)", "Mô-men M (N·m)", 1800, 3600, 0, 1.6, p);
        [["univ_dc", p.blue, "DC"], ["univ_ac", p.amber, "AC"]].forEach(([md, col]) => {
          ctx.strokeStyle = col; ctx.lineWidth = s.mode === md ? 3 : 1.5; ctx.beginPath();
          for (let n = 2000; n <= 3500; n += 100) {
            const m = (md === "univ_dc" ? 1.55 : 1.22) * Math.pow(s.u / 220, 2) * Math.max(0.08, 1.35 - n / 3900);
            if (n === 2000) ctx.moveTo(xMap(n), yMap(clamp(m, 0, 1.6))); else ctx.lineTo(xMap(n), yMap(clamp(m, 0, 1.6)));
          }
          ctx.stroke();
        });
        ctx.fillStyle = p.green; ctx.beginPath(); ctx.arc(xMap(clamp(d.n, 1800, 3600)), yMap(clamp(d.m, 0, 1.6)), 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Bảng 4.2/4.3: M(n) Vạn năng — DC vs AC", w / 2, 15);
      } else {
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Tốc độ n (rpm)", "Mô-men M (N·m)", 0, 3000, -1.2, 2.4, p);
        ctx.strokeStyle = p.teal; ctx.lineWidth = 2.6; ctx.beginPath();
        for (let n = 0; n <= 2980; n += 60) {
          const val = Math.abs(calcLab3TorqueAt(1 - n / 3000, s).tnet);
          if (n === 0) ctx.moveTo(xMap(n), yMap(clamp(val, -1.2, 2.4))); else ctx.lineTo(xMap(n), yMap(clamp(val, -1.2, 2.4)));
        }
        ctx.stroke();
        ctx.fillStyle = p.amber; ctx.beginPath(); ctx.arc(xMap(clamp(Math.abs(d.n), 0, 3000)), yMap(clamp(d.m, -1.2, 2.4)), 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Bảng 4.7: Đặc tính M(n) Động cơ 1φ", w / 2, 15);
      }
    }
  }

  function drawLab4() {
    const d = calcLab4(), s = STATE.lab4;
    const c1 = setupCanvas($("vlabC1")), c2 = setupCanvas($("vlabC2"));
    if (c1) {
      const { ctx, w, h, p } = c1;
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      drawRotorSchematic(ctx, w * 0.34, h * 0.48, Math.min(w, h) * 0.28, BENCH.angle * (1 - d.s) * s.phaseSeq, BENCH.angle * s.phaseSeq, p,
        "KĐB 3φ (" + s.conn + ")", "n=" + fmt(d.n, 0) + " rpm | s=" + fmt(d.s * 100, 1) + "%");
      const ox = w * 0.62, oy = h * 0.68, scale = Math.min(w * 0.31, 130) / Math.max(d.p1, d.qMotor, 250);
      drawArrow(ctx, ox, oy, ox + d.p1 * scale, oy, p.blue, 2.5, "P");
      drawArrow(ctx, ox + d.p1 * scale, oy, ox + d.p1 * scale, oy - d.qMotor * scale, p.red, 1.5, "");
      drawArrow(ctx, ox + d.p1 * scale, oy, ox + d.p1 * scale, oy - d.q * scale, p.teal, 2.4, "Q");
      drawArrow(ctx, ox, oy, ox + d.p1 * scale, oy - d.q * scale, p.amber, 2.5, "S");
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("cosφ = " + fmt(d.pf, 3) + " (Bù " + s.compCap + " μF)", ox + d.p1 * scale / 2, oy + 20);
    }
    if (c2) {
      const { ctx, w, h, p } = c2;
      const pad = { l: 48, r: 18, t: 26, b: 36 };
      const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Tốc độ n (rpm)", "Mô-men M (N·m)", 0, 1500, 0, 5.2, p);
      [["Y", p.blue], ["D", p.red]].forEach(([cn, col]) => {
        const vPh = cn === "Y" ? s.uLine / Math.sqrt(3) : s.uLine;
        ctx.strokeStyle = col; ctx.lineWidth = s.conn === cn ? 3 : 1.5; ctx.beginPath();
        for (let n = 0; n <= 1490; n += 30) {
          const tau = imTheveninTorque(Math.max(0.005, (1500 - n) / 1500), vPh, 36, 42, 31, 42, 520, 4, 50).tau;
          if (n === 0) ctx.moveTo(xMap(n), yMap(clamp(tau, 0, 5.2))); else ctx.lineTo(xMap(n), yMap(clamp(tau, 0, 5.2)));
        }
        ctx.stroke();
      });
      ctx.fillStyle = p.green; ctx.beginPath(); ctx.arc(xMap(clamp(Math.abs(d.n), 0, 1500)), yMap(clamp(d.t, 0, 5.2)), 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Bảng 5.2a/b: So sánh Y vs Δ (Ist/3, Tst/3)", w / 2, 15);
    }
  }

  function drawLab5() {
    const d = calcLab5(), s = STATE.lab5;
    const c1 = setupCanvas($("vlabC1")), c2 = setupCanvas($("vlabC2"));
    if (c1) {
      const { ctx, w, h, p } = c1;
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      if (s.subMode === "fault" && d.fault) {
        const f = d.fault;
        ctx.fillStyle = p.text; ctx.font = "bold 12px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Ohmmeter / Megohmmeter — " + f.label, w / 2, 22);
        const rows = [
          ["U1–U2", f.u + " Ω"], ["V1–V2", f.v + " Ω"], ["W1–W2", f.w + " Ω"],
          ["U1–V1", f.uv + " Ω"], ["U1–W1", f.uw + " Ω"], ["V1–W1", f.vw + " Ω"],
          ["U1–PE", f.pe[0] + " Ω"], ["V1–PE", f.pe[1] + " Ω"], ["W1–PE", f.pe[2] + " Ω"],
        ];
        rows.forEach((r, idx) => {
          const col = idx % 3, row = Math.floor(idx / 3);
          const x = 20 + col * ((w - 40) / 3), y = 44 + row * 72, bw = (w - 56) / 3;
          const bad = r[1].startsWith("∞") || parseFloat(r[1]) < 1.0;
          ctx.fillStyle = p.panel; ctx.strokeStyle = bad ? p.red : p.green; ctx.lineWidth = 2;
          ctx.fillRect(x, y, bw, 58); ctx.strokeRect(x, y, bw, 58);
          ctx.fillStyle = p.muted; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.fillText(r[0], x + bw / 2, y + 20);
          ctx.fillStyle = bad ? p.red : p.green; ctx.font = "bold 15px 'Segoe UI', sans-serif"; ctx.fillText(r[1], x + bw / 2, y + 44);
        });
      } else {
        const vals = [d.i1, d.i2, d.i3], labels = ["I1", "I2", "I3"], cols = [p.amber, p.green, p.blue];
        vals.forEach((v, idx) => {
          const x = 42 + idx * 72, bh = clamp(v / 3.5, 0, 1) * (h - 110);
          ctx.fillStyle = p.panel; ctx.fillRect(x, 48, 44, h - 110);
          ctx.fillStyle = v > 2 ? p.red : cols[idx]; ctx.fillRect(x + 2, h - 62 - bh, 40, bh);
          ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
          ctx.fillText(fmt(v, 2) + "A", x + 22, h - 68 - bh); ctx.fillText(labels[idx], x + 22, h - 44);
        });
        drawRotorSchematic(ctx, w - 92, h * 0.45, 52, BENCH.angle * (d.n / 1500), null, p, "n=" + fmt(d.n, 0) + " rpm", "M=" + fmt(d.t, 2) + " N·m");
      }
    }
    if (c2) {
      const { ctx, w, h, p } = c2;
      const pad = { l: 48, r: 18, t: 26, b: 36 };
      if (s.subMode === "fault") {
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Pha nguồn", "Dòng dự kiến khi cấp áp (A)", 0, 4, 0, 3.6, p, { nx: 4, ny: 4 });
        [d.i1, d.i2, d.i3].forEach((iv, idx) => {
          const x = xMap(idx + 1) - 18, y = yMap(clamp(iv, 0, 3.6));
          ctx.fillStyle = iv > 1.8 ? p.red : iv < 0.05 ? p.steel : p.blue;
          ctx.fillRect(x, y, 36, yMap(0) - y);
        });
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Bảng 5.10–5.12: Ảnh hưởng dòng 3 pha khi lỗi", w / 2, 15);
      } else {
        const maxN = s.subMode === "wound" ? 1500 : 3000;
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Tốc độ n (rpm)", "Mô-men M (N·m)", 0, maxN, 0, 3.0, p);
        if (s.subMode === "wound") {
          [0, 4, 8, 12].forEach((rx, idx) => {
            ctx.strokeStyle = [p.blue, p.teal, p.amber, p.red][idx]; ctx.lineWidth = Math.abs(s.rExt - rx) < 1.5 ? 2.8 : 1.3; ctx.beginPath();
            for (let n = 0; n <= 1480; n += 30) {
              const tau = imTheveninTorque((1500 - n) / 1500, 230, 28, 36, 20 + rx * 6.5, 36, 480, 4, 50).tau;
              if (n === 0) ctx.moveTo(xMap(n), yMap(clamp(tau, 0, 3.0))); else ctx.lineTo(xMap(n), yMap(clamp(tau, 0, 3.0)));
            }
            ctx.stroke();
          });
        } else {
          [[4, p.blue], [2, p.teal]].forEach(([poles, col]) => {
            const ns = poles === 4 ? 1500 : 3000;
            ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.beginPath();
            for (let n = 0; n <= ns - 20; n += 50) {
              const tau = imTheveninTorque((ns - n) / ns, 230, 30, 38, poles === 4 ? 28 : 26, 38, 480, poles, 50).tau;
              if (n === 0) ctx.moveTo(xMap(n), yMap(clamp(tau, 0, 3.0))); else ctx.lineTo(xMap(n), yMap(clamp(tau, 0, 3.0)));
            }
            ctx.stroke();
          });
        }
        ctx.fillStyle = p.amber; ctx.beginPath(); ctx.arc(xMap(clamp(d.n, 0, maxN)), yMap(clamp(d.t, 0, 3.0)), 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(s.subMode === "wound" ? "Rotor dây quấn: Tmax=const" : "Đặc tính M(n) 4 cực / 2 cực", w / 2, 15);
      }
    }
  }

  function drawLab6() {
    const d = calcLab6(), s = STATE.lab6;
    const c1 = setupCanvas($("vlabC1")), c2 = setupCanvas($("vlabC2"));
    if (s.subMode === "vcurve") {
      if (c1) {
        const { ctx, w, h, p } = c1; ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
        const ox = w * 0.25, oy = h * 0.45, sc = 0.44;
        drawArrow(ctx, ox, oy, ox + 230 * sc, oy, p.blue, 2.6, "V");
        if (BENCH.powerOn && !d.pullOut) {
          const del = -(d.deltaDeg * Math.PI) / 180;
          const ex = ox + d.ea * sc * Math.cos(del), ey = oy - d.ea * sc * Math.sin(del);
          drawArrow(ctx, ox, oy, ex, ey, p.teal, 2.6, "EA");
          drawArrow(ctx, ex, ey, ox + 230 * sc, oy, p.amber, 2.0, "jIaXs");
          drawArrow(ctx, ox, oy, ox + d.iaRe * 140, oy - d.iaIm * 140, p.red, 2.4, "Ia");
        }
        ctx.fillStyle = p.text; ctx.font = "bold 12px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Giản đồ Pha ĐCĐB (δ = " + fmt(d.deltaDeg, 1) + "°)", w / 2, h - 14);
      }
      if (c2) {
        const { ctx, w, h, p } = c2;
        const { xMap, yMap } = drawAxes(ctx, w, h, { l: 48, r: 18, t: 26, b: 36 }, "Dòng kích từ Ikt (A)", "Dòng Ia (A)", 0.1, 1.0, 0, 1.4, p);
        [[0.6, p.blue], [1.2, p.teal], [2.0, p.amber]].forEach(([mVal, col]) => {
          const pPh = (mVal * 157.08) / 3;
          ctx.strokeStyle = col; ctx.lineWidth = Math.abs(s.mMotor - mVal) < 0.25 ? 2.8 : 1.4; ctx.beginPath();
          let started = false;
          for (let ik = 0.1; ik <= 1.0; ik += 0.02) {
            const ea = 520 * ik, sd = (pPh * 320) / (230 * ea);
            if (sd > 0.99) continue;
            const del = Math.asin(sd);
            const ia = Math.hypot(230 - ea * Math.cos(-del), -ea * Math.sin(-del)) / 320;
            if (!started) { ctx.moveTo(xMap(ik), yMap(clamp(ia, 0, 1.4))); started = true; } else ctx.lineTo(xMap(ik), yMap(clamp(ia, 0, 1.4)));
          }
          ctx.stroke();
        });
        if (BENCH.powerOn && !d.pullOut) { ctx.fillStyle = p.red; ctx.beginPath(); ctx.arc(xMap(clamp(s.ikt, 0.1, 1.0)), yMap(clamp(d.ia, 0, 1.4)), 5.5, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Bảng 6.3a/b/c: V-Curve (M = 0.6 / 1.2 / 2.0 N·m)", w / 2, 15);
      }
      return;
    }
    if (s.subMode === "gen") {
      if (c1) {
        const { ctx, w, h, p } = c1; ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
        drawRotorSchematic(ctx, w / 2, h * 0.47, Math.min(w, h) * 0.31, BENCH.angle * (s.nGen / 1500), 0, p, "Máy phát đồng bộ 3φ", "U2=" + fmt(d.u2, 1) + " V | S=" + fmt(d.sApp, 1) + " VA");
      }
      if (c2) {
        const { ctx, w, h, p } = c2;
        const { xMap, yMap } = drawAxes(ctx, w, h, { l: 48, r: 18, t: 26, b: 36 }, "Dòng kích từ Ikt (A)", "Điện áp không tải U2 (V)", 0.1, 1.0, 0, 460, p);
        ctx.strokeStyle = p.blue; ctx.lineWidth = 2.6; ctx.beginPath();
        for (let ik = 0.2; ik <= 0.96; ik += 0.05) {
          const u = 490 * (1 - Math.exp(-ik / 0.55)) * (s.nGen / 1500);
          if (ik === 0.2) ctx.moveTo(xMap(ik), yMap(clamp(u, 0, 460))); else ctx.lineTo(xMap(ik), yMap(clamp(u, 0, 460)));
        }
        ctx.stroke();
        ctx.fillStyle = p.amber; ctx.beginPath(); ctx.arc(xMap(clamp(s.ikt, 0.1, 1.0)), yMap(clamp(d.u2, 0, 460)), 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Bảng 6.4: Đặc tính không tải U2(Ikt)", w / 2, 15);
      }
      return;
    }
    // Synchronizer
    const th = (s.thetaDeg * Math.PI) / 180;
    const lampAngles = s.lampMode === "dark" ? [th, th, th] : s.phaseOk ? [th, th + 2 * Math.PI / 3, th - 2 * Math.PI / 3] : [th, th - 2 * Math.PI / 3, th + 2 * Math.PI / 3];
    if (c1) {
      const { ctx, w, h, p } = c1; ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      ["H1", "H2", "H3"].forEach((lbl, idx) => {
        const lx = w * (0.25 + idx * 0.25), ly = 68;
        const glow = BENCH.powerOn && !s.synced ? Math.pow(Math.abs(Math.sin(lampAngles[idx] / 2)), 0.9) : 0;
        if (glow > 0.1) { ctx.fillStyle = "rgba(251,191,36," + (glow * 0.45).toFixed(2) + ")"; ctx.beginPath(); ctx.arc(lx, ly, 32, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = "rgb(" + Math.round(70 + glow * 185) + "," + Math.round(70 + glow * 160) + "," + Math.round(60 - glow * 30) + ")";
        ctx.strokeStyle = p.axis; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(lx, ly, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.fillText(lbl, lx, ly + 34);
      });
      const sx = w / 2, sy = h * 0.68, sr = 60;
      ctx.strokeStyle = p.axis; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = p.green; ctx.beginPath(); ctx.arc(sx, sy - sr, 6, 0, Math.PI * 2); ctx.fill();
      drawArrow(ctx, sx, sy, sx + (sr - 10) * Math.cos(-Math.PI / 2 + (s.synced ? 0 : th)), sy + (sr - 10) * Math.sin(-Math.PI / 2 + (s.synced ? 0 : th)), d.ready || s.synced ? p.green : p.red, 3, "");
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText(s.synced ? "ĐÃ HÒA LƯỚI (Bảng 6.7)" : "Hòa đồng bộ 3 đèn (" + (s.lampMode === "dark" ? "Đèn tối" : "Đèn quay") + ")", sx, h - 10);
    }
    if (c2) {
      const { ctx, w, h, p } = c2;
      const { xMap, yMap } = drawAxes(ctx, w, h, { l: 44, r: 16, t: 26, b: 30 }, "Thời gian (ms)", "Điện áp (V)", 0, 40, -600, 600, p);
      ctx.strokeStyle = p.blue; ctx.lineWidth = 2.2; ctx.beginPath();
      for (let ms = 0; ms <= 40; ms += 0.5) { const v = 400 * Math.SQRT2 * Math.sin(2 * Math.PI * 50 * ms / 1000); if (ms === 0) ctx.moveTo(xMap(ms), yMap(v)); else ctx.lineTo(xMap(ms), yMap(v)); }
      ctx.stroke();
      ctx.strokeStyle = p.amber; ctx.lineWidth = 2.2; ctx.beginPath();
      for (let ms = 0; ms <= 40; ms += 0.5) { const v = (s.synced ? 400 : s.ug) * Math.SQRT2 * Math.sin(2 * Math.PI * (s.synced ? 50 : s.fg) * ms / 1000 + (s.synced ? 0 : th)); if (ms === 0) ctx.moveTo(xMap(ms), yMap(clamp(v, -600, 600))); else ctx.lineTo(xMap(ms), yMap(clamp(v, -600, 600))); }
      ctx.stroke();
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Lưới (xanh) vs Máy phát (vàng)", w / 2, 15);
    }
  }

  function drawLab7() {
    const d = calcLab7(), s = STATE.lab7;
    const c1 = setupCanvas($("vlabC1")), c2 = setupCanvas($("vlabC2"));
    if (c1) {
      const { ctx, w, h, p } = c1; ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      const cx = w / 2;
      if (s.subMode === "cb") {
        ctx.strokeStyle = p.axis; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(40, 110); ctx.lineTo(130, 110); ctx.moveTo(w - 130, 110); ctx.lineTo(w - 40, 110); ctx.stroke();
        ctx.strokeStyle = d.tripped ? p.red : p.green; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(130, 110); ctx.lineTo(d.tripped ? 195 : w - 130, d.tripped ? 58 : 110); ctx.stroke();
        ctx.strokeStyle = p.blue; ctx.lineWidth = 2.4;
        for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(cx - 40 + k * 20, 175, 10, 0, Math.PI * 2); ctx.stroke(); }
        ctx.fillStyle = p.text; ctx.font = "bold 12px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(d.tripped ? "CB ĐÃ CẮT MẠCH!" : "CB ĐANG ĐÓNG (" + fmt(s.multiple, 1) + "×Ir)", cx, 36);
      } else if (s.subMode === "ol") {
        const bend = clamp((d.temp - 30) / 85, 0, 1.1) * 44;
        ctx.fillStyle = p.blue; ctx.fillRect(cx - 10, 62, 10, 120);
        ctx.strokeStyle = d.tripped ? p.red : p.amber; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(cx + 2, 182); ctx.quadraticCurveTo(cx + 2 + bend * 0.4, 120, cx + 2 + bend, 64); ctx.stroke();
        ctx.fillStyle = d.tripped ? p.red : p.green; ctx.beginPath(); ctx.arc(cx + 68, 70, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = p.text; ctx.font = "bold 12px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(d.tripped ? "Tiếp điểm 95–96 ĐÃ MỞ!" : "Phiến lưỡng kim uốn cong (T=" + fmt(d.temp, 1) + " °C)", cx, 34);
      } else {
        const tx = w * 0.32, rx = w * 0.68, ty = 52, th = 148;
        ctx.fillStyle = p.panel; ctx.strokeStyle = p.axis; ctx.lineWidth = 2;
        ctx.fillRect(tx - 16, ty, 32, th); ctx.strokeRect(tx - 16, ty, 32, th);
        const tf = clamp((d.temp - 20) / 115, 0, 1);
        ctx.fillStyle = d.temp > 110 ? p.red : d.temp > 90 ? p.amber : p.teal; ctx.fillRect(tx - 13, ty + th * (1 - tf), 26, th * tf);
        ctx.fillRect(rx - 22, ty, 44, th); ctx.strokeRect(rx - 22, ty, 44, th);
        const rf = clamp(Math.log10(Math.max(d.rptc, 80) / 80) / Math.log10(12000 / 80), 0, 1);
        ctx.fillStyle = d.rptc >= 4000 ? p.red : p.blue; ctx.fillRect(rx - 19, ty + th * (1 - rf), 38, th * rf);
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("T=" + fmt(d.temp, 1) + "°C", tx, ty - 10); ctx.fillText("R_PTC=" + fmt(d.rptc, 0) + "Ω", rx, ty - 10);
        ctx.fillText(d.tripped ? "Rơ-le PTC ĐÃ CẮT (>4 kΩ)!" : "Flywheel mass=400 · Friction=20", cx, h - 12);
      }
    }
    if (c2) {
      const { ctx, w, h, p } = c2;
      const { xMap, yMap } = drawAxes(ctx, w, h, { l: 48, r: 18, t: 26, b: 36 }, "Thời gian t (s, bước 5s)", "Nhiệt T (°C) / 15×I (A)", 0, 100, 0, 140, p);
      ctx.strokeStyle = p.red; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(xMap(0), yMap(115)); ctx.lineTo(xMap(100), yMap(115)); ctx.stroke(); ctx.setLineDash([]);
      if (s.history.length > 1) {
        ctx.strokeStyle = p.amber; ctx.lineWidth = 2.4; ctx.beginPath();
        s.history.forEach((pt, idx) => { if (idx === 0) ctx.moveTo(xMap(pt.t), yMap(clamp(pt.temp, 0, 140))); else ctx.lineTo(xMap(pt.t), yMap(clamp(pt.temp, 0, 140))); });
        ctx.stroke();
        ctx.strokeStyle = p.blue; ctx.lineWidth = 1.8; ctx.beginPath();
        s.history.forEach((pt, idx) => { if (idx === 0) ctx.moveTo(xMap(pt.t), yMap(clamp(pt.i * 15, 0, 140))); else ctx.lineTo(xMap(pt.t), yMap(clamp(pt.i * 15, 0, 140))); });
        ctx.stroke();
      }
      if (s.tripTime !== null) { ctx.strokeStyle = p.red; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(xMap(s.tripTime), yMap(0)); ctx.lineTo(xMap(s.tripTime), yMap(140)); ctx.stroke(); }
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Timing Diagram 100 s RMS (t = " + fmt(s.tSim, 1) + " s)", w / 2, 15);
    }
  }

  // ==================== UI BUILDERS ====================

  function sliderHtml(id, label, min, max, step, val, unit) {
    return '<div class="vlab-control"><label for="' + id + '"><span>' + label + '</span><strong id="' + id + '_v">' + val + (unit ? " " + unit : "") + '</strong></label>' +
      '<input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '" /></div>';
  }
  function metersHtml(items) {
    return '<div class="vlab-meters">' + items.map((it) => '<div class="vlab-meter"><div class="vlab-meter-lbl">' + it[0] + '</div><div class="vlab-meter-val">' + it[1] + '</div></div>').join("") + '</div>';
  }

  function renderDocStrip(lab) {
    const box = $("vlabDocStrip");
    if (!box) return;
    const info = getCurrentSpec(lab);
    if (!info || !info.labSpec) { box.innerHTML = ""; return; }
    const { labSpec, sub } = info;
    const checks = BENCH.safetyChecked[lab] || [false, false, false];
    const allSafe = checks.every(Boolean);

    const stepsHtml = sub ? '<ol class="vlab-steps">' + sub.steps.map((st) => "<li>" + escHtml(st) + "</li>").join("") + "</ol>" : "";
    const safetyHtml = labSpec.safetyChecks.map((txt, idx) => (
      '<label class="vlab-safety-item"><input type="checkbox" data-safe-idx="' + idx + '" ' + (checks[idx] ? "checked" : "") + ' /><span>' + escHtml(txt) + '</span></label>'
    )).join("");

    const cadHtml = sub
      ? '<figure class="ebook-figure vlab-cad-fig"><img src="' + escHtml(sub.cadImg) + '" alt="' + escHtml(sub.cadCaption) + '" /><figcaption>' + escHtml(sub.cadCaption) + ' <em>(bấm ảnh để phóng to)</em></figcaption></figure>'
      : "";

    const prevDetails = box.querySelector(".vlab-doc-accordion");
    const isOpen = prevDetails ? prevDetails.open : true;

    box.innerHTML =
      '<details class="vlab-doc-accordion"' + (isOpen ? " open" : "") + '>' +
        '<summary class="vlab-doc-accordion-sum">' +
          '<span>📐 Sơ đồ CAD gốc &amp; Quy trình thực hành — ' + escHtml(labSpec.reportFile) + '</span>' +
          '<span class="home-accordion-hint">' + (allSafe ? "✅ An toàn OK" : "Bấm thu gọn / mở rộng") + '</span>' +
        '</summary>' +
        '<div class="vlab-doc-grid" style="margin-top:10px;margin-bottom:0;">' +
          '<div class="vlab-panel">' +
            '<h3 class="vlab-panel-title">📐 Sơ đồ CAD gốc (' + escHtml(labSpec.reportFile) + ')</h3>' +
            '<div class="vlab-doc-meta"><strong>' + escHtml(labSpec.totalPoints) + '</strong> · ' + escHtml(labSpec.devices) + '</div>' +
            cadHtml +
          '</div>' +
          '<div class="vlab-panel">' +
            '<h3 class="vlab-panel-title">📋 Quy trình thực hành &amp; Kiểm tra an toàn</h3>' +
            (sub ? '<div class="vlab-table-badge">📊 ' + escHtml(sub.reportTableTitle) + '</div>' : "") +
            stepsHtml +
            '<div class="vlab-safety-box ' + (allSafe ? "ok" : "") + '">' +
              '<div class="vlab-safety-head">' + (allSafe ? "✅ Đã xác nhận đủ 3 bước an toàn!" : "⚠️ Checklist trước khi đóng nguồn (Rubric 10đ)") + '</div>' +
              '<div class="vlab-safety-list">' + safetyHtml + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</details>';

    box.querySelectorAll("[data-safe-idx]").forEach((cb) => {
      cb.onchange = () => {
        const idx = Number(cb.dataset.safeIdx);
        BENCH.safetyChecked[lab][idx] = cb.checked;
        renderDocStrip(lab);
      };
    });

    const hintEl = $("vlabHintBox");
    if (hintEl) {
      hintEl.style.display = BENCH.hintOpen ? "block" : "none";
      hintEl.innerHTML = sub ? '<strong>💡 Gợi ý nhận xét báo cáo (' + escHtml(labSpec.reportFile) + '):</strong> ' + escHtml(sub.analysisHint) : "";
    }
  }

  function getLogRow(lab) {
    if (lab === "lab1") {
      const d = calcLab1();
      if (STATE.lab1.mode === "3P" && d.u2P) {
        return { To: STATE.lab1.vecGroup, Tai: STATE.lab1.balance, U2U: fmt(d.u2P[0], 1), U2V: fmt(d.u2P[1], 1), U2W: fmt(d.u2P[2], 1), I1U: fmt(d.i1P[0], 2), I1V: fmt(d.i1P[1], 2), I1W: fmt(d.i1P[2], 2) };
      }
      return { Mode: STATE.lab1.mode, U1_V: fmt(d.u1, 1), I1_mA: fmt(d.i0mA, 1), U2_V: fmt(d.u2, 1), I2_mA: fmt(d.i2 * 1000, 0), P1_W: fmt(d.p1, 1), PF: fmt(d.pf, 3), VR_pct: fmt(d.vr, 2) };
    }
    if (lab === "lab2") { const d = calcLab2(); return { Mode: STATE.lab2.mode, U_V: fmt(d.ua, 1), I_A: fmt(d.ia, 2), Ikt_mA: fmt(d.ifA * 1000, 0), n_rpm: fmt(d.n, 0), M_Nm: fmt(d.m, 2), P2_W: fmt(d.p2, 1) }; }
    if (lab === "lab3") { const d = calcLab3(); return { Mode: STATE.lab3.mode, U_V: fmt(d.u, 0), n_rpm: fmt(d.n, 0), I_A: fmt(d.i, 2), M_Nm: fmt(d.m, 2), P2_W: fmt(d.p2, 1), Eta_pct: fmt(d.eta, 1) }; }
    if (lab === "lab4") { const d = calcLab4(); return { Conn: STATE.lab4.conn, M_Nm: fmt(d.t, 2), n_rpm: fmt(d.n, 0), I_A: fmt(d.iLine, 2), Upha_V: fmt(d.uPh, 0), Q_var: fmt(d.q, 1), PF: fmt(d.pf, 3), Eta_pct: fmt(d.eta, 1) }; }
    if (lab === "lab5") {
      const d = calcLab5();
      if (STATE.lab5.subMode === "fault" && d.fault) {
        return { CongTac: d.fault.label, U1_U2: d.fault.u, V1_V2: d.fault.v, W1_W2: d.fault.w, U1_V1: d.fault.uv, U1_W1: d.fault.uw, V1_W1: d.fault.vw, U1_PE: d.fault.pe[0], W1_PE: d.fault.pe[2] };
      }
      return { Mode: STATE.lab5.subMode, n_rpm: fmt(d.n, 0), M_Nm: fmt(d.t, 2), I_A: fmt(d.i1, 2), s_pct: fmt(d.s * 100, 1) };
    }
    if (lab === "lab6") {
      const d = calcLab6();
      if (STATE.lab6.subMode === "gen") return { Ikt_A: fmt(STATE.lab6.ikt, 2), n_rpm: STATE.lab6.nGen, R_Ohm: STATE.lab6.rGen, U2_V: fmt(d.u2, 1), I_A: fmt(d.ia, 3), S_VA: fmt(d.sApp, 1) };
      if (STATE.lab6.subMode === "sync" && STATE.lab6.synced) return { Bang6_7: "M=-0.4Nm", Ikt_A: fmt(STATE.lab6.ikt, 2), P_W: fmt(d.p, 1), Q_var: fmt(d.q, 1), PF: fmt(d.pf, 3) };
      return { Bang: "6.1-6.3", M_Nm: fmt(STATE.lab6.mMotor, 2), Ikt_A: fmt(STATE.lab6.ikt, 2), Ia_A: fmt(d.ia, 3), PF: fmt(d.pf, 3), Type: d.pfType };
    }
    const d = calcLab7(); return { Mode: STATE.lab7.subMode, t_s: fmt(d.t, 1), I_A: fmt(d.i, 2), T_C: fmt(d.temp, 1), R_PTC_Ohm: fmt(d.rptc, 0), Trip: d.tripped ? "YES" : "NO" };
  }

  function autoSweep(lab) {
    if (!BENCH.powerOn) { BENCH.powerOn = true; BENCH.tripped = false; syncPowerBarUI(); }
    const log = [];
    if (lab === "lab1") {
      const s = STATE.lab1;
      if (s.mode === "OC" || s.mode === "IRON") {
        const prev = s.u1;
        [0, 30, 60, 90, 120, 150, 180, 210, 230].forEach((u) => { s.u1 = u; log.push(getLogRow("lab1")); });
        s.u1 = prev;
      } else if (s.mode === "3P") {
        const prevB = s.balance;
        ["sym", "unb1", "unb2"].forEach((b) => { s.balance = b; log.push(getLogRow("lab1")); });
        s.balance = prevB;
      } else {
        const prevM = s.mode;
        ["OC", "R", "C", "L"].forEach((m) => { s.mode = m; log.push(getLogRow("lab1")); });
        s.mode = prevM;
      }
    } else if (lab === "lab2") {
      const s = STATE.lab2;
      if (s.mode === "motor") {
        const prev = s.mLoad;
        [0.2, 0.4, 0.6, 0.8, 1.0, 1.2].forEach((m) => { s.mLoad = m; log.push(getLogRow("lab2")); });
        s.mLoad = prev;
      } else if (s.mode === "speed") {
        const prev = s.ua;
        [220, 190, 160].forEach((u) => { s.ua = u; log.push(getLogRow("lab2")); });
        s.ua = prev;
      } else {
        const prevN = s.nDrive;
        [2000, 1800, 1600, 1400, 1200].forEach((n) => { s.nDrive = n; log.push(getLogRow("lab2")); });
        s.nDrive = prevN;
      }
    } else if (lab === "lab3") {
      const s = STATE.lab3, prevN = s.nSet;
      const pts = s.mode.startsWith("univ") ? [3500, 3250, 3000, 2750, 2500, 2250, 2000] : [2980, 2950, 2930, 2900, 2870];
      pts.forEach((n) => { s.nSet = n; log.push(getLogRow("lab3")); });
      s.nSet = prevN;
    } else if (lab === "lab4") {
      const s = STATE.lab4, prevM = s.mLoad;
      const pts = s.conn === "Y" ? [0.0, 0.1, 0.3, 0.5, 0.7, 0.9] : [0.0, 0.5, 1.0, 1.5, 2.0, 2.5];
      pts.forEach((m) => { s.mLoad = m; log.push(getLogRow("lab4")); });
      s.mLoad = prevM;
    } else if (lab === "lab5") {
      const s = STATE.lab5;
      if (s.subMode === "fault") {
        const prevF = s.faultId;
        ["sw2", "sw5", "sw11", "sw14", "sw36", "sw45", "sw58", "all"].forEach((id) => { s.faultId = id; log.push(getLogRow("lab5")); });
        s.faultId = prevF;
      } else if (s.subMode === "wound") {
        const prev = s.rExt; [0, 2, 4, 6, 9, 12].forEach((r) => { s.rExt = r; log.push(getLogRow("lab5")); }); s.rExt = prev;
      } else {
        const prevD = s.dahConn; ["D", "YY"].forEach((c) => { s.dahConn = c; log.push(getLogRow("lab5")); }); s.dahConn = prevD;
      }
    } else if (lab === "lab6") {
      const s = STATE.lab6, prev = s.ikt;
      [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.95].forEach((ik) => { s.ikt = ik; log.push(getLogRow("lab6")); });
      s.ikt = prev;
    } else {
      STATE.lab7.history.forEach((pt) => log.push({ Mode: STATE.lab7.subMode, t_s: fmt(pt.t, 1), I_A: fmt(pt.i, 2), T_C: fmt(pt.temp, 1), R_PTC_Ohm: fmt(pt.rptc, 0), Trip: STATE.lab7.tripTime !== null && pt.t >= STATE.lab7.tripTime - 0.1 ? "YES" : "NO" }));
      if (!log.length) log.push(getLogRow("lab7"));
    }
    BENCH.logs[lab] = BENCH.logs[lab].concat(log);
    renderLogTable(lab);
    renderActiveLabUI();
  }

  function exportCsv(lab) {
    const rows = BENCH.logs[lab];
    if (!rows.length) { alert("Bảng đo đang trống! Hãy nhấn '⚡ Đo theo bảng báo cáo EIU' hoặc '📋 Ghi điểm đo' trước."); return; }
    const keys = Object.keys(rows[0]);
    const csv = "\ufeff" + [keys.join(",")].concat(rows.map((r) => keys.map((k) => '"' + String(r[k]).replace(/"/g, '""') + '"').join(","))).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "EE301_" + lab + "_EIU_Report.csv";
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 200);
  }

  function renderLogTable(lab) {
    const wrap = $("vlabLogWrap");
    if (!wrap) return;
    const rows = BENCH.logs[lab];
    if (!rows.length) {
      wrap.innerHTML = '<div style="font-size:0.84rem;color:var(--text-muted);padding:8px 0;">Chưa có dữ liệu. Nhấn <strong>⚡ Đo theo bảng báo cáo EIU</strong> để điền tự động đúng các mốc đo trong file PDF báo cáo, hoặc <strong>📋 Ghi điểm đo</strong> thủ công.</div>';
      return;
    }
    const keys = Object.keys(rows[0]);
    wrap.innerHTML = '<div class="table-wrap"><table class="vlab-log-table"><thead><tr><th>#</th>' +
      keys.map((k) => "<th>" + escHtml(k) + "</th>").join("") + '</tr></thead><tbody>' +
      rows.map((r, i) => "<tr><td>" + (i + 1) + "</td>" + keys.map((k) => "<td>" + escHtml(r[k]) + "</td>").join("") + "</tr>").join("") +
      "</tbody></table></div>";
  }

  function syncPowerBarUI() {
    const pBtn = $("vlabPowerBtn"), rBadge = $("vlabRubric");
    if (pBtn) { pBtn.textContent = BENCH.powerOn ? "⏻ Ngắt nguồn" : "⚡ Đóng nguồn"; pBtn.className = "btn " + (BENCH.powerOn ? "btn-done-active" : "btn-primary"); }
    if (rBadge) { rBadge.textContent = "🛡 Rubric an toàn: " + BENCH.rubricSafety + "/10đ"; rBadge.className = "vlab-rubric " + (BENCH.rubricSafety >= 10 ? "ok" : BENCH.rubricSafety >= 6 ? "warn" : "danger"); }
  }

  function renderMetersAndStatus() {
    const lab = BENCH.activeLab, stBox = $("vlabStatus"), mBox = $("vlabMeters");
    if (!stBox || !mBox) return;
    let d, items;
    if (lab === "lab1") {
      d = calcLab1();
      items = (STATE.lab1.mode === "3P" && d.u2P)
        ? [["U2U (V)", fmt(d.u2P[0], 1)], ["U2V (V)", fmt(d.u2P[1], 1)], ["U2W (V)", fmt(d.u2P[2], 1)], ["I1U (A)", fmt(d.i1P[0], 2)], ["I1V (A)", fmt(d.i1P[1], 2)], ["I1W (A)", fmt(d.i1P[2], 2)]]
        : [["U1 (V)", fmt(d.u1, 1)], ["I0/I1 (mA)", fmt(d.i0mA, 1)], ["U2 (V)", fmt(d.u2, 1)], ["I2 (mA)", fmt(d.i2 * 1000, 0)], ["P1 (W)", fmt(d.p1, 1)], ["cosφ", fmt(d.pf, 3)], ["VR (%)", fmt(d.vr, 2)], ["η (%)", fmt(d.eta, 1)]];
    } else if (lab === "lab2") {
      d = calcLab2();
      items = [["Ua/UG (V)", fmt(d.ua, 1)], ["Ia/IG (A)", fmt(d.ia, 2)], ["Ikt (mA)", fmt(d.ifA * 1000, 0)], ["E0 (V)", fmt(d.ea, 1)], ["n (rpm)", fmt(d.n, 0)], ["M (N·m)", fmt(d.m, 2)], ["P2 (W)", fmt(d.p2, 1)], ["η (%)", fmt(d.eta, 1)]];
    } else if (lab === "lab3") {
      d = calcLab3();
      items = [["U (V)", fmt(d.u, 0)], ["I (A)", fmt(d.i, 2)], ["n (rpm)", fmt(d.n, 0)], ["M (N·m)", fmt(d.m, 2)], ["Tst (N·m)", fmt(d.tStart, 2)], ["P2 (W)", fmt(d.p2, 1)], ["η (%)", fmt(d.eta, 1)]];
    } else if (lab === "lab4") {
      d = calcLab4();
      items = [["U dây (V)", fmt(d.uLine, 0)], ["U pha (V)", fmt(d.uPh, 0)], ["I dây (A)", fmt(d.iLine, 2)], ["n (rpm)", fmt(d.n, 0)], ["M (N·m)", fmt(d.t, 2)], ["Q (var)", fmt(d.q, 1)], ["cosφ", fmt(d.pf, 3)], ["η (%)", fmt(d.eta, 1)]];
    } else if (lab === "lab5") {
      d = calcLab5();
      items = (STATE.lab5.subMode === "fault" && d.fault)
        ? [["U1–U2", d.fault.u + " Ω"], ["V1–V2", d.fault.v + " Ω"], ["W1–W2", d.fault.w + " Ω"], ["U1–V1", d.fault.uv + " Ω"], ["V1–W1", d.fault.vw + " Ω"], ["U1–PE", d.fault.pe[0] + " Ω"], ["W1–PE", d.fault.pe[2] + " Ω"]]
        : [["I1 (A)", fmt(d.i1, 2)], ["I2 (A)", fmt(d.i2, 2)], ["I3 (A)", fmt(d.i3, 2)], ["n (rpm)", fmt(d.n, 0)], ["M (N·m)", fmt(d.t, 2)], ["Tmax", fmt(d.tMax, 2)], ["smax", fmt(d.sMax, 2)]];
    } else if (lab === "lab6") {
      d = calcLab6();
      items = STATE.lab6.subMode === "gen"
        ? [["Ikt (A)", fmt(STATE.lab6.ikt, 2)], ["n (rpm)", STATE.lab6.nGen], ["U2 (V)", fmt(d.u2, 1)], ["I (A)", fmt(d.ia, 3)], ["S (VA)", fmt(d.sApp, 1)]]
        : STATE.lab6.subMode === "sync" && !STATE.lab6.synced
          ? [["U lưới", "400 V"], ["U phát", fmt(STATE.lab6.ug, 0) + " V"], ["f lưới", "50.00 Hz"], ["f phát", fmt(STATE.lab6.fg, 2) + " Hz"], ["|Δθ|", fmt(d.dTh || 0, 1) + "°"], ["Trạng thái", d.pfType]]
          : [["Ikt (A)", fmt(STATE.lab6.ikt, 2)], ["P (W)", fmt(d.p, 1)], ["Q (var)", fmt(d.q, 1)], ["Ia (A)", fmt(d.ia, 3)], ["δ (°)", fmt(d.deltaDeg, 1)], ["cosφ", fmt(d.pf, 3)]];
    } else {
      d = calcLab7();
      items = [["t (s)", fmt(d.t, 1)], ["I (A)", fmt(d.i, 2)], ["T (°C)", fmt(d.temp, 1)], ["R_PTC (Ω)", fmt(d.rptc, 0)], ["Trạng thái", d.tripped ? "ĐÃ CẮT" : "BÌNH THƯỜNG"]];
    }
    mBox.innerHTML = metersHtml(items);
    const showTrip = BENCH.tripped && BENCH.tripReason;
    stBox.className = "vlab-status " + (showTrip ? "danger" : d.level || "ok");
    stBox.textContent = showTrip ? "🛑 " + BENCH.tripReason : d.msg;
  }

  function renderControls(lab) {
    const cBox = $("vlabControls");
    if (!cBox) return;
    const s = STATE[lab];
    let html = "";
    if (lab === "lab1") {
      html += '<div class="vlab-control"><label><span>Mục thí nghiệm (1. TRANSFORMER.pdf)</span></label><select id="l1_mode">' +
        '<option value="OC">1.1–1.2 Không tải (OC — Bảng 1.2)</option><option value="R">1.3 Tải bóng đèn (R — Bảng 1.3)</option>' +
        '<option value="L">1.3 Tải cuộn dây (L — Bảng 1.3)</option><option value="C">1.3 Tải tụ điện (C — VR âm)</option>' +
        '<option value="IRON">1.4 Tổn hao sắt từ (RFe, XH)</option><option value="SC">1.5 Ngắn mạch (Iđm=0.145 A)</option>' +
        '<option value="3P">2.1–2.3 MBA 3 pha (Yy0/YNy0/Yz11/Dy5)</option></select></div>';
      html += sliderHtml("l1_u1", "Điện áp sơ cấp U1", 0, s.mode === "SC" ? 40 : 230, 1, s.u1, "V");
      if (s.mode === "R" || s.mode === "L" || s.mode === "C" || s.mode === "3P") html += sliderHtml("l1_load", "Mức mang tải", 0, 120, 5, s.loadPct, "%");
      if (s.mode === "3P") {
        html += '<div class="vlab-control"><label><span>Tổ đấu dây 3 pha</span></label><select id="l1_vec"><option value="Yy0">Yy0 (không trung tính)</option><option value="YNy0">YNy0 (có trung tính)</option><option value="Yz11">Yz11</option><option value="Dy5">Dy5</option></select></div>';
        html += '<div class="vlab-control"><label><span>Tình trạng tải 3 pha</span></label><select id="l1_bal"><option value="sym">Tải đối xứng</option><option value="unb1">1 pha không đối xứng</option><option value="unb2">2 pha không đối xứng</option></select></div>';
      }
    } else if (lab === "lab2") {
      html += '<div class="vlab-control"><label><span>Mục thí nghiệm (2. DC MACHINES.pdf)</span></label><select id="l2_mode">' +
        '<option value="motor">1.1 Động cơ DC (Bảng 2.2)</option><option value="speed">1.2 Điều khiển tốc độ (Bảng 2.3/2.4)</option><option value="gen">2.1–2.3 Máy phát DC (Bảng 2.5–2.7)</option></select></div>';
      html += sliderHtml("l2_if", "Dòng kích từ If", 0, 0.45, 0.01, s.ifA, "A");
      if (s.mode === "gen") {
        html += sliderHtml("l2_n", "Tốc độ kéo n", 1200, 2000, 100, s.nDrive, "rpm");
        html += sliderHtml("l2_rl", "Điện trở tải R", 100, 1000, 20, s.rLoad, "Ω");
        html += '<div class="vlab-control"><label><span>Mức kích từ (Bảng 2.6/2.7)</span></label><select id="l2_pct"><option value="100">100% Ikt định mức</option><option value="50">50% Ikt định mức</option></select></div>';
        html += '<div class="vlab-control vlab-checks"><label><input type="checkbox" id="l2_pol" ' + (s.polRev ? "checked" : "") + '/> Đảo cực kích từ / chiều quay (Hình 2.6)</label></div>';
      } else {
        html += sliderHtml("l2_ua", "Điện áp phần ứng Ua", 0, 220, 10, s.ua, "V");
        html += sliderHtml("l2_m", "Mô-men tải M", 0.0, 1.8, 0.1, s.mLoad, "N·m");
        if (s.mode === "speed") html += sliderHtml("l2_radd", "Điện trở phụ R_phụ", 0, 40, 2, s.rAdd, "Ω");
      }
    } else if (lab === "lab3") {
      html += '<div class="vlab-control"><label><span>Mục thí nghiệm (3. SIGLE PHASE AC.pdf)</span></label><select id="l3_mode">' +
        '<option value="cap">2. Tụ khởi động/chạy (Bảng 4.7)</option><option value="split">Dây quấn phụ điện trở</option>' +
        '<option value="univ_dc">1.1.1 Vạn năng DC (Bảng 4.2)</option><option value="univ_ac">1.1.2 Vạn năng AC (Bảng 4.3)</option></select></div>';
      html += sliderHtml("l3_u", "Điện áp nguồn U", 120, 230, 5, s.u, "V");
      if (s.mode.startsWith("univ")) html += sliderHtml("l3_nset", "Speed Control n", 2000, 3500, 250, s.nSet, "rpm");
      else if (s.mode === "cap") {
        html += sliderHtml("l3_nset", "Speed Control n (Bảng 4.7)", 2870, 2980, 10, clamp(s.nSet, 2870, 2980), "rpm");
        html += sliderHtml("l3_cap", "Tụ điện C", 0, 25, 1, s.capUf, "μF");
        html += '<div class="vlab-control"><label><span>Loại tải (Mục 2.3)</span></label><select id="l3_lp"><option value="pump">Pump / Fan</option><option value="hoist">Hoist Drive</option></select></div>';
        html += '<div class="vlab-control vlab-checks"><label><input type="checkbox" id="l3_f3" ' + (s.f3CaOpen ? "checked" : "") + '/> Ngắt cầu nối F3–CA (bỏ tụ khởi động)</label></div>';
      } else {
        html += sliderHtml("l3_m", "Mô-men tải M", 0.1, 1.5, 0.05, s.mLoad, "N·m");
      }
      if (s.mode === "cap" || s.mode === "split") html += '<div class="vlab-control vlab-checks"><label><input type="checkbox" id="l3_rev" ' + (s.revAux ? "checked" : "") + '/> Đảo cực cuộn phụ (Hình 4.12)</label></div>';
    } else if (lab === "lab4") {
      html += '<div class="vlab-control"><label><span>Kiểu đấu (Lab 4 PDF — Bảng 5.2a/b)</span></label><select id="l4_conn"><option value="Y">Sao (Y — Bảng 5.2a)</option><option value="D">Tam giác (Δ — Bảng 5.2b)</option></select></div>';
      html += '<div class="vlab-control"><label><span>Tải động ActiveServo (Mục 1.3)</span></label><select id="l4_load">' +
        '<option value="torque">Torque Control</option><option value="fly500">Flywheel — 500 rpm</option><option value="fly1000">Flywheel — 1000 rpm</option>' +
        '<option value="fly1500">Flywheel — 1500 rpm</option><option value="cal4">Calender L1 = 4</option><option value="cal8">Calender L1 = 8</option></select></div>';
      html += sliderHtml("l4_m", "Mô-men cản M", 0, 2.5, 0.1, s.mLoad, "N·m");
      html += '<div class="vlab-control"><label><span>Tụ bù Q (Mục 1.4)</span></label><select id="l4_cap"><option value="0">0 μF/pha</option><option value="1">1 μF/pha (động cơ 300W)</option><option value="2">2 μF/pha</option></select></div>';
      html += '<div class="vlab-control vlab-checks"><label><input type="checkbox" id="l4_rev" ' + (s.phaseSeq < 0 ? "checked" : "") + '/> Đảo thứ tự 2 pha (Hình 3.6)</label></div>';
    } else if (lab === "lab5") {
      html += '<div class="vlab-control"><label><span>Mục thí nghiệm (Lab 5 PDF)</span></label><select id="l5_sub">' +
        '<option value="dahlander">1. Dahlander Δ–YY (20đ)</option><option value="two_wind">2. Hai cuộn dây riêng (20đ)</option>' +
        '<option value="wound">Rotor dây quấn (R_phụ)</option><option value="fault">3. Mô phỏng 8 lỗi (10đ)</option></select></div>';
      if (s.subMode === "dahlander") {
        html += '<div class="vlab-control"><label><span>Cấp tốc độ</span></label><select id="l5_dah"><option value="D">Δ — 4 cực (Bảng 3.4a)</option><option value="YY">YY — 2 cực (Bảng 3.4b)</option></select></div>';
        html += '<div class="vlab-control"><label><span>Dạng tải</span></label><select id="l5_dload"><option value="pump">Pump/Fan (Bảng 3.4c)</option><option value="lift">Lifting Drive (Bảng 5.4d)</option></select></div>';
      } else if (s.subMode === "two_wind") {
        html += '<div class="vlab-control"><label><span>Chọn cuộn dây</span></label><select id="l5_tw"><option value="1">Cuộn 1 — 4 cực (Bảng 3.6a)</option><option value="2">Cuộn 2 — 2 cực (Bảng 3.6b)</option></select></div>';
        html += sliderHtml("l5_m", "Mô-men tải M", 0.2, 1.8, 0.05, s.mLoad, "N·m");
      } else if (s.subMode === "wound") {
        html += sliderHtml("l5_rext", "Biến trở rotor R_phụ", 0, 12, 1, s.rExt, "Ω");
        html += sliderHtml("l5_m", "Mô-men tải M", 0.2, 2.0, 0.05, s.mLoad, "N·m");
      } else {
        html += '<div class="vlab-control"><label><span>8 tổ hợp công tắc lỗi (Bảng 5.10–5.12)</span></label><select id="l5_fault">' +
          Object.keys(FAULT_DB).map((k) => '<option value="' + k + '">' + escHtml(FAULT_DB[k].label) + '</option>').join("") + '</select></div>';
      }
    } else if (lab === "lab6") {
      html += '<div class="vlab-control"><label><span>Mục thí nghiệm (Lab 6 PDF)</span></label><select id="l6_sub">' +
        '<option value="vcurve">1. Động cơ đồng bộ &amp; V-Curve (20đ)</option><option value="gen">2. Máy phát đồng bộ (10đ)</option>' +
        '<option value="sync">3. Hòa đồng bộ 3 đèn &amp; Cấp P/Q</option></select></div>';
      if (s.subMode === "vcurve") {
        html += sliderHtml("l6_ikt", "Dòng kích từ Ikt", 0.1, 0.95, 0.05, s.ikt, "A");
        html += sliderHtml("l6_m", "Mô-men tải M (Bảng 6.3)", 0.1, 2.0, 0.1, s.mMotor, "N·m");
      } else if (s.subMode === "gen") {
        html += sliderHtml("l6_ikt", "Dòng kích từ Ikt (Bảng 6.4)", 0.2, 0.95, 0.05, s.ikt, "A");
        html += sliderHtml("l6_ng", "Tốc độ kéo n (Bảng 6.5)", 500, 1500, 250, s.nGen, "rpm");
        html += sliderHtml("l6_rg", "Điện trở tải R (Bảng 6.6)", 1100, 2000, 100, s.rGen, "Ω");
      } else {
        if (!s.synced) {
          html += sliderHtml("l6_ug", "Điện áp máy phát Ug", 350, 430, 1, s.ug, "V");
          html += sliderHtml("l6_fg", "Tần số máy phát fg", 48.0, 52.0, 0.05, s.fg, "Hz");
          html += '<div class="vlab-control"><label><span>Kiểu đấu 3 đèn</span></label><select id="l6_lamp"><option value="dark">Đèn tối (Hình 6.14)</option><option value="rotating">Đèn quay</option></select></div>';
          html += '<div class="vlab-control vlab-checks"><label><input type="checkbox" id="l6_seq" ' + (s.phaseOk ? "checked" : "") + '/> Đúng thứ tự pha lưới</label></div>';
          html += '<button class="btn btn-primary" id="l6_syncBtn" type="button" style="width:100%;justify-content:center;margin-top:6px;">⚡ ĐÓNG CẦU DAO HÒA LƯỚI</button>';
        } else {
          html += sliderHtml("l6_ikt", "Dòng kích từ Ikt (Bảng 6.7, M=−0.4)", 0.2, 0.95, 0.05, s.ikt, "A");
          html += '<button class="btn" id="l6_unsyncBtn" type="button" style="width:100%;justify-content:center;margin-top:6px;">⏻ Cắt khỏi lưới để hòa lại</button>';
        }
      }
    } else if (lab === "lab7") {
      html += '<div class="vlab-control"><label><span>Khí cụ bảo vệ (7. APPARATUS.pdf — 50đ)</span></label><select id="l7_sub">' +
        '<option value="cb">1. CB bảo vệ động cơ (20đ)</option><option value="ol">2. Rơ-le nhiệt quá tải (15đ)</option>' +
        '<option value="ptc">3. Thermistor PTC + Flywheel (15đ)</option></select></div>';
      html += sliderHtml("l7_ir", "Dòng chỉnh định Ir", 0.6, 1.6, 0.05, s.ir, "A");
      if (s.subMode === "cb") html += sliderHtml("l7_mult", "Bội số dòng I/Ir", 1.0, 8.0, 0.1, s.multiple, "×Ir");
      else html += sliderHtml("l7_m", "Mô-men tải M", 0.6, 2.8, 0.1, s.mLoad, "N·m");
      html += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">' +
        '<button class="btn btn-primary" id="l7_playBtn" type="button">' + (s.running ? "⏸ Tạm dừng" : "▶ Chạy 100 s") + '</button>' +
        '<button class="btn" id="l7_rstBtn" type="button">↺ t=0</button>' +
        '<select id="l7_spd" class="btn"><option value="1">1×</option><option value="5">5×</option><option value="10">10×</option></select></div>';
    }
    cBox.innerHTML = html;

    const bindSel = (id, obj, key, rebuild, isNum) => {
      const el = $(id); if (!el) return; el.value = String(obj[key]);
      el.onchange = () => {
        obj[key] = isNum ? Number(el.value) : el.value;
        if (lab === "lab7") { STATE.lab7.tSim = 0; STATE.lab7.tempC = 30; STATE.lab7.tripTime = null; STATE.lab7.history = []; STATE.lab7.lastSampleT = -1; STATE.lab7.running = false; }
        if (rebuild) renderActiveLabUI(); else { renderDocStrip(lab); renderMetersAndStatus(); }
      };
    };
    const bindRng = (id, obj, key, unit) => {
      const el = $(id); if (!el) return;
      el.oninput = () => { obj[key] = Number(el.value); const lbl = $(id + "_v"); if (lbl) lbl.textContent = el.value + (unit ? " " + unit : ""); renderMetersAndStatus(); };
    };
    if (lab === "lab1") { bindSel("l1_mode", s, "mode", true); bindSel("l1_vec", s, "vecGroup", false); bindSel("l1_bal", s, "balance", false); bindRng("l1_u1", s, "u1", "V"); bindRng("l1_load", s, "loadPct", "%"); }
    else if (lab === "lab2") { bindSel("l2_mode", s, "mode", true); bindSel("l2_pct", s, "genIfPct", false, true); bindRng("l2_if", s, "ifA", "A"); bindRng("l2_ua", s, "ua", "V"); bindRng("l2_m", s, "mLoad", "N·m"); bindRng("l2_radd", s, "rAdd", "Ω"); bindRng("l2_n", s, "nDrive", "rpm"); bindRng("l2_rl", s, "rLoad", "Ω"); const pEl = $("l2_pol"); if (pEl) pEl.onchange = () => { s.polRev = pEl.checked; renderMetersAndStatus(); }; }
    else if (lab === "lab3") { bindSel("l3_mode", s, "mode", true); bindSel("l3_lp", s, "loadProfile", false); bindRng("l3_u", s, "u", "V"); bindRng("l3_nset", s, "nSet", "rpm"); bindRng("l3_cap", s, "capUf", "μF"); bindRng("l3_m", s, "mLoad", "N·m"); const f3 = $("l3_f3"); if (f3) f3.onchange = () => { s.f3CaOpen = f3.checked; renderMetersAndStatus(); }; const rv = $("l3_rev"); if (rv) rv.onchange = () => { s.revAux = rv.checked; renderMetersAndStatus(); }; }
    else if (lab === "lab4") { bindSel("l4_conn", s, "conn", true); bindSel("l4_load", s, "loadType", false); bindSel("l4_cap", s, "compCap", false, true); bindRng("l4_m", s, "mLoad", "N·m"); const rv = $("l4_rev"); if (rv) rv.onchange = () => { s.phaseSeq = rv.checked ? -1 : 1; renderMetersAndStatus(); }; }
    else if (lab === "lab5") { bindSel("l5_sub", s, "subMode", true); bindSel("l5_dah", s, "dahConn", false); bindSel("l5_dload", s, "dahLoad", false); bindSel("l5_tw", s, "twCoil", false, true); bindSel("l5_fault", s, "faultId", false); bindRng("l5_rext", s, "rExt", "Ω"); bindRng("l5_m", s, "mLoad", "N·m"); }
    else if (lab === "lab6") {
      bindSel("l6_sub", s, "subMode", true); bindSel("l6_lamp", s, "lampMode", false); bindRng("l6_ikt", s, "ikt", "A"); bindRng("l6_m", s, "mMotor", "N·m"); bindRng("l6_ng", s, "nGen", "rpm"); bindRng("l6_rg", s, "rGen", "Ω"); bindRng("l6_ug", s, "ug", "V"); bindRng("l6_fg", s, "fg", "Hz");
      const qEl = $("l6_seq"); if (qEl) qEl.onchange = () => { s.phaseOk = qEl.checked; renderMetersAndStatus(); };
      const sb = $("l6_syncBtn"); if (sb) sb.onclick = () => {
        const d = calcLab6();
        if (d.ready) { s.synced = true; renderActiveLabUI(); }
        else { triggerTrip("Đóng cầu dao hòa lưới SAI ĐIỀU KIỆN (Rubric −2đ). Hãy chỉnh U, f, thứ tự pha và đợi đèn tối!", 2); renderMetersAndStatus(); }
      };
      const ub = $("l6_unsyncBtn"); if (ub) ub.onclick = () => { s.synced = false; renderActiveLabUI(); };
    } else if (lab === "lab7") {
      bindSel("l7_sub", s, "subMode", true); bindSel("l7_spd", s, "speedMult", false, true); bindRng("l7_ir", s, "ir", "A"); bindRng("l7_mult", s, "multiple", "×Ir"); bindRng("l7_m", s, "mLoad", "N·m");
      const pb = $("l7_playBtn"); if (pb) pb.onclick = () => { if (!BENCH.powerOn) { BENCH.powerOn = true; BENCH.tripped = false; syncPowerBarUI(); } s.running = !s.running; pb.textContent = s.running ? "⏸ Tạm dừng" : "▶ Chạy 100 s"; };
      const rb = $("l7_rstBtn"); if (rb) rb.onclick = () => { s.running = false; s.tSim = 0; s.tempC = 30; s.tripTime = null; s.history = []; s.lastSampleT = -1; renderActiveLabUI(); };
    }
  }

  function renderActiveLabUI() {
    const lab = BENCH.activeLab;
    const meta = TABS.find((t) => t.id === lab) || TABS[0];
    document.querySelectorAll(".vlab-tab").forEach((b) => b.classList.toggle("active", b.dataset.lab === lab));
    const gl = $("vlabGuideLink"); if (gl) { gl.href = meta.guide; gl.textContent = "📘 Xem bài " + meta.short + " →"; }
    renderDocStrip(lab);
    renderControls(lab);
    renderMetersAndStatus();
    renderLogTable(lab);
    drawActiveLab();
  }

  function drawActiveLab() {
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
    if (updateHash && window.history && window.history.replaceState) window.history.replaceState(null, "", "#" + id);
    renderActiveLabUI();
  }

  function tick(ts) {
    if (!BENCH.lastTs) BENCH.lastTs = ts;
    const dt = Math.min(0.05, (ts - BENCH.lastTs) / 1000);
    BENCH.lastTs = ts;
    if (BENCH.powerOn) {
      BENCH.time += dt; BENCH.angle += dt * 4.2;
      if (BENCH.activeLab === "lab6" && STATE.lab6.subMode === "sync" && !STATE.lab6.synced) STATE.lab6.thetaDeg += (STATE.lab6.fg - 50) * 360 * dt;
      if (BENCH.activeLab === "lab7" && STATE.lab7.running) {
        stepLab7(dt); renderMetersAndStatus();
        if (!STATE.lab7.running && $("l7_playBtn")) $("l7_playBtn").textContent = "▶ Chạy 100 s";
      }
    }
    if (BENCH.activeLab === "lab6" && STATE.lab6.subMode === "sync" && !STATE.lab6.synced) renderMetersAndStatus();
    drawActiveLab();
    BENCH.rafId = window.requestAnimationFrame(tick);
  }

  function mount() {
    const app = $(APP_ID);
    if (!app) return;
    const tabsHtml = TABS.map((t) => '<button type="button" class="vlab-tab" data-lab="' + t.id + '"><strong>' + t.short + '</strong><span>' + t.label + '</span></button>').join("");

    app.innerHTML =
      '<div class="vlab-powerbar">' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
          '<button type="button" class="btn btn-done-active" id="vlabPowerBtn">⏻ Ngắt nguồn</button>' +
          '<button type="button" class="btn vlab-estop" id="vlabEstopBtn">🛑 E-STOP</button>' +
          '<button type="button" class="btn" id="vlabResetBtn">🔄 Reset an toàn</button>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
          '<span class="vlab-rubric ok" id="vlabRubric">🛡 Rubric an toàn: 10/10đ</span>' +
          '<a class="btn" id="vlabGuideLink" href="lab01_mba.html">📘 Xem bài Lab 1 →</a>' +
        '</div>' +
      '</div>' +
      '<div class="vlab-tabs" role="tablist">' + tabsHtml + '</div>' +
      '<div id="vlabDocStrip"></div>' +
      '<div class="vlab-status ok" id="vlabStatus">Sẵn sàng vận hành bàn thử nghiệm 0.3 kW.</div>' +
      '<div class="vlab-grid">' +
        '<div class="vlab-panel"><h3 class="vlab-panel-title">🎛 Bảng điều khiển thiết bị</h3><div id="vlabControls"></div></div>' +
        '<div class="vlab-panel"><h3 class="vlab-panel-title">📟 Đồng hồ đo đa năng SO5127-1Z</h3><div id="vlabMeters"></div></div>' +
      '</div>' +
      '<div class="vlab-canvas-grid">' +
        '<div class="vlab-canvas-card"><canvas id="vlabC1" height="285"></canvas></div>' +
        '<div class="vlab-canvas-card"><canvas id="vlabC2" height="285"></canvas></div>' +
      '</div>' +
      '<div class="vlab-panel" style="margin-top:14px;">' +
        '<div class="vlab-log-head">' +
          '<h3 class="vlab-panel-title" style="margin:0;">📋 Bảng số liệu báo cáo Lab EIU (ActiveServo Logger)</h3>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-primary" id="vlabSweepBtn">⚡ Đo theo bảng báo cáo EIU</button>' +
            '<button type="button" class="btn" id="vlabLogBtn">📋 Ghi điểm đo</button>' +
            '<button type="button" class="btn" id="vlabHintBtn">💡 Gợi ý nhận xét</button>' +
            '<button type="button" class="btn" id="vlabClearBtn">🗑 Xóa bảng</button>' +
            '<button type="button" class="btn" id="vlabCsvBtn">📥 Xuất CSV</button>' +
          '</div>' +
        '</div>' +
        '<div class="vlab-hint-box" id="vlabHintBox" style="display:none;"></div>' +
        '<div id="vlabLogWrap"></div>' +
      '</div>';

    app.querySelectorAll(".vlab-tab").forEach((b) => { b.onclick = () => selectLab(b.dataset.lab, true); });
    $("vlabPowerBtn").onclick = () => { if (BENCH.tripped) BENCH.tripped = false; BENCH.powerOn = !BENCH.powerOn; syncPowerBarUI(); renderMetersAndStatus(); };
    $("vlabEstopBtn").onclick = () => { BENCH.powerOn = false; STATE.lab7.running = false; syncPowerBarUI(); renderActiveLabUI(); };
    $("vlabResetBtn").onclick = resetBench;
    $("vlabLogBtn").onclick = () => { BENCH.logs[BENCH.activeLab].push(getLogRow(BENCH.activeLab)); renderLogTable(BENCH.activeLab); };
    $("vlabSweepBtn").onclick = () => autoSweep(BENCH.activeLab);
    $("vlabHintBtn").onclick = () => { BENCH.hintOpen = !BENCH.hintOpen; renderDocStrip(BENCH.activeLab); };
    $("vlabClearBtn").onclick = () => { BENCH.logs[BENCH.activeLab] = []; renderLogTable(BENCH.activeLab); };
    $("vlabCsvBtn").onclick = () => exportCsv(BENCH.activeLab);

    new MutationObserver(() => drawActiveLab()).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("resize", () => drawActiveLab());
    window.addEventListener("hashchange", () => {
      const h = (location.hash || "").replace("#", "");
      if (TABS.some((t) => t.id === h)) selectLab(h, false);
    });
    const initHash = (location.hash || "").replace("#", "");
    syncPowerBarUI();
    selectLab(TABS.some((t) => t.id === initHash) ? initHash : "lab1", false);
    BENCH.rafId = window.requestAnimationFrame(tick);
  }

  document.addEventListener("DOMContentLoaded", mount);
})();
