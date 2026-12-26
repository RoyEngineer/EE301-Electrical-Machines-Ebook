/* EE 301 — Phòng Thí Nghiệm Ảo (Lucas-Nülle 0.3 kW & ActiveServo Simulator)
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
    logs: {
      lab1: [], lab2: [], lab3: [], lab4: [], lab5: [], lab6: [], lab7: [],
    },
  };

  // Per-lab control state
  const STATE = {
    lab1: {
      mode: "R", // OC | R | L | C | SC | 3P
      u1: 230,
      loadPct: 60, // 0..120%
      vecGroup: "Yy0", // Yy0 | Yd11 | Dy11 | Dd0
    },
    lab2: {
      mode: "motor", // motor | gen
      ua: 220,
      ifA: 0.28,
      rAdd: 0,
      mLoad: 1.0,
      nDrive: 1500,
      rLoad: 250,
    },
    lab3: {
      mode: "cap", // univ_ac | univ_dc | split | cap
      u: 230,
      capUf: 12,
      mLoad: 0.6,
      revAux: false,
      centrifugalOpen: false,
    },
    lab4: {
      conn: "Y", // Y | D
      phaseSeq: 1, // 1 | -1
      loadType: "torque", // torque | flywheel | cal4 | cal8
      mLoad: 1.0,
      compCap: 0, // 0 | 1 | 2 uF per phase
      uLine: 400,
    },
    lab5: {
      subMode: "dahlander", // dahlander | wound | fault
      dahConn: "D", // D (4-pole 1500) | YY (2-pole 3000)
      dahLoad: "pump", // pump | lift
      rExt: 0,
      mLoad: 0.9,
      faultId: "normal", // normal | sw2 | sw5 | sw14 | sw45 | locked
    },
    lab6: {
      subMode: "vcurve", // vcurve | sync
      ikt: 0.45,
      pLoad: 150,
      // Synchronizer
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
      multiple: 1.5, // for CB mode (1..8x)
      mLoad: 1.8, // for OL / PTC mode
      running: false,
      speedMult: 5,
      tSim: 0,
      tempC: 30,
      tripTime: null,
      history: [], // {t, i, temp, rptc}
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
    return String(s).replace(/[&<>"']/g, (c) => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
    ));
  }

  function themePalette() {
    const cls = document.body.classList;
    if (cls.contains("theme-dark")) {
      return {
        bg: "#0f172a",
        panel: "#111827",
        grid: "#243045",
        axis: "#94a3b8",
        text: "#e2e8f0",
        muted: "#94a3b8",
        blue: "#38bdf8",
        teal: "#2dd4bf",
        amber: "#fbbf24",
        red: "#f87171",
        green: "#4ade80",
        purple: "#a78bfa",
        steel: "#64748b",
      };
    }
    if (cls.contains("theme-sepia")) {
      return {
        bg: "#fbf5e6",
        panel: "#f4ecd8",
        grid: "#dfd1b0",
        axis: "#5c4a32",
        text: "#3d3121",
        muted: "#78664e",
        blue: "#0f4c81",
        teal: "#0f625a",
        amber: "#b45309",
        red: "#9e2a2b",
        green: "#2e6b3e",
        purple: "#6d28d9",
        steel: "#7c6a52",
      };
    }
    return {
      bg: "#ffffff",
      panel: "#f8fafc",
      grid: "#e2e8f0",
      axis: "#475569",
      text: "#1e293b",
      muted: "#64748b",
      blue: "#0f4c81",
      teal: "#0f766e",
      amber: "#d97706",
      red: "#dc2626",
      green: "#16a34a",
      purple: "#7c3aed",
      steel: "#64748b",
    };
  }

  function setupCanvas(canvas) {
    if (!canvas) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(260, Math.round(rect.width || canvas.clientWidth || 440));
    const h = Math.max(220, Math.round(rect.height || canvas.clientHeight || 290));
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

    // Grid
    ctx.strokeStyle = p.grid;
    ctx.lineWidth = 1;
    ctx.font = "11px 'Segoe UI', sans-serif";
    ctx.fillStyle = p.muted;

    const nx = (opts && opts.nx) || 5;
    const ny = (opts && opts.ny) || 5;
    for (let i = 0; i <= nx; i++) {
      const xv = xMin + (i * (xMax - xMin)) / nx;
      const x = xMap(xv);
      ctx.beginPath();
      ctx.moveTo(x, pad.t);
      ctx.lineTo(x, pad.t + ph);
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillText(Math.abs(xMax - xMin) >= 50 ? Math.round(xv).toString() : xv.toFixed(1), x, pad.t + ph + 15);
    }
    for (let i = 0; i <= ny; i++) {
      const yv = yMin + (i * (yMax - yMin)) / ny;
      const y = yMap(yv);
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(pad.l + pw, y);
      ctx.stroke();
      ctx.textAlign = "right";
      ctx.fillText(Math.abs(yMax - yMin) >= 50 ? Math.round(yv).toString() : yv.toFixed(1), pad.l - 6, y + 4);
    }

    // Axes border
    ctx.strokeStyle = p.axis;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(pad.l, pad.t);
    ctx.lineTo(pad.l, pad.t + ph);
    ctx.lineTo(pad.l + pw, pad.t + ph);
    ctx.stroke();

    // Axis titles
    ctx.fillStyle = p.text;
    ctx.font = "bold 11px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(xLabel, pad.l + pw / 2, h - 6);
    ctx.save();
    ctx.translate(14, pad.t + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();

    return { xMap, yMap, pw, ph };
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, width, label) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 3) return;
    const ang = Math.atan2(dy, dx);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width || 2.2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    const hl = Math.min(10, Math.max(6, len * 0.25));
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hl * Math.cos(ang - 0.42), y2 - hl * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - hl * Math.cos(ang + 0.42), y2 - hl * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
    if (label) {
      ctx.font = "bold 11px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(label, x2 + 6 * Math.cos(ang), y2 + 6 * Math.sin(ang) + 4);
    }
    ctx.restore();
  }

  function drawRotorSchematic(ctx, cx, cy, r, rotorAng, fieldAng, p, title, subtitle) {
    ctx.save();
    // Stator outer ring
    ctx.strokeStyle = p.steel;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Inner bore
    ctx.strokeStyle = p.axis;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 9, 0, Math.PI * 2);
    ctx.stroke();

    // Stator pole ticks
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.strokeStyle = i % 2 === 0 ? p.blue : p.amber;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx + (r - 12) * Math.cos(a), cy + (r - 12) * Math.sin(a));
      ctx.lineTo(cx + (r - 2) * Math.cos(a), cy + (r - 2) * Math.sin(a));
      ctx.stroke();
    }

    // Rotating stator magnetic field vector
    if (fieldAng !== null && fieldAng !== undefined) {
      const fx = cx + (r - 20) * Math.cos(fieldAng);
      const fy = cy + (r - 20) * Math.sin(fieldAng);
      drawArrow(ctx, cx, cy, fx, fy, p.blue, 2.5, "Bs");
    }

    // Rotor core
    const rr = r * 0.56;
    ctx.fillStyle = p.panel;
    ctx.strokeStyle = p.teal;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotor bars / cross
    for (let i = 0; i < 4; i++) {
      const a = rotorAng + (i * Math.PI) / 2;
      ctx.strokeStyle = i === 0 ? p.red : p.teal;
      ctx.lineWidth = i === 0 ? 3.5 : 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + (rr - 6) * Math.cos(a), cy + (rr - 6) * Math.sin(a));
      ctx.stroke();
    }

    // Shaft center
    ctx.fillStyle = p.text;
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();

    if (title) {
      ctx.fillStyle = p.text;
      ctx.font = "bold 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(title, cx, cy + r + 22);
    }
    if (subtitle) {
      ctx.fillStyle = p.muted;
      ctx.font = "11px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(subtitle, cx, cy + r + 38);
    }
    ctx.restore();
  }

  function triggerTrip(reason, penalty) {
    if (!BENCH.tripped) {
      BENCH.tripped = true;
      BENCH.powerOn = false;
      BENCH.tripReason = reason;
      BENCH.rubricSafety = Math.max(0, BENCH.rubricSafety - (penalty || 2));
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
    // Clamp SC test voltage safely on reset
    if (STATE.lab1.mode === "SC" && STATE.lab1.u1 > 25) STATE.lab1.u1 = 15;
    if (STATE.lab2.mode === "motor" && STATE.lab2.ifA < 0.1) STATE.lab2.ifA = 0.28;
    syncPowerBarUI();
    renderActiveLabUI();
  }

  // ==================== PHYSICS MODELS ====================

  function calcLab1() {
    const s = STATE.lab1;
    const a = 1311 / 1364; // ~0.961 (230V -> 239.3V ideal secondary, 2x682 turns)
    const rEq = 14.0;
    const xEq = 18.5;
    const rC = 2900; // core loss branch ~18W at 230V
    const xM = 1650;
    const u1 = BENCH.powerOn ? s.u1 : 0;

    if (s.mode === "SC" && BENCH.powerOn && s.u1 > 25) {
      triggerTrip("Ngắn mạch MBA ở U1 = " + s.u1 + " V > 25 V làm cháy cầu chì (Rubric −2đ)!", 2);
      return calcLab1();
    }

    if (!BENCH.powerOn) {
      return { u1: 0, i1: 0, u2: 0, i2: 0, p1: 0, p2: 0, pf: 0, vr: 0, eta: 0, phiDeg: 0, level: "warn", msg: "Nguồn đang NGẮT — bật ⚡ Đóng nguồn để tiến hành đo." };
    }

    if (s.mode === "3P") {
      const grpMap = {
        Yy0: { ratio: 1.0, shift: 0, desc: "Yy0 — Điện áp dây sơ/thứ đồng pha (0°), tỷ số 1:1" },
        Yd11: { ratio: 1 / Math.sqrt(3), shift: -30, desc: "Yd11 — Thứ cấp chậm 330° (sớm 30°), U2d = U1d / √3" },
        Dy11: { ratio: Math.sqrt(3), shift: -30, desc: "Dy11 — Thứ cấp sớm 30°, U2d = U1d × √3" },
        Dd0: { ratio: 1.0, shift: 0, desc: "Dd0 — Điện áp dây đồng pha (0°), chịu tải lệch tốt" },
      };
      const g = grpMap[s.vecGroup];
      const u2Ideal = (u1 / a) * g.ratio;
      const i2Nom = safeDiv(300, Math.sqrt(3) * Math.max(u2Ideal, 1), 0);
      const i2 = i2Nom * (s.loadPct / 100);
      const du = (i2 / Math.max(i2Nom, 0.01)) * 0.055 * u2Ideal;
      const u2 = Math.max(0, u2Ideal - du);
      const p2 = Math.sqrt(3) * u2 * i2 * 0.9;
      const pCore = 22 * Math.pow(u1 / 230, 2);
      const pCu = 18 * Math.pow(s.loadPct / 100, 2);
      const p1 = p2 + pCore + pCu;
      const i1 = safeDiv(p1, Math.sqrt(3) * Math.max(u1, 1) * 0.87, 0);
      const vr = safeDiv(u2Ideal - u2, Math.max(u2, 0.1), 0) * 100;
      const eta = safeDiv(p2, Math.max(p1, 0.1), 0) * 100;
      return {
        u1, i1, u2, i2, p1, p2, pf: 0.9, vr, eta, phiDeg: g.shift,
        level: "ok",
        msg: "Tổ đấu dây " + g.desc + " · VR% = " + fmt(vr, 2) + "%",
      };
    }

    if (s.mode === "OC") {
      const i0 = Math.hypot(safeDiv(u1, rC, 0), safeDiv(u1, xM, 0));
      const pCore = safeDiv(u1 * u1, rC, 0);
      const pf = safeDiv(pCore, Math.max(u1 * i0, 1e-4), 0);
      const u2 = u1 / a;
      return {
        u1, i1: i0, u2, i2: 0, p1: pCore, p2: 0, pf: clamp(pf, 0, 1), vr: 0, eta: 0,
        phiDeg: -Math.acos(clamp(pf, 0, 1)) * 180 / Math.PI,
        level: "ok",
        msg: "Thí nghiệm Không tải (OC): Dòng I0 nhỏ, P1 ≈ P_core (tổn hao sắt từ). Dùng xác định Rc và Xm.",
      };
    }

    if (s.mode === "SC") {
      const zEq = Math.hypot(rEq, xEq);
      const i1 = safeDiv(u1, zEq, 0);
      const i2 = i1 * a;
      const p1 = i1 * i1 * rEq;
      const pf = clamp(safeDiv(rEq, zEq, 0), 0, 1);
      return {
        u1, i1, u2: 0, i2, p1, p2: 0, pf, vr: 0, eta: 0,
        phiDeg: -Math.acos(pf) * 180 / Math.PI,
        level: u1 > 18 ? "warn" : "ok",
        msg: "Thí nghiệm Ngắn mạch (SC): Giới hạn an toàn U1 ≤ 25 V! Req = P1/I1² ≈ " + fmt(rEq, 1) + " Ω, Xeq ≈ " + fmt(xEq, 1) + " Ω.",
      };
    }

    // Load R / L / C
    const phiLoad = s.mode === "R" ? 0 : s.mode === "L" ? 0.6435 : -0.6435; // 0°, +37° (lag), -37° (lead)
    const i2Rated = 1.25;
    const i2 = i2Rated * (s.loadPct / 100);
    const i2p = i2 / a;
    const u2Ideal = u1 / a;
    // Voltage drop ΔU ≈ I2' * (Req*cosφ + Xeq*sinφ) * 1/a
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
    let msg = "Tải " + s.mode + " (" + s.loadPct + "%): ";
    let level = s.loadPct > 105 ? "warn" : "ok";
    if (s.mode === "C") msg += "VR% = " + fmt(vr, 2) + "% (ÂM — hiệu ứng Ferranti tăng áp thứ cấp khi tải dung!).";
    else if (s.mode === "L") msg += "Tải cảm làm sụt áp lớn nhất (VR% dương cao) và cosφ trễ.";
    else msg += "Tải thuần trở R: sụt áp nhỏ, cosφ tải = 1.0.";
    if (s.loadPct > 105) msg += " ⚠️ Đang quá tải >100% định mức!";
    return { u1, i1, u2, i2, p1, p2, pf, vr, eta, phiDeg: -phiLoad * 180 / Math.PI, level, msg };
  }

  function calcLab2() {
    const s = STATE.lab2;
    const ra = 8.2;
    const kPhiMax = 1.32;
    const ifMag = s.ifA;
    // Slight magnetic saturation curve
    const kPhi = kPhiMax * (1 - Math.exp(-ifMag / 0.14)) / (1 - Math.exp(-0.28 / 0.14));

    if (!BENCH.powerOn) {
      return { ua: 0, ia: 0, ifA: 0, ea: 0, n: 0, m: 0, p1: 0, p2: 0, eta: 0, level: "warn", msg: "Nguồn đang NGẮT — bật ⚡ Đóng nguồn để chạy máy điện DC." };
    }

    if (s.mode === "motor") {
      if (s.ua > 40 && s.ifA < 0.04) {
        triggerTrip("HỞ MẠCH KÍCH TỪ ĐỘNG CƠ DC (If ≈ 0) — Tốc độ tăng vọt (Runaway > 3500 rpm)! Rubric −6đ!", 6);
        return { ua: 0, ia: 0, ifA: 0, ea: 0, n: 0, m: 0, p1: 0, p2: 0, eta: 0, level: "danger", msg: BENCH.tripReason };
      }
      const rTot = ra + s.rAdd;
      const mTotal = s.mLoad + 0.12; // internal friction torque
      const ia = safeDiv(mTotal, Math.max(kPhi, 0.08), 0);
      const ea = Math.max(0, s.ua - ia * rTot);
      const omega = safeDiv(ea, Math.max(kPhi, 0.08), 0);
      const n = (omega * 60) / (2 * Math.PI);
      const pCu = ia * ia * rTot;
      const pField = s.ua * s.ifA * 0.25; // nominal 55V..220V scaled
      const p1 = s.ua * ia + pField;
      const p2 = s.mLoad * omega;
      const eta = p1 > 1 ? clamp((p2 / p1) * 100, 0, 99) : 0;
      let level = "ok";
      let msg = "Động cơ DC: n = " + fmt(n, 0) + " rpm | Tăng R_phụ làm dốc đặc tính cơ; giảm If làm tăng tốc (nguy hiểm nếu If → 0!).";
      if (ia > 2.0) { level = "warn"; msg = "⚠️ Dòng phần ứng cao (Ia = " + fmt(ia, 2) + " A > 1.8 A định mức) — giảm tải hoặc tăng R_phụ!"; }
      if (n > 2400) { level = "warn"; msg = "⚠️ Kích từ yếu làm tốc độ vượt 2400 rpm — cảnh giác vượt tốc!"; }
      return { ua: s.ua, ia, ifA: s.ifA, ea, n, m: s.mLoad, p1, p2, eta, level, msg };
    }

    // Generator mode (separately excited)
    const omega = (s.nDrive * 2 * Math.PI) / 60;
    const e0 = kPhi * omega;
    const ia = safeDiv(e0, ra + Math.max(s.rLoad, 20), 0);
    const uTerm = ia * s.rLoad;
    const p2 = uTerm * ia;
    const p1 = (kPhi * ia + 0.12) * omega;
    const eta = p1 > 1 ? clamp((p2 / p1) * 100, 0, 99) : 0;
    return {
      ua: uTerm, ia, ifA: s.ifA, ea: e0, n: s.nDrive, m: kPhi * ia, p1, p2, eta,
      level: ia > 1.9 ? "warn" : "ok",
      msg: "Máy phát DC kích từ độc lập: E0 = " + fmt(e0, 1) + " V, sụt áp ΔU = Ia·Ra = " + fmt(ia * ra, 1) + " V.",
    };
  }

  function calcLab3TorqueAt(sVal, sObj) {
    const uRatio = sObj.u / 230;
    if (sObj.mode === "univ_dc" || sObj.mode === "univ_ac") {
      // Series universal motor torque drops with speed
      const base = sObj.mode === "univ_dc" ? 1.55 : 1.25;
      const n = (1 - sVal) * 4000;
      const t = base * uRatio * uRatio * Math.max(0, 1 - n / 5200) * 1.4;
      return { tf: t, tb: 0, tnet: t };
    }
    const sf = clamp(sVal, 0.005, 1.995);
    const sb = clamp(2 - sVal, 0.005, 1.995);
    const r2 = 0.28;
    const x2 = 0.35;
    const tCurve = (sl) => (1.8 * uRatio * uRatio * (r2 / sl)) / (Math.pow(0.16 + r2 / sl, 2) + x2 * x2);
    const tfMain = tCurve(sf);
    const tbMain = tCurve(sb);

    let tAux = 0;
    if (sObj.mode === "split") {
      // Split-phase resistive winding gives modest starting boost
      tAux = 0.58 * uRatio * uRatio * Math.exp(-Math.pow((1 - sVal) / 0.55, 2));
    } else if (sObj.mode === "cap" && !sObj.centrifugalOpen) {
      // Capacitor starting torque peaks near ~14 uF
      const cFactor = clamp(sObj.capUf / 14, 0, 1.35) * (sObj.capUf > 18 ? 0.92 : 1.0);
      tAux = 1.05 * cFactor * uRatio * uRatio * (1.2 - 0.5 * (1 - sVal));
      tAux = Math.max(0, tAux);
    }
    const dir = sObj.revAux ? -1 : 1;
    const tnet = (tfMain - tbMain) + dir * tAux;
    return { tf: tfMain, tb: -tbMain, tnet };
  }

  function calcLab3() {
    const s = STATE.lab3;
    if (!BENCH.powerOn) {
      return { u: 0, i: 0, n: 0, s: 1, tStart: 0, tLoad: s.mLoad, p1: 0, p2: 0, eta: 0, dir: 0, level: "warn", msg: "Nguồn đang NGẮT — bật ⚡ Đóng nguồn." };
    }
    const ns = s.mode.startsWith("univ") ? 4000 : 1500;
    const t0 = calcLab3TorqueAt(1.0, s).tnet;

    // Can it start from standstill?
    const dirSign = (s.mode === "cap" || s.mode === "split") && s.revAux ? -1 : 1;
    const canStart = Math.abs(t0) > s.mLoad * 0.95 && (s.mode !== "cap" || s.capUf > 0.5 || s.centrifugalOpen === false && false);
    const stalled = (s.mode === "cap" && s.capUf < 0.5) || Math.abs(t0) < s.mLoad * 0.5;

    let n = 0;
    let slip = 1;
    if (!stalled) {
      // Find operating slip where |tnet| ≈ mLoad
      let bestS = 0.06;
      let bestErr = 1e9;
      for (let sl = 0.02; sl <= 0.7; sl += 0.005) {
        const res = calcLab3TorqueAt(sl, s);
        const effT = s.mode.startsWith("univ") ? res.tnet : Math.abs(res.tnet);
        const err = Math.abs(effT - s.mLoad);
        if (err < bestErr) { bestErr = err; bestS = sl; }
      }
      slip = bestS;
      n = ns * (1 - slip) * dirSign;
    }

    const uRatio = s.u / 230;
    const i = stalled ? 3.8 * uRatio : (1.1 + 1.45 * s.mLoad) * uRatio * (s.mode === "univ_dc" ? 0.9 : 1);
    const omega = (Math.abs(n) * 2 * Math.PI) / 60;
    const p2 = stalled ? 0 : s.mLoad * omega;
    const pf = s.mode === "univ_dc" ? 1.0 : s.mode === "cap" ? clamp(0.75 + s.capUf * 0.012, 0.5, 0.96) : 0.68;
    const p1 = Math.max(p2 + 35, s.u * i * pf);
    const eta = stalled ? 0 : clamp(safeDiv(p2, p1, 0) * 100, 0, 88);

    let level = "ok";
    let msg = "";
    if (s.mode === "cap" && s.capUf < 0.5) {
      level = "danger";
      msg = "⚠️ C = 0 μF → Không có lệch pha từ trường phụ → Tst = 0! Động cơ 1 pha không thể tự khởi động (bị kẹt, dòng tăng cao!).";
    } else if (stalled) {
      level = "warn";
      msg = "⚠️ Mô-men khởi động Tst (" + fmt(Math.abs(t0), 2) + " N·m) nhỏ hơn tải — rotor không quay!";
    } else if (s.mode === "univ_dc") {
      msg = "Động cơ vạn năng chạy nguồn DC: không có điện kháng XL nên dòng nhỏ hơn, tốc độ & mô-men cao hơn AC.";
    } else if (s.mode === "univ_ac") {
      msg = "Động cơ vạn năng chạy nguồn AC 50 Hz: điện kháng cuộn dây làm giảm áp hữu hiệu và tốc độ so với DC.";
    } else {
      msg = "Chiều quay: " + (dirSign > 0 ? "Thuận (CW)" : "Ngược (CCW — đã đảo cực cuộn phụ)") + " · Tst = " + fmt(Math.abs(t0), 2) + " N·m.";
    }
    return { u: s.u, i, n, s: slip, tStart: t0, tLoad: s.mLoad, p1, p2, eta, pf, dir: dirSign, stalled, level, msg };
  }

  function imTheveninTorque(sl, vPh, r1, x1, r2, x2, xm, poles, freq) {
    const ns = (120 * freq) / poles;
    const ws = (2 * Math.PI * ns) / 60;
    const zThDen = Math.hypot(r1, x1 + xm);
    const vTh = vPh * (xm / Math.max(zThDen, 1e-6));
    // Simplified accurate Thevenin impedance
    const rTh = r1 * Math.pow(xm / Math.max(x1 + xm, 1e-6), 2);
    const xTh = x1;
    const sEff = Math.max(sl, 0.002);
    const num = 3 * vTh * vTh * (r2 / sEff);
    const den = ws * (Math.pow(rTh + r2 / sEff, 2) + Math.pow(xTh + x2, 2));
    const tau = safeDiv(num, Math.max(den, 1e-6), 0);
    const i2 = safeDiv(vTh, Math.hypot(rTh + r2 / sEff, xTh + x2), 0);
    return { tau, i2, ns, ws, vTh, rTh, xTh };
  }

  function calcLab4() {
    const s = STATE.lab4;
    if (!BENCH.powerOn) {
      return { uLine: 0, iLine: 0, n: 0, s: 1, t: 0, p1: 0, p2: 0, q: 0, sApp: 0, pf: 0, eta: 0, tStart: 0, tMax: 0, iStart: 0, level: "warn", msg: "Nguồn đang NGẮT — bật ⚡ Đóng nguồn." };
    }
    // 0.3 kW IM rated: 400V Y / 230V Δ, 4 poles, 50Hz
    // For Y-Δ starting comparison at 400V line supply: Y gets 230.9V/phase, Δ gets 400V/phase (3x torque/current)
    const vPh = s.conn === "Y" ? s.uLine / Math.sqrt(3) : s.uLine;
    const r1 = 36.0, x1 = 42.0, r2 = 31.0, x2 = 42.0, xm = 520.0;
    const st = imTheveninTorque(1.0, vPh, r1, x1, r2, x2, xm, 4, 50);
    const iStart = s.conn === "Y" ? st.i2 : st.i2 * Math.sqrt(3);
    const tMaxInfo = (() => {
      const sm = r2 / Math.hypot(st.rTh, st.xTh + x2);
      return { sm, tMax: imTheveninTorque(sm, vPh, r1, x1, r2, x2, xm, 4, 50).tau };
    })();

    // Effective load torque based on load profile
    let mEff = s.mLoad;
    if (s.loadType === "flywheel") mEff = Math.min(s.mLoad + 0.35, 2.2);
    if (s.loadType === "cal4") mEff = 0.9;
    if (s.loadType === "cal8") mEff = 1.65;

    let slip = 0.06;
    let tOut = 0;
    let stalled = false;
    if (mEff > tMaxInfo.tMax) {
      slip = 1.0; stalled = true; tOut = st.tau;
    } else {
      let bestErr = 1e9;
      for (let sl = 0.005; sl <= tMaxInfo.sm; sl += 0.003) {
        const res = imTheveninTorque(sl, vPh, r1, x1, r2, x2, xm, 4, 50);
        const err = Math.abs(res.tau - mEff);
        if (err < bestErr) { bestErr = err; slip = sl; tOut = res.tau; }
      }
    }

    const op = imTheveninTorque(slip, vPh, r1, x1, r2, x2, xm, 4, 50);
    const n = st.ns * (1 - slip) * s.phaseSeq;
    const omega = (Math.abs(n) * 2 * Math.PI) / 60;
    const p2 = stalled ? 0 : tOut * omega;
    const pCore = 24 * Math.pow(vPh / 230, 2);
    const pRcl = 3 * op.i2 * op.i2 * r2;
    const pScl = 3 * op.i2 * op.i2 * r1;
    const p1 = Math.max(p2 + pCore + pRcl + pScl + 12, 10);
    // Reactive power of motor + compensation capacitors (Qc = 3 * omega_e * C * Vline^2 for Δ-cap or Vph^2 for Y)
    const iMag = vPh / xm;
    const qMotor = 3 * vPh * iMag + 3 * op.i2 * op.i2 * (x1 + x2);
    const wE = 2 * Math.PI * 50;
    const qCap = 3 * wE * (s.compCap * 1e-6) * s.uLine * s.uLine * 0.55; // scaled to 0.3 kW bench
    const qNet = Math.max(5, qMotor - qCap);
    const sApp = Math.hypot(p1, qNet);
    const pf = clamp(safeDiv(p1, sApp, 0), 0, 1);
    const iLine = safeDiv(sApp, Math.sqrt(3) * Math.max(s.uLine, 1), 0);
    const eta = stalled ? 0 : clamp(safeDiv(p2, p1, 0) * 100, 0, 90);

    let level = "ok";
    let msg = "Đấu " + (s.conn === "Y" ? "Sao (Y)" : "Tam giác (Δ)") + " · Chiều: " + (s.phaseSeq > 0 ? "Thuận" : "Ngược") + " · Bù Q = " + s.compCap + " μF/pha → cosφ = " + fmt(pf, 3) + ".";
    if (s.conn === "D" && s.uLine > 250) {
      level = "warn";
      msg = "⚡ Chế độ Tam giác Δ ở 400 V: Ist và Tst gấp 3 lần đấu Sao (Y)! (Chỉ dùng Δ khi nhãn máy ghi 400V Δ hoặc quá độ khởi động).";
    }
    if (stalled) { level = "danger"; msg = "⚠️ Tải vượt quá mô-men cực đại Tmax — động cơ bị KẸT (s = 1)!"; }
    return {
      uLine: s.uLine, iLine, n, s: slip, t: tOut, p1, p2, q: qNet, qMotor, qCap, sApp, pf, eta,
      tStart: st.tau, tMax: tMaxInfo.tMax, iStart, stalled, level, msg,
    };
  }

  function calcLab5() {
    const s = STATE.lab5;
    if (!BENCH.powerOn) {
      return { i1: 0, i2: 0, i3: 0, n: 0, t: 0, s: 1, p1: 0, tMax: 0, sMax: 0, level: "warn", msg: "Nguồn đang NGẮT — bật ⚡ Đóng nguồn." };
    }

    if (s.subMode === "fault") {
      const faults = {
        normal: { i1: 0.72, i2: 0.72, i3: 0.72, n: 1410, t: 1.0, level: "ok", msg: "Bình thường: Ba dòng pha cân bằng (I1 ≈ I2 ≈ I3 = 0.72 A), động cơ chạy êm." },
        sw2: { i1: 0.0, i2: 1.24, i3: 1.24, n: 1320, t: 0.9, level: "warn", msg: "Sw 2 (Đứt pha L1): I1 = 0 A, hai pha còn lại tăng ~1.73×! Động cơ rung, ồn mạnh — nếu chưa quay sẽ không tự khởi động được." },
        sw5: { i1: 0.95, i2: 0.0, i3: 0.95, n: 1340, t: 0.9, level: "warn", msg: "Sw 5 (Hở mạch cuộn V): Mất dòng pha V (I2 = 0 A), mất cân bằng nặng, quá nhiệt cuộn còn lại." },
        sw14: { i1: 2.35, i2: 2.20, i3: 0.85, n: 980, t: 0.5, level: "danger", msg: "Sw 1&4 (Ngắn mạch một phần pha): Dòng vọt rất cao, mất đối xứng nặng, CB/rơ-le nhiệt phải tác động ngay!" },
        sw45: { i1: 0.0, i2: 0.0, i3: 0.0, n: 0, t: 0, level: "danger", msg: "Sw 4&5 (Mất 2 pha): Không có dòng 3 pha, từ trường không hình thành, động cơ dừng hoàn toàn." },
        locked: { i1: 3.15, i2: 3.15, i3: 3.15, n: 0, t: 1.4, level: "danger", msg: "Kẹt Rotor (s = 1): Cả 3 pha cùng chịu dòng khởi động ~4.4× định mức — cực kỳ nguy hiểm nhiệt!" },
      };
      const f = faults[s.faultId] || faults.normal;
      return { i1: f.i1, i2: f.i2, i3: f.i3, n: f.n, t: f.t, s: safeDiv(1500 - f.n, 1500, 0), p1: 400 * (f.i1 + f.i2 + f.i3) / 3 * 1.4, tMax: 3.2, sMax: 0.22, level: f.level, msg: f.msg };
    }

    if (s.subMode === "dahlander") {
      const poles = s.dahConn === "D" ? 4 : 2;
      const vPh = 230;
      const r2 = s.dahConn === "D" ? 28 : 26;
      const st = imTheveninTorque(1.0, vPh, 30, 38, r2, 38, 480, poles, 50);
      const sm = r2 / Math.hypot(st.rTh, st.xTh + 38);
      const tMax = imTheveninTorque(sm, vPh, 30, 38, r2, 38, 480, poles, 50).tau;
      const mReq = s.dahLoad === "pump" ? (s.dahConn === "D" ? 0.42 : 1.15) : s.mLoad;
      let slip = 0.06, tOut = mReq;
      let bestErr = 1e9;
      for (let sl = 0.005; sl <= sm; sl += 0.003) {
        const res = imTheveninTorque(sl, vPh, 30, 38, r2, 38, 480, poles, 50);
        if (Math.abs(res.tau - mReq) < bestErr) { bestErr = Math.abs(res.tau - mReq); slip = sl; tOut = res.tau; }
      }
      const op = imTheveninTorque(slip, vPh, 30, 38, r2, 38, 480, poles, 50);
      const n = st.ns * (1 - slip);
      const i = clamp(op.i2 * 1.15, 0.3, 3.2);
      const msg = "Dahlander " + (s.dahConn === "D" ? "Δ (4 cực, ns = 1500 rpm)" : "YY (2 cực, ns = 3000 rpm)") + " · Tải " + (s.dahLoad === "pump" ? "Bơm/Quạt (M ~ n²)" : "Nâng hạ (M = const)") + ".";
      return { i1: i, i2: i, i3: i, n, t: tOut, s: slip, p1: Math.sqrt(3) * 400 * i * 0.78, tMax, sMax: sm, level: "ok", msg };
    }

    // Wound rotor with external resistor Rext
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
    const n = 1500 * (1 - slip);
    const i = clamp(op.i2 * 1.15, 0.3, 3.5);
    return {
      i1: i, i2: i, i3: i, n, t: tOut, s: slip, p1: Math.sqrt(3) * 400 * i * 0.75, tMax, sMax: sm,
      level: "ok",
      msg: "Rotor dây quấn (R_phụ = " + s.rExt + " Ω): Tăng R_phụ giữ nguyên Tmax ≈ " + fmt(tMax, 2) + " N·m nhưng tăng smax → " + fmt(sm, 2) + " (tăng Tst, giảm Ist!).",
    };
  }

  function calcLab6() {
    const s = STATE.lab6;
    if (!BENCH.powerOn) {
      return { vPh: 0, ea: 0, ia: 0, deltaDeg: 0, pf: 0, pfType: "—", q: 0, n: 0, level: "warn", msg: "Nguồn đang NGẮT — bật ⚡ Đóng nguồn." };
    }
    if (s.subMode === "vcurve") {
      const vPh = 230;
      const xs = 320; // synchronous reactance (Ω) for 0.3 kW bench
      const ea = 520 * s.ikt; // EA proportional to excitation current Ikt
      const pPh = s.pLoad / 3;
      const sinDelta = clamp(safeDiv(pPh * xs, Math.max(vPh * ea, 1), 0), -1, 1);
      if (safeDiv(pPh * xs, Math.max(vPh * ea, 1), 0) > 0.996) {
        return { vPh, ea, ia: 2.5, deltaDeg: 90, pf: 0.4, pfType: "Mất đồng bộ!", q: 0, n: 0, pullOut: true, level: "danger", msg: "⚠️ Mất đồng bộ (Pull-out: δ > 90°)! Tăng dòng kích từ Ikt hoặc giảm tải P." };
      }
      const delta = Math.asin(sinDelta);
      // Motor equation: EA∠-δ = V∠0 - jIaXs  =>  Ia = (V - EA∠-δ) / jXs
      const eRe = ea * Math.cos(-delta);
      const eIm = ea * Math.sin(-delta);
      const dRe = vPh - eRe;
      const dIm = -eIm;
      // Divide by jXs: (a + jb)/j = b - ja
      const iaRe = dIm / xs;
      const iaIm = -dRe / xs;
      const ia = Math.hypot(iaRe, iaIm);
      const q = -3 * vPh * iaIm; // positive = absorbing Q (lagging); negative = supplying Q (leading)
      const phi = Math.atan2(iaIm, iaRe);
      const pf = clamp(Math.cos(phi), 0, 1);
      const pfType = Math.abs(iaIm) < 0.015 ? "Unity (1.0)" : iaIm > 0 ? "Leading (Sớm pha — phát Q)" : "Lagging (Trễ pha — nhận Q)";
      return {
        vPh, ea, ia, iaRe, iaIm, deltaDeg: (delta * 180) / Math.PI, pf, pfType, q, n: 1500, pullOut: false,
        level: delta > 1.25 ? "warn" : "ok",
        msg: "Động cơ đồng bộ: Ikt = " + fmt(s.ikt, 2) + " A → " + pfType + " · Góc tải δ = " + fmt((delta * 180) / Math.PI, 1) + "°.",
      };
    }

    // Synchronizer mode
    const dU = Math.abs(s.ug - 400);
    const dF = Math.abs(s.fg - 50);
    const thNorm = ((s.thetaDeg % 360) + 360) % 360;
    const dTh = Math.min(thNorm, 360 - thNorm);
    const ready = dU <= 12 && dF <= 0.35 && s.phaseOk && dTh <= 15;
    let level = ready ? "ok" : "warn";
    let msg = ready
      ? "✓ ĐỦ 4 ĐIỀU KIỆN HÒA LƯỚI (|ΔU|≤12V, |Δf|≤0.35Hz, đúng thứ tự pha, đèn tối)! Nhấn ⚡ ĐÓNG CẦU DAO!"
      : "Chưa đạt điều kiện hòa: " +
        (dU > 12 ? "|ΔU|=" + fmt(dU, 0) + "V " : "") +
        (dF > 0.35 ? "|Δf|=" + fmt(dF, 2) + "Hz " : "") +
        (!s.phaseOk ? "NGƯỢC thứ tự pha! " : "") +
        (dTh > 15 ? "|Δθ|=" + fmt(dTh, 0) + "°" : "");
    if (s.synced) { level = "ok"; msg = s.syncMsg || "🎉 HÒA ĐỒNG BỘ THÀNH CÔNG! Máy phát đang chạy song song với lưới 400V / 50Hz."; }
    return { vPh: s.ug / Math.sqrt(3), ea: s.ug, ia: 0, deltaDeg: dTh, pf: 1, pfType: ready ? "Sẵn sàng" : "Chưa đạt", q: 0, n: s.fg * 30, dU, dF, dTh, ready, level, msg };
  }

  function stepLab7(dt) {
    const s = STATE.lab7;
    if (!s.running || !BENCH.powerOn || s.tripTime !== null) return;
    const effDt = dt * s.speedMult;
    s.tSim = Math.min(100, s.tSim + effDt);

    let iCurr = 0.72;
    let rPtc = 100;
    if (s.subMode === "cb") {
      iCurr = s.ir * s.multiple;
      const mult = s.multiple;
      if (mult >= 6.0 && s.tSim >= 0.08) {
        s.tripTime = s.tSim; s.running = false;
        triggerTrip("CB cắt TỨC THỜI bằng cơ cấu điện từ (I = " + fmt(iCurr, 2) + " A ≈ " + fmt(mult, 1) + "×Ir) tại t = " + fmt(s.tripTime, 2) + " s!", 0);
        // Safe protection trip does not penalize rubric!
        BENCH.tripped = false; BENCH.powerOn = true; BENCH.tripReason = "";
      } else if (mult > 1.13) {
        const tTrip = clamp(26 / Math.pow(mult - 1.0, 1.8), 1.5, 95);
        s.tempC = 30 + (115 - 30) * (s.tSim / tTrip);
        if (s.tSim >= tTrip) { s.tripTime = s.tSim; s.running = false; }
      } else {
        s.tempC = 30 + 30 * (1 - Math.exp(-s.tSim / 20)) * (mult / 1.1);
      }
    } else if (s.subMode === "ol") {
      iCurr = 0.55 + s.mLoad * 0.55;
      const ratio = iCurr / s.ir;
      const heating = Math.pow(ratio, 2) * 1.15;
      // Thermal model dT/dt
      const tInf = 30 + 78 * heating;
      s.tempC += (tInf - s.tempC) * (effDt / 24);
      if (s.tempC >= 115) { s.tripTime = s.tSim; s.running = false; }
    } else {
      // PTC + Flywheel (mass=400, Friction=20, 100s, step 5s)
      const accelBoost = s.tSim < 20 ? 1.55 * Math.exp(-s.tSim / 12) : 0;
      iCurr = (0.65 + s.mLoad * 0.45) + accelBoost;
      const tInf = 35 + Math.pow(iCurr, 2) * 58;
      s.tempC += (tInf - s.tempC) * (effDt / 22);
      // PTC resistance characteristic jumps steeply above 110°C
      if (s.tempC < 100) rPtc = 85 + s.tempC * 0.65;
      else rPtc = 150 * Math.exp((s.tempC - 100) * 0.24);
      rPtc = Math.min(rPtc, 12000);
      if (rPtc >= 4000) { s.tripTime = s.tSim; s.running = false; }
    }

    if (s.tSim - s.lastSampleT >= 0.6 || s.tripTime !== null) {
      s.lastSampleT = s.tSim;
      s.history.push({ t: s.tSim, i: iCurr, temp: s.tempC, rptc: rPtc });
      if (s.history.length > 220) s.history.shift();
    }
    if (s.tSim >= 100) s.running = false;
  }

  function calcLab7() {
    const s = STATE.lab7;
    let iCurr = 0.72;
    let rPtc = 85 + s.tempC * 0.65;
    if (s.subMode === "cb") iCurr = s.ir * s.multiple;
    else if (s.subMode === "ol") iCurr = 0.55 + s.mLoad * 0.55;
    else {
      const accelBoost = s.tSim < 20 ? 1.55 * Math.exp(-s.tSim / 12) : 0;
      iCurr = (0.65 + s.mLoad * 0.45) + accelBoost;
      rPtc = s.tempC < 100 ? 85 + s.tempC * 0.65 : Math.min(12000, 150 * Math.exp((s.tempC - 100) * 0.24));
    }
    let level = "ok";
    let msg = "";
    if (s.tripTime !== null) {
      level = "danger";
      msg = "🔴 ĐÃ TÁC ĐỘNG CẮT MẠCH tại t = " + fmt(s.tripTime, 2) + " s! " +
        (s.subMode === "cb" ? (s.multiple >= 6 ? "(Cắt tức thời điện từ)" : "(Cắt quá tải nhiệt)") :
          s.subMode === "ol" ? "(Phiến lưỡng kim uốn cong mở tiếp điểm 95–96)" :
            "(R_PTC vượt 4000 Ω → Rơ-le nhiệt điện trở ngắt nguồn!)");
    } else if (s.tempC > 95) {
      level = "warn";
      msg = "⚠️ Nhiệt độ tăng nhanh (" + fmt(s.tempC, 1) + " °C) — sắp chạm ngưỡng tác động bảo vệ!";
    } else if (s.subMode === "ptc") {
      msg = "Thermistor PTC + Bánh đà (mass=400, Friction=20, 100 s, bước 5 s): Nhấn ▶ Chạy mô phỏng để quan sát R_PTC vọt >4000 Ω khi T > 110 °C.";
    } else {
      msg = "Nhấn ▶ Chạy mô phỏng thời gian thực (t = 0..100 s) để quan sát đồ thị ActiveServo và thời điểm cắt mạch.";
    }
    return { t: s.tSim, i: iCurr, temp: s.tempC, rptc: rPtc, tripped: s.tripTime !== null, level, msg };
  }

  // ==================== CANVAS RENDERERS ====================

  function drawLab1() {
    const d = calcLab1();
    const s = STATE.lab1;
    const c1 = setupCanvas($("vlabC1"));
    const c2 = setupCanvas($("vlabC2"));
    if (c1) {
      const { ctx, w, h, p } = c1;
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2 - 8;

      if (s.mode === "3P") {
        // 3-phase clock diagram
        const r = Math.min(w, h) * 0.34;
        ctx.strokeStyle = p.grid;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        ctx.font = "11px 'Segoe UI', sans-serif";
        ctx.fillStyle = p.muted;
        ctx.textAlign = "center";
        for (let k = 0; k < 12; k++) {
          const a = -Math.PI / 2 + (k * Math.PI) / 6;
          ctx.fillText(k === 0 ? "12" : String(k), cx + (r + 14) * Math.cos(a), cy + (r + 14) * Math.sin(a) + 4);
        }
        drawArrow(ctx, cx, cy, cx, cy - r * 0.85, p.blue, 3, "U1 (12h)");
        const shiftRad = -Math.PI / 2 + (-d.phiDeg * Math.PI) / 180;
        drawArrow(ctx, cx, cy, cx + r * 0.72 * Math.cos(shiftRad), cy + r * 0.72 * Math.sin(shiftRad), p.teal, 3, "U2");
        ctx.fillStyle = p.text;
        ctx.font = "bold 12px 'Segoe UI', sans-serif";
        ctx.fillText("Tổ đấu dây: " + s.vecGroup, cx, h - 14);
      } else {
        // Core + animated magnetic flux + phasor inset
        const cw = 150, ch = 120;
        const x0 = 36, y0 = cy - ch / 2;
        ctx.strokeStyle = p.steel;
        ctx.lineWidth = 18;
        ctx.strokeRect(x0, y0, cw, ch);
        // Animated flux dots
        if (BENCH.powerOn && s.u1 > 5) {
          const fluxPos = (BENCH.time * 0.8) % 1;
          const perim = 2 * (cw + ch);
          for (let k = 0; k < 6; k++) {
            const dist = ((fluxPos + k / 6) % 1) * perim;
            let px, py;
            if (dist < cw) { px = x0 + dist; py = y0; }
            else if (dist < cw + ch) { px = x0 + cw; py = y0 + (dist - cw); }
            else if (dist < 2 * cw + ch) { px = x0 + cw - (dist - cw - ch); py = y0 + ch; }
            else { px = x0; py = y0 + ch - (dist - 2 * cw - ch); }
            ctx.fillStyle = p.amber;
            ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fill();
          }
        }
        // Windings labels
        ctx.strokeStyle = p.blue; ctx.lineWidth = 3;
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x0 - 14, y0 + 28 + i * 18); ctx.lineTo(x0 + 14, y0 + 28 + i * 18); ctx.stroke(); }
        ctx.strokeStyle = p.teal; ctx.lineWidth = 3;
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x0 + cw - 14, y0 + 28 + i * 18); ctx.lineTo(x0 + cw + 14, y0 + 28 + i * 18); ctx.stroke(); }
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("N1=1311", x0, y0 - 18);
        ctx.fillText("N2=2×682", x0 + cw, y0 - 18);
        ctx.fillStyle = p.muted;
        ctx.fillText("Từ thông Φ(t)", x0 + cw / 2, y0 + ch + 28);

        // Phasor diagram on right half
        const px0 = Math.max(x0 + cw + 70, w * 0.66), py0 = cy + 6;
        ctx.fillStyle = p.muted; ctx.font = "bold 11px 'Segoe UI', sans-serif";
        ctx.fillText("Giản đồ Pha", px0, y0 - 18);
        const vrLen = Math.min(72, Math.max(30, (d.u2 / 260) * 72));
        drawArrow(ctx, px0, py0, px0 + vrLen, py0, p.blue, 2.5, "U2");
        const ang = (d.phiDeg * Math.PI) / 180;
        const iLen = Math.min(62, Math.max(18, d.i2 * 40));
        if (d.i2 > 0.02 || s.mode === "OC") {
          drawArrow(ctx, px0, py0, px0 + iLen * Math.cos(ang), py0 - iLen * Math.sin(ang), p.amber, 2.5, s.mode === "OC" ? "I0" : "I2");
        }
        ctx.fillStyle = p.text;
        ctx.font = "bold 12px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Chế độ: " + s.mode + " · VR% = " + fmt(d.vr, 2) + "%", w / 2, h - 12);
      }
    }

    if (c2) {
      const { ctx, w, h, p } = c2;
      const pad = { l: 48, r: 18, t: 26, b: 36 };
      const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Dòng tải I2 (A)", "Điện áp U2 (V)", 0, 1.5, 190, 265, p);

      const curves = [
        { mode: "C", col: p.green, label: "Tải C (VR âm)" },
        { mode: "R", col: p.blue, label: "Tải R" },
        { mode: "L", col: p.red, label: "Tải L (sụt mạnh)" },
      ];
      curves.forEach((cv) => {
        ctx.strokeStyle = cv.col;
        ctx.lineWidth = s.mode === cv.mode ? 3 : 1.7;
        ctx.beginPath();
        for (let pct = 0; pct <= 120; pct += 10) {
          const i2 = 1.25 * (pct / 100);
          const phi = cv.mode === "R" ? 0 : cv.mode === "L" ? 0.6435 : -0.6435;
          const a = 1311 / 1364;
          const du = ((i2 / a) * (14 * Math.cos(phi) + 18.5 * Math.sin(phi))) / a;
          const u2 = (s.u1 / a) - du;
          const x = xMap(i2), y = yMap(clamp(u2, 190, 265));
          if (pct === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });

      // Legend
      ctx.font = "11px 'Segoe UI', sans-serif";
      curves.forEach((cv, idx) => {
        ctx.fillStyle = cv.col;
        ctx.fillRect(pad.l + 10, pad.t + 6 + idx * 15, 12, 3);
        ctx.fillStyle = p.text;
        ctx.textAlign = "left";
        ctx.fillText(cv.label, pad.l + 26, pad.t + 11 + idx * 15);
      });

      // Current point
      if (BENCH.powerOn && (s.mode === "R" || s.mode === "L" || s.mode === "C")) {
        ctx.fillStyle = p.amber;
        ctx.beginPath(); ctx.arc(xMap(clamp(d.i2, 0, 1.5)), yMap(clamp(d.u2, 190, 265)), 5.5, 0, Math.PI * 2); ctx.fill();
      }
      // Logged points
      BENCH.logs.lab1.forEach((pt) => {
        ctx.strokeStyle = p.text; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(xMap(clamp(pt.i2, 0, 1.5)), yMap(clamp(pt.u2, 190, 265)), 4, 0, Math.PI * 2); ctx.stroke();
      });
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Đặc tính ngoài U2(I2) — Tải R / L / C", w / 2, 15);
    }
  }

  function drawLab2() {
    const d = calcLab2();
    const s = STATE.lab2;
    const c1 = setupCanvas($("vlabC1"));
    const c2 = setupCanvas($("vlabC2"));
    if (c1) {
      const { ctx, w, h, p } = c1;
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, w, h);
      const r = Math.min(w, h) * 0.31;
      const rotAng = (BENCH.angle * (d.n / 1500)) * 0.9;
      drawRotorSchematic(ctx, w * 0.44, h * 0.48, r, rotAng, 0, p,
        s.mode === "motor" ? "Động cơ DC (0.3 kW)" : "Máy phát DC (kích từ độc lập)",
        "n = " + fmt(d.n, 0) + " rpm | Ia = " + fmt(d.ia, 2) + " A");

      // Field flux vertical gauge
      const gx = w - 68, gy = 48, gh = h - 105;
      ctx.fillStyle = p.panel; ctx.strokeStyle = p.grid; ctx.lineWidth = 1;
      ctx.fillRect(gx, gy, 24, gh); ctx.strokeRect(gx, gy, 24, gh);
      const fillFrac = clamp(s.ifA / 0.45, 0, 1);
      ctx.fillStyle = s.ifA < 0.04 ? p.red : p.blue;
      ctx.fillRect(gx + 2, gy + gh * (1 - fillFrac), 20, gh * fillFrac);
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Từ thông Φ", gx + 12, gy - 10);
      ctx.fillStyle = p.muted; ctx.font = "11px 'Segoe UI', sans-serif";
      ctx.fillText(fmt(s.ifA, 2) + " A", gx + 12, gy + gh + 16);
    }

    if (c2) {
      const { ctx, w, h, p } = c2;
      const pad = { l: 50, r: 18, t: 26, b: 36 };
      if (s.mode === "motor") {
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Mô-men tải M (N·m)", "Tốc độ n (rpm)", 0, 2.5, 0, 2600, p);
        const kPhiMax = 1.32;
        const kPhi = kPhiMax * (1 - Math.exp(-Math.max(s.ifA, 0.05) / 0.14)) / (1 - Math.exp(-0.28 / 0.14));
        const rList = [
          { r: 0, col: p.blue, lbl: "R_phụ = 0 Ω" },
          { r: 20, col: p.amber, lbl: "R_phụ = 20 Ω" },
          { r: 40, col: p.red, lbl: "R_phụ = 40 Ω" },
        ];
        rList.forEach((item) => {
          ctx.strokeStyle = item.col;
          ctx.lineWidth = Math.abs(s.rAdd - item.r) < 6 ? 2.8 : 1.5;
          ctx.beginPath();
          for (let m = 0; m <= 2.5; m += 0.1) {
            const ia = (m + 0.12) / kPhi;
            const n = Math.max(0, ((s.ua - ia * (8.2 + item.r)) / kPhi) * 60 / (2 * Math.PI));
            const x = xMap(m), y = yMap(clamp(n, 0, 2600));
            if (m === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        });
        ctx.font = "11px 'Segoe UI', sans-serif";
        rList.forEach((it, idx) => {
          ctx.fillStyle = it.col; ctx.fillRect(pad.l + 10, pad.t + 6 + idx * 14, 12, 3);
          ctx.fillStyle = p.text; ctx.textAlign = "left"; ctx.fillText(it.lbl, pad.l + 26, pad.t + 11 + idx * 14);
        });
        if (BENCH.powerOn) {
          ctx.fillStyle = p.green;
          ctx.beginPath(); ctx.arc(xMap(clamp(d.m, 0, 2.5)), yMap(clamp(d.n, 0, 2600)), 5.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Đặc tính cơ n(M) — Động cơ DC", w / 2, 15);
      } else {
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Dòng phần ứng Ia (A)", "Điện áp cực U (V)", 0, 2.0, 0, 280, p);
        const omega = (s.nDrive * 2 * Math.PI) / 60;
        const kPhi = 1.32 * (1 - Math.exp(-s.ifA / 0.14)) / (1 - Math.exp(-0.28 / 0.14));
        const e0 = kPhi * omega;
        ctx.strokeStyle = p.blue; ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let ia = 0; ia <= 2.0; ia += 0.1) {
          const u = Math.max(0, e0 - ia * 8.2);
          if (ia === 0) ctx.moveTo(xMap(ia), yMap(clamp(u, 0, 280)));
          else ctx.lineTo(xMap(ia), yMap(clamp(u, 0, 280)));
        }
        ctx.stroke();
        if (BENCH.powerOn) {
          ctx.fillStyle = p.amber;
          ctx.beginPath(); ctx.arc(xMap(clamp(d.ia, 0, 2.0)), yMap(clamp(d.ua, 0, 280)), 5.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Đặc tính ngoài U(Ia) — Máy phát DC", w / 2, 15);
      }
    }
  }

  function drawLab3() {
    const d = calcLab3();
    const s = STATE.lab3;
    const c1 = setupCanvas($("vlabC1"));
    const c2 = setupCanvas($("vlabC2"));
    if (c1) {
      const { ctx, w, h, p } = c1;
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      const r = Math.min(w, h) * 0.31;
      const rotAng = d.stalled ? Math.sin(BENCH.time * 28) * 0.04 : BENCH.angle * (d.n / 1500) * 0.9;
      drawRotorSchematic(ctx, w * 0.48, h * 0.47, r, rotAng, null, p,
        s.mode === "cap" ? "Động cơ 1φ tụ điện (C = " + s.capUf + " μF)" :
          s.mode === "split" ? "Động cơ 1φ tách pha điện trở" :
            s.mode === "univ_dc" ? "Động cơ vạn năng (DC)" : "Động cơ vạn năng (AC 50 Hz)",
        d.stalled ? "KẸT ROTOR (Tst ≈ 0)" : "n = " + fmt(d.n, 0) + " rpm | I = " + fmt(d.i, 2) + " A");
    }

    if (c2) {
      const { ctx, w, h, p } = c2;
      const pad = { l: 48, r: 18, t: 26, b: 36 };
      const maxN = s.mode.startsWith("univ") ? 4500 : 1600;
      const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Tốc độ n (rpm)", "Mô-men M (N·m)", 0, maxN, s.mode.startsWith("univ") ? 0 : -1.5, 2.6, p);
      if (!s.mode.startsWith("univ")) {
        // Zero torque line
        ctx.strokeStyle = p.axis; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(xMap(0), yMap(0)); ctx.lineTo(xMap(maxN), yMap(0)); ctx.stroke();
        ctx.setLineDash([]);
        // Tf & Tb
        [["tf", p.blue, "Tf"], ["tb", p.red, "Tb"]].forEach(([key, col]) => {
          ctx.strokeStyle = col; ctx.lineWidth = 1.4; ctx.setLineDash([5, 3]); ctx.beginPath();
          for (let n = 0; n <= 1500; n += 50) {
            const sl = 1 - n / 1500;
            const val = calcLab3TorqueAt(sl, s)[key];
            if (n === 0) ctx.moveTo(xMap(n), yMap(clamp(val, -1.5, 2.6)));
            else ctx.lineTo(xMap(n), yMap(clamp(val, -1.5, 2.6)));
          }
          ctx.stroke(); ctx.setLineDash([]);
        });
      }
      // Tnet
      ctx.strokeStyle = p.teal; ctx.lineWidth = 2.8; ctx.beginPath();
      for (let n = 0; n <= (s.mode.startsWith("univ") ? 4200 : 1500); n += 60) {
        const sl = 1 - n / (s.mode.startsWith("univ") ? 4000 : 1500);
        const val = s.mode.startsWith("univ") ? calcLab3TorqueAt(sl, s).tnet : Math.abs(calcLab3TorqueAt(sl, s).tnet);
        if (n === 0) ctx.moveTo(xMap(n), yMap(clamp(val, -1.5, 2.6)));
        else ctx.lineTo(xMap(n), yMap(clamp(val, -1.5, 2.6)));
      }
      ctx.stroke();
      // Load line
      ctx.strokeStyle = p.amber; ctx.lineWidth = 1.8; ctx.beginPath();
      ctx.moveTo(xMap(0), yMap(s.mLoad)); ctx.lineTo(xMap(maxN), yMap(s.mLoad)); ctx.stroke();

      if (BENCH.powerOn && !d.stalled) {
        ctx.fillStyle = p.green;
        ctx.beginPath(); ctx.arc(xMap(clamp(Math.abs(d.n), 0, maxN)), yMap(clamp(d.tLoad, -1.5, 2.6)), 5.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText(s.mode.startsWith("univ") ? "Đặc tính cơ Động cơ Vạn năng" : "Hai từ trường quay: Tf, Tb & T_net", w / 2, 15);
    }
  }

  function drawLab4() {
    const d = calcLab4();
    const s = STATE.lab4;
    const c1 = setupCanvas($("vlabC1"));
    const c2 = setupCanvas($("vlabC2"));
    if (c1) {
      const { ctx, w, h, p } = c1;
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      const r = Math.min(w, h) * 0.28;
      const fAng = BENCH.powerOn ? BENCH.angle * 0.95 * s.phaseSeq : 0;
      const rAng = BENCH.powerOn && !d.stalled ? BENCH.angle * 0.95 * (1 - d.s) * s.phaseSeq : 0;
      drawRotorSchematic(ctx, w * 0.34, h * 0.48, r, rAng, fAng, p,
        "KĐB 3φ (" + (s.conn === "Y" ? "Sao Y" : "Tam giác Δ") + ")",
        "ns=1500 | n=" + fmt(d.n, 0) + " rpm | s=" + fmt(d.s * 100, 1) + "%");

      // Power triangle on right
      const ox = w * 0.62, oy = h * 0.68;
      const maxLen = Math.min(w * 0.31, 130);
      const scale = maxLen / Math.max(d.p1, d.qMotor, 250);
      const pL = d.p1 * scale;
      const qmL = d.qMotor * scale;
      const qnL = d.q * scale;
      drawArrow(ctx, ox, oy, ox + pL, oy, p.blue, 2.5, "P");
      drawArrow(ctx, ox + pL, oy, ox + pL, oy - qmL, p.red, 1.6, "");
      drawArrow(ctx, ox + pL, oy, ox + pL, oy - qnL, p.teal, 2.4, "Q");
      drawArrow(ctx, ox, oy, ox + pL, oy - qnL, p.amber, 2.5, "S");
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Tam giác công suất (Bù " + s.compCap + " μF)", ox + pL / 2, oy - Math.max(qmL, qnL) - 18);
      ctx.fillStyle = p.muted; ctx.font = "11px 'Segoe UI', sans-serif";
      ctx.fillText("cosφ = " + fmt(d.pf, 3), ox + pL / 2, oy + 20);
    }

    if (c2) {
      const { ctx, w, h, p } = c2;
      const pad = { l: 48, r: 18, t: 26, b: 36 };
      const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Tốc độ n (rpm)", "Mô-men M (N·m)", 0, 1500, 0, 5.2, p);
      // Plot both Y and Δ curves for comparison
      [["Y", p.blue, "Sao (Y): Ist/3, Tst/3"], ["D", p.red, "Tam giác (Δ)"]].forEach(([cn, col]) => {
        const vPh = cn === "Y" ? s.uLine / Math.sqrt(3) : s.uLine;
        ctx.strokeStyle = col;
        ctx.lineWidth = s.conn === cn ? 3 : 1.5;
        ctx.beginPath();
        for (let n = 0; n <= 1490; n += 30) {
          const sl = Math.max(0.005, (1500 - n) / 1500);
          const tau = imTheveninTorque(sl, vPh, 36, 42, 31, 42, 520, 4, 50).tau;
          if (n === 0) ctx.moveTo(xMap(n), yMap(clamp(tau, 0, 5.2)));
          else ctx.lineTo(xMap(n), yMap(clamp(tau, 0, 5.2)));
        }
        ctx.stroke();
      });
      // Legend
      ctx.font = "11px 'Segoe UI', sans-serif"; ctx.textAlign = "left";
      ctx.fillStyle = p.blue; ctx.fillRect(pad.l + 8, pad.t + 6, 12, 3);
      ctx.fillStyle = p.text; ctx.fillText("Sao (Y) — Tst/3", pad.l + 24, pad.t + 11);
      ctx.fillStyle = p.red; ctx.fillRect(pad.l + 8, pad.t + 20, 12, 3);
      ctx.fillStyle = p.text; ctx.fillText("Tam giác (Δ)", pad.l + 24, pad.t + 25);

      if (BENCH.powerOn) {
        ctx.fillStyle = p.green;
        ctx.beginPath(); ctx.arc(xMap(clamp(Math.abs(d.n), 0, 1500)), yMap(clamp(d.t, 0, 5.2)), 5.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("ActiveServo M(n): So sánh Y và Δ", w / 2, 15);
    }
  }

  function drawLab5() {
    const d = calcLab5();
    const s = STATE.lab5;
    const c1 = setupCanvas($("vlabC1"));
    const c2 = setupCanvas($("vlabC2"));
    if (c1) {
      const { ctx, w, h, p } = c1;
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      // 3-phase current bar meter
      const vals = [d.i1, d.i2, d.i3];
      const labels = ["I1 (L1)", "I2 (L2)", "I3 (L3)"];
      const cols = [p.amber, p.green, p.blue];
      const bx0 = 42, bw = 46, gap = 28, baseH = h - 62, maxH = h - 108;
      vals.forEach((v, idx) => {
        const x = bx0 + idx * (bw + gap);
        ctx.fillStyle = p.panel; ctx.strokeStyle = p.grid;
        ctx.fillRect(x, baseH - maxH, bw, maxH);
        ctx.strokeRect(x, baseH - maxH, bw, maxH);
        const bh = clamp(v / 3.5, 0, 1) * maxH;
        ctx.fillStyle = v > 2.0 ? p.red : v < 0.05 ? p.steel : cols[idx];
        ctx.fillRect(x + 2, baseH - bh, bw - 4, bh);
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(fmt(v, 2) + " A", x + bw / 2, baseH - bh - 6);
        ctx.fillStyle = p.muted;
        ctx.fillText(labels[idx], x + bw / 2, baseH + 16);
      });
      // Mini rotor on right
      const r = Math.min(w * 0.16, 56);
      drawRotorSchematic(ctx, w - r - 38, h * 0.45, r, BENCH.angle * (d.n / 1500), null, p,
        "n = " + fmt(d.n, 0) + " rpm", "M = " + fmt(d.t, 2) + " N·m");
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Giám sát dòng 3 pha & Rotor", w / 2, 16);
    }

    if (c2) {
      const { ctx, w, h, p } = c2;
      const pad = { l: 48, r: 18, t: 26, b: 36 };
      if (s.subMode === "dahlander") {
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Tốc độ n (rpm)", "Mô-men M (N·m)", 0, 3000, 0, 3.0, p);
        [["D", 4, p.blue], ["YY", 2, p.teal]].forEach(([cn, poles, col]) => {
          const ns = poles === 4 ? 1500 : 3000;
          ctx.strokeStyle = col; ctx.lineWidth = s.dahConn === cn ? 3 : 1.5; ctx.beginPath();
          for (let n = 0; n <= ns - 20; n += 50) {
            const sl = (ns - n) / ns;
            const tau = imTheveninTorque(sl, 230, 30, 38, poles === 4 ? 28 : 26, 38, 480, poles, 50).tau;
            if (n === 0) ctx.moveTo(xMap(n), yMap(clamp(tau, 0, 3.0)));
            else ctx.lineTo(xMap(n), yMap(clamp(tau, 0, 3.0)));
          }
          ctx.stroke();
        });
        if (BENCH.powerOn) {
          ctx.fillStyle = p.amber;
          ctx.beginPath(); ctx.arc(xMap(clamp(d.n, 0, 3000)), yMap(clamp(d.t, 0, 3.0)), 5.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Dahlander: Δ (1500 rpm) vs YY (3000 rpm)", w / 2, 15);
      } else {
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Tốc độ n (rpm)", "Mô-men M (N·m)", 0, 1500, 0, 2.8, p);
        [0, 4, 8, 12].forEach((rx, idx) => {
          const col = [p.blue, p.teal, p.amber, p.red][idx];
          ctx.strokeStyle = col; ctx.lineWidth = Math.abs(s.rExt - rx) < 1.5 ? 2.8 : 1.3; ctx.beginPath();
          const r2e = 20 + rx * 6.5;
          for (let n = 0; n <= 1480; n += 30) {
            const sl = (1500 - n) / 1500;
            const tau = imTheveninTorque(sl, 230, 28, 36, r2e, 36, 480, 4, 50).tau;
            if (n === 0) ctx.moveTo(xMap(n), yMap(clamp(tau, 0, 2.8)));
            else ctx.lineTo(xMap(n), yMap(clamp(tau, 0, 2.8)));
          }
          ctx.stroke();
        });
        if (BENCH.powerOn) {
          ctx.fillStyle = p.green;
          ctx.beginPath(); ctx.arc(xMap(clamp(d.n, 0, 1500)), yMap(clamp(d.t, 0, 2.8)), 5.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Rotor dây quấn: Tmax giữ nguyên, smax dịch theo R_phụ", w / 2, 15);
      }
    }
  }

  function drawLab6() {
    const d = calcLab6();
    const s = STATE.lab6;
    const c1 = setupCanvas($("vlabC1"));
    const c2 = setupCanvas($("vlabC2"));

    if (s.subMode === "vcurve") {
      if (c1) {
        const { ctx, w, h, p } = c1;
        ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
        const ox = w * 0.25, oy = h * 0.45;
        const sc = 0.44;
        drawArrow(ctx, ox, oy, ox + 230 * sc, oy, p.blue, 2.6, "V (230V)");
        if (BENCH.powerOn && !d.pullOut) {
          const del = -(d.deltaDeg * Math.PI) / 180;
          const ex = ox + d.ea * sc * Math.cos(del);
          const ey = oy - d.ea * sc * Math.sin(del);
          drawArrow(ctx, ox, oy, ex, ey, p.teal, 2.6, "EA");
          drawArrow(ctx, ex, ey, ox + 230 * sc, oy, p.amber, 2.0, "jIaXs");
          drawArrow(ctx, ox, oy, ox + d.iaRe * 140, oy - d.iaIm * 140, p.red, 2.4, "Ia");
        }
        ctx.fillStyle = p.text; ctx.font = "bold 12px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Giản đồ Pha Động cơ Đồng bộ (δ = " + fmt(d.deltaDeg, 1) + "°)", w / 2, h - 14);
      }
      if (c2) {
        const { ctx, w, h, p } = c2;
        const pad = { l: 48, r: 18, t: 26, b: 36 };
        const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Dòng kích từ Ikt (A)", "Dòng phần ứng Ia (A)", 0.15, 1.0, 0, 1.4, p);
        [[0, p.blue, "P = 0 W"], [150, p.teal, "P = 150 W"], [300, p.amber, "P = 300 W"]].forEach(([pl, col]) => {
          ctx.strokeStyle = col; ctx.lineWidth = Math.abs(s.pLoad - pl) < 40 ? 2.8 : 1.5; ctx.beginPath();
          let started = false;
          for (let ik = 0.15; ik <= 1.0; ik += 0.02) {
            const ea = 520 * ik;
            const sd = (pl / 3 * 320) / (230 * ea);
            if (sd > 0.99) continue;
            const del = Math.asin(sd);
            const ia = Math.hypot(230 - ea * Math.cos(-del), -ea * Math.sin(-del)) / 320;
            const x = xMap(ik), y = yMap(clamp(ia, 0, 1.4));
            if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
          }
          ctx.stroke();
        });
        if (BENCH.powerOn && !d.pullOut) {
          ctx.fillStyle = p.red;
          ctx.beginPath(); ctx.arc(xMap(clamp(s.ikt, 0.15, 1.0)), yMap(clamp(d.ia, 0, 1.4)), 5.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Đặc tính hình V (V-Curves): Ia theo Ikt", w / 2, 15);
      }
      return;
    }

    // Synchronizer mode: Left = 3 lamps + Synchroscope needle, Right = live overlapping sine waves
    const th = (s.thetaDeg * Math.PI) / 180;
    const seqSign = s.phaseOk ? 1 : 1;
    const lampAngles = s.lampMode === "dark"
      ? [th, th, th]
      : s.phaseOk
        ? [th, th + (2 * Math.PI) / 3, th - (2 * Math.PI) / 3]
        : [th, th - (2 * Math.PI) / 3, th + (2 * Math.PI) / 3];

    if (c1) {
      const { ctx, w, h, p } = c1;
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      // 3 glowing lamps
      const ly = 72;
      ["H1 (L1)", "H2 (L2)", "H3 (L3)"].forEach((lbl, idx) => {
        const lx = w * (0.25 + idx * 0.25);
        const bright = BENCH.powerOn ? Math.abs(Math.sin(lampAngles[idx] / 2)) : 0;
        const glow = Math.pow(bright, 0.9);
        if (glow > 0.1) {
          ctx.fillStyle = "rgba(251, 191, 36, " + (glow * 0.45).toFixed(2) + ")";
          ctx.beginPath(); ctx.arc(lx, ly, 34, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = "rgb(" + Math.round(70 + glow * 185) + "," + Math.round(70 + glow * 160) + "," + Math.round(60 - glow * 30) + ")";
        ctx.strokeStyle = p.axis; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(lx, ly, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(lbl, lx, ly + 36);
      });

      // Synchroscope dial
      const sx = w / 2, sy = h * 0.68, sr = 62;
      ctx.strokeStyle = p.axis; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = p.green;
      ctx.beginPath(); ctx.arc(sx, sy - sr, 6, 0, Math.PI * 2); ctx.fill();
      const needleAng = -Math.PI / 2 + th * seqSign;
      drawArrow(ctx, sx, sy, sx + (sr - 10) * Math.cos(needleAng), sy + (sr - 10) * Math.sin(needleAng), d.ready ? p.green : p.red, 3, "");
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Bộ hòa đồng bộ (" + (s.lampMode === "dark" ? "Đèn tối" : "Đèn quay") + ")", sx, h - 10);
    }

    if (c2) {
      const { ctx, w, h, p } = c2;
      const pad = { l: 44, r: 16, t: 26, b: 30 };
      const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Thời gian (ms)", "Điện áp (V)", 0, 40, -600, 600, p);
      // Grid wave (400V, 50Hz)
      ctx.strokeStyle = p.blue; ctx.lineWidth = 2.2; ctx.beginPath();
      for (let ms = 0; ms <= 40; ms += 0.5) {
        const v = 400 * Math.SQRT2 * Math.sin(2 * Math.PI * 50 * ms / 1000);
        if (ms === 0) ctx.moveTo(xMap(ms), yMap(clamp(v, -600, 600)));
        else ctx.lineTo(xMap(ms), yMap(clamp(v, -600, 600)));
      }
      ctx.stroke();
      // Generator wave
      ctx.strokeStyle = p.amber; ctx.lineWidth = 2.2; ctx.beginPath();
      for (let ms = 0; ms <= 40; ms += 0.5) {
        const v = s.ug * Math.SQRT2 * Math.sin(2 * Math.PI * s.fg * ms / 1000 + th);
        if (ms === 0) ctx.moveTo(xMap(ms), yMap(clamp(v, -600, 600)));
        else ctx.lineTo(xMap(ms), yMap(clamp(v, -600, 600)));
      }
      ctx.stroke();
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Lưới 400V/50Hz (xanh) vs Máy phát " + s.ug + "V/" + fmt(s.fg, 2) + "Hz (vàng)", w / 2, 15);
    }
  }

  function drawLab7() {
    const d = calcLab7();
    const s = STATE.lab7;
    const c1 = setupCanvas($("vlabC1"));
    const c2 = setupCanvas($("vlabC2"));
    if (c1) {
      const { ctx, w, h, p } = c1;
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      const cx = w / 2;

      if (s.subMode === "cb") {
        // CB magnetic coil + contact
        ctx.strokeStyle = p.axis; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(40, 110); ctx.lineTo(130, 110); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(w - 130, 110); ctx.lineTo(w - 40, 110); ctx.stroke();
        // Moving contact arm
        ctx.strokeStyle = d.tripped ? p.red : p.green;
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(130, 110);
        if (d.tripped) ctx.lineTo(195, 58); else ctx.lineTo(w - 130, 110);
        ctx.stroke();
        // Solenoid coil
        ctx.strokeStyle = p.blue; ctx.lineWidth = 2.5;
        for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(cx - 40 + k * 20, 175, 10, 0, Math.PI * 2); ctx.stroke(); }
        ctx.fillStyle = p.text; ctx.font = "bold 12px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(d.tripped ? "CB ĐÃ CẮT MẠCH!" : "CB ĐANG ĐÓNG (" + fmt(s.multiple, 1) + "×Ir)", cx, 36);
        ctx.fillStyle = p.muted; ctx.font = "11px 'Segoe UI', sans-serif";
        ctx.fillText("Cơ cấu điện từ cắt tức thời khi I ≥ 6×Ir", cx, 212);
      } else if (s.subMode === "ol") {
        // Bending bimetallic strip
        const bend = clamp((d.temp - 30) / 85, 0, 1.1) * 44;
        ctx.fillStyle = p.blue; ctx.fillRect(cx - 10, 62, 10, 120);
        ctx.strokeStyle = d.tripped ? p.red : p.amber; ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(cx + 2, 182);
        ctx.quadraticCurveTo(cx + 2 + bend * 0.4, 120, cx + 2 + bend, 64);
        ctx.stroke();
        // Contact 95-96
        ctx.fillStyle = d.tripped ? p.red : p.green;
        ctx.beginPath(); ctx.arc(cx + 68, 70, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = p.text; ctx.font = "bold 12px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(d.tripped ? "95–96 ĐÃ MỞ (TRIP)!" : "Phiến lưỡng kim uốn cong theo T", cx, 34);
        ctx.fillStyle = p.muted; ctx.font = "11px 'Segoe UI', sans-serif";
        ctx.fillText("T = " + fmt(d.temp, 1) + " °C / 115 °C", cx, 218);
      } else {
        // PTC thermometer + Resistance bar
        const tx = w * 0.32, ty = 54, th = 148;
        ctx.fillStyle = p.panel; ctx.strokeStyle = p.axis; ctx.lineWidth = 2;
        ctx.fillRect(tx - 16, ty, 32, th); ctx.strokeRect(tx - 16, ty, 32, th);
        const tf = clamp((d.temp - 20) / 115, 0, 1);
        ctx.fillStyle = d.temp > 110 ? p.red : d.temp > 90 ? p.amber : p.teal;
        ctx.fillRect(tx - 13, ty + th * (1 - tf), 26, th * tf);
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("T = " + fmt(d.temp, 1) + " °C", tx, ty - 10);

        const rx = w * 0.68;
        ctx.fillStyle = p.panel; ctx.strokeStyle = p.axis;
        ctx.fillRect(rx - 22, ty, 44, th); ctx.strokeRect(rx - 22, ty, 44, th);
        const rf = clamp(Math.log10(Math.max(d.rptc, 80) / 80) / Math.log10(12000 / 80), 0, 1);
        ctx.fillStyle = d.rptc >= 4000 ? p.red : p.blue;
        ctx.fillRect(rx - 19, ty + th * (1 - rf), 38, th * rf);
        ctx.fillStyle = p.text; ctx.fillText("R_PTC", rx, ty - 10);
        ctx.fillStyle = p.muted; ctx.fillText(fmt(d.rptc, 0) + " Ω", rx, ty + th + 18);
        ctx.fillStyle = p.text; ctx.font = "bold 12px 'Segoe UI', sans-serif";
        ctx.fillText(d.tripped ? "Rơ-le PTC ĐÃ NGẮT (>4 kΩ)!" : "Ngưỡng tác động: 4000 Ω", w / 2, h - 10);
      }
    }

    if (c2) {
      const { ctx, w, h, p } = c2;
      const pad = { l: 48, r: 18, t: 26, b: 36 };
      const { xMap, yMap } = drawAxes(ctx, w, h, pad, "Thời gian t (s)", s.subMode === "ptc" ? "Nhiệt độ T (°C)" : "Dòng I (A) / T(°C)", 0, 100, 0, 140, p);
      // Threshold line 115°C
      ctx.strokeStyle = p.red; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(xMap(0), yMap(115)); ctx.lineTo(xMap(100), yMap(115)); ctx.stroke();
      ctx.setLineDash([]);

      if (s.history.length > 1) {
        // Temp curve
        ctx.strokeStyle = p.amber; ctx.lineWidth = 2.4; ctx.beginPath();
        s.history.forEach((pt, idx) => {
          const x = xMap(pt.t), y = yMap(clamp(pt.temp, 0, 140));
          if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();

        // Current curve (scaled x15 for visibility)
        ctx.strokeStyle = p.blue; ctx.lineWidth = 1.8; ctx.beginPath();
        s.history.forEach((pt, idx) => {
          const x = xMap(pt.t), y = yMap(clamp(pt.i * 15, 0, 140));
          if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
      }
      if (s.tripTime !== null) {
        ctx.strokeStyle = p.red; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(xMap(s.tripTime), yMap(0)); ctx.lineTo(xMap(s.tripTime), yMap(140)); ctx.stroke();
      }
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("ActiveServo Timing Diagram (t = " + fmt(s.tSim, 1) + " s)", w / 2, 15);
    }
  }

  // ==================== UI BUILDERS ====================

  function sliderHtml(id, label, min, max, step, val, unit) {
    return (
      '<div class="vlab-control">' +
      '<label for="' + id + '"><span>' + label + '</span><strong id="' + id + '_v">' + val + (unit ? " " + unit : "") + '</strong></label>' +
      '<input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '" />' +
      '</div>'
    );
  }

  function metersHtml(items) {
    return '<div class="vlab-meters">' + items.map((it) => (
      '<div class="vlab-meter"><div class="vlab-meter-lbl">' + it[0] + '</div><div class="vlab-meter-val">' + it[1] + '</div></div>'
    )).join("") + '</div>';
  }

  function getLogRow(lab) {
    if (lab === "lab1") { const d = calcLab1(); return { Mode: STATE.lab1.mode, U1: fmt(d.u1, 1), I1: fmt(d.i1, 3), U2: fmt(d.u2, 1), I2: fmt(d.i2, 3), P1: fmt(d.p1, 1), P2: fmt(d.p2, 1), PF: fmt(d.pf, 3), VR_pct: fmt(d.vr, 2), Eta_pct: fmt(d.eta, 1), i2: d.i2, u2: d.u2 }; }
    if (lab === "lab2") { const d = calcLab2(); return { Mode: STATE.lab2.mode, Ua: fmt(d.ua, 1), Ia: fmt(d.ia, 2), If: fmt(d.ifA, 2), n_rpm: fmt(d.n, 0), M_Nm: fmt(d.m, 2), P1: fmt(d.p1, 1), P2: fmt(d.p2, 1), Eta_pct: fmt(d.eta, 1) }; }
    if (lab === "lab3") { const d = calcLab3(); return { Mode: STATE.lab3.mode, U: fmt(d.u, 0), C_uF: STATE.lab3.capUf, I: fmt(d.i, 2), n_rpm: fmt(d.n, 0), Tst_Nm: fmt(d.tStart, 2), P1: fmt(d.p1, 1), P2: fmt(d.p2, 1), Eta_pct: fmt(d.eta, 1) }; }
    if (lab === "lab4") { const d = calcLab4(); return { Conn: STATE.lab4.conn, U: fmt(d.uLine, 0), I: fmt(d.iLine, 2), n_rpm: fmt(d.n, 0), s_pct: fmt(d.s * 100, 1), M_Nm: fmt(d.t, 2), P1: fmt(d.p1, 1), Q_var: fmt(d.q, 1), PF: fmt(d.pf, 3), Eta_pct: fmt(d.eta, 1) }; }
    if (lab === "lab5") { const d = calcLab5(); return { Mode: STATE.lab5.subMode, I1: fmt(d.i1, 2), I2: fmt(d.i2, 2), I3: fmt(d.i3, 2), n_rpm: fmt(d.n, 0), M_Nm: fmt(d.t, 2), s_pct: fmt(d.s * 100, 1) }; }
    if (lab === "lab6") { const d = calcLab6(); return { Mode: STATE.lab6.subMode, Ikt: fmt(STATE.lab6.ikt, 2), Ia: fmt(d.ia, 3), EA: fmt(d.ea, 1), delta_deg: fmt(d.deltaDeg, 1), PF: fmt(d.pf, 3), Type: d.pfType }; }
    const d = calcLab7(); return { Mode: STATE.lab7.subMode, t_s: fmt(d.t, 1), I_A: fmt(d.i, 2), T_C: fmt(d.temp, 1), R_PTC_Ohm: fmt(d.rptc, 0), Trip: d.tripped ? "YES" : "NO" };
  }

  function autoSweep(lab) {
    if (!BENCH.powerOn) { BENCH.powerOn = true; BENCH.tripped = false; syncPowerBarUI(); }
    const log = BENCH.logs[lab];
    if (lab === "lab1") {
      const prev = STATE.lab1.loadPct;
      if (STATE.lab1.mode === "OC" || STATE.lab1.mode === "SC" || STATE.lab1.mode === "3P") STATE.lab1.mode = "R";
      [0, 25, 50, 75, 100, 120].forEach((pct) => { STATE.lab1.loadPct = pct; log.push(getLogRow("lab1")); });
      STATE.lab1.loadPct = prev;
    } else if (lab === "lab2") {
      const prev = STATE.lab2.mLoad;
      [0, 0.4, 0.8, 1.2, 1.6, 2.0].forEach((m) => { STATE.lab2.mLoad = m; log.push(getLogRow("lab2")); });
      STATE.lab2.mLoad = prev;
    } else if (lab === "lab3") {
      const prev = STATE.lab3.capUf;
      STATE.lab3.mode = "cap";
      [0, 4, 8, 12, 16, 22].forEach((c) => { STATE.lab3.capUf = c; log.push(getLogRow("lab3")); });
      STATE.lab3.capUf = prev;
    } else if (lab === "lab4") {
      const prev = STATE.lab4.mLoad;
      [0.2, 0.5, 0.8, 1.1, 1.4, 1.7].forEach((m) => { STATE.lab4.mLoad = m; log.push(getLogRow("lab4")); });
      STATE.lab4.mLoad = prev;
    } else if (lab === "lab5") {
      const prev = STATE.lab5.rExt;
      STATE.lab5.subMode = "wound";
      [0, 2, 4, 6, 9, 12].forEach((r) => { STATE.lab5.rExt = r; log.push(getLogRow("lab5")); });
      STATE.lab5.rExt = prev;
    } else if (lab === "lab6") {
      const prev = STATE.lab6.ikt;
      STATE.lab6.subMode = "vcurve";
      [0.25, 0.35, 0.45, 0.60, 0.75, 0.90].forEach((ik) => { STATE.lab6.ikt = ik; log.push(getLogRow("lab6")); });
      STATE.lab6.ikt = prev;
    } else {
      log.push(getLogRow("lab7"));
    }
    renderLogTable(lab);
    renderActiveLabUI();
  }

  function exportCsv(lab) {
    const rows = BENCH.logs[lab];
    if (!rows.length) { alert("Bảng đo đang trống! Hãy nhấn 'Ghi điểm đo' hoặc 'Quét tự động' trước."); return; }
    const keys = Object.keys(rows[0]).filter((k) => k !== "i2" && k !== "u2");
    const csv = "\ufeff" + [keys.join(",")].concat(rows.map((r) => keys.map((k) => '"' + String(r[k]).replace(/"/g, '""') + '"').join(","))).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "EE301_" + lab + "_ActiveServo_Log.csv";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 200);
  }

  function renderLogTable(lab) {
    const wrap = $("vlabLogWrap");
    if (!wrap) return;
    const rows = BENCH.logs[lab];
    if (!rows.length) {
      wrap.innerHTML = '<div style="font-size:0.84rem;color:var(--text-muted);padding:8px 0;">Chưa có dữ liệu ghi. Nhấn <strong>📋 Ghi điểm đo</strong> hoặc <strong>✨ Quét tự động</strong> để thu thập bảng số liệu báo cáo Lab.</div>';
      return;
    }
    const keys = Object.keys(rows[0]).filter((k) => k !== "i2" && k !== "u2");
    const thead = "<thead><tr><th>#</th>" + keys.map((k) => "<th>" + escHtml(k) + "</th>").join("") + "</tr></thead>";
    const tbody = "<tbody>" + rows.map((r, i) => "<tr><td>" + (i + 1) + "</td>" + keys.map((k) => "<td>" + escHtml(r[k]) + "</td>").join("") + "</tr>").join("") + "</tbody>";
    wrap.innerHTML = '<div class="table-wrap"><table class="vlab-log-table">' + thead + tbody + "</table></div>";
  }

  function syncPowerBarUI() {
    const pBtn = $("vlabPowerBtn");
    const rBadge = $("vlabRubric");
    if (pBtn) {
      pBtn.textContent = BENCH.powerOn ? "⏻ Ngắt nguồn" : "⚡ Đóng nguồn";
      pBtn.className = "btn " + (BENCH.powerOn ? "btn-done-active" : "btn-primary");
    }
    if (rBadge) {
      rBadge.textContent = "🛡 Rubric an toàn: " + BENCH.rubricSafety + "/10đ";
      rBadge.className = "vlab-rubric " + (BENCH.rubricSafety >= 10 ? "ok" : BENCH.rubricSafety >= 6 ? "warn" : "danger");
    }
  }

  function renderMetersAndStatus() {
    const lab = BENCH.activeLab;
    const stBox = $("vlabStatus");
    const mBox = $("vlabMeters");
    if (!stBox || !mBox) return;

    let d, items;
    if (lab === "lab1") {
      d = calcLab1();
      items = [["U1 (V)", fmt(d.u1, 1)], ["I1 (A)", fmt(d.i1, 3)], ["U2 (V)", fmt(d.u2, 1)], ["I2 (A)", fmt(d.i2, 3)], ["P1 (W)", fmt(d.p1, 1)], ["P2 (W)", fmt(d.p2, 1)], ["cosφ", fmt(d.pf, 3)], ["VR (%)", fmt(d.vr, 2)], ["η (%)", fmt(d.eta, 1)]];
    } else if (lab === "lab2") {
      d = calcLab2();
      items = [["Ua / U (V)", fmt(d.ua, 1)], ["Ia (A)", fmt(d.ia, 2)], ["If (A)", fmt(d.ifA, 2)], ["Ea (V)", fmt(d.ea, 1)], ["n (rpm)", fmt(d.n, 0)], ["M (N·m)", fmt(d.m, 2)], ["P1 (W)", fmt(d.p1, 1)], ["η (%)", fmt(d.eta, 1)]];
    } else if (lab === "lab3") {
      d = calcLab3();
      items = [["U (V)", fmt(d.u, 0)], ["I (A)", fmt(d.i, 2)], ["n (rpm)", fmt(d.n, 0)], ["Trượt s", fmt(d.s, 3)], ["Tst (N·m)", fmt(d.tStart, 2)], ["P1 (W)", fmt(d.p1, 1)], ["P2 (W)", fmt(d.p2, 1)], ["η (%)", fmt(d.eta, 1)]];
    } else if (lab === "lab4") {
      d = calcLab4();
      items = [["U dây (V)", fmt(d.uLine, 0)], ["I dây (A)", fmt(d.iLine, 2)], ["n (rpm)", fmt(d.n, 0)], ["s (%)", fmt(d.s * 100, 1)], ["M (N·m)", fmt(d.t, 2)], ["P1 (W)", fmt(d.p1, 1)], ["Q (var)", fmt(d.q, 1)], ["cosφ", fmt(d.pf, 3)], ["η (%)", fmt(d.eta, 1)]];
    } else if (lab === "lab5") {
      d = calcLab5();
      items = [["I1 (A)", fmt(d.i1, 2)], ["I2 (A)", fmt(d.i2, 2)], ["I3 (A)", fmt(d.i3, 2)], ["n (rpm)", fmt(d.n, 0)], ["M (N·m)", fmt(d.t, 2)], ["Tmax (N·m)", fmt(d.tMax, 2)], ["smax", fmt(d.sMax, 2)]];
    } else if (lab === "lab6") {
      d = calcLab6();
      items = STATE.lab6.subMode === "vcurve"
        ? [["Ikt (A)", fmt(STATE.lab6.ikt, 2)], ["EA (V)", fmt(d.ea, 1)], ["Ia (A)", fmt(d.ia, 3)], ["δ (°)", fmt(d.deltaDeg, 1)], ["cosφ", fmt(d.pf, 3)], ["Q (var)", fmt(d.q, 1)]]
        : [["U lưới (V)", "400"], ["U máy phát (V)", fmt(STATE.lab6.ug, 0)], ["f lưới (Hz)", "50.00"], ["f phát (Hz)", fmt(STATE.lab6.fg, 2)], ["|Δθ| (°)", fmt(d.dTh || 0, 1)], ["Trạng thái", d.pfType]];
    } else {
      d = calcLab7();
      items = [["t (s)", fmt(d.t, 1)], ["Dòng I (A)", fmt(d.i, 2)], ["Nhiệt T (°C)", fmt(d.temp, 1)], ["R_PTC (Ω)", fmt(d.rptc, 0)], ["Trạng thái", d.tripped ? "ĐÃ CẮT" : "BÌNH THƯỜNG"]];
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
      html += '<div class="vlab-control"><label><span>Chế độ thí nghiệm</span></label><select id="l1_mode">' +
        '<option value="OC">Không tải (OC)</option><option value="R">Tải thuần trở (R)</option>' +
        '<option value="L">Tải cảm (L)</option><option value="C">Tải dung (C — VR âm)</option>' +
        '<option value="SC">Ngắn mạch (SC — ≤25V)</option><option value="3P">MBA 3 pha & Tổ đấu dây</option></select></div>';
      html += sliderHtml("l1_u1", "Điện áp sơ cấp U1", 0, s.mode === "SC" ? 40 : 250, 1, s.u1, "V");
      html += sliderHtml("l1_load", "Mức mang tải", 0, 120, 5, s.loadPct, "%");
      if (s.mode === "3P") {
        html += '<div class="vlab-control"><label><span>Tổ đấu dây 3 pha</span></label><select id="l1_vec">' +
          '<option value="Yy0">Yy0</option><option value="Yd11">Yd11</option><option value="Dy11">Dy11</option><option value="Dd0">Dd0</option></select></div>';
      }
    } else if (lab === "lab2") {
      html += '<div class="vlab-control"><label><span>Chế độ máy DC</span></label><select id="l2_mode">' +
        '<option value="motor">Động cơ DC (Song song/Độc lập)</option><option value="gen">Máy phát DC (Kích từ độc lập)</option></select></div>';
      html += sliderHtml("l2_if", "Dòng kích từ If", 0, 0.45, 0.01, s.ifA, "A");
      if (s.mode === "motor") {
        html += sliderHtml("l2_ua", "Điện áp phần ứng Ua", 0, 220, 5, s.ua, "V");
        html += sliderHtml("l2_radd", "Điện trở phụ R_phụ", 0, 40, 2, s.rAdd, "Ω");
        html += sliderHtml("l2_m", "Mô-men tải M", 0, 2.5, 0.05, s.mLoad, "N·m");
      } else {
        html += sliderHtml("l2_n", "Tốc độ kéo n", 0, 2000, 50, s.nDrive, "rpm");
        html += sliderHtml("l2_rl", "Điện trở tải R_tải", 80, 1000, 20, s.rLoad, "Ω");
      }
    } else if (lab === "lab3") {
      html += '<div class="vlab-control"><label><span>Loại động cơ 1 pha</span></label><select id="l3_mode">' +
        '<option value="cap">Khởi động / Chạy tụ điện</option><option value="split">Tách pha điện trở phụ</option>' +
        '<option value="univ_ac">Vạn năng (Nguồn AC 50Hz)</option><option value="univ_dc">Vạn năng (Nguồn DC)</option></select></div>';
      html += sliderHtml("l3_u", "Điện áp nguồn U", 100, 240, 5, s.u, "V");
      html += sliderHtml("l3_m", "Mô-men tải M", 0, 1.8, 0.05, s.mLoad, "N·m");
      if (s.mode === "cap") html += sliderHtml("l3_cap", "Tụ điện C", 0, 25, 1, s.capUf, "μF");
      if (s.mode === "cap" || s.mode === "split") {
        html += '<div class="vlab-control vlab-checks"><label><input type="checkbox" id="l3_rev" ' + (s.revAux ? "checked" : "") + '/> Đảo cực cuộn phụ (đổi chiều quay)</label></div>';
        if (s.mode === "cap") html += '<div class="vlab-control vlab-checks"><label><input type="checkbox" id="l3_cent" ' + (s.centrifugalOpen ? "checked" : "") + '/> Mở công tắc ly tâm (ngắt tụ khởi động)</label></div>';
      }
    } else if (lab === "lab4") {
      html += '<div class="vlab-control"><label><span>Đấu nối &amp; Tải động</span></label><select id="l4_conn">' +
        '<option value="Y">Đấu Sao (Y — 400V)</option><option value="D">Đấu Tam giác (Δ — 400V)</option></select></div>';
      html += '<div class="vlab-control"><label><span>Chế độ tải ActiveServo</span></label><select id="l4_load">' +
        '<option value="torque">Torque Control</option><option value="flywheel">Bánh đà (Flywheel)</option>' +
        '<option value="cal4">Calender L1 = 4</option><option value="cal8">Calender L1 = 8</option></select></div>';
      html += sliderHtml("l4_m", "Mô-men cản M", 0, 2.2, 0.05, s.mLoad, "N·m");
      html += '<div class="vlab-control"><label><span>Tụ bù công suất phản kháng Q</span></label><select id="l4_cap">' +
        '<option value="0">0 μF/pha (không bù)</option><option value="1">1 μF/pha</option><option value="2">2 μF/pha</option></select></div>';
      html += '<div class="vlab-control vlab-checks"><label><input type="checkbox" id="l4_rev" ' + (s.phaseSeq < 0 ? "checked" : "") + '/> Đảo thứ tự pha L1–L2 (quay ngược)</label></div>';
    } else if (lab === "lab5") {
      html += '<div class="vlab-control"><label><span>Bài thí nghiệm KĐB Phần 2</span></label><select id="l5_sub">' +
        '<option value="dahlander">Dahlander Δ–YY (2 cấp tốc độ)</option><option value="wound">Rotor dây quấn (R_phụ ngoài)</option>' +
        '<option value="fault">Mô phỏng lỗi (Bảng 5.10–5.12)</option></select></div>';
      if (s.subMode === "dahlander") {
        html += '<div class="vlab-control"><label><span>Tốc độ Dahlander</span></label><select id="l5_dah"><option value="D">Δ — 4 cực (1500 rpm)</option><option value="YY">YY — 2 cực (3000 rpm)</option></select></div>';
        html += '<div class="vlab-control"><label><span>Dạng tải</span></label><select id="l5_dload"><option value="pump">Bơm / Quạt (M ~ n²)</option><option value="lift">Nâng hạ (M = const)</option></select></div>';
      } else if (s.subMode === "wound") {
        html += sliderHtml("l5_rext", "Biến trở rotor R_phụ", 0, 12, 1, s.rExt, "Ω");
        html += sliderHtml("l5_m", "Mô-men tải M", 0.2, 2.0, 0.05, s.mLoad, "N·m");
      } else {
        html += '<div class="vlab-control"><label><span>Công tắc mô phỏng sự cố</span></label><select id="l5_fault">' +
          '<option value="normal">Bình thường</option><option value="sw2">Sw 2: Đứt pha nguồn L1</option>' +
          '<option value="sw5">Sw 5: Hở mạch cuộn dây V</option><option value="sw14">Sw 1&amp;4: Ngắn mạch pha</option>' +
          '<option value="sw45">Sw 4&amp;5: Mất 2 pha</option><option value="locked">Kẹt rotor (s = 1)</option></select></div>';
      }
    } else if (lab === "lab6") {
      html += '<div class="vlab-control"><label><span>Chế độ Lab 6</span></label><select id="l6_sub">' +
        '<option value="vcurve">Động cơ đồng bộ &amp; Đường cong V</option><option value="sync">Hòa đồng bộ 3 đèn (Synchronizer)</option></select></div>';
      if (s.subMode === "vcurve") {
        html += sliderHtml("l6_ikt", "Dòng kích từ Ikt", 0.15, 1.0, 0.01, s.ikt, "A");
        html += sliderHtml("l6_p", "Công suất tải trục P", 0, 300, 10, s.pLoad, "W");
      } else {
        html += sliderHtml("l6_ug", "Điện áp máy phát Ug", 350, 430, 1, s.ug, "V");
        html += sliderHtml("l6_fg", "Tần số máy phát fg", 48.0, 52.0, 0.05, s.fg, "Hz");
        html += '<div class="vlab-control"><label><span>Kiểu đấu đèn</span></label><select id="l6_lamp"><option value="dark">Đèn tối (tắt cùng lúc)</option><option value="rotating">Đèn quay</option></select></div>';
        html += '<div class="vlab-control vlab-checks"><label><input type="checkbox" id="l6_seq" ' + (s.phaseOk ? "checked" : "") + '/> Đúng thứ tự pha lưới (L1–L2–L3)</label></div>';
        html += '<button class="btn btn-primary" id="l6_syncBtn" type="button" style="width:100%;justify-content:center;margin-top:6px;">⚡ ĐÓNG CẦU DAO HÒA LƯỚI</button>';
      }
    } else if (lab === "lab7") {
      html += '<div class="vlab-control"><label><span>Khí cụ bảo vệ (Lab 7 — 50đ)</span></label><select id="l7_sub">' +
        '<option value="cb">1. Aptomat / CB (20đ)</option><option value="ol">2. Rơ-le nhiệt lưỡng kim (15đ)</option>' +
        '<option value="ptc">3. Thermistor PTC + Flywheel (15đ)</option></select></div>';
      html += sliderHtml("l7_ir", "Dòng chỉnh định Ir", 0.6, 1.6, 0.05, s.ir, "A");
      if (s.subMode === "cb") html += sliderHtml("l7_mult", "Bội số dòng quá tải/SC (I/Ir)", 1.0, 8.0, 0.1, s.multiple, "×Ir");
      else html += sliderHtml("l7_m", "Mô-men tải M", 0.6, 2.8, 0.1, s.mLoad, "N·m");
      html += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">' +
        '<button class="btn btn-primary" id="l7_playBtn" type="button">' + (s.running ? "⏸ Tạm dừng" : "▶ Chạy mô phỏng") + '</button>' +
        '<button class="btn" id="l7_rstBtn" type="button">↺ Đặt lại t=0</button>' +
        '<select id="l7_spd" class="btn"><option value="1">1×</option><option value="5">5×</option><option value="10">10×</option></select></div>';
    }

    cBox.innerHTML = html;

    // Bind events safely
    const bindSel = (id, obj, key, rebuild, isNum) => {
      const el = $(id);
      if (!el) return;
      el.value = String(obj[key]);
      el.onchange = () => {
        obj[key] = isNum ? Number(el.value) : el.value;
        if (lab === "lab7") { STATE.lab7.tSim = 0; STATE.lab7.tempC = 30; STATE.lab7.tripTime = null; STATE.lab7.history = []; STATE.lab7.lastSampleT = -1; STATE.lab7.running = false; }
        if (rebuild) renderActiveLabUI(); else renderMetersAndStatus();
      };
    };
    const bindRng = (id, obj, key, unit) => {
      const el = $(id);
      if (!el) return;
      el.oninput = () => {
        obj[key] = Number(el.value);
        const lbl = $(id + "_v");
        if (lbl) lbl.textContent = el.value + (unit ? " " + unit : "");
        renderMetersAndStatus();
      };
    };

    if (lab === "lab1") {
      bindSel("l1_mode", s, "mode", true);
      bindSel("l1_vec", s, "vecGroup", false);
      bindRng("l1_u1", s, "u1", "V");
      bindRng("l1_load", s, "loadPct", "%");
    } else if (lab === "lab2") {
      bindSel("l2_mode", s, "mode", true);
      bindRng("l2_if", s, "ifA", "A");
      bindRng("l2_ua", s, "ua", "V");
      bindRng("l2_radd", s, "rAdd", "Ω");
      bindRng("l2_m", s, "mLoad", "N·m");
      bindRng("l2_n", s, "nDrive", "rpm");
      bindRng("l2_rl", s, "rLoad", "Ω");
    } else if (lab === "lab3") {
      bindSel("l3_mode", s, "mode", true);
      bindRng("l3_u", s, "u", "V");
      bindRng("l3_m", s, "mLoad", "N·m");
      bindRng("l3_cap", s, "capUf", "μF");
      const rEl = $("l3_rev"); if (rEl) rEl.onchange = () => { s.revAux = rEl.checked; renderMetersAndStatus(); };
      const cEl = $("l3_cent"); if (cEl) cEl.onchange = () => { s.centrifugalOpen = cEl.checked; renderMetersAndStatus(); };
    } else if (lab === "lab4") {
      bindSel("l4_conn", s, "conn", false);
      bindSel("l4_load", s, "loadType", false);
      bindSel("l4_cap", s, "compCap", false, true);
      bindRng("l4_m", s, "mLoad", "N·m");
      const rEl = $("l4_rev"); if (rEl) rEl.onchange = () => { s.phaseSeq = rEl.checked ? -1 : 1; renderMetersAndStatus(); };
    } else if (lab === "lab5") {
      bindSel("l5_sub", s, "subMode", true);
      bindSel("l5_dah", s, "dahConn", false);
      bindSel("l5_dload", s, "dahLoad", false);
      bindSel("l5_fault", s, "faultId", false);
      bindRng("l5_rext", s, "rExt", "Ω");
      bindRng("l5_m", s, "mLoad", "N·m");
    } else if (lab === "lab6") {
      bindSel("l6_sub", s, "subMode", true);
      bindSel("l6_lamp", s, "lampMode", false);
      bindRng("l6_ikt", s, "ikt", "A");
      bindRng("l6_p", s, "pLoad", "W");
      bindRng("l6_ug", s, "ug", "V");
      bindRng("l6_fg", s, "fg", "Hz");
      const qEl = $("l6_seq"); if (qEl) qEl.onchange = () => { s.phaseOk = qEl.checked; renderMetersAndStatus(); };
      const sb = $("l6_syncBtn");
      if (sb) sb.onclick = () => {
        const d = calcLab6();
        if (d.ready) {
          s.synced = true;
          s.syncMsg = "🎉 HÒA ĐỒNG BỘ THÀNH CÔNG! (|ΔU|=" + fmt(d.dU, 0) + "V, |Δf|=" + fmt(d.dF, 2) + "Hz, |Δθ|=" + fmt(d.dTh, 1) + "°).";
          renderMetersAndStatus();
        } else {
          triggerTrip("Đóng cầu dao hòa lưới SAI ĐIỀU KIỆN (xung dòng lớn! Rubric −2đ). Hãy chỉnh U, f, thứ tự pha và đợi đèn tối!", 2);
          renderMetersAndStatus();
        }
      };
    } else if (lab === "lab7") {
      bindSel("l7_sub", s, "subMode", true);
      bindSel("l7_spd", s, "speedMult", false, true);
      bindRng("l7_ir", s, "ir", "A");
      bindRng("l7_mult", s, "multiple", "×Ir");
      bindRng("l7_m", s, "mLoad", "N·m");
      const pb = $("l7_playBtn");
      if (pb) pb.onclick = () => {
        if (!BENCH.powerOn) { BENCH.powerOn = true; BENCH.tripped = false; syncPowerBarUI(); }
        s.running = !s.running;
        pb.textContent = s.running ? "⏸ Tạm dừng" : "▶ Chạy mô phỏng";
      };
      const rb = $("l7_rstBtn");
      if (rb) rb.onclick = () => {
        s.running = false; s.tSim = 0; s.tempC = 30; s.tripTime = null; s.history = []; s.lastSampleT = -1;
        renderActiveLabUI();
      };
    }
  }

  function renderActiveLabUI() {
    const lab = BENCH.activeLab;
    const meta = TABS.find((t) => t.id === lab) || TABS[0];
    document.querySelectorAll(".vlab-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.lab === lab);
    });
    const gl = $("vlabGuideLink");
    if (gl) { gl.href = meta.guide; gl.textContent = "📘 Xem lý thuyết " + meta.short + " →"; }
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
    if (updateHash && window.history && window.history.replaceState) {
      window.history.replaceState(null, "", "#" + id);
    }
    renderActiveLabUI();
  }

  function tick(ts) {
    if (!BENCH.lastTs) BENCH.lastTs = ts;
    const dt = Math.min(0.05, (ts - BENCH.lastTs) / 1000);
    BENCH.lastTs = ts;

    if (BENCH.powerOn) {
      BENCH.time += dt;
      BENCH.angle += dt * 4.2;
      if (BENCH.activeLab === "lab6" && STATE.lab6.subMode === "sync" && !STATE.lab6.synced) {
        STATE.lab6.thetaDeg += (STATE.lab6.fg - 50) * 360 * dt;
      }
      if (BENCH.activeLab === "lab7" && STATE.lab7.running) {
        stepLab7(dt);
        renderMetersAndStatus();
        if (!STATE.lab7.running && $("l7_playBtn")) $("l7_playBtn").textContent = "▶ Chạy mô phỏng";
      }
    }
    if (BENCH.activeLab === "lab6" && STATE.lab6.subMode === "sync") renderMetersAndStatus();
    drawActiveLab();
    BENCH.rafId = window.requestAnimationFrame(tick);
  }

  function mount() {
    const app = $(APP_ID);
    if (!app) return;

    const tabsHtml = TABS.map((t) => (
      '<button type="button" class="vlab-tab" data-lab="' + t.id + '"><strong>' + t.short + '</strong><span>' + t.label + '</span></button>'
    )).join("");

    app.innerHTML =
      '<div class="vlab-powerbar">' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
          '<button type="button" class="btn btn-done-active" id="vlabPowerBtn">⏻ Ngắt nguồn</button>' +
          '<button type="button" class="btn vlab-estop" id="vlabEstopBtn">🛑 E-STOP</button>' +
          '<button type="button" class="btn" id="vlabResetBtn">🔄 Reset an toàn</button>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
          '<span class="vlab-rubric ok" id="vlabRubric">🛡 Rubric an toàn: 10/10đ</span>' +
          '<a class="btn" id="vlabGuideLink" href="lab01_mba.html">📘 Xem lý thuyết Lab 1 →</a>' +
        '</div>' +
      '</div>' +
      '<div class="vlab-tabs" role="tablist">' + tabsHtml + '</div>' +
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
          '<h3 class="vlab-panel-title" style="margin:0;">📋 Nhật ký số liệu báo cáo Lab (ActiveServo Logger)</h3>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-primary" id="vlabLogBtn">📋 Ghi điểm đo</button>' +
            '<button type="button" class="btn" id="vlabSweepBtn">✨ Quét tự động</button>' +
            '<button type="button" class="btn" id="vlabClearBtn">🗑 Xóa bảng</button>' +
            '<button type="button" class="btn" id="vlabCsvBtn">📥 Xuất CSV</button>' +
          '</div>' +
        '</div>' +
        '<div id="vlabLogWrap"></div>' +
      '</div>';

    // Wire tabs & powerbar
    app.querySelectorAll(".vlab-tab").forEach((b) => {
      b.onclick = () => selectLab(b.dataset.lab, true);
    });
    $("vlabPowerBtn").onclick = () => {
      if (BENCH.tripped) BENCH.tripped = false;
      BENCH.powerOn = !BENCH.powerOn;
      syncPowerBarUI();
      renderMetersAndStatus();
    };
    $("vlabEstopBtn").onclick = () => {
      BENCH.powerOn = false;
      STATE.lab7.running = false;
      syncPowerBarUI();
      renderActiveLabUI();
    };
    $("vlabResetBtn").onclick = resetBench;
    $("vlabLogBtn").onclick = () => {
      BENCH.logs[BENCH.activeLab].push(getLogRow(BENCH.activeLab));
      renderLogTable(BENCH.activeLab);
      drawActiveLab();
    };
    $("vlabSweepBtn").onclick = () => autoSweep(BENCH.activeLab);
    $("vlabClearBtn").onclick = () => {
      BENCH.logs[BENCH.activeLab] = [];
      renderLogTable(BENCH.activeLab);
      drawActiveLab();
    };
    $("vlabCsvBtn").onclick = () => exportCsv(BENCH.activeLab);

    // Theme observer for instant canvas redraw
    const obs = new MutationObserver(() => drawActiveLab());
    obs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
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
