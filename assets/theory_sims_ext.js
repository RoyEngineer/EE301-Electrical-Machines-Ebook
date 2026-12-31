/* EE 301 — Extended Interactive Theory Physics Simulations (10 Additional Sims)
 * Total with theory_sims.js: 20 sims (2 per theory chapter across c01–c07)
 * 100% Offline · Zero-Dependency · Light / Sepia / Dark Theme Aware · HiDPI Canvas
 */
(function () {
  "use strict";
  const api = window.EE301_THEORY_SIM_API;
  if (!api) return;
  const { SIMS, clamp, fmt, arrow, roundRect, axes } = api;

  function legendBox(ctx, x, y, items, p) {
    if (!items || !items.length) return;
    ctx.save();
    ctx.font = "10.5px 'Segoe UI', sans-serif";
    let maxW = 0;
    items.forEach(([lbl]) => { maxW = Math.max(maxW, ctx.measureText(lbl).width); });
    const bw = maxW + 26, bh = items.length * 14 + 8;
    ctx.fillStyle = p.bg;
    ctx.globalAlpha = 0.88;
    ctx.fillRect(x - 5, y - 11, bw, bh);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = p.grid;
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 5, y - 11, bw, bh);
    items.forEach(([lbl, col], idx) => {
      const yy = y + idx * 14;
      ctx.fillStyle = col;
      ctx.fillRect(x, yy - 4, 12, 3);
      ctx.fillStyle = p.text;
      ctx.textAlign = "left";
      ctx.fillText(lbl, x + 16, yy);
    });
    ctx.restore();
  }

  // ==================== 11. CH.1 — MAGNETIC CIRCUIT, AIR GAP & B(H) ====================
  SIMS["magnetic-circuit-bh"] = {
    title: "🧲 Mô phỏng trực quan: Mạch từ có khe hở không khí, Tự cảm L & Bão hòa B(H)",
    badge: "Chương 1 · Mạch từ & Tổn hao sắt",
    height: 280,
    state: { I: 2.5, gapMm: 1.0, thick: 0.35, freq: 50 },
    controls: [
      { type: "range", key: "I", label: "Dòng kích từ I (N=400 vòng)", min: 0.5, max: 6.0, step: 0.25, unit: "A" },
      { type: "range", key: "gapMm", label: "Khe hở không khí g", min: 0.0, max: 4.0, step: 0.2, unit: "mm" },
      { type: "toggle", key: "thick", options: [[0.35, "Lá 0.35 mm"], [0.5, "Lá 0.50 mm"], [1.5, "Khối 1.5 mm"]] },
      { type: "toggle", key: "freq", options: [[50, "50 Hz"], [60, "60 Hz"]] },
    ],
    update(s, dt) { s.t = (s.t || 0) + dt * 2.2; },
    draw(ctx, w, h, p, s) {
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      const N = 400, lc = 0.40, A = 0.001, mu0 = 4 * Math.PI * 1e-7;
      const g = s.gapMm / 1000;
      const mmf = N * s.I;
      // Nonlinear B(H) core model: B(Hc) = 1.68 * tanh(Hc/650) + 0.00004*Hc
      const bCore = (hc) => 1.65 * Math.tanh(hc / 520) + mu0 * 18 * hc;
      let hcLo = 0, hcHi = mmf / lc;
      for (let k = 0; k < 28; k++) {
        const mid = (hcLo + hcHi) / 2;
        const B = bCore(mid);
        const fNeed = mid * lc + (B / mu0) * g;
        if (fNeed < mmf) hcLo = mid; else hcHi = mid;
      }
      const Hc = (hcLo + hcHi) / 2;
      const B = bCore(Hc);
      const mmfCore = Hc * lc;
      const mmfGap = Math.max(0, mmf - mmfCore);
      const pctGap = mmf > 0 ? (mmfGap / mmf) * 100 : 0;
      const phi = B * A;
      const L_mH = (N * phi / s.I) * 1000;
      const peRel = Math.pow(s.freq / 50, 2) * Math.pow(B / 1.0, 2) * Math.pow(s.thick / 0.35, 2);
      const phRel = (s.freq / 50) * Math.pow(B / 1.0, 1.7);

      // Left: C-core with adjustable air gap g
      const cx = 24, cy = 44, cw = Math.min(w * 0.40, 210), ch = h - 108, th = 22;
      ctx.fillStyle = p.core;
      roundRect(ctx, cx, cy, cw, ch, 10); ctx.fill();
      ctx.fillStyle = p.bg;
      roundRect(ctx, cx + th, cy + th, cw - th * 2, ch - th * 2, 5); ctx.fill();
      const gapPx = Math.round(clamp(s.gapMm * 5.2, 0, 22));
      if (gapPx > 0) {
        ctx.fillStyle = p.bg;
        ctx.fillRect(cx + cw - th - 2, cy + ch / 2 - gapPx / 2, th + 6, gapPx);
        ctx.fillStyle = p.amber;
        ctx.globalAlpha = 0.25 + clamp(B / 2, 0, 0.45);
        ctx.fillRect(cx + cw - th, cy + ch / 2 - gapPx / 2, th, gapPx);
        ctx.globalAlpha = 1;
        ctx.fillStyle = p.amber; ctx.font = "bold 10px 'Segoe UI', sans-serif"; ctx.textAlign = "left";
        ctx.fillText("g=" + fmt(s.gapMm, 1) + "mm", cx + cw + 4, cy + ch / 2 + 3);
      }
      // Flux animated loop
      ctx.save();
      ctx.strokeStyle = B > 1.45 ? p.red : p.blue;
      ctx.lineWidth = 2.4; ctx.setLineDash([7, 5]); ctx.lineDashOffset = -(s.t || 0) * 18;
      roundRect(ctx, cx + th / 2, cy + th / 2, cw - th, ch - th, 7); ctx.stroke();
      ctx.restore();
      // Left coil
      for (let i = 0; i < 6; i++) {
        const yy = cy + 28 + (i * (ch - 56)) / 5;
        ctx.strokeStyle = p.copper; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(cx - 7, yy); ctx.lineTo(cx + th + 7, yy); ctx.stroke();
      }
      // MMF split bar below core
      const barY = h - 42, barW = cw;
      ctx.fillStyle = p.text; ctx.font = "bold 10px 'Segoe UI', sans-serif"; ctx.textAlign = "left";
      ctx.fillText("Phân bố sức từ động NI: Lõi (" + fmt(100 - pctGap, 0) + "%) vs Khe hở (" + fmt(pctGap, 0) + "%)", cx, barY - 6);
      const gW = (pctGap / 100) * barW;
      ctx.fillStyle = p.teal; ctx.fillRect(cx, barY, barW - gW, 14);
      ctx.fillStyle = p.amber; ctx.fillRect(cx + barW - gW, barY, gW, 14);
      ctx.strokeStyle = p.axis; ctx.lineWidth = 1; ctx.strokeRect(cx, barY, barW, 14);

      // Right: Nonlinear B(H) curve + operating dot
      const gx = w * 0.54, gy = 34, gw = w * 0.42, gh = h - 112;
      const { xMap, yMap } = axes(ctx, gx, gy, gw, gh, "Cường độ từ trường lõi H_c (A/m)", "Mật độ từ thông B (T)", 0, 3000, 0, 2.0, p);
      ctx.strokeStyle = p.red; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(gx, yMap(1.5)); ctx.lineTo(gx + gw, yMap(1.5)); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = p.red; ctx.font = "10px 'Segoe UI', sans-serif"; ctx.textAlign = "right";
      ctx.fillText("Ngưỡng bão hòa ~1.5 T", gx + gw - 4, yMap(1.5) - 4);
      ctx.strokeStyle = p.blue; ctx.lineWidth = 2.6; ctx.beginPath();
      for (let i = 0; i <= 60; i++) {
        const hv = (i / 60) * 3000;
        const bv = clamp(bCore(hv), 0, 1.98);
        if (i === 0) ctx.moveTo(xMap(hv), yMap(bv)); else ctx.lineTo(xMap(hv), yMap(bv));
      }
      ctx.stroke();
      ctx.fillStyle = B > 1.5 ? p.red : p.green;
      ctx.beginPath(); ctx.arc(xMap(clamp(Hc, 0, 2980)), yMap(clamp(B, 0, 1.98)), 6, 0, Math.PI * 2); ctx.fill();

      // Core loss relative bars at bottom-right
      const ly = h - 42, lwMax = gw - 58;
      ctx.font = "bold 10px 'Segoe UI', sans-serif"; ctx.textAlign = "left";
      ctx.fillStyle = p.teal; ctx.fillText("P_h:", gx, ly + 10);
      ctx.fillRect(gx + 34, ly + 1, clamp((phRel / 4) * lwMax, 4, lwMax), 10);
      ctx.fillStyle = p.copper; ctx.fillText("P_e:", gx, ly + 26);
      ctx.fillRect(gx + 34, ly + 17, clamp((peRel / 25) * lwMax, 4, lwMax), 10);

      return {
        readouts: [["Mật độ từ thông B", fmt(B, 2) + " T"], ["Tự cảm L = N²/ℛ", fmt(L_mH, 0) + " mH"], ["MMF ở khe hở", fmt(pctGap, 1) + "%"], ["P_e tương đối", fmt(peRel, 1) + "×"]],
        note: s.gapMm > 0.2
          ? "Chỉ khe hở " + fmt(s.gapMm, 1) + " mm đã nuốt tới " + fmt(pctGap, 0) + "% tổng MMF và kéo giảm tự cảm L mạnh. Tăng độ dày lá thép làm P_e ∝ d² vọt lên!"
          : "Không có khe hở: lõi thép dẫn từ rất dễ nhưng sớm bão hòa khi B > 1.5 T (độ dốc B–H phẳng dần).",
      };
    },
  };

  // ==================== 12. CH.2A — DOT CONVENTION & IMPEDANCE REFERRING ====================
  SIMS["transformer-equiv-dot"] = {
    title: "⚡ Mô phỏng trực quan: Quy ước Dấu chấm & Quy đổi trở kháng Z'₂ = a²Z₂",
    badge: "Chương 2A · MBA lý tưởng & Quy đổi",
    height: 275,
    state: { a: 2.0, dot: "same", rl: 8, phi: 30 },
    controls: [
      { type: "range", key: "a", label: "Tỷ số vòng dây a = N₁/N₂", min: 0.5, max: 5.0, step: 0.5, unit: "" },
      { type: "toggle", key: "dot", options: [["same", "●–● Cùng cực (0°)"], ["opp", "●–○ Ngược cực (180°)"]] },
      { type: "range", key: "rl", label: "Tổng trở tải |Z_L|", min: 2, max: 20, step: 2, unit: "Ω" },
      { type: "range", key: "phi", label: "Góc tải φ₂", min: -45, max: 60, step: 15, unit: "°" },
    ],
    update(s, dt) { s.t = (s.t || 0) + dt * 2.6; },
    draw(ctx, w, h, p, s) {
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      const u1 = 220, u2 = u1 / s.a;
      const z2 = s.rl, zRef = s.a * s.a * z2;
      const i2 = u2 / z2, i2p = i2 / s.a, i0 = 0.8;
      const phiRad = (s.phi * Math.PI) / 180;
      const i1Re = i0 * Math.cos(-Math.PI / 2) + i2p * Math.cos(-phiRad);
      const i1Im = i0 * Math.sin(-Math.PI / 2) + i2p * Math.sin(-phiRad);
      const i1 = Math.hypot(i1Re, i1Im);
      const ph = s.t || 0;

      // Left: Dot-convention waveforms
      const gx = 30, gy = 38, gw = w * 0.44, gh = h - 98;
      const yMax = Math.max(260, u2 * 1.15, u1 * 1.15);
      const { xMap, yMap } = axes(ctx, gx, gy, gw, gh, "Thời gian ωt (rad)", "Sóng điện áp u₁(t) & u₂(t) [V]", 0, Math.PI * 2, -yMax, yMax, p);
      ctx.strokeStyle = p.muted; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(gx, yMap(0)); ctx.lineTo(gx + gw, yMap(0)); ctx.stroke(); ctx.setLineDash([]);
      const plotWave = (amp, shift, col) => {
        ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.beginPath();
        for (let i = 0; i <= 70; i++) {
          const x = (i / 70) * Math.PI * 2;
          const v = amp * Math.sin(x + ph + shift);
          if (i === 0) ctx.moveTo(xMap(x), yMap(v)); else ctx.lineTo(xMap(x), yMap(v));
        }
        ctx.stroke();
      };
      plotWave(u1, 0, p.copper);
      plotWave(u2, s.dot === "same" ? 0 : Math.PI, p.teal);
      legendBox(ctx, gx + 6, gy + 12, [["u₁ (sơ cấp)", p.copper], ["u₂ (thứ cấp, " + (s.dot === "same" ? "0°" : "180°") + ")", p.teal]], p);

      // Impedance scaling bar at bottom left
      const bx = gx, by = h - 42, bw = gw;
      ctx.fillStyle = p.text; ctx.font = "bold 10px 'Segoe UI', sans-serif"; ctx.textAlign = "left";
      ctx.fillText("Quy đổi: Z_L = " + z2 + " Ω → Z'_L = a²·Z_L = " + fmt(zRef, 1) + " Ω (nhân " + fmt(s.a * s.a, 2) + "×)", bx, by - 5);
      ctx.fillStyle = p.teal; ctx.fillRect(bx, by, clamp((z2 / 500) * bw, 10, bw), 12);
      ctx.fillStyle = p.copper; ctx.fillRect(bx, by + 15, clamp((zRef / 500) * bw, 10, bw), 12);

      // Right: Current MMF balance phasor I1 = I0 + (-I'2)
      const ox = w * 0.62, oy = h * 0.45, maxR = Math.min(w * 0.30, h * 0.36);
      const sc = maxR / Math.max(i1, i2p, 2.5);
      arrow(ctx, ox, oy, ox + maxR * 0.9, oy, p.blue, 2.2, "V₁");
      const i0x = ox, i0y = oy + i0 * sc;
      arrow(ctx, ox, oy, i0x, i0y, p.muted, 2.0, "I₀");
      const i2px = ox + i2p * sc * Math.cos(-phiRad);
      const i2py = oy - i2p * sc * Math.sin(-phiRad);
      arrow(ctx, i0x, i0y, i0x + (i2px - ox), i0y + (i2py - oy), p.teal, 2.3, "-I'₂");
      arrow(ctx, ox, oy, ox + i1Re * sc, oy - i1Im * sc, p.red, 2.8, "I₁");

      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Cân bằng MMF: I₁ = I₀ + (-I'₂)", w * 0.76, 26);

      return {
        readouts: [["Tỷ số a²", fmt(s.a * s.a, 2) + "×"], ["Z'_L quy đổi", fmt(zRef, 1) + " Ω"], ["Lệch pha u₁–u₂", s.dot === "same" ? "0° (cùng cực)" : "180° (ngược cực)"], ["Dòng sơ cấp I₁", fmt(i1, 2) + " A"]],
        note: "Quy đổi trở kháng luôn nhân bình phương tỷ số vòng dây a² (vì L ∝ N²). Đảo đầu chấm thứ cấp làm u₂ lật ngược 180° tức thì!",
      };
    },
  };

  // ==================== 13. CH.2B — 3-PHASE CLOCK DIAL & EFFICIENCY PEAK ====================
  SIMS["transformer-3ph-clock"] = {
    title: "🕰 Mô phỏng trực quan: Tổ đấu dây MBA 3 pha (Kim đồng hồ) & Đỉnh Hiệu suất η(β)",
    badge: "Chương 2B · Tổ đấu dây & β_max",
    height: 275,
    state: { group: "Dyn11", beta: 0.65, pf: 0.85 },
    controls: [
      { type: "toggle", key: "group", options: [["Yy0", "Yy0 (0°)"], ["Yd5", "Yd5 (150°)"], ["Dyn11", "Dyn11 (330°)"], ["Dd0", "Dd0 (0°)"], ["Yz11", "Yz11 (330°)"]] },
      { type: "range", key: "beta", label: "Hệ số mang tải β = S/S_đm", min: 0.1, max: 1.25, step: 0.05, unit: "" },
      { type: "range", key: "pf", label: "Hệ số công suất cosφ", min: 0.6, max: 1.0, step: 0.05, unit: "" },
    ],
    update() {},
    draw(ctx, w, h, p, s) {
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      const hourMap = { Yy0: 0, Dd0: 0, Yd5: 5, Dyn11: 11, Yz11: 11 };
      const hr = hourMap[s.group] || 0;
      const deg = hr * 30;
      // Left: 12-hour clock dial
      const cx = w * 0.25, cy = h * 0.52, r = Math.min(w * 0.18, h * 0.36);
      ctx.fillStyle = p.panel; ctx.strokeStyle = p.axis; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = "bold 10px 'Segoe UI', sans-serif"; ctx.fillStyle = p.muted; ctx.textAlign = "center";
      for (let i = 1; i <= 12; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 6;
        ctx.fillText(String(i), cx + (r - 13) * Math.cos(a), cy + (r - 13) * Math.sin(a) + 4);
      }
      // Primary V_AB fixed at 12 o'clock
      arrow(ctx, cx, cy, cx, cy - r + 24, p.blue, 3.0);
      ctx.fillStyle = p.blue; ctx.font = "bold 10px 'Segoe UI', sans-serif";
      ctx.fillText("V_AB (12h)", cx, cy - r - 8);
      // Secondary V_ab at hour hr
      const sAng = -Math.PI / 2 + (hr * Math.PI) / 6;
      arrow(ctx, cx, cy, cx + (r - 32) * Math.cos(sAng), cy + (r - 32) * Math.sin(sAng), p.red, 3.2);
      ctx.fillStyle = p.red; ctx.fillText(s.group + " (" + hr + "h)", cx, cy + r + 15);

      // Right: Efficiency eta(beta) + P_core vs P_cu intersection
      const sRated = 100000, pCore = 900, pCuFl = 2500;
      const bMax = Math.sqrt(pCore / pCuFl); // 0.60
      const etaAt = (b) => (b * sRated * s.pf) / (b * sRated * s.pf + pCore + b * b * pCuFl) * 100;
      const etaNow = etaAt(s.beta);
      const gx = w * 0.50, gy = 34, gw = w * 0.46, gh = h - 76;
      const { xMap, yMap } = axes(ctx, gx, gy, gw, gh, "Hệ số mang tải β = S/S_đm", "Hiệu suất η (%)", 0.1, 1.25, 86, 100, p);
      ctx.strokeStyle = p.green; ctx.lineWidth = 2.6; ctx.beginPath();
      for (let i = 0; i <= 50; i++) {
        const b = 0.1 + (i / 50) * 1.15;
        const ev = clamp(etaAt(b), 86, 99.8);
        if (i === 0) ctx.moveTo(xMap(b), yMap(ev)); else ctx.lineTo(xMap(b), yMap(ev));
      }
      ctx.stroke();
      // Dashed vertical line at beta_max
      ctx.strokeStyle = p.amber; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(xMap(bMax), gy); ctx.lineTo(xMap(bMax), gy + gh); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = p.red;
      ctx.beginPath(); ctx.arc(xMap(s.beta), yMap(clamp(etaNow, 86, 99.8)), 6, 0, Math.PI * 2); ctx.fill();
      legendBox(ctx, gx + gw - 148, gy + 12, [["η(β) tại cosφ=" + fmt(s.pf, 2), p.green], ["Đỉnh β_max=" + fmt(bMax, 2), p.amber]], p);

      return {
        readouts: [["Tổ đấu dây", s.group], ["Góc lệch pha", deg + "° (trễ)"], ["β_max tối ưu", fmt(bMax, 2) + " (Pcu=Pc)"], ["Hiệu suất η", fmt(etaNow, 2) + "%"]],
        note: "Đặt kim phút V_AB cố định 12h, kim giờ V_ab chỉ giờ tổ đấu dây! Hiệu suất MBA đạt đỉnh tại β_max = √(P_core/P_cu,fl) = " + fmt(bMax, 2) + ".",
      };
    },
  };

  // ==================== 14. CH.3A — DC 4-QUADRANT SPEED & 3 BRAKING MODES ====================
  SIMS["dc-speed-braking"] = {
    title: "🛑 Mô phỏng trực quan: Đặc tính cơ ω(M), 3 Cách chỉnh tốc & 3 Chế độ Hãm DC",
    badge: "Chương 3A · Điều khiển & Hãm động cơ DC",
    height: 280,
    state: { mode: "speed", ua: 220, rf: 0, ifPct: 100, brake: "regen" },
    controls: [
      { type: "toggle", key: "mode", options: [["speed", "Chỉnh tốc (U_A / R_f / I_F)"], ["brake", "3 Chế độ Hãm DC"]] },
      { type: "range", key: "ua", label: "Áp phần ứng U_A", min: 100, max: 240, step: 20, unit: "V", showIf: (s) => s.mode === "speed" },
      { type: "range", key: "rf", label: "Điện trở phụ R_f", min: 0, max: 6, step: 1, unit: "Ω", showIf: (s) => s.mode === "speed" },
      { type: "range", key: "ifPct", label: "Dòng kích từ I_F", min: 55, max: 120, step: 5, unit: "%", showIf: (s) => s.mode === "speed" },
      { type: "toggle", key: "brake", options: [["regen", "Tái sinh (E_A>V_T)"], ["dyn", "Động năng (R_h)"], ["plug", "Hãm ngược (Đảo V_T)"]], showIf: (s) => s.mode === "brake" },
    ],
    update() {},
    draw(ctx, w, h, p, s) {
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      const ra = 1.0, kPhi0 = 1.35;
      const kPhi = kPhi0 * (s.mode === "speed" ? s.ifPct / 100 : 1.0);
      const Rtot = ra + (s.mode === "speed" ? s.rf : (s.brake === "regen" ? 0 : 8.0));
      const uEff = s.mode === "speed" ? s.ua : (s.brake === "regen" ? 220 : (s.brake === "dyn" ? 0 : -220));
      const wAt = (M) => (uEff / kPhi) - (Rtot / (kPhi * kPhi)) * M;

      // Left: 2-quadrant (top half) mechanical curve ω(M)
      const gx = 42, gy = 36, gw = w * 0.56, gh = h - 76;
      const { xMap, yMap } = axes(ctx, gx, gy, gw, gh, "Mô-men M (N·m)  [Q.II Hãm ← 0 → Q.I Động cơ]", "Tốc độ ω (rad/s)", -40, 45, 0, 260, p);
      ctx.strokeStyle = p.axis; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(xMap(0), gy); ctx.lineTo(xMap(0), gy + gh); ctx.stroke();

      // Natural characteristic dashed
      ctx.strokeStyle = p.muted; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.6; ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const mv = -40 + (i / 40) * 85;
        const wv = (220 / kPhi0) - (ra / (kPhi0 * kPhi0)) * mv;
        if (i === 0) ctx.moveTo(xMap(mv), yMap(clamp(wv, 0, 260))); else ctx.lineTo(xMap(mv), yMap(clamp(wv, 0, 260)));
      }
      ctx.stroke(); ctx.setLineDash([]);

      // Active curve
      ctx.strokeStyle = s.mode === "brake" ? p.red : p.blue; ctx.lineWidth = 2.8; ctx.beginPath();
      for (let i = 0; i <= 50; i++) {
        const mv = -40 + (i / 50) * 85;
        const wv = wAt(mv);
        if (i === 0) ctx.moveTo(xMap(mv), yMap(clamp(wv, 0, 260))); else ctx.lineTo(xMap(mv), yMap(clamp(wv, 0, 260)));
      }
      ctx.stroke();

      const mOp = s.mode === "speed" ? 18 : (s.brake === "regen" ? -18 : (s.brake === "dyn" ? -20 : -32));
      const wOp = clamp(s.mode === "speed" ? wAt(mOp) : (s.brake === "regen" ? wAt(mOp) : 135), 5, 255);
      const eA = kPhi * wOp;
      const iA = (uEff - eA) / Rtot;
      ctx.fillStyle = mOp < 0 ? p.red : p.green;
      ctx.beginPath(); ctx.arc(xMap(mOp), yMap(wOp), 6.5, 0, Math.PI * 2); ctx.fill();
      legendBox(ctx, gx + 6, gy + 12, [["Tự nhiên (220V)", p.muted], [s.mode === "speed" ? "Sau điều chỉnh" : "Đường hãm", s.mode === "brake" ? p.red : p.blue]], p);

      // Right: Energy flow schematic
      const rx = w * 0.68, ry = 54, rw = w * 0.28;
      ctx.fillStyle = p.panel; ctx.strokeStyle = p.axis; ctx.lineWidth = 1.5;
      roundRect(ctx, rx, ry, rw, 52, 8); ctx.fill(); ctx.stroke();
      roundRect(ctx, rx, ry + 112, rw, 52, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText(s.mode === "brake" && s.brake === "dyn" ? "Điện trở hãm R_h" : "Nguồn DC (U_A)", rx + rw / 2, ry + 30);
      ctx.fillText("Phần ứng Động cơ DC", rx + rw / 2, ry + 142);
      const dirDown = iA >= 0;
      arrow(ctx, rx + rw / 2, dirDown ? ry + 56 : ry + 108, rx + rw / 2, dirDown ? ry + 108 : ry + 56, dirDown ? p.green : p.amber, 4, dirDown ? "I_A > 0" : "I_A < 0");

      const nRpm = (wOp * 60) / (2 * Math.PI);
      const qLabel = mOp >= 0 ? "Q.I (Động cơ)" : "Q.II (Hãm / MP)";
      const eLabel = s.mode === "speed" ? "Nguồn → Động cơ" : (s.brake === "regen" ? "Trả điện về nguồn!" : (s.brake === "dyn" ? "Đốt nhiệt trên R_h" : "Hãm ngược (Cần R_h)"));
      return {
        readouts: [["Góc phần tư", qLabel], ["Tốc độ n", fmt(nRpm, 0) + " rpm"], ["Dòng I_A", fmt(iA, 1) + " A"], ["Năng lượng", eLabel]],
        note: s.mode === "speed"
          ? "Chỉnh U_A dịch song song (giữ độ cứng β); thêm R_f làm đặc tính mềm dốc; giảm I_F tăng tốc lên trên định mức!"
          : (s.brake === "regen" ? "Tải kéo rotor vượt tốc độ không tải (E_A > V_T) làm dòng I_A đảo chiều trả năng lượng về nguồn." : (s.brake === "dyn" ? "Ngắt nguồn, nối kín qua R_h để biến động năng quay thành nhiệt hãm êm." : "Đảo cực nguồn V_T tạo dòng cực lớn (V_T + E_A)/(R_A + R_h) — bắt buộc cắt nguồn khi n → 0!")),
      };
    },
  };

  // ==================== 15. CH.3B — DC GENERATOR SELF-EXCITATION & R_th ====================
  SIMS["dc-gen-selfexcite"] = {
    title: "⚡ Mô phỏng trực quan: Tự kích từ Máy phát DC & Điện trở tới hạn R_th",
    badge: "Chương 3B · Ba điều kiện tự kích",
    height: 275,
    state: { rmkt: 85, n: 1500, residual: true, polarity: "ok" },
    controls: [
      { type: "range", key: "rmkt", label: "Điện trở kích từ R_mkt", min: 45, max: 180, step: 5, unit: "Ω" },
      { type: "range", key: "n", label: "Tốc độ quay n", min: 600, max: 1800, step: 150, unit: "rpm" },
      { type: "toggle", key: "residual", options: [[true, "Có từ dư Φ_dư"], [false, "Mất từ dư"]] },
      { type: "toggle", key: "polarity", options: [[ "ok", "Đấu thuận chiều"], ["rev", "Đấu ngược cực"]] },
    ],
    update(s, dt) { s.t = (s.t || 0) + dt; },
    draw(ctx, w, h, p, s) {
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      const scaleN = s.n / 1500;
      const eRes = s.residual ? 12 * scaleN : 0;
      const occ = (ifv) => eRes + 255 * scaleN * Math.tanh(ifv / 1.45);
      // Critical resistance tangent slope near origin
      const rTh = (255 * scaleN) / 1.45;
      const canBuild = s.residual && s.polarity === "ok" && s.rmkt < rTh * 0.96;

      let uEq = eRes, ifEq = 0;
      const steps = [];
      if (canBuild) {
        for (let k = 0; k < 10; k++) {
          const nextIf = uEq / s.rmkt;
          steps.push([ifEq, uEq, nextIf, uEq]);
          const nextU = occ(nextIf);
          steps.push([nextIf, uEq, nextIf, nextU]);
          ifEq = nextIf; uEq = nextU;
        }
      }

      const gx = 46, gy = 34, gw = w * 0.56, gh = h - 72;
      const { xMap, yMap } = axes(ctx, gx, gy, gw, gh, "Dòng kích từ I_f (A)", "Suất điện động E₀ / U (V)", 0, 3.6, 0, 310, p);

      // OCC curve
      ctx.strokeStyle = p.blue; ctx.lineWidth = 2.6; ctx.beginPath();
      for (let i = 0; i <= 50; i++) {
        const xv = (i / 50) * 3.6;
        if (i === 0) ctx.moveTo(xMap(xv), yMap(clamp(occ(xv), 0, 308))); else ctx.lineTo(xMap(xv), yMap(clamp(occ(xv), 0, 308)));
      }
      ctx.stroke();

      // Critical resistance R_th dashed red
      ctx.strokeStyle = p.red; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.6; ctx.beginPath();
      ctx.moveTo(xMap(0), yMap(0));
      const xEndTh = Math.min(3.6, 308 / Math.max(1, rTh));
      ctx.lineTo(xMap(xEndTh), yMap(clamp(rTh * xEndTh, 0, 308)));
      ctx.stroke(); ctx.setLineDash([]);

      // Field resistance line U = R_mkt * If
      ctx.strokeStyle = p.amber; ctx.lineWidth = 2.2; ctx.beginPath();
      ctx.moveTo(xMap(0), yMap(0));
      const xEndR = Math.min(3.6, 308 / s.rmkt);
      ctx.lineTo(xMap(xEndR), yMap(clamp(s.rmkt * xEndR, 0, 308)));
      ctx.stroke();

      // Animated staircase buildup
      if (canBuild && steps.length) {
        const showN = Math.min(steps.length, Math.max(2, Math.floor((s.t * 3.5) % (steps.length + 4))));
        ctx.strokeStyle = p.green; ctx.lineWidth = 1.6; ctx.beginPath();
        for (let i = 0; i < showN; i++) {
          const [x1, y1, x2, y2] = steps[i];
          ctx.moveTo(xMap(clamp(x1, 0, 3.6)), yMap(clamp(y1, 0, 308)));
          ctx.lineTo(xMap(clamp(x2, 0, 3.6)), yMap(clamp(y2, 0, 308)));
        }
        ctx.stroke();
        ctx.fillStyle = p.green;
        ctx.beginPath(); ctx.arc(xMap(clamp(ifEq, 0, 3.6)), yMap(clamp(uEq, 0, 308)), 6, 0, Math.PI * 2); ctx.fill();
      }
      legendBox(ctx, gx + gw - 140, gy + gh - 52, [["OCC E₀(I_f)", p.blue], ["R_th=" + Math.round(rTh) + "Ω", p.red], ["R_mkt=" + s.rmkt + "Ω", p.amber]], p);

      // Right: Voltmeter dial
      const vx = w * 0.82, vy = h * 0.50, vr = Math.min(w * 0.13, 66);
      ctx.fillStyle = p.panel; ctx.strokeStyle = canBuild ? p.green : p.red; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(vx, vy, vr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const valU = canBuild ? uEq : (s.polarity === "rev" ? 0 : eRes);
      const ang = -Math.PI * 0.8 + clamp(valU / 300, 0, 1) * Math.PI * 1.6;
      arrow(ctx, vx, vy, vx + (vr - 12) * Math.cos(ang), vy + (vr - 12) * Math.sin(ang), p.red, 2.5);
      ctx.fillStyle = p.text; ctx.font = "bold 12px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText(fmt(valU, 1) + " V", vx, vy + vr + 18);
      ctx.fillStyle = canBuild ? p.green : p.red; ctx.font = "bold 10px 'Segoe UI', sans-serif";
      ctx.fillText(canBuild ? "TỰ KÍCH THÀNH CÔNG" : "KHÔNG TỰ KÍCH ĐƯỢC", vx, vy - vr - 10);

      const reason = !s.residual ? "Thiếu từ dư Φ_dư" : (s.polarity !== "ok" ? "Ngược cực kích từ" : (s.rmkt >= rTh * 0.96 ? "R_mkt ≥ R_th" : "Ổn định"));
      return {
        readouts: [["R_th tới hạn", fmt(rTh, 0) + " Ω"], ["Áp phát U₀", fmt(valU, 1) + " V"], ["Dòng I_f", fmt(canBuild ? ifEq : 0, 2) + " A"], ["Trạng thái", reason]],
        note: canBuild
          ? "Từ dư tạo E_dư → tăng I_f → tăng E₀ theo bậc thang tới đúng giao điểm đường OCC và đường tải kích từ R_mkt!"
          : "Không thỏa đủ 3 điều kiện tự kích (" + reason + ") nên điện áp máy phát sụp về gần 0 V!",
      };
    },
  };

  // ==================== 16. CH.4A — IM POWER RATIO 1:s:(1-s) & 3 MODES ====================
  SIMS["im-power-sankey"] = {
    title: "🌊 Mô phỏng trực quan: Tỷ lệ vàng 1 : s : (1−s) & 3 Chế độ máy KĐB",
    badge: "Chương 4A · Sankey & Độ trượt s",
    height: 275,
    state: { s: 0.05 },
    controls: [
      { type: "range", key: "s", label: "Hệ số trượt s", min: -0.25, max: 1.45, step: 0.05, unit: "" },
      { type: "toggle", key: "s", options: [[-0.1, "Máy phát (s=−0.1)"], [0.05, "Động cơ (s=0.05)"], [1.0, "Kẹt rotor (s=1)"], [1.3, "Hãm ngược (s=1.3)"]] },
    ],
    update() {},
    draw(ctx, w, h, p, sObj) {
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      const sl = sObj.s === 0 ? 0.005 : sObj.s;
      const r2 = 0.25, x2 = 0.65;
      const zMag = Math.hypot(r2 / sl, x2);
      const cosTr = (r2 / Math.abs(sl)) / zMag;
      const tau = (18 * (r2 / sl)) / (zMag * zMag);
      const pAG = tau; // scaled proportional to P_AG
      const pRCL = Math.abs(sl * pAG);
      const pConv = (1 - sl) * pAG;

      // Left: Power proportion bars
      const bx = 26, by = 52, bwMax = w * 0.44;
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "left";
      ctx.fillText("Tỷ lệ công suất: P_AG : P_RCL : P_conv = 1 : " + fmt(sl, 2) + " : " + fmt(1 - sl, 2), bx, 30);
      const bar = (yy, lbl, val, maxRef, col) => {
        ctx.fillStyle = p.muted; ctx.font = "bold 10.5px 'Segoe UI', sans-serif"; ctx.textAlign = "left";
        ctx.fillText(lbl + " (" + fmt(val, 2) + " pu)", bx, yy - 5);
        ctx.fillStyle = p.grid; ctx.fillRect(bx, yy, bwMax, 20);
        const fw = clamp((Math.abs(val) / maxRef) * bwMax, 4, bwMax);
        ctx.fillStyle = col; ctx.fillRect(bx, yy, fw, 20);
      };
      const ref = Math.max(1.2, Math.abs(sl), Math.abs(1 - sl));
      bar(by + 16, "P_AG (Khe hở)", 1.0, ref, p.blue);
      bar(by + 68, "P_RCL (Tổn hao đồng rotor)", Math.abs(sl), ref, p.amber);
      bar(by + 120, pConv >= 0 ? "P_conv (Cơ ra)" : "P_conv (Cơ nạp vào MP/Hãm)", pConv, ref, pConv >= 0 ? p.green : p.red);

      // Right: Full-axis T(s) operating curve
      const gx = w * 0.56, gy = 34, gw = w * 0.40, gh = h - 72;
      const { xMap, yMap } = axes(ctx, gx, gy, gw, gh, "Độ trượt s  [s<0: MP | 0<s<1: ĐC | s>1: Hãm]", "Mô-men T(s)", -0.3, 1.5, -18, 18, p);
      ctx.strokeStyle = p.axis; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(gx, yMap(0)); ctx.lineTo(gx + gw, yMap(0)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(xMap(0), gy); ctx.lineTo(xMap(0), gy + gh); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(xMap(1), gy); ctx.lineTo(xMap(1), gy + gh); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = p.teal; ctx.lineWidth = 2.6; ctx.beginPath();
      for (let i = 0; i <= 90; i++) {
        const sv = -0.3 + (i / 90) * 1.8;
        const zm = Math.hypot(r2 / (sv === 0 ? 0.001 : sv), x2);
        const tv = clamp((18 * (r2 / (sv === 0 ? 0.001 : sv))) / (zm * zm), -17.5, 17.5);
        if (i === 0) ctx.moveTo(xMap(sv), yMap(tv)); else ctx.lineTo(xMap(sv), yMap(tv));
      }
      ctx.stroke();
      ctx.fillStyle = sl < 0 ? p.purple : (sl > 1 ? p.red : p.blue);
      ctx.beginPath(); ctx.arc(xMap(clamp(sl, -0.3, 1.5)), yMap(clamp(tau, -17.5, 17.5)), 6.5, 0, Math.PI * 2); ctx.fill();

      const mode = sl < 0 ? "Máy phát (bơm P lên lưới)" : (sl > 1 ? "Hãm ngược (Plugging)" : (Math.abs(sl - 1) < 0.02 ? "Khởi động / Kẹt" : "Động cơ"));
      const nRpm = 1500 * (1 - sl);
      return {
        readouts: [["Chế độ", mode], ["Tốc độ rotor n", fmt(nRpm, 0) + " rpm"], ["P_RCL / P_AG", fmt(Math.abs(sl) * 100, 0) + "%"], ["cosθ_r rotor", fmt(cosTr, 2)]],
        note: sl < 0
          ? "Rotor quay NHANH hơn từ trường (n > n_s, s < 0) → mô-men đảo dấu, máy biến cơ năng thành điện bơm ngược lên lưới!"
          : (sl > 1 ? "Hãm ngược (s > 1): tổn hao đồng rotor P_RCL lớn hơn cả công suất khe hở P_AG — cực nóng nếu không cắt nguồn kịp!" : "Lúc chạy định mức (s ≈ 3–5%), hầu hết P_AG biến thành cơ năng (95–97%); lúc kẹt s = 1, 100% P_AG hóa nhiệt ở rotor!"),
      };
    },
  };

  // ==================== 17. CH.4B — KLOSS CURVE (R2, U) & Q COMPENSATION ====================
  SIMS["im-thevenin-kloss"] = {
    title: "📈 Mô phỏng trực quan: Công thức Kloss (R₂, U) & Tụ bù Q_C (Y vs Δ)",
    badge: "Chương 4B · Kloss & Bù công suất",
    height: 275,
    state: { mode: "kloss", r2Mul: 1.0, uPct: 100, qCompPct: 60, conn: "D" },
    controls: [
      { type: "toggle", key: "mode", options: [["kloss", "Đặc tính Kloss (R₂, U)"], ["comp", "Tụ bù Q_C (Y vs Δ)"]] },
      { type: "range", key: "r2Mul", label: "Hệ số điện trở rotor R₂", min: 1.0, max: 4.0, step: 0.5, unit: "×", showIf: (s) => s.mode === "kloss" },
      { type: "range", key: "uPct", label: "Điện áp nguồn U", min: 70, max: 110, step: 5, unit: "%", showIf: (s) => s.mode === "kloss" },
      { type: "range", key: "qCompPct", label: "Mức bù tụ Q_C", min: 0, max: 100, step: 10, unit: "% Q", showIf: (s) => s.mode === "comp" },
      { type: "toggle", key: "conn", options: [["Y", "Tụ đấu Y (C_Y)"], ["D", "Tụ đấu Δ (C_Δ = C_Y/3)"]], showIf: (s) => s.mode === "comp" },
    ],
    update() {},
    draw(ctx, w, h, p, s) {
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      if (s.mode === "kloss") {
        const sMax0 = 0.20, tMax0 = 2.6;
        const sMax = sMax0 * s.r2Mul;
        const tMax = tMax0 * Math.pow(s.uPct / 100, 2);
        const kloss = (n, tm, sm) => {
          const sl = clamp((1500 - n) / 1500, 0.004, 1.0);
          return (2 * tm) / (sl / sm + sm / sl);
        };
        const gx = 48, gy = 34, gw = w - 76, gh = h - 72;
        const { xMap, yMap } = axes(ctx, gx, gy, gw, gh, "Tốc độ rotor n (rpm)", "Mô-men τ (p.u.)", 0, 1500, 0, 3.4, p);
        // Reference
        ctx.strokeStyle = p.muted; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.6; ctx.beginPath();
        for (let i = 0; i <= 70; i++) {
          const n = (i / 70) * 1500;
          if (i === 0) ctx.moveTo(xMap(n), yMap(kloss(n, tMax0, sMax0))); else ctx.lineTo(xMap(n), yMap(kloss(n, tMax0, sMax0)));
        }
        ctx.stroke(); ctx.setLineDash([]);
        // Active
        ctx.strokeStyle = p.blue; ctx.lineWidth = 2.8; ctx.beginPath();
        for (let i = 0; i <= 70; i++) {
          const n = (i / 70) * 1500;
          if (i === 0) ctx.moveTo(xMap(n), yMap(clamp(kloss(n, tMax, sMax), 0, 3.35))); else ctx.lineTo(xMap(n), yMap(clamp(kloss(n, tMax, sMax), 0, 3.35)));
        }
        ctx.stroke();
        const tSt = kloss(0, tMax, sMax);
        ctx.fillStyle = p.red;
        ctx.beginPath(); ctx.arc(xMap(clamp(1500 * (1 - sMax), 0, 1500)), yMap(clamp(tMax, 0, 3.35)), 6, 0, Math.PI * 2); ctx.fill();
        legendBox(ctx, gx + 8, gy + 12, [["Gốc (R₂=1×, U=100%)", p.muted], ["Hiện tại (T_max=" + fmt(tMax, 2) + ")", p.blue]], p);

        return {
          readouts: [["T_max (∝ U²)", fmt(tMax, 2) + " pu"], ["s_max (∝ R₂)", fmt(clamp(sMax, 0, 2) * 100, 0) + "%"], ["T_st (n=0)", fmt(tSt, 2) + " pu"], ["k_m = T_max/T_đm", fmt(tMax, 2)]],
          note: "Tăng R₂ GIỮ NGUYÊN đỉnh T_max nhưng kéo s_max về gần khởi động! Còn hạ áp U làm T_max sụt mạnh theo bình phương U².",
        };
      }
      // Power triangle compensation mode
      const P = 3000, Q0 = 2600, Qc = Q0 * (s.qCompPct / 100), Q1 = Q0 - Qc;
      const S0 = Math.hypot(P, Q0), S1 = Math.hypot(P, Q1);
      const pf1 = P / S1;
      const cY = (Qc / (2 * Math.PI * 50 * 400 * 400)) * 1e6;
      const cD = cY / 3;

      const ox = 40, oy = h - 46, sc = Math.min(w * 0.44, 240) / 3600;
      arrow(ctx, ox, oy, ox + P * sc, oy, p.blue, 3, "P = 3 kW");
      arrow(ctx, ox + P * sc, oy, ox + P * sc, oy - Q0 * sc, p.muted, 1.8);
      arrow(ctx, ox + P * sc, oy - Q0 * sc, ox + P * sc, oy - Q1 * sc, p.green, 3, "Q_C");
      arrow(ctx, ox, oy, ox + P * sc, oy - Q1 * sc, p.amber, 2.8, "S sau bù");
      arrow(ctx, ox + P * sc, oy, ox + P * sc, oy - Q1 * sc, p.teal, 2.2);

      // Right bar: Line current IL reduction
      const bx = w * 0.62, bw = w * 0.30, base = h - 48, maxH = h - 102;
      const i0 = S0 / (Math.sqrt(3) * 400), i1 = S1 / (Math.sqrt(3) * 400);
      const h0 = maxH * 0.88, h1 = h0 * (i1 / i0);
      ctx.fillStyle = p.muted; roundRect(ctx, bx + 12, base - h0, 44, h0, 5); ctx.fill();
      ctx.fillStyle = p.teal; roundRect(ctx, bx + bw - 56, base - h1, 44, h1, 5); ctx.fill();
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText(fmt(i0, 2) + "A", bx + 34, base - h0 - 6);
      ctx.fillText(fmt(i1, 2) + "A", bx + bw - 34, base - h1 - 6);
      ctx.fillStyle = p.muted;
      ctx.fillText("I_L cũ", bx + 34, base + 16);
      ctx.fillText("I_L mới", bx + bw - 34, base + 16);

      return {
        readouts: [["cosφ mới", fmt(pf1, 3)], ["I_L giảm", fmt(((i0 - i1) / i0) * 100, 1) + "%"], [s.conn === "D" ? "Tụ Δ (mỗi pha)" : "Tụ Y (mỗi pha)", fmt(s.conn === "D" ? cD : cY, 1) + " μF"], ["Q sau bù", Math.round(Q1) + " var"]],
        note: "Đấu tụ Δ chỉ cần C_Δ = C_Y / 3 vì mỗi tụ chịu áp dây 400 V (cao gấp √3 lần đấu Y). Bù tụ giảm I_L và tổn hao dây, không giảm P của động cơ.",
      };
    },
  };

  // ==================== 18. CH.5 — 3-LAMP SYNC & P/Q CHANNEL DECOUPLING ====================
  SIMS["sync-3lamp-parallel"] = {
    title: "💡 Mô phỏng trực quan: Hòa đồng bộ 3 đèn & Điều khiển P–Q khi hòa lưới",
    badge: "Chương 5 · Hòa đồng bộ & Lưới vô cùng lớn",
    height: 280,
    state: { lampMode: "dark", fg: 50.2, vg: 400, seqOk: true, synced: false, pGov: 50, iExc: 60 },
    controls: [
      { type: "toggle", key: "lampMode", options: [["dark", "3 đèn tối"], ["rot", "Ánh sáng quay"]], showIf: (s) => !s.synced },
      { type: "range", key: "fg", label: "Tần số máy phát f_G", min: 49.0, max: 51.0, step: 0.1, unit: "Hz", showIf: (s) => !s.synced },
      { type: "range", key: "vg", label: "Áp máy phát V_G", min: 360, max: 440, step: 10, unit: "V", showIf: (s) => !s.synced },
      { type: "toggle", key: "seqOk", options: [[true, "Thứ tự A–B–C"], [false, "Sai A–C–B"]], showIf: (s) => !s.synced },
      { type: "range", key: "pGov", label: "Van hơi (P_cơ)", min: 10, max: 100, step: 5, unit: "%", showIf: (s) => s.synced },
      { type: "range", key: "iExc", label: "Kích từ DC (I_F)", min: 20, max: 100, step: 5, unit: "%", showIf: (s) => s.synced },
      { type: "button", label: "⚡ Đóng / Mở máy cắt hòa lưới", onClick(s) {
        if (s.synced) { s.synced = false; s.lastSync = ""; return; }
        const df = Math.abs(s.fg - 50), dv = Math.abs(s.vg - 400);
        const ang = (((s.theta || 0) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const dDeg = Math.min(ang, Math.PI * 2 - ang) * 180 / Math.PI;
        if (!s.seqOk || df > 0.35 || dv > 25 || dDeg > 32) {
          s.lastSync = "FAIL";
        } else {
          s.synced = true; s.lastSync = "OK";
        }
      }},
    ],
    update(s, dt) {
      const df = s.fg - 50;
      if (!s.synced) s.theta = (s.theta || 0) + dt * df * Math.PI * 2 * 0.45;
    },
    draw(ctx, w, h, p, s) {
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      const th = s.theta || 0;
      const dDeg = (Math.min(((th % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2), Math.PI * 2 - (((th % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2))) * 180) / Math.PI;

      if (!s.synced) {
        // Compute 3 lamp voltages
        const gridPh = [0, -2 * Math.PI / 3, 2 * Math.PI / 3];
        const genPh = s.seqOk ? [0, -2 * Math.PI / 3, 2 * Math.PI / 3] : [0, 2 * Math.PI / 3, -2 * Math.PI / 3];
        const mapIdx = s.lampMode === "dark" ? [0, 1, 2] : [0, 2, 1];
        const br = [0, 1, 2].map((k) => {
          const ax = 400 * Math.cos(gridPh[k]), ay = 400 * Math.sin(gridPh[k]);
          const bx = s.vg * Math.cos(genPh[mapIdx[k]] + th), by = s.vg * Math.sin(genPh[mapIdx[k]] + th);
          return clamp(Math.hypot(ax - bx, ay - by) / 800, 0, 1);
        });
        const lPos = [[w * 0.14, h * 0.56], [w * 0.28, h * 0.28], [w * 0.42, h * 0.56]];
        lPos.forEach(([lx, ly], idx) => {
          ctx.fillStyle = `rgba(251, 191, 36, ${0.12 + br[idx] * 0.88})`;
          ctx.strokeStyle = br[idx] > 0.2 ? p.amber : p.axis;
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(lx, ly, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
          ctx.fillText("Đèn " + (idx + 1), lx, ly + 40);
        });
        ctx.fillStyle = s.lastSync === "FAIL" ? p.red : p.muted;
        ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(s.lastSync === "FAIL" ? "🛑 HÒA LỖI! Kiểm tra đủ 4 điều kiện" : (s.lampMode === "dark" ? "Chờ cả 3 đèn TỐI HẲN cùng lúc" : "Đèn 1 tắt, Đèn 2 & 3 sáng bằng nhau"), w * 0.28, h - 18);

        // Right: Synchroscope dial
        const cx = w * 0.75, cy = h * 0.50, r = Math.min(w * 0.16, h * 0.36);
        ctx.fillStyle = p.panel; ctx.strokeStyle = p.axis; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = p.green; ctx.beginPath(); ctx.arc(cx, cy - r + 6, 5, 0, Math.PI * 2); ctx.fill();
        arrow(ctx, cx, cy, cx + (r - 18) * Math.cos(th - Math.PI / 2), cy + (r - 18) * Math.sin(th - Math.PI / 2), p.red, 3);
        ctx.fillStyle = p.text; ctx.font = "bold 10.5px 'Segoe UI', sans-serif";
        ctx.fillText("Đồng bộ kế (Δθ=" + fmt(dDeg, 0) + "°)", cx, cy + r + 18);

        return {
          readouts: [["Δf = f_G − 50", fmt(s.fg - 50, 1) + " Hz"], ["ΔV = V_G − 400", fmt(s.vg - 400, 0) + " V"], ["Góc lệch Δθ", fmt(dDeg, 0) + "°"], ["Thứ tự pha", s.seqOk ? "ABC (Đúng)" : "ACB (Sai!)"]],
          note: "Chỉnh f_G ≈ 50 Hz, V_G ≈ 400 V, đúng thứ tự ABC và bấm Đóng máy cắt đúng khi kim chỉ 12h (3 đèn tối)!",
        };
      }

      // Synced: P-Q channel decoupling panel
      const P = s.pGov;
      const Q = (s.iExc - 55) * 1.4;
      const gx = 44, gy = 46, gw = w - 88, gh = h - 88;
      ctx.fillStyle = p.panel; ctx.fillRect(gx, gy, gw, gh);
      ctx.strokeStyle = p.grid; ctx.strokeRect(gx, gy, gw, gh);
      const midX = gx + gw / 2;
      ctx.fillStyle = p.blue; roundRect(ctx, gx + 40, gy + gh - 20 - P * 1.35, 90, P * 1.35, 6); ctx.fill();
      ctx.fillStyle = Q >= 0 ? p.green : p.amber;
      const qh = Math.abs(Q) * 1.35;
      roundRect(ctx, midX + 50, gy + gh / 2 - (Q >= 0 ? qh : 0), 90, Math.max(8, qh), 6); ctx.fill();
      ctx.fillStyle = p.text; ctx.font = "bold 12px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("P = " + P + "% (Van hơi)", gx + 85, gy + gh + 18);
      ctx.fillText("Q = " + (Q >= 0 ? "+" : "") + fmt(Q, 0) + "% (Kích từ I_F)", midX + 95, gy + gh + 18);

      return {
        readouts: [["Trạng thái", "✓ ĐÃ HÒA LƯỚI"], ["P (Van hơi)", P + "%"], ["Q (Kích từ I_F)", (Q >= 0 ? "+" : "") + fmt(Q, 0) + "%"], ["f_lưới", "50.0 Hz (khóa)"]],
        note: "Đã hòa lưới vô cùng lớn: chỉnh van hơi CHỈ thay đổi P và góc δ; chỉnh kích từ DC (I_F) CHỈ thay đổi Q và cosφ!",
      };
    },
  };

  // ==================== 19. CH.6 — SINGLE-PHASE START PHASOR & CENTRIFUGAL SWITCH ====================
  SIMS["single-phase-phasor"] = {
    title: "🔄 Mô phỏng trực quan: Giản đồ pha Khởi động & Công tắc ly tâm 75% n_s",
    badge: "Chương 6 · T_st ∝ I_m·I_a·sinα",
    height: 275,
    state: { kind: "cap", capUf: 60, n: 200 },
    controls: [
      { type: "toggle", key: "kind", options: [["split", "Tách pha R"], ["cap", "Tụ khởi động"], ["psc", "Tụ chạy PSC"]] },
      { type: "range", key: "capUf", label: "Điện dung tụ C", min: 10, max: 120, step: 10, unit: "μF", showIf: (s) => s.kind !== "split" },
      { type: "range", key: "n", label: "Tốc độ rotor n (cắt ly tâm 1125 rpm)", min: 0, max: 1450, step: 25, unit: "rpm" },
    ],
    update() {},
    draw(ctx, w, h, p, s) {
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      const swOpen = s.kind !== "psc" && s.n >= 1125;
      const phiMain = -62 * Math.PI / 180;
      const phiAux = s.kind === "split"
        ? -28 * Math.PI / 180
        : clamp((-45 + (s.capUf / 120) * 105), -45, 58) * Math.PI / 180;
      const alphaDeg = Math.abs((phiAux - phiMain) * 180 / Math.PI);
      const sinA = Math.sin((alphaDeg * Math.PI) / 180);
      const tStRel = swOpen ? 0 : (s.kind === "split" ? 1.6 : (s.kind === "cap" ? 3.8 : 1.1)) * sinA;

      // Left: Phasor diagram V, I_main, I_aux
      const ox = w * 0.19, oy = h * 0.56, r = Math.min(w * 0.16, 86);
      arrow(ctx, ox, oy, ox + r, oy, p.blue, 2.5, "V");
      arrow(ctx, ox, oy, ox + r * 0.85 * Math.cos(-phiMain), oy + r * 0.85 * Math.sin(-phiMain), p.copper, 2.8, "I_main");
      if (!swOpen) {
        arrow(ctx, ox, oy, ox + r * 0.72 * Math.cos(-phiAux), oy + r * 0.72 * Math.sin(-phiAux), p.teal, 2.8, "I_aux");
        ctx.strokeStyle = p.amber; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(ox, oy, r * 0.38, -phiAux, -phiMain); ctx.stroke();
        ctx.fillStyle = p.amber; ctx.font = "bold 10.5px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("α=" + fmt(alphaDeg, 0) + "°", ox + r * 0.45, oy - 6);
      }
      ctx.fillStyle = swOpen ? p.red : p.green; ctx.font = "bold 10.5px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText(swOpen ? "Công tắc ly tâm: ĐÃ MỞ (≥75% n_s)" : (s.kind === "psc" ? "PSC: Luôn nối tụ" : "Công tắc ly tâm: ĐANG ĐÓNG"), ox + 10, h - 18);

      // Right: Composite T(n) curve
      const gx = w * 0.50, gy = 34, gw = w * 0.46, gh = h - 72;
      const { xMap, yMap } = axes(ctx, gx, gy, gw, gh, "Tốc độ rotor n (rpm)", "Mô-men T(n) [p.u.]", 0, 1500, 0, 4.2, p);
      const tMain = (n) => n < 20 ? 0 : clamp(2.2 * Math.sin((n / 1500) * Math.PI * 0.92) * (1 - Math.pow(n / 1500, 6)), 0, 4);
      const tStart = (n) => tMain(n) + (s.kind === "split" ? 1.1 : (s.kind === "cap" ? 2.4 : 0.7)) * sinA * (1 - n / 1550);

      // Start winding curve
      ctx.strokeStyle = p.teal; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.8; ctx.beginPath();
      for (let i = 0; i <= 50; i++) {
        const n = (i / 50) * 1480;
        if (i === 0) ctx.moveTo(xMap(n), yMap(clamp(tStart(n), 0, 4.1))); else ctx.lineTo(xMap(n), yMap(clamp(tStart(n), 0, 4.1)));
      }
      ctx.stroke(); ctx.setLineDash([]);
      // Main run curve
      ctx.strokeStyle = p.green; ctx.lineWidth = 2.4; ctx.beginPath();
      for (let i = 0; i <= 50; i++) {
        const n = (i / 50) * 1480;
        if (i === 0) ctx.moveTo(xMap(n), yMap(clamp(tMain(n), 0, 4.1))); else ctx.lineTo(xMap(n), yMap(clamp(tMain(n), 0, 4.1)));
      }
      ctx.stroke();
      // 75% ns switch line
      ctx.strokeStyle = p.red; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(xMap(1125), gy); ctx.lineTo(xMap(1125), gy + gh); ctx.stroke(); ctx.setLineDash([]);
      const curT = swOpen ? tMain(s.n) : tStart(s.n);
      ctx.fillStyle = p.blue; ctx.beginPath(); ctx.arc(xMap(s.n), yMap(clamp(curT, 0, 4.1)), 6, 0, Math.PI * 2); ctx.fill();
      legendBox(ctx, gx + 8, gy + 12, [["Có cuộn phụ/tụ", p.teal], ["Chỉ cuộn chính", p.green]], p);

      return {
        readouts: [["Góc lệch α", fmt(alphaDeg, 0) + "°"], ["sin(α)", fmt(sinA, 2)], ["Ly tâm 75%", swOpen ? "ĐÃ NGẮT" : "ĐANG ĐÓNG"], ["T_st tương đối", fmt(tStRel, 2) + " pu"]],
        note: "Tụ khởi động kéo I_aux sớm pha gần 90° so với I_main → sin(α) ≈ 1 cho mô-men khởi động cực lớn. Lên 75% n_s, công tắc ly tâm ngắt cuộn phụ!",
      };
    },
  };

  // ==================== 20. CH.7 — STAR-DELTA INTERLOCK & ELCB 30 mA ====================
  SIMS["apparatus-stardelta-elcb"] = {
    title: "🛡 Mô phỏng trực quan: Khởi động Sao–Tam giác (Khóa chéo) & ELCB 30 mA",
    badge: "Chương 7 · Khóa chéo & Chống giật",
    height: 275,
    state: { mode: "yd", tSet: 4, interlock: true, running: false, tEl: 0, shortErr: false, iLoad: 8, iLeak: 0, elcbTrip: false },
    controls: [
      { type: "toggle", key: "mode", options: [["yd", "Mạch Y–Δ & Khóa chéo"], ["elcb", "Chống giật ELCB 30 mA"]] },
      { type: "range", key: "tSet", label: "Timer K1T (t_Y)", min: 2, max: 8, step: 1, unit: "s", showIf: (s) => s.mode === "yd" },
      { type: "toggle", key: "interlock", options: [[true, "Có khóa chéo NC"], [false, "⚠ Tắt khóa chéo"]], showIf: (s) => s.mode === "yd" },
      { type: "button", label: "▶ Nhấn START / STOP", showIf: (s) => s.mode === "yd", onClick(s) {
        if (s.running || s.shortErr) { s.running = false; s.shortErr = false; s.tEl = 0; }
        else { s.running = true; s.shortErr = false; s.tEl = 0; }
      }},
      { type: "range", key: "iLoad", label: "Dòng tải bình thường I_L", min: 2, max: 14, step: 1, unit: "A", showIf: (s) => s.mode === "elcb" },
      { type: "range", key: "iLeak", label: "Dòng rò qua người I_Δ", min: 0, max: 60, step: 5, unit: "mA", showIf: (s) => s.mode === "elcb" },
      { type: "button", label: "🔄 Reset ELCB", showIf: (s) => s.mode === "elcb", onClick(s) { s.iLeak = 0; s.elcbTrip = false; } },
    ],
    update(s, dt) {
      if (s.mode === "yd" && s.running && !s.shortErr) {
        s.tEl += dt;
        if (!s.interlock && s.tEl >= s.tSet - 0.15) {
          s.shortErr = true; s.running = false;
        }
      }
      if (s.mode === "elcb" && s.iLeak >= 30) {
        s.elcbTrip = true;
      }
    },
    draw(ctx, w, h, p, s) {
      ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
      if (s.mode === "yd") {
        const km1 = s.running || s.shortErr;
        const km3 = s.shortErr || (s.running && s.tEl < s.tSet);
        const km2 = s.shortErr || (s.running && s.tEl >= s.tSet);
        const drawCoil = (x, y, lbl, sub, on, bad) => {
          ctx.fillStyle = bad ? p.red : (on ? p.green : p.panel);
          ctx.strokeStyle = bad ? p.red : (on ? p.green : p.axis);
          ctx.lineWidth = 2; roundRect(ctx, x, y, 86, 56, 8); ctx.fill(); ctx.stroke();
          ctx.fillStyle = (on || bad) ? "#fff" : p.text; ctx.font = "bold 12px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
          ctx.fillText(lbl, x + 43, y + 24);
          ctx.font = "10px 'Segoe UI', sans-serif";
          ctx.fillText(sub, x + 43, y + 41);
        };
        drawCoil(28, 42, "KM1", "Chính", km1, false);
        drawCoil(130, 42, "KM3", "Sao (Y)", km3, s.shortErr);
        drawCoil(232, 42, "KM2", "Tam giác (Δ)", km2, s.shortErr);

        // Progress timer bar
        const pct = s.running ? clamp(s.tEl / s.tSet, 0, 1) : (s.shortErr ? 1 : 0);
        ctx.fillStyle = p.grid; ctx.fillRect(28, 128, 290, 14);
        ctx.fillStyle = s.shortErr ? p.red : (km2 ? p.green : p.blue);
        ctx.fillRect(28, 128, pct * 290, 14);
        ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "left";
        ctx.fillText(s.shortErr ? "💥 NGẮN MẠCH 3 PHA! KM3 & KM2 đóng đồng thời!" : (km3 ? "⏳ Đang chạy SAO (Y) — Giảm 1/3 I_st..." : (km2 ? "✓ Đã chuyển sang TAM GIÁC (Δ) chạy định mức" : "Sẵn sàng — nhấn START để mô phỏng")), 28, 168);

        // Right: I(t) waveform
        const gx = w * 0.56, gy = 34, gw = w * 0.40, gh = h - 72;
        const { xMap, yMap } = axes(ctx, gx, gy, gw, gh, "Thời gian t (s)", "Dòng khởi động I / I_đm", 0, 10, 0, 7, p);
        ctx.strokeStyle = p.blue; ctx.lineWidth = 2.6; ctx.beginPath();
        for (let i = 0; i <= 50; i++) {
          const tv = (i / 50) * 10;
          let iv = tv < s.tSet ? 2.2 * Math.exp(-tv * 0.25) + 0.5 : (tv < s.tSet + 0.5 ? 2.4 : 1.0);
          if (!s.interlock && tv >= s.tSet - 0.1) iv = 6.8;
          if (i === 0) ctx.moveTo(xMap(tv), yMap(clamp(iv, 0, 6.9))); else ctx.lineTo(xMap(tv), yMap(clamp(iv, 0, 6.9)));
        }
        ctx.stroke();

        return {
          readouts: [["KM1 / KM3 / KM2", (km1 ? "ON" : "–") + " / " + (km3 ? "ON" : "–") + " / " + (km2 ? "ON" : "–")], ["Timer K1T", fmt(Math.min(s.tEl, s.tSet), 1) + " / " + s.tSet + " s"], ["Khóa chéo NC", s.interlock ? "BẬT (An toàn)" : "TẮT (Nguy!)"], ["Trạng thái", s.shortErr ? "NGẮN MẠCH!" : (km2 ? "Chạy Δ" : (km3 ? "Đề Y" : "Dừng"))]],
          note: "Khóa chéo NC đảm bảo KM3 (Sao) mở hẳn trước khi KM2 (Tam giác) đóng. Tắt khóa chéo gây chập thẳng 3 pha nguồn qua thanh nối trung tính!",
        };
      }

      // ELCB 30 mA mode
      const iN = Math.max(0, s.iLoad - s.iLeak / 1000);
      const tripped = s.elcbTrip || s.iLeak >= 30;
      const cx = w * 0.26, cy = h * 0.50;
      // ZCT Toroidal Core
      ctx.strokeStyle = tripped ? p.red : p.blue; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.ellipse(cx, cy, 34, 58, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = p.copper; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(40, cy - 22); ctx.lineTo(w * 0.56, cy - 22); ctx.stroke();
      ctx.strokeStyle = p.teal; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(w * 0.56, cy + 22); ctx.lineTo(40, cy + 22); ctx.stroke();
      if (s.iLeak > 0) {
        arrow(ctx, w * 0.50, cy - 22, w * 0.50, h - 28, p.red, 3, "I_Δ=" + s.iLeak + "mA");
      }
      ctx.fillStyle = p.text; ctx.font = "bold 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Lõi ZCT", cx, cy + 4);
      ctx.fillText("Dây pha I_L=" + s.iLoad + "A", cx, cy - 68);
      ctx.fillText("Trung tính I_N=" + fmt(iN, 3) + "A", cx, cy + 78);

      // Right status comparison boxes
      const rx = w * 0.62, rw = w * 0.34;
      ctx.fillStyle = tripped ? p.red : p.green; roundRect(ctx, rx, 48, rw, 66, 10); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = "bold 13px 'Segoe UI', sans-serif";
      ctx.fillText(tripped ? "🛑 ELCB 30mA: ĐÃ CẮT!" : "✓ ELCB 30mA: ĐÓNG", rx + rw / 2, 78);
      ctx.font = "10.5px 'Segoe UI', sans-serif";
      ctx.fillText(tripped ? "Cắt <30 ms cứu người!" : "I_Δ < 30 mA", rx + rw / 2, 98);

      ctx.fillStyle = p.panel; ctx.strokeStyle = p.axis; ctx.lineWidth = 2; roundRect(ctx, rx, 134, rw, 66, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = p.text; ctx.font = "bold 13px 'Segoe UI', sans-serif";
      ctx.fillText("MCB 16A: VẪN ĐÓNG", rx + rw / 2, 164);
      ctx.font = "10.5px 'Segoe UI', sans-serif"; ctx.fillStyle = p.muted;
      ctx.fillText("Không nhận ra rò vài chục mA", rx + rw / 2, 184);

      return {
        readouts: [["I_L / I_N", s.iLoad + "A / " + fmt(iN, 3) + "A"], ["Dòng rò I_Δ", s.iLeak + " mA"], ["ELCB (30 mA)", tripped ? "ĐÃ NGẮT (<30ms)" : "ĐANG ĐÓNG"], ["MCB (16 A)", "KHÔNG NHẢY"]],
        note: "Dòng qua tim 50 mA đủ gây tử vong nhưng MCB 16 A vẫn coi là bình thường! Lõi ZCT của ELCB phát hiện I_L ≠ I_N từ ≥ 30 mA và cắt ngay trong < 30 ms.",
      };
    },
  };
})();
