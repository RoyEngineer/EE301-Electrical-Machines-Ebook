/* EE 301 — Interactive Theory Physics Simulations Engine
 * 10 Realistic, Offline, Zero-Dependency Simulations Embedded in c01–c07
 * Light / Sepia / Dark Theme Aware · IntersectionObserver Pause · HiDPI Canvas
 */
(function () {
  "use strict";

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function fmt(v, d) { return Number.isFinite(v) ? v.toFixed(d === undefined ? 1 : d) : "—"; }

  function palette() {
    const cls = document.body.classList;
    if (cls.contains("theme-dark")) {
      return {
        bg: "#0f172a", panel: "#111827", grid: "#2c3b55", axis: "#cbd5e1",
        text: "#f1f5f9", muted: "#cbd5e1", blue: "#38bdf8", deepBlue: "#0284c7",
        teal: "#2dd4bf", amber: "#fbbf24", red: "#f87171", green: "#4ade80",
        purple: "#a78bfa", steel: "#94a3b8", core: "#475569", copper: "#fb923c",
        magN: "#ef4444", magS: "#3b82f6",
      };
    }
    if (cls.contains("theme-sepia")) {
      return {
        bg: "#fbf5e6", panel: "#f4ecd8", grid: "#dfd1b0", axis: "#5c4a32",
        text: "#3d3121", muted: "#78664e", blue: "#0f4c81", deepBlue: "#0a3357",
        teal: "#0f625a", amber: "#b45309", red: "#9e2a2b", green: "#2e6b3e",
        purple: "#6d28d9", steel: "#7c6a52", core: "#b8a98e", copper: "#c2410c",
        magN: "#b91c1c", magS: "#1d4ed8",
      };
    }
    return {
      bg: "#f8fafc", panel: "#ffffff", grid: "#e2e8f0", axis: "#475569",
      text: "#1e293b", muted: "#64748b", blue: "#0f4c81", deepBlue: "#0a3357",
      teal: "#0f766e", amber: "#d97706", red: "#dc2626", green: "#16a34a",
      purple: "#7c3aed", steel: "#64748b", core: "#94a3b8", copper: "#ea580c",
      magN: "#dc2626", magS: "#2563eb",
    };
  }

  function setupCanvas(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(300, Math.round(rect.width || canvas.clientWidth || 640));
    const h = Math.max(220, Math.round(rect.height || 300));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h, p: palette() };
  }

  function arrow(ctx, x1, y1, x2, y2, color, lw, label) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    if (len < 3) return;
    const ang = Math.atan2(dy, dx);
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw || 2.2;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    const hl = Math.min(11, Math.max(6, len * 0.28));
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hl * Math.cos(ang - 0.42), y2 - hl * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - hl * Math.cos(ang + 0.42), y2 - hl * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
    if (label) {
      ctx.font = "bold 11px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(label, x2 + 12 * Math.cos(ang), y2 + 12 * Math.sin(ang) + 4);
    }
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function axes(ctx, x0, y0, pw, ph, xLbl, yLbl, xMin, xMax, yMin, yMax, p) {
    ctx.save();
    ctx.fillStyle = p.panel; ctx.fillRect(x0, y0, pw, ph);
    ctx.strokeStyle = p.grid; ctx.lineWidth = 1;
    const xMap = (x) => x0 + ((x - xMin) / (xMax - xMin || 1)) * pw;
    const yMap = (y) => y0 + ph - ((y - yMin) / (yMax - yMin || 1)) * ph;
    for (let i = 0; i <= 4; i++) {
      const gx = x0 + (i * pw) / 4;
      const gy = y0 + (i * ph) / 4;
      ctx.beginPath(); ctx.moveTo(gx, y0); ctx.lineTo(gx, y0 + ph); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x0 + pw, gy); ctx.stroke();
    }
    ctx.strokeStyle = p.axis; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + ph); ctx.lineTo(x0 + pw, y0 + ph); ctx.stroke();
    ctx.fillStyle = p.text; ctx.font = "600 11px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(xLbl, x0 + pw / 2, y0 + ph + 16);
    ctx.textAlign = "left";
    ctx.fillText(yLbl, x0 + 4, y0 - 6);
    ctx.restore();
    return { xMap, yMap };
  }

  // ==================== 10 SIMULATION DEFINITIONS ====================
  const SIMS = {
    "em-induction": {
      title: "⚡ Mô phỏng trực quan: Cảm ứng Faraday & Lực Lorentz",
      badge: "Chương 1 · Nguyên lý cơ–điện",
      height: 270,
      state: { mode: "gen", B: 0.9, v: 4.0, I: 12, N: 10 },
      controls: [
        { type: "toggle", key: "mode", options: [["gen", "Máy phát (Faraday · e = B·l·v)"], ["mot", "Động cơ (Lorentz · F = B·I·l)"]] },
        { type: "range", key: "B", label: "Mật độ từ thông B", min: 0.2, max: 1.5, step: 0.1, unit: "T" },
        { type: "range", key: "v", label: "Vận tốc quay v", min: 0.5, max: 8.0, step: 0.5, unit: "m/s", showIf: (s) => s.mode === "gen" },
        { type: "range", key: "I", label: "Dòng điện I", min: 2, max: 25, step: 1, unit: "A", showIf: (s) => s.mode === "mot" },
        { type: "range", key: "N", label: "Số vòng dây N", min: 1, max: 30, step: 1, unit: "vòng" },
      ],
      update(s, dt) {
        const speed = s.mode === "gen" ? s.v * 0.55 : clamp((s.B * s.I) * 0.22, 0.3, 4.8);
        s.t = (s.t || 0) + dt * speed;
      },
      draw(ctx, w, h, p, s) {
        ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
        const r = Math.min(w * 0.15, h * 0.31);
        const cx = Math.max(r + 62, w * 0.30), cy = h * 0.5;

        // N & S magnet poles
        ctx.fillStyle = p.magN; roundRect(ctx, cx - r - 56, cy - r * 0.9, 44, r * 1.8, 7); ctx.fill();
        ctx.fillStyle = p.magS; roundRect(ctx, cx + r + 12, cy - r * 0.9, 44, r * 1.8, 7); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.font = "bold 18px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("N", cx - r - 34, cy + 6); ctx.fillText("S", cx + r + 34, cy + 6);

        // Flux lines (opacity/count scales with B)
        const nLines = Math.round(3 + s.B * 3);
        ctx.save();
        ctx.strokeStyle = p.blue; ctx.globalAlpha = 0.25 + s.B * 0.35; ctx.lineWidth = 1.5;
        for (let i = 0; i < nLines; i++) {
          const yy = cy - r * 0.72 + (i * r * 1.44) / Math.max(1, nLines - 1);
          arrow(ctx, cx - r - 8, yy, cx + r + 8, yy, p.blue, 1.3);
        }
        ctx.restore();

        // Rotating coil cross section (two sides)
        const ang = s.t || 0;
        const x1 = cx + r * 0.78 * Math.cos(ang), y1 = cy + r * 0.78 * Math.sin(ang);
        const x2 = cx - r * 0.78 * Math.cos(ang), y2 = cy - r * 0.78 * Math.sin(ang);
        ctx.strokeStyle = p.copper; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

        // Coil conductors
        const eNow = s.B * 0.25 * s.v * s.N * Math.sin(ang);
        ctx.fillStyle = p.copper; ctx.strokeStyle = p.text; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x1, y1, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(x2, y2, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#fff"; ctx.font = "bold 12px 'Segoe UI', sans-serif";
        ctx.fillText(Math.sin(ang) >= 0 ? "×" : "•", x1, y1 + 4);
        ctx.fillText(Math.sin(ang) >= 0 ? "•" : "×", x2, y2 + 4);

        // Force or velocity vector
        const vLen = s.mode === "gen" ? 26 + s.v * 3.5 : 22 + s.B * s.I * 1.5;
        const tx = -Math.sin(ang), ty = Math.cos(ang);
        arrow(ctx, x1, y1, x1 + tx * vLen, y1 + ty * vLen, s.mode === "gen" ? p.green : p.amber, 2.6, s.mode === "gen" ? "v" : "F");
        arrow(ctx, x2, y2, x2 - tx * vLen, y2 - ty * vLen, s.mode === "gen" ? p.green : p.amber, 2.6, s.mode === "gen" ? "v" : "F");

        // Right side waveform e(t) or torque F(B,I)
        const gx = w * 0.56, gy = 38, gw = w * 0.4, gh = h - 76;
        const isGen = s.mode === "gen";
        const { xMap, yMap } = axes(ctx, gx, gy, gw, gh, isGen ? "Góc quay ωt (rad)" : "Cường độ dòng điện I (A)", isGen ? "Sức điện động e(t) [V]" : "Lực Lorentz F = B·I·l·N [N]", 0, Math.PI * 2, isGen ? -120 : 0, isGen ? 120 : 120, p);

        if (isGen) {
          const eMax = s.B * 0.25 * s.v * s.N;
          ctx.strokeStyle = p.muted; ctx.setLineDash([4, 3]); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(gx, yMap(0)); ctx.lineTo(gx + gw, yMap(0)); ctx.stroke(); ctx.setLineDash([]);
          ctx.strokeStyle = p.teal; ctx.lineWidth = 2.6; ctx.beginPath();
          for (let i = 0; i <= 80; i++) {
            const ph = (i / 80) * Math.PI * 2;
            const yv = clamp(eMax * Math.sin(ph), -118, 118);
            if (i === 0) ctx.moveTo(xMap(ph), yMap(yv)); else ctx.lineTo(xMap(ph), yMap(yv));
          }
          ctx.stroke();
          const phMod = ((ang % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          ctx.fillStyle = p.red; ctx.beginPath(); ctx.arc(xMap(phMod), yMap(clamp(eNow, -118, 118)), 5.5, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.strokeStyle = p.amber; ctx.lineWidth = 2.6; ctx.beginPath();
          for (let i = 0; i <= 40; i++) {
            const cur = (i / 40) * 25;
            const fv = clamp(s.B * cur * 0.25 * s.N, 0, 118);
            const xx = gx + (cur / 25) * gw;
            if (i === 0) ctx.moveTo(xx, yMap(fv)); else ctx.lineTo(xx, yMap(fv));
          }
          ctx.stroke();
          const fNow = s.B * s.I * 0.25 * s.N;
          ctx.fillStyle = p.red; ctx.beginPath(); ctx.arc(gx + (s.I / 25) * gw, yMap(clamp(fNow, 0, 118)), 5.5, 0, Math.PI * 2); ctx.fill();
        }

        const fVal = s.B * s.I * 0.25 * s.N;
        const eMax = s.B * 0.25 * s.v * s.N;
        return {
          readouts: isGen
            ? [["Chế độ", "Máy phát (Bàn tay phải)"], ["E_max", fmt(eMax, 1) + " V"], ["e tức thời", fmt(eNow, 1) + " V"], ["Từ thông B", fmt(s.B, 1) + " T"]]
            : [["Chế độ", "Động cơ (Bàn tay trái)"], ["Lực F", fmt(fVal, 1) + " N"], ["Mô-men (r=0.1m)", fmt(fVal * 0.1, 2) + " N·m"], ["Từ thông B", fmt(s.B, 1) + " T"]],
          note: isGen
            ? "Khi khung dây cắt vuông góc đường sức từ (α = 90°), sức điện động cảm ứng đạt cực đại ±E_max."
            : "Tăng từ thông B, dòng điện I hoặc số vòng dây N đều kéo dài vectơ lực Lorentz F và tăng tốc độ quay rotor.",
        };
      },
    },

    "transformer-flux": {
      title: "🔁 Mô phỏng trực quan: Từ thông xoay chiều & Tỷ số vòng dây MBA",
      badge: "Chương 2A · Nguyên lý Máy biến áp",
      height: 270,
      state: { u1: 230, n1: 600, n2: 300 },
      controls: [
        { type: "range", key: "u1", label: "Điện áp sơ cấp U₁", min: 50, max: 400, step: 10, unit: "V" },
        { type: "range", key: "n1", label: "Số vòng sơ cấp N₁", min: 200, max: 1200, step: 50, unit: "vòng" },
        { type: "range", key: "n2", label: "Số vòng thứ cấp N₂", min: 100, max: 1200, step: 50, unit: "vòng" },
      ],
      update(s, dt) { s.t = (s.t || 0) + dt * 3.0; },
      draw(ctx, w, h, p, s) {
        ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
        const a = s.n1 / s.n2, u2 = s.u1 / a;
        const ph = s.t || 0, flux = Math.sin(ph);

        // Laminated rectangular core
        const cx = 36, cy = 42, cw = w * 0.44, ch = h - 84, thick = 26;
        ctx.fillStyle = p.core;
        roundRect(ctx, cx, cy, cw, ch, 12); ctx.fill();
        ctx.fillStyle = p.bg;
        roundRect(ctx, cx + thick, cy + thick, cw - thick * 2, ch - thick * 2, 6); ctx.fill();
        ctx.strokeStyle = p.axis; ctx.lineWidth = 1.4;
        roundRect(ctx, cx, cy, cw, ch, 12); ctx.stroke();

        // Pulsing animated flux dashed loop inside core
        ctx.save();
        ctx.strokeStyle = flux >= 0 ? p.blue : p.amber;
        ctx.globalAlpha = 0.35 + Math.abs(flux) * 0.65;
        ctx.lineWidth = 2.6;
        ctx.setLineDash([10, 7]);
        ctx.lineDashOffset = -ph * 26;
        roundRect(ctx, cx + thick / 2, cy + thick / 2, cw - thick, ch - thick, 8);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(cw - thick * 2 < 120 ? "Φ(t)" : "Φ(t) = Φm·sin(ωt)", cx + cw / 2, cy + ch / 2 + 4);

        // Primary turns (left leg) & secondary turns (right leg)
        const pTurns = Math.round(clamp(s.n1 / 120, 3, 10));
        const sTurns = Math.round(clamp(s.n2 / 120, 3, 10));
        for (let i = 0; i < pTurns; i++) {
          const yy = cy + 36 + (i * (ch - 72)) / Math.max(1, pTurns - 1);
          ctx.strokeStyle = p.copper; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(cx - 8, yy); ctx.lineTo(cx + thick + 8, yy); ctx.stroke();
        }
        for (let i = 0; i < sTurns; i++) {
          const yy = cy + 36 + (i * (ch - 72)) / Math.max(1, sTurns - 1);
          ctx.strokeStyle = p.teal; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(cx + cw - thick - 8, yy); ctx.lineTo(cx + cw + 8, yy); ctx.stroke();
        }
        ctx.fillStyle = p.copper; ctx.fillText("N₁=" + s.n1, cx + thick / 2, cy - 10);
        ctx.fillStyle = p.teal; ctx.fillText("N₂=" + s.n2, cx + cw - thick / 2, cy - 10);

        // Waveforms u1(t) vs u2(t)
        const gx = w * 0.56, gy = 38, gw = w * 0.4, gh = h - 76;
        const yMax = Math.max(450, u2 * 1.15, s.u1 * 1.15);
        const { xMap, yMap } = axes(ctx, gx, gy, gw, gh, "Thời gian t (ms)", "Điện áp u₁(t) & u₂(t) [V]", 0, 20, -yMax, yMax, p);
        ctx.strokeStyle = p.muted; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(gx, yMap(0)); ctx.lineTo(gx + gw, yMap(0)); ctx.stroke(); ctx.setLineDash([]);

        const plotSin = (amp, col) => {
          ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.beginPath();
          for (let i = 0; i <= 80; i++) {
            const ms = (i / 80) * 20;
            const val = amp * Math.sin((ms / 20) * Math.PI * 2 + ph);
            if (i === 0) ctx.moveTo(xMap(ms), yMap(val)); else ctx.lineTo(xMap(ms), yMap(val));
          }
          ctx.stroke();
        };
        plotSin(s.u1, p.copper);
        plotSin(u2, p.teal);

        const kind = Math.abs(a - 1) < 0.05 ? "Cách ly (1:1)" : (a > 1 ? "Hạ áp (Step-down)" : "Tăng áp (Step-up)");
        return {
          readouts: [["Loại MBA", kind], ["Tỷ số a = N₁/N₂", fmt(a, 2)], ["Thứ cấp U₂", fmt(u2, 1) + " V"], ["Dòng I₂/I₁", fmt(a, 2) + "×"]],
          note: "Lõi thép chỉ dẫn từ thông biến thiên Φ(t); tỷ số điện áp U₁/U₂ = N₁/N₂ và tỷ số dòng điện lý tưởng I₂/I₁ = N₁/N₂.",
        };
      },
    },

    "transformer-vr": {
      title: "📐 Mô phỏng trực quan: Giản đồ pha & Sụt áp tải R / L / C (VR%)",
      badge: "Chương 2B · Độ điều chỉnh điện áp MBA",
      height: 270,
      state: { loadType: "L", pct: 100, pf: 0.8 },
      controls: [
        { type: "toggle", key: "loadType", options: [["R", "Tải thuần trở (R)"], ["L", "Tải cảm (L — trễ pha)"], ["C", "Tải dung (C — sớm pha)"]] },
        { type: "range", key: "pct", label: "Mức mang tải", min: 0, max: 120, step: 5, unit: "%" },
        { type: "range", key: "pf", label: "Hệ số công suất cosφ", min: 0.5, max: 1.0, step: 0.05, unit: "", showIf: (s) => s.loadType !== "R" },
      ],
      update() {},
      draw(ctx, w, h, p, s) {
        ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
        const pf = s.loadType === "R" ? 1.0 : s.pf;
        const sinP = Math.sqrt(Math.max(0, 1 - pf * pf));
        const sign = s.loadType === "L" ? 1 : (s.loadType === "C" ? -1 : 0);
        const f = s.pct / 100;
        // Per-unit equivalent impedance (exaggerated gently for visual clarity: r=4%, x=10%)
        const rDrop = 0.045 * f, xDrop = 0.11 * f;
        const u2pu = 1.0;
        const eRe = u2pu + rDrop * pf + sign * xDrop * sinP;
        const eIm = xDrop * pf - sign * rDrop * sinP;
        const eMag = Math.hypot(eRe, eIm);
        const vr = (eMag - u2pu) * 100;
        const u2Real = 230 / eMag;

        // Phasor origin
        const ox = w * 0.1, oy = h * 0.62;
        const scale = w * 0.36;
        const u2x = ox + scale * 1.0, u2y = oy;

        // Draw U2 reference
        arrow(ctx, ox, oy, u2x, u2y, p.blue, 3, "U₂");
        // Draw I2 vector
        const iAng = sign * Math.acos(pf);
        arrow(ctx, ox, oy, ox + 90 * f * Math.cos(iAng), oy + 90 * f * Math.sin(iAng), p.purple, 2.2, "I₂");
        // Draw IR drop (parallel to I2)
        const irx = u2x + scale * rDrop * Math.cos(-iAng) * 1.8;
        const iry = u2y - scale * rDrop * Math.sin(-iAng) * 1.8;
        arrow(ctx, u2x, u2y, irx, iry, p.amber, 2.4, f >= 0.35 ? "I₂R" : "");
        // Draw jIX drop (90° ahead of I2)
        const jxAng = -iAng + Math.PI / 2;
        const ex = irx + scale * xDrop * Math.cos(jxAng) * 1.8;
        const ey = iry - scale * xDrop * Math.sin(jxAng) * 1.8;
        arrow(ctx, irx, iry, ex, ey, p.teal, 2.4, f >= 0.35 ? "jI₂X" : "");
        // Draw E2 vector
        arrow(ctx, ox, oy, ex, ey, p.red, 2.8);
        ctx.fillStyle = p.red; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("E₂ (=U₂₀)", (ox + ex) / 2, (oy + ey) / 2 - 14);

        // Right bar comparison: U20 vs U2
        const bx = w * 0.68, bw = w * 0.25, base = h - 42, maxH = h - 88;
        ctx.fillStyle = p.muted; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("So sánh U₂₀ (không tải) & U₂", bx + bw / 2, 28);
        const h20 = maxH * 0.82, h2 = clamp(h20 * (u2Real / 230), 20, maxH);
        ctx.fillStyle = p.steel; roundRect(ctx, bx + 12, base - h20, 42, h20, 5); ctx.fill();
        ctx.fillStyle = vr < 0 ? p.green : (vr > 6 ? p.red : p.blue);
        roundRect(ctx, bx + bw - 54, base - h2, 42, h2, 5); ctx.fill();
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif";
        ctx.fillText("230 V", bx + 33, base - h20 - 6);
        ctx.fillText(fmt(u2Real, 1) + " V", bx + bw - 33, base - h2 - 6);
        ctx.fillStyle = p.muted;
        ctx.fillText("U₂₀", bx + 33, base + 16);
        ctx.fillText("U₂ tải", bx + bw - 33, base + 16);

        return {
          readouts: [["Loại tải", s.loadType === "R" ? "Thuần trở" : (s.loadType === "L" ? "Cảm (Trễ)" : "Dung (Sớm)")], ["VR (%)", (vr >= 0 ? "+" : "") + fmt(vr, 2) + "%"], ["U₂ thực", fmt(u2Real, 1) + " V"], ["cosφ", fmt(pf, 2)]],
          note: vr < 0
            ? "Tải dung (C) làm điện áp thứ cấp U₂ TĂNG CAO hơn không tải (VR% âm — hiệu ứng tăng áp tải dung!)."
            : (s.loadType === "L" ? "Tải cảm (L) cộng dồn sụt áp I₂X·sinφ khiến U₂ sụt mạnh nhất." : "Tải thuần trở (R) chỉ gây sụt áp nhẹ chủ yếu do điện trở I₂R."),
        };
      },
    },

    "dc-commutator": {
      title: "⚙️ Mô phỏng trực quan: Cổ góp Động cơ DC & Nguy cơ lồng tốc",
      badge: "Chương 3A · Động cơ DC kích từ độc lập",
      height: 270,
      state: { ua: 220, ifA: 0.28, mLoad: 0.6 },
      controls: [
        { type: "range", key: "ua", label: "Điện áp phần ứng Uₐ", min: 0, max: 250, step: 10, unit: "V" },
        { type: "range", key: "ifA", label: "Dòng kích từ I_f", min: 0.05, max: 0.45, step: 0.02, unit: "A" },
        { type: "range", key: "mLoad", label: "Mô-men tải M", min: 0.1, max: 1.6, step: 0.1, unit: "N·m" },
      ],
      update(s, dt) {
        const ra = 8.0, k = 4.2, phi = s.ifA;
        const ia = s.ua > 5 ? clamp(s.mLoad / Math.max(0.05, k * phi), 0.1, 18) : 0;
        const e0 = Math.max(0, s.ua - ia * ra);
        const omega = s.ua > 5 ? e0 / Math.max(0.04, k * phi) : 0;
        s.n = clamp((omega * 60) / (2 * Math.PI), 0, 5000);
        s.ia = ia; s.e0 = e0;
        s.ang = (s.ang || 0) + dt * clamp(s.n / 350, 0, 12);
      },
      draw(ctx, w, h, p, s) {
        ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
        const cx = w * 0.34, cy = h * 0.5, r = Math.min(w * 0.16, h * 0.34);

        // N & S Stator Poles
        ctx.fillStyle = p.magN; roundRect(ctx, cx - r - 48, cy - r * 0.85, 34, r * 1.7, 6); ctx.fill();
        ctx.fillStyle = p.magS; roundRect(ctx, cx + r + 14, cy - r * 0.85, 34, r * 1.7, 6); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.font = "bold 16px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("N", cx - r - 31, cy + 5); ctx.fillText("S", cx + r + 31, cy + 5);

        // Armature core
        ctx.fillStyle = p.panel; ctx.strokeStyle = p.steel; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Rotating conductors
        const ang = s.ang || 0;
        const ax = cx + r * 0.72 * Math.cos(ang), ay = cy + r * 0.72 * Math.sin(ang);
        const bx = cx - r * 0.72 * Math.cos(ang), by = cy - r * 0.72 * Math.sin(ang);
        ctx.strokeStyle = p.copper; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        ctx.fillStyle = Math.cos(ang) >= 0 ? p.red : p.blue;
        ctx.beginPath(); ctx.arc(ax, ay, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = Math.cos(ang) >= 0 ? p.blue : p.red;
        ctx.beginPath(); ctx.arc(bx, by, 9, 0, Math.PI * 2); ctx.fill();

        // Split-ring commutator + carbon brushes
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
        ctx.strokeStyle = p.amber; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(0, 0, 22, 0.15, Math.PI - 0.15); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 22, Math.PI + 0.15, Math.PI * 2 - 0.15); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = p.text;
        ctx.fillRect(cx - 34, cy - 7, 10, 14);
        ctx.fillRect(cx + 24, cy - 7, 10, 14);

        // Speed runaway danger bar on right
        const gx = w * 0.62, gy = 38, gw = w * 0.32, gh = h - 76;
        const { xMap, yMap } = axes(ctx, gx, gy, gw, gh, "Dòng kích từ I_f (A)", "Tốc độ n (rpm)", 0.05, 0.45, 0, 4500, p);
        ctx.strokeStyle = p.red; ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(gx, yMap(2800)); ctx.lineTo(gx + gw, yMap(2800)); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = p.red; ctx.font = "10px 'Segoe UI', sans-serif"; ctx.textAlign = "right";
        ctx.fillText("Giới hạn an toàn", gx + gw - 4, yMap(2800) - 5);

        ctx.strokeStyle = p.teal; ctx.lineWidth = 2.5; ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const iff = 0.05 + (i / 40) * 0.4;
          const iai = clamp(s.mLoad / (4.2 * iff), 0.1, 18);
          const ei = Math.max(0, s.ua - iai * 8.0);
          const ni = clamp(((ei / (4.2 * iff)) * 60) / (2 * Math.PI), 0, 4450);
          if (i === 0) ctx.moveTo(xMap(iff), yMap(ni)); else ctx.lineTo(xMap(iff), yMap(ni));
        }
        ctx.stroke();
        ctx.fillStyle = s.n > 2800 ? p.red : p.blue;
        ctx.beginPath(); ctx.arc(xMap(s.ifA), yMap(clamp(s.n, 0, 4450)), 6, 0, Math.PI * 2); ctx.fill();

        const runaway = s.ifA <= 0.11 && s.ua >= 100;
        return {
          readouts: [["Tốc độ n", fmt(s.n, 0) + " rpm"], ["Sức phản E₀", fmt(s.e0, 1) + " V"], ["Dòng Iₐ", fmt(s.ia, 2) + " A"], ["Trạng thái", runaway ? "⚠ LỒNG TỐC!" : "Ổn định"]],
          note: runaway
            ? "⚠ NGUY HIỂM: Dòng kích từ I_f quá nhỏ làm từ thông Φ → 0, tốc độ động cơ DC vọt cao (field weakening runaway)!"
            : "Cổ góp 2 mảnh tự động đảo chiều dòng trong khung dây mỗi 180° để giữ mô-men quay liên tục một chiều.",
        };
      },
    },

    "dc-sankey": {
      title: "🌊 Mô phỏng trực quan: Giản đồ dòng công suất (Sankey) & Hiệu suất DC",
      badge: "Chương 3B · Tổn hao & Hiệu suất máy DC",
      height: 270,
      state: { mode: "motor", ia: 20 },
      controls: [
        { type: "toggle", key: "mode", options: [["motor", "Động cơ DC (P_điện → P_cơ)"], ["gen", "Máy phát DC (P_cơ → P_điện)"]] },
        { type: "range", key: "ia", label: "Dòng phần ứng Iₐ", min: 2, max: 60, step: 2, unit: "A" },
      ],
      update(s, dt) { s.t = (s.t || 0) + dt * 2.5; },
      draw(ctx, w, h, p, s) {
        ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
        const ra = 0.25, u = 220, pCuF = 110, pCore = 180, pMech = 150;
        const pCuA = s.ia * s.ia * ra;
        const pGross = u * s.ia;
        const isMot = s.mode === "motor";
        const pIn = isMot ? pGross + pCuF : pGross + pCuA + pCore + pMech + pCuF;
        const pOut = isMot ? Math.max(0, pGross - pCuA - pCore - pMech) : Math.max(0, pGross - pCuA);
        const eta = pIn > 0 ? clamp((pOut / pIn) * 100, 0, 99) : 0;

        // Horizontal Sankey bars on left half
        const x0 = 24, bwMax = w * 0.44, cy = h * 0.48;
        const hIn = clamp((pIn / 14500) * 110, 26, 110);
        const hOut = Math.max(12, hIn * (eta / 100));
        ctx.fillStyle = p.blue; roundRect(ctx, x0, cy - hIn / 2, bwMax * 0.34, hIn, 5); ctx.fill();
        ctx.fillStyle = p.green; roundRect(ctx, x0 + bwMax * 0.66, cy - hOut / 2, bwMax * 0.34, hOut, 5); ctx.fill();
        // Middle bridge
        ctx.fillStyle = p.teal;
        ctx.beginPath();
        ctx.moveTo(x0 + bwMax * 0.34, cy - hIn / 2);
        ctx.lineTo(x0 + bwMax * 0.66, cy - hOut / 2);
        ctx.lineTo(x0 + bwMax * 0.66, cy + hOut / 2);
        ctx.lineTo(x0 + bwMax * 0.34, cy + hIn / 2);
        ctx.closePath(); ctx.fill();

        // Loss drop arrows downward
        const losses = [
          ["ΔPCu,a", pCuA, p.amber],
          ["ΔPCu,f", pCuF, p.copper],
          ["ΔPFe+cơ", pCore + pMech, p.red],
        ];
        losses.forEach(([lbl, val, col], idx) => {
          const lx = x0 + bwMax * (0.18 + idx * 0.32);
          arrow(ctx, lx, cy + hIn * 0.28, lx, Math.min(h - 34, cy + hIn * 0.28 + 20 + Math.min(28, val / 45)), col, 2.5);
          ctx.fillStyle = p.text; ctx.font = "bold 10px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
          ctx.fillText(lbl, lx, h - 18);
          ctx.fillStyle = p.muted; ctx.font = "10px 'Segoe UI', sans-serif";
          ctx.fillText(Math.round(val) + " W", lx, h - 6);
        });

        ctx.fillStyle = "#fff"; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("P_in", x0 + bwMax * 0.17, cy - 2);
        ctx.fillText(fmt(pIn / 1000, 2) + " kW", x0 + bwMax * 0.17, cy + 13);
        ctx.fillText("P_out", x0 + bwMax * 0.83, cy - 2);
        ctx.fillText(fmt(pOut / 1000, 2) + " kW", x0 + bwMax * 0.83, cy + 13);

        // Efficiency curve η(Ia) on right
        const gx = w * 0.56, gy = 38, gw = w * 0.4, gh = h - 76;
        const { xMap, yMap } = axes(ctx, gx, gy, gw, gh, "Dòng phần ứng Iₐ (A)", "Hiệu suất η (%)", 2, 60, 40, 100, p);
        ctx.strokeStyle = p.green; ctx.lineWidth = 2.5; ctx.beginPath();
        for (let i = 0; i <= 58; i++) {
          const cur = 2 + i;
          const pc = cur * cur * ra;
          const pg = u * cur;
          const pi = isMot ? pg + pCuF : pg + pc + pCore + pMech + pCuF;
          const po = isMot ? Math.max(0, pg - pc - pCore - pMech) : Math.max(0, pg - pc);
          const et = clamp((po / pi) * 100, 40, 99);
          if (i === 0) ctx.moveTo(xMap(cur), yMap(et)); else ctx.lineTo(xMap(cur), yMap(et));
        }
        ctx.stroke();
        ctx.fillStyle = p.red; ctx.beginPath(); ctx.arc(xMap(s.ia), yMap(clamp(eta, 40, 100)), 5.5, 0, Math.PI * 2); ctx.fill();

        return {
          readouts: [["P vào", fmt(pIn / 1000, 2) + " kW"], ["P ra", fmt(pOut / 1000, 2) + " kW"], ["ΔP đồng (Iₐ²Rₐ)", Math.round(pCuA) + " W"], ["Hiệu suất η", fmt(eta, 1) + "%"]],
          note: "Hiệu suất η đạt cực đại đúng khi tổn hao biến đổi (Iₐ²Rₐ) bằng tổng tổn hao không đổi (lõi thép + cơ + kích từ)!",
        };
      },
    },

    "rotating-field": {
      title: "🌀 Mô phỏng trực quan: Từ trường quay 3 pha & Độ trượt s",
      badge: "Chương 4A · Động cơ KĐB 3 pha",
      height: 280,
      state: { rev: false, poles: 4, slipPct: 5 },
      controls: [
        { type: "toggle", key: "poles", options: [[2, "2 cực (3000 rpm)"], [4, "4 cực (1500 rpm)"], [6, "6 cực (1000 rpm)"]] },
        { type: "range", key: "slipPct", label: "Độ trượt s", min: 1, max: 15, step: 1, unit: "%" },
        { type: "toggle", key: "rev", options: [[false, "Thứ tự A–B–C (Thuận)"], [true, "Đảo 2 pha A–C–B (Ngược)"]] },
      ],
      update(s, dt) {
        const speed = (s.poles === 2 ? 2.4 : s.poles === 4 ? 1.5 : 1.0);
        s.t = (s.t || 0) + dt * speed;
      },
      draw(ctx, w, h, p, s) {
        ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
        const th = (s.t || 0) * (s.rev ? -1 : 1);
        const ns = (120 * 50) / s.poles;
        const n = ns * (1 - s.slipPct / 100);

        // Left: 3-phase sine currents
        const gx = 24, gy = 40, gw = w * 0.43, gh = h - 82;
        const { xMap, yMap } = axes(ctx, gx, gy, gw, gh, "Góc điện ωt", "Dòng điện 3 pha iA, iB, iC", 0, Math.PI * 2, -1.2, 1.2, p);
        const phs = [[0, p.red, "iA"], [s.rev ? 2 * Math.PI / 3 : -2 * Math.PI / 3, p.green, "iB"], [s.rev ? -2 * Math.PI / 3 : 2 * Math.PI / 3, p.blue, "iC"]];
        phs.forEach(([off, col]) => {
          ctx.strokeStyle = col; ctx.lineWidth = 2.1; ctx.beginPath();
          for (let i = 0; i <= 60; i++) {
            const x = (i / 60) * Math.PI * 2;
            const y = Math.sin(x + off);
            if (i === 0) ctx.moveTo(xMap(x), yMap(y)); else ctx.lineTo(xMap(x), yMap(y));
          }
          ctx.stroke();
        });
        const curX = ((Math.abs(s.t || 0)) % (Math.PI * 2));
        ctx.strokeStyle = p.amber; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(xMap(curX), gy); ctx.lineTo(xMap(curX), gy + gh); ctx.stroke();

        // Right: Stator + summed rotating magnetic vector Bs + lagging rotor
        const isNarrow = w < 480;
        const cx = w * 0.74, cy = h * 0.5, r = isNarrow ? Math.min(w * 0.135, h * 0.26) : Math.min(w * 0.15, h * 0.31);
        ctx.strokeStyle = p.steel; ctx.lineWidth = isNarrow ? 9 : 12;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();

        const coils = [
          [0, p.red, "A"],
          [s.rev ? 4 * Math.PI / 3 : 2 * Math.PI / 3, p.green, "B"],
          [s.rev ? 2 * Math.PI / 3 : 4 * Math.PI / 3, p.blue, "C"],
        ];
        const lblDist = r + (isNarrow ? 22 : 24);
        coils.forEach(([ang, col, lbl]) => {
          const sx = cx + (r + 10) * Math.cos(ang), sy = cy + (r + 10) * Math.sin(ang);
          ctx.fillStyle = col; ctx.beginPath(); ctx.arc(sx, sy, isNarrow ? 5 : 6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
          ctx.fillText(lbl, cx + lblDist * Math.cos(ang), cy + lblDist * Math.sin(ang) + 4);
        });

        // Rotor inner circle rotating slower by slip s
        const rAng = th * (1 - s.slipPct / 100);
        ctx.fillStyle = p.panel; ctx.strokeStyle = p.teal; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(cx, cy, r * 0.52, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        for (let i = 0; i < 4; i++) {
          const ra = rAng + (i * Math.PI) / 2;
          ctx.strokeStyle = i === 0 ? p.amber : p.teal; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + r * 0.45 * Math.cos(ra), cy + r * 0.45 * Math.sin(ra)); ctx.stroke();
        }
        // Rotating Bs arrow with inner offset label to avoid colliding with outer A/B/C markers
        arrow(ctx, cx, cy, cx + r * 0.82 * Math.cos(th), cy + r * 0.82 * Math.sin(th), p.blue, 3.2);
        const bsx = cx + r * 0.62 * Math.cos(th + 0.34);
        const bsy = cy + r * 0.62 * Math.sin(th + 0.34);
        ctx.save();
        ctx.font = "bold 11px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 3;
        ctx.strokeStyle = p.bg;
        ctx.strokeText("Bs", bsx, bsy + 4);
        ctx.fillStyle = p.blue;
        ctx.fillText("Bs", bsx, bsy + 4);
        ctx.restore();

        return {
          readouts: [["Tốc độ từ trường n₁", Math.round(ns) + " rpm"], ["Tốc độ rotor n", Math.round(n) + " rpm"], ["Tần số rotor f_r", fmt((s.slipPct / 100) * 50, 1) + " Hz"], ["Chiều quay", s.rev ? "Ngược" : "Thuận"]],
          note: "3 dòng lệch pha 120° tổng hợp thành vectơ từ thông Bs có biên độ không đổi và quay tròn; rotor luôn quay chậm hơn Bs một độ trượt s.",
        };
      },
    },

    "im-start-speed": {
      title: "🚀 Mô phỏng trực quan: Khởi động (DOL / Y–Δ / Tự ngẫu) & Biến tần VFD",
      badge: "Chương 4B · Khởi động & Điều khiển tốc độ KĐB",
      height: 275,
      state: { mode: "start", method: "yd", freq: 50, rExt: 0, animN: 1420, running: false },
      controls: [
        { type: "toggle", key: "mode", options: [["start", "Phương pháp Khởi động"], ["speed", "Điều khiển tốc độ (VFD / R_rotor)"]] },
        { type: "toggle", key: "method", options: [["dol", "DOL (100%)"], ["yd", "Sao–Tam giác (1/3)"], ["auto", "Tự ngẫu (k=0.7)"]], showIf: (s) => s.mode === "start" },
        { type: "range", key: "freq", label: "Tần số biến tần f (U/f = const)", min: 15, max: 60, step: 5, unit: "Hz", showIf: (s) => s.mode === "speed" },
        { type: "range", key: "rExt", label: "Điện trở phụ rotor R_phụ", min: 0, max: 10, step: 2, unit: "Ω", showIf: (s) => s.mode === "speed" },
        { type: "button", label: "▶ Chạy thử khởi động", onClick(s) { s.animN = 0; s.running = true; } },
      ],
      update(s, dt) {
        const ns = s.mode === "speed" ? (120 * s.freq) / 4 : 1500;
        const target = ns * 0.94;
        if (s.running) {
          const accel = s.mode === "start" ? (s.method === "dol" ? 560 : s.method === "auto" ? 360 : 280) : 450;
          s.animN += dt * accel;
          if (s.animN >= target) { s.animN = target; s.running = false; }
        } else if (s.animN > ns) {
          s.animN = target;
        }
      },
      draw(ctx, w, h, p, s) {
        ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
        const f = s.mode === "speed" ? s.freq : 50;
        const ns = (120 * f) / 4;
        const sMax = 0.18 * (1 + (s.mode === "speed" ? s.rExt * 0.25 : 0));
        const tMaxBase = 2.6;
        const kStart = s.mode === "start" ? (s.method === "dol" ? 1 : s.method === "yd" ? 1 / 3 : 0.49) : 1;

        const gx = 46, gy = 38, gw = w - 82, gh = h - 76;
        const { xMap, yMap } = axes(ctx, gx, gy, gw, gh, "Tốc độ rotor n (rpm)", "Mô-men T(n) & Dòng I(n) [tỷ lệ]", 0, 1850, 0, 3.2, p);

        const torqueAt = (n, k) => {
          const sl = clamp((ns - n) / ns, 0.005, 1.0);
          return k * (2 * tMaxBase) / (sl / sMax + sMax / sl);
        };

        // Reference DOL curve (dashed)
        ctx.strokeStyle = p.muted; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.6; ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
          const n = (i / 80) * ns;
          const tv = torqueAt(n, 1);
          if (i === 0) ctx.moveTo(xMap(n), yMap(clamp(tv, 0, 3.15))); else ctx.lineTo(xMap(n), yMap(clamp(tv, 0, 3.15)));
        }
        ctx.stroke(); ctx.setLineDash([]);

        // Active T(n) curve
        ctx.strokeStyle = p.blue; ctx.lineWidth = 2.8; ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
          const n = (i / 80) * ns;
          const tv = torqueAt(n, kStart);
          if (i === 0) ctx.moveTo(xMap(n), yMap(clamp(tv, 0, 3.15))); else ctx.lineTo(xMap(n), yMap(clamp(tv, 0, 3.15)));
        }
        ctx.stroke();

        // Load line
        ctx.strokeStyle = p.amber; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(gx, yMap(0.65)); ctx.lineTo(gx + gw, yMap(0.65)); ctx.stroke();

        // Animated operating dot
        const curT = torqueAt(clamp(s.animN, 0, ns), kStart);
        ctx.fillStyle = p.red;
        ctx.beginPath(); ctx.arc(xMap(clamp(s.animN, 0, 1840)), yMap(clamp(curT, 0, 3.15)), 6.5, 0, Math.PI * 2); ctx.fill();

        const iRatio = s.mode === "start" ? (s.method === "dol" ? "6.0× Iđm" : s.method === "yd" ? "2.0× Iđm (1/3)" : "2.9× Iđm (k²)") : "Theo tải";
        return {
          readouts: [["Tốc độ n₁", Math.round(ns) + " rpm"], ["Tốc độ hiện tại", Math.round(s.animN) + " rpm"], ["Dòng khởi động", iRatio], ["Tỷ số T_st", fmt(kStart * 100, 0) + "% DOL"]],
          note: s.mode === "start"
            ? "Đấu Sao–Tam giác giảm CẢ dòng khởi động lẫn mô-men khởi động xuống còn 1/3 so với đóng trực tiếp DOL!"
            : "Tăng R_phụ giữ nguyên mô-men cực đại T_max nhưng đẩy s_max sang trái; VFD (U/f = const) tịnh tiến toàn bộ đường cong theo tần số f.",
        };
      },
    },

    "sync-vcurve": {
      title: "🧲 Mô phỏng trực quan: Khóa từ đồng bộ & Đường cong hình V",
      badge: "Chương 5 · Động cơ đồng bộ & Bù Q",
      height: 275,
      state: { ikt: 0.55, load: 0.8 },
      controls: [
        { type: "range", key: "ikt", label: "Dòng kích từ I_f", min: 0.15, max: 0.95, step: 0.05, unit: "A" },
        { type: "range", key: "load", label: "Mô-men tải M", min: 0.2, max: 2.0, step: 0.1, unit: "N·m" },
      ],
      update(s, dt) { s.t = (s.t || 0) + dt * 1.4; },
      draw(ctx, w, h, p, s) {
        ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
        const iOpt = 0.48 + s.load * 0.1;
        const tMax = s.ikt * 2.55;
        const slipOut = s.load > tMax;
        const deltaRad = slipOut ? (s.t || 0) * 2.2 : Math.asin(clamp(s.load / tMax, 0, 1));
        const deltaDeg = slipOut ? 99 : (deltaRad * 180) / Math.PI;

        // Left: Rotating Bs magnetically pulling DC Rotor N-S magnet
        const cx = w * 0.28, cy = h * 0.5, r = Math.min(w * 0.16, h * 0.34);
        ctx.strokeStyle = p.steel; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        const th = s.t || 0;
        arrow(ctx, cx, cy, cx + r * 0.85 * Math.cos(th), cy + r * 0.85 * Math.sin(th), p.blue, 3, "Bs");
        const rAng = th - deltaRad;
        // Rotor magnet bar
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(rAng);
        ctx.fillStyle = p.magN; roundRect(ctx, 0, -10, r * 0.56, 20, 4); ctx.fill();
        ctx.fillStyle = p.magS; roundRect(ctx, -r * 0.56, -10, r * 0.56, 20, 4); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("N", r * 0.3, 4); ctx.fillText("S", -r * 0.3, 4);
        ctx.restore();
        // Dashed magnetic "spring" arc showing load angle δ
        if (!slipOut) {
          ctx.strokeStyle = deltaDeg > 65 ? p.red : p.amber; ctx.lineWidth = 2.4; ctx.setLineDash([4, 3]);
          ctx.beginPath(); ctx.arc(cx, cy, r * 0.65, rAng, th); ctx.stroke(); ctx.setLineDash([]);
        }

        // Right: V-Curve Ia(If)
        const gx = w * 0.54, gy = 38, gw = w * 0.42, gh = h - 76;
        const { xMap, yMap } = axes(ctx, gx, gy, gw, gh, "Dòng kích từ I_f (A)", "Dòng phần ứng Iₐ (A)", 0.15, 0.95, 0, 2.2, p);
        const iaAt = (ifv) => Math.hypot(0.32 + s.load * 0.45, (ifv - iOpt) * 2.6);
        ctx.strokeStyle = p.teal; ctx.lineWidth = 2.6; ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const x = 0.15 + (i / 40) * 0.8;
          if (i === 0) ctx.moveTo(xMap(x), yMap(clamp(iaAt(x), 0, 2.18))); else ctx.lineTo(xMap(x), yMap(clamp(iaAt(x), 0, 2.18)));
        }
        ctx.stroke();
        const iaNow = iaAt(s.ikt);
        ctx.fillStyle = slipOut ? p.red : (s.ikt > iOpt + 0.05 ? p.green : (s.ikt < iOpt - 0.05 ? p.amber : p.blue));
        ctx.beginPath(); ctx.arc(xMap(s.ikt), yMap(clamp(iaNow, 0, 2.18)), 6, 0, Math.PI * 2); ctx.fill();

        const reg = slipOut ? "🛑 TUỘT ĐỒNG BỘ" : (s.ikt > iOpt + 0.05 ? "Quá kích từ (Sớm · bù Q)" : (s.ikt < iOpt - 0.05 ? "Thiếu kích từ (Trễ)" : "Tối ưu (cosφ ≈ 1)"));
        return {
          readouts: [["Góc tải δ", slipOut ? "> 90°" : fmt(deltaDeg, 1) + "°"], ["Dòng Iₐ", fmt(iaNow, 2) + " A"], ["Tốc độ", slipOut ? "Mất khóa!" : "1500 rpm"], ["Chế độ", reg]],
          note: slipOut
            ? "🛑 Mô-men tải vượt quá giới hạn kéo ra (δ > 90°) — tăng dòng kích từ I_f ngay hoặc giảm tải!"
            : "Vùng phải đáy chữ V (quá kích từ) biến động cơ đồng bộ thành máy bù đồng bộ phát Q cải thiện cosφ cho lưới!",
        };
      },
    },

    "single-phase": {
      title: "🔄 Mô phỏng trực quan: Hai từ trường quay ngược chiều & Tụ khởi động",
      badge: "Chương 6 · Động cơ KĐB 1 pha",
      height: 275,
      state: { capOn: true, revAux: false },
      controls: [
        { type: "toggle", key: "capOn", options: [[false, "Không có tụ (Chỉ cuộn chính)"], [true, "Có tụ khởi động C (Lệch 90°)"]] },
        { type: "toggle", key: "revAux", options: [[false, "Chiều chuẩn (Z1–Z2)"], [true, "Đảo cực cuộn phụ (Z2–Z1)"]] },
      ],
      update(s, dt) { s.t = (s.t || 0) + dt * 2.0; },
      draw(ctx, w, h, p, s) {
        ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
        const cx = w * 0.27, cy = h * 0.5, r = Math.min(w * 0.16, h * 0.34);
        ctx.strokeStyle = p.steel; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();

        const th = (s.t || 0) * (s.revAux ? -1 : 1);
        const bf = s.capOn ? 0.85 : 0.5;
        const bb = s.capOn ? 0.15 : 0.5;
        const fx = Math.cos(th) * r * bf, fy = Math.sin(th) * r * bf;
        const bx = Math.cos(-th) * r * bb, by = Math.sin(-th) * r * bb;

        // Resultant locus (line when no cap, rotating ellipse when cap ON)
        ctx.save(); ctx.strokeStyle = p.muted; ctx.setLineDash([3, 3]); ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r * (bf + bb), r * Math.abs(bf - bb), 0, 0, Math.PI * 2);
        ctx.stroke(); ctx.restore();

        arrow(ctx, cx, cy, cx + fx, cy + fy, p.green, 2.2, "Bf");
        arrow(ctx, cx, cy, cx + bx, cy + by, p.amber, 2.2, "Bb");
        arrow(ctx, cx, cy, cx + fx + bx, cy + fy + by, p.blue, 3.0, "Bt");

        // Right: Tf(n), Tb(n), Tnet(n)
        const gx = w * 0.54, gy = 38, gw = w * 0.42, gh = h - 76;
        const { xMap, yMap } = axes(ctx, gx, gy, gw, gh, "Tốc độ rotor n (rpm)", "Mô-men T_f, T_b & T_net", -1500, 1500, -1.6, 1.6, p);
        ctx.strokeStyle = p.muted; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(gx, yMap(0)); ctx.lineTo(gx + gw, yMap(0)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(xMap(0), gy); ctx.lineTo(xMap(0), gy + gh); ctx.stroke(); ctx.setLineDash([]);

        const tf = (n) => { const sl = clamp((1500 - n) / 1500, 0.02, 2); return (s.capOn ? 1.5 : 1.0) / (sl / 0.25 + 0.25 / sl); };
        const tb = (n) => { const sl = clamp((1500 + n) / 1500, 0.02, 2); return -(s.capOn ? 0.25 : 1.0) / (sl / 0.25 + 0.25 / sl); };
        const plot = (fn, col, lw) => {
          ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
          for (let i = 0; i <= 80; i++) {
            const n = -1480 + (i / 80) * 2960;
            if (i === 0) ctx.moveTo(xMap(n), yMap(clamp(fn(n), -1.55, 1.55))); else ctx.lineTo(xMap(n), yMap(clamp(fn(n), -1.55, 1.55)));
          }
          ctx.stroke();
        };
        plot(tf, p.green, 1.8);
        plot(tb, p.amber, 1.8);
        plot((n) => (s.revAux ? -1 : 1) * (tf(n) + tb(n)), p.blue, 2.8);

        const tStart = (s.revAux ? -1 : 1) * (tf(0) + tb(0));
        ctx.fillStyle = Math.abs(tStart) < 0.05 ? p.red : p.green;
        ctx.beginPath(); ctx.arc(xMap(0), yMap(clamp(tStart, -1.55, 1.55)), 6, 0, Math.PI * 2); ctx.fill();

        return {
          readouts: [["Tụ khởi động", s.capOn ? "ĐANG ĐÓNG" : "NGẮT"], ["Quỹ đạo từ trường", s.capOn ? "Elip quay" : "Đập mạch 1 trục"], ["T_st (n = 0)", fmt(tStart, 2) + " N·m"], ["Chiều quay", s.revAux ? "Ngược" : "Thuận"]],
          note: s.capOn
            ? "Tụ điện kéo lệch pha dòng cuộn phụ → từ trường elip quay làm mô-men khởi động T_st > 0 để động cơ tự quay!"
            : "Không có tụ phụ: Bf = Bb ngược chiều nhau → tại n = 0, hai mô-men triệt tiêu (T_st = 0), động cơ đứng rung!",
        };
      },
    },

    "apparatus-trip": {
      title: "🛡️ Mô phỏng trực quan: Tác động Nhiệt (Lưỡng kim) vs Từ (Ngắn mạch)",
      badge: "Chương 7 · Khí cụ bảo vệ MCB / Rơ-le nhiệt / PTC",
      height: 270,
      state: { mult: 2.2, tSim: 0, tripped: false, active: false },
      controls: [
        { type: "range", key: "mult", label: "Bội số dòng sự cố (I / I_r)", min: 1.0, max: 10.0, step: 0.2, unit: "×I_r" },
        { type: "button", label: "▶ Kích thử bảo vệ", onClick(s) { s.tSim = 0; s.tripped = false; s.active = true; } },
      ],
      update(s, dt) {
        if (!s.active || s.tripped) return;
        s.tSim += dt * (s.mult >= 7 ? 2.0 : 4.5);
        const tTrip = s.mult <= 1.05 ? 999 : (s.mult >= 7.5 ? 0.04 : 65 / Math.pow(s.mult - 0.9, 1.45));
        if (s.tSim >= tTrip) { s.tSim = tTrip; s.tripped = true; s.active = false; }
      },
      draw(ctx, w, h, p, s) {
        ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
        const isMag = s.mult >= 7.5;
        const tTrip = s.mult <= 1.05 ? 999 : (isMag ? 0.04 : 65 / Math.pow(s.mult - 0.9, 1.45));
        const heatFrac = s.mult <= 1.05 ? 0.05 : clamp(s.tSim / Math.max(0.04, tTrip), 0, 1);

        // Left: Bimetallic strip + Electromagnetic coil mechanism
        const bx = w * 0.24, by = 52;
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(isMag ? "Cuộn từ cắt NHANH (Ngắn mạch)" : "Thanh lưỡng kim cong CHẬM (Quá tải)", bx, 30);

        // Contact switch
        const openGap = s.tripped ? 26 : 0;
        ctx.strokeStyle = s.tripped ? p.red : p.green; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(bx - 48, by); ctx.lineTo(bx - 12, by - openGap); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(bx + 12, by); ctx.lineTo(bx + 48, by); ctx.stroke();

        // Bimetallic strip (bends with heatFrac)
        const bend = isMag ? 2 : heatFrac * 34;
        ctx.strokeStyle = heatFrac > 0.6 && !isMag ? p.red : p.copper; ctx.lineWidth = 9;
        ctx.beginPath(); ctx.moveTo(bx - 22, by + 132);
        ctx.quadraticCurveTo(bx - 22 + bend * 0.3, by + 76, bx - 22 + bend, by + 26); ctx.stroke();
        ctx.strokeStyle = p.steel; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(bx - 16, by + 132);
        ctx.quadraticCurveTo(bx - 16 + bend * 0.3, by + 76, bx - 16 + bend, by + 26); ctx.stroke();

        // Magnetic coil indicator
        ctx.strokeStyle = isMag ? p.red : p.blue; ctx.lineWidth = 3;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath(); ctx.arc(bx + 36, by + 56 + i * 16, 12, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
        }
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif";
        ctx.fillText(s.tripped ? "🛑 ĐÃ CẮT MẠCH (TRIPPED)" : (s.active ? "⏳ Đang gia nhiệt / theo dõi..." : "● Tiếp điểm đang ĐÓNG"), bx, h - 18);

        // Right: Log-style trip curve t(I/Ir)
        const gx = w * 0.52, gy = 38, gw = w * 0.43, gh = h - 76;
        const { xMap, yMap } = axes(ctx, gx, gy, gw, gh, "Bội số dòng I / I_r", "Thời gian tác động log₁₀(t [s])", 1, 10, -2, 2.3, p);
        const logT = (m) => m <= 1.05 ? 2.25 : (m >= 7.5 ? -1.4 : clamp(Math.log10(65 / Math.pow(m - 0.9, 1.45)), -1.4, 2.25));
        ctx.strokeStyle = p.blue; ctx.lineWidth = 2.6; ctx.beginPath();
        for (let i = 0; i <= 90; i++) {
          const m = 1.0 + (i / 90) * 9.0;
          if (i === 0) ctx.moveTo(xMap(m), yMap(logT(m))); else ctx.lineTo(xMap(m), yMap(logT(m)));
        }
        ctx.stroke();
        ctx.fillStyle = s.tripped ? p.red : p.amber;
        ctx.beginPath(); ctx.arc(xMap(s.mult), yMap(logT(s.mult)), 6, 0, Math.PI * 2); ctx.fill();

        return {
          readouts: [["Dòng sự cố", fmt(s.mult, 1) + "× I_r"], ["Cơ chế tác động", s.mult <= 1.05 ? "Không cắt" : (isMag ? "Điện từ (Tức thời)" : "Nhiệt (Lưỡng kim)")], ["t_trip dự kiến", s.mult <= 1.05 ? "∞ (An toàn)" : (isMag ? "~0.04 s" : fmt(tTrip, 1) + " s")], ["Trạng thái", s.tripped ? "ĐÃ NGẮT" : "ĐANG ĐÓNG"]],
          note: isMag
            ? "Ngắn mạch (I ≥ 7.5×I_r): lực hút cuộn điện từ kéo mở chốt trong tích tắc (~40 ms), bảo vệ cáp và thiết bị!"
            : "Quá tải vừa: thanh lưỡng kim cần thời gian tích nhiệt I²t trước khi uốn cong cắt mạch — tránh nhảy giả lúc khởi động.",
        };
      },
    },
  };

  function mountSim(root) {
    const id = root.getAttribute("data-sim");
    const def = SIMS[id];
    if (!def) return;
    const state = Object.assign({}, def.state);

    root.innerHTML = "";
    const head = document.createElement("div");
    head.className = "tsim-head";
    head.innerHTML = '<strong>' + def.title + '</strong><span class="tsim-badge">' + def.badge + '</span>';

    const cWrap = document.createElement("div");
    cWrap.className = "tsim-canvas-wrap";
    const canvas = document.createElement("canvas");
    canvas.style.height = def.height + "px";
    cWrap.appendChild(canvas);

    const ctrlWrap = document.createElement("div");
    ctrlWrap.className = "tsim-controls";

    const readouts = document.createElement("div");
    readouts.className = "tsim-readouts";

    const noteEl = document.createElement("div");
    noteEl.className = "tsim-note";

    root.append(head, cWrap, ctrlWrap, readouts, noteEl);

    function buildControls() {
      ctrlWrap.innerHTML = "";
      def.controls.forEach((c) => {
        if (c.showIf && !c.showIf(state)) return;
        const box = document.createElement("div");
        box.className = "tsim-ctrl";
        if (c.type === "range") {
          const lbl = document.createElement("label");
          const valSpan = document.createElement("strong");
          valSpan.textContent = state[c.key] + (c.unit ? " " + c.unit : "");
          lbl.innerHTML = "<span>" + c.label + "</span>";
          lbl.appendChild(valSpan);
          const inp = document.createElement("input");
          inp.type = "range"; inp.min = c.min; inp.max = c.max; inp.step = c.step; inp.value = state[c.key];
          inp.oninput = () => {
            state[c.key] = Number(inp.value);
            valSpan.textContent = inp.value + (c.unit ? " " + c.unit : "");
            renderFrame(0);
          };
          box.append(lbl, inp);
        } else if (c.type === "toggle") {
          const grp = document.createElement("div");
          grp.className = "tsim-toggle-grp";
          c.options.forEach(([val, txt]) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn" + (state[c.key] === val ? " btn-primary" : "");
            btn.textContent = txt;
            btn.onclick = () => { state[c.key] = val; buildControls(); renderFrame(0); };
            grp.appendChild(btn);
          });
          box.appendChild(grp);
        } else if (c.type === "button") {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "btn btn-primary";
          btn.textContent = c.label;
          btn.onclick = () => { c.onClick(state); renderFrame(0); };
          box.appendChild(btn);
        }
        ctrlWrap.appendChild(box);
      });
    }

    function renderFrame(dt) {
      if (dt > 0) def.update(state, dt);
      const { ctx, w, h, p } = setupCanvas(canvas);
      const out = def.draw(ctx, w, h, p, state);
      if (out && out.readouts) {
        readouts.innerHTML = out.readouts.map(([k, v]) => '<div class="tsim-pill"><span>' + k + '</span><strong>' + v + '</strong></div>').join("");
      }
      if (out && out.note) {
        noteEl.textContent = "💡 " + out.note;
      }
    }

    buildControls();
    renderFrame(0);

    let visible = true, lastTs = 0, raf = 0;
    const loop = (ts) => {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      if (visible) renderFrame(dt);
      raf = window.requestAnimationFrame(loop);
    };
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0] ? entries[0].isIntersecting : true;
        if (visible) lastTs = 0;
      }, { threshold: 0.05 }).observe(root);
    }
    new MutationObserver(() => renderFrame(0)).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("resize", () => renderFrame(0));
    raf = window.requestAnimationFrame(loop);
    void raf;
  }

  window.EE301_THEORY_SIM_API = { SIMS, clamp, fmt, arrow, roundRect, axes };

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".theory-sim[data-sim]").forEach(mountSim);
  });
})();
