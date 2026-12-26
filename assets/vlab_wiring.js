/* EE 301 — Virtual Lab v2 Interactive Modules
 * 1) Interactive Patch-Cord Wiring Bench & Nameplate/Preset
 * 2) Official EIU Lab Evaluation Quizzes (38 questions)
 * 3) Printable EIU Lab Report Sheet (A4 Print / PDF)
 */
(function () {
  "use strict";

  const STORE_KEY = "ee301_vlab_v2_state";

  function esc(s) {
    return String(s === undefined || s === null ? "" : s).replace(/[&<>"']/g, (c) => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
    ));
  }

  function pairKey(a, b) {
    return a < b ? a + "::" + b : b + "::" + a;
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch { return {}; }
  }
  function saveStore(obj) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(obj)); } catch {}
  }

  // ==================== 1. INTERACTIVE WIRING & PRESET ====================
  function renderWiringStage(container, labId, spec, benchState, cb) {
    const w = spec.wiring;
    const np = spec.nameplate;
    if (!w) { container.innerHTML = "<p>Chưa có cấu hình đấu dây cho bài này.</p>"; return; }

    benchState.wires = benchState.wires || {};
    benchState.wires[labId] = benchState.wires[labId] || [];
    benchState.wiringOk = benchState.wiringOk || {};
    benchState.presetDone = benchState.presetDone || {};
    benchState.wireMsg = benchState.wireMsg || {};
    benchState.selNode = benchState.selNode || null;

    const wires = benchState.wires[labId];
    const nodeById = {};
    w.nodes.forEach((n) => { nodeById[n.id] = n; });

    function redraw() {
      const defsSvg =
        '<defs>' +
          '<linearGradient id="lnRailGrad" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="#94a3b8"/>' +
            '<stop offset="35%" stop-color="#e2e8f0"/>' +
            '<stop offset="70%" stop-color="#94a3b8"/>' +
            '<stop offset="100%" stop-color="#475569"/>' +
          '</linearGradient>' +
          '<linearGradient id="lnHeaderGrad" x1="0" y1="0" x2="1" y2="0">' +
            '<stop offset="0%" stop-color="#0a3357"/>' +
            '<stop offset="100%" stop-color="#0f4c81"/>' +
          '</linearGradient>' +
          '<radialGradient id="lnJackRing" cx="35%" cy="35%" r="70%">' +
            '<stop offset="0%" stop-color="#f8fafc"/>' +
            '<stop offset="65%" stop-color="#94a3b8"/>' +
            '<stop offset="100%" stop-color="#334155"/>' +
          '</radialGradient>' +
          '<filter id="lnCordShadow" x="-15%" y="-15%" width="130%" height="145%">' +
            '<feDropShadow dx="0" dy="3" stdDeviation="2.2" flood-color="#0f172a" flood-opacity="0.34"/>' +
          '</filter>' +
        '</defs>';

      const railsSvg =
        '<g class="vlab-din-rails" aria-hidden="true">' +
          '<rect x="6" y="42" width="668" height="10" rx="2" fill="url(#lnRailGrad)" opacity="0.85"/>' +
          '<rect x="6" y="256" width="668" height="10" rx="2" fill="url(#lnRailGrad)" opacity="0.85"/>' +
        '</g>';

      const cordsSvg = wires.map((wr, idx) => {
        const na = nodeById[wr[0]], nb = nodeById[wr[1]];
        if (!na || !nb) return "";
        const mx = (na.x + nb.x) / 2;
        const sag = 24 + Math.min(48, Math.abs(nb.x - na.x) * 0.14);
        const my = (na.y + nb.y) / 2 + (na.y === nb.y ? sag : 12);
        const dPath = 'M ' + na.x + ' ' + na.y + ' Q ' + mx + ' ' + my + ' ' + nb.x + ' ' + nb.y;
        const col = esc(wr[2] || "#0f4c81");
        return (
          '<g class="vlab-cord-grp" data-cord-idx="' + idx + '" style="cursor:pointer;">' +
            '<path class="vlab-cord-shadow" d="' + dPath + '" stroke="rgba(15,23,42,0.28)" fill="none" stroke-width="6.5" stroke-linecap="round"/>' +
            '<path class="vlab-cord" data-cord-idx="' + idx + '" d="' + dPath + '" stroke="' + col + '" fill="none" stroke-width="4.2" stroke-linecap="round" filter="url(#lnCordShadow)"><title>Bấm để gỡ dây ' + esc(na.label) + '–' + esc(nb.label) + '</title></path>' +
            '<path d="' + dPath + '" stroke="rgba(255,255,255,0.32)" fill="none" stroke-width="1.2" stroke-linecap="round" pointer-events="none"/>' +
            '<circle cx="' + na.x + '" cy="' + na.y + '" r="5" fill="' + col + '" stroke="#0f172a" stroke-width="1" pointer-events="none"/>' +
            '<circle cx="' + nb.x + '" cy="' + nb.y + '" r="5" fill="' + col + '" stroke="#0f172a" stroke-width="1" pointer-events="none"/>' +
          '</g>'
        );
      }).join("");

      const pwrLedColor = benchState.powerOn ? (benchState.tripped ? "#ef4444" : "#22c55e") : "#64748b";
      const boxesSvg = w.boxes.map((b) => {
        const code = b.code || "";
        const inspectAttr = code ? ' data-inspect="eq:' + esc(code) + '"' : "";
        const codeW = Math.max(66, code.length * 6.5 + 14);
        const screws = [
          [b.x + 10, b.y + 10],
          [b.x + b.w - 10, b.y + 10],
          [b.x + 10, b.y + b.h - 10],
          [b.x + b.w - 10, b.y + b.h - 10],
        ].map(([sx, sy]) => (
          '<g pointer-events="none">' +
            '<circle cx="' + sx + '" cy="' + sy + '" r="3.4" fill="#cbd5e1" stroke="#475569" stroke-width="0.7"/>' +
            '<line x1="' + (sx - 2) + '" y1="' + (sy - 1.2) + '" x2="' + (sx + 2) + '" y2="' + (sy + 1.2) + '" stroke="#475569" stroke-width="0.8"/>' +
          '</g>'
        )).join("");
        return (
          '<g class="vlab-box"' + inspectAttr + '>' +
            '<rect class="vlab-box-body" x="' + b.x + '" y="' + b.y + '" width="' + b.w + '" height="' + b.h + '" rx="9" />' +
            '<rect x="' + b.x + '" y="' + b.y + '" width="' + b.w + '" height="48" rx="9" fill="url(#lnHeaderGrad)" />' +
            '<rect x="' + b.x + '" y="' + (b.y + 30) + '" width="' + b.w + '" height="18" fill="url(#lnHeaderGrad)" />' +
            '<line x1="' + (b.x + 1) + '" y1="' + (b.y + 48) + '" x2="' + (b.x + b.w - 1) + '" y2="' + (b.y + 48) + '" stroke="#0ea5e9" stroke-width="1.2" opacity="0.65"/>' +
            screws +
            '<circle cx="' + (b.x + b.w - 18) + '" cy="' + (b.y + 22) + '" r="3.6" fill="' + pwrLedColor + '" stroke="#0f172a" stroke-width="0.7" />' +
            '<text x="' + (b.x + b.w / 2) + '" y="' + (b.y + 22) + '" text-anchor="middle" class="vlab-box-title">' + esc(b.title) + '</text>' +
            '<text x="' + (b.x + b.w / 2) + '" y="' + (b.y + 37) + '" text-anchor="middle" class="vlab-box-sub">' + esc(b.sub) + '</text>' +
            (code
              ? '<rect x="' + (b.x + b.w / 2 - codeW / 2) + '" y="' + (b.y + b.h - 24) + '" width="' + codeW + '" height="17" rx="4" class="vlab-svg-code-bg"/>' +
                '<text x="' + (b.x + b.w / 2) + '" y="' + (b.y + b.h - 12) + '" text-anchor="middle" class="vlab-svg-code-txt">' + esc(code) + '</text>'
              : "") +
          '</g>'
        );
      }).join("");

      const nodesSvg = w.nodes.map((n) => {
        const isSel = benchState.selNode === n.id;
        const lblW = Math.max(28, n.label.length * 6.8 + 10);
        return (
          '<g class="vlab-node' + (isSel ? " selected" : "") + '" data-node-id="' + esc(n.id) + '" data-inspect="pin:' + esc(n.label) + '" style="cursor:pointer;">' +
            '<circle class="vlab-hit" cx="' + n.x + '" cy="' + n.y + '" r="22" fill="transparent" />' +
            '<circle cx="' + n.x + '" cy="' + n.y + '" r="' + (isSel ? 15 : 12.5) + '" fill="url(#lnJackRing)" stroke="' + (isSel ? "#fbbf24" : "#334155") + '" stroke-width="' + (isSel ? 2.6 : 1.1) + '" />' +
            '<circle cx="' + n.x + '" cy="' + n.y + '" r="9" fill="' + esc(n.color) + '" stroke="#ffffff" stroke-width="1.6" />' +
            '<circle cx="' + n.x + '" cy="' + n.y + '" r="3.8" fill="#0f172a" />' +
            '<rect x="' + (n.x - lblW / 2) + '" y="' + (n.y - 31) + '" width="' + lblW + '" height="15" rx="4" class="vlab-node-lbl-bg" />' +
            '<text x="' + n.x + '" y="' + (n.y - 20) + '" text-anchor="middle" class="vlab-node-lbl">' + esc(n.label) + '</text>' +
          '</g>'
        );
      }).join("");

      const msg = benchState.wireMsg[labId] || { cls: "ok", text: "Bấm chọn 1 chốt cắm rồi bấm chốt đích để nối dây. Bấm trực tiếp vào sợi dây để gỡ." };
      const reqList = w.required.map((r) => {
        const key = pairKey(r[0], r[1]);
        const done = wires.some((x) => pairKey(x[0], x[1]) === key);
        return '<li class="' + (done ? "done" : "") + '">' + (done ? "✅ " : "○ ") + esc(r[3]) + '</li>';
      }).join("");

      const npRows = np ? np.rows.map((row) => '<tr><td><strong>' + esc(row[0]) + '</strong></td><td>' + esc(row[1]) + '</td></tr>').join("") : "";
      const presetOk = !!benchState.presetDone[labId];

      container.innerHTML =
        '<div class="vlab-panel" style="margin-bottom:14px;">' +
          '<div class="vlab-log-head">' +
            '<div><h3 class="vlab-panel-title" style="margin:0;">🔌 ' + esc(w.title) + '</h3>' +
            '<div style="font-size:0.82rem;color:var(--text-muted);margin-top:2px;">' + esc(w.instruction) + '</div></div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-primary" id="vwCheck">🧑‍🏫 GV kiểm tra mạch</button>' +
              '<button type="button" class="btn" id="vwAuto">✨ Tự đấu đúng mẫu</button>' +
              '<button type="button" class="btn" id="vwUndo">↩ Gỡ dây cuối</button>' +
              '<button type="button" class="btn" id="vwClear">🗑 Xóa hết</button>' +
            '</div>' +
          '</div>' +
          '<div class="vlab-status ' + esc(msg.cls) + '" style="margin-bottom:8px;">' + esc(msg.text) + '</div>' +
          '<div class="vlab-inspect-hint no-print">🖱 Chuột trái: nối/gỡ dây · Di chuột: xem mã SP · Chuột phải vào thiết bị/chốt: giải thích chi tiết (Mobile: nhấn giữ)</div>' +
          '<div class="vlab-wiring-wrap">' +
            '<svg class="vlab-wiring-svg" viewBox="0 0 680 300" xmlns="http://www.w3.org/2000/svg">' +
              defsSvg + railsSvg + boxesSvg + cordsSvg + nodesSvg +
            '</svg>' +
          '</div>' +
          '<ul class="vlab-wire-checklist">' + reqList + '</ul>' +
        '</div>' +
        '<div class="vlab-doc-grid">' +
          '<div class="vlab-panel">' +
            '<h3 class="vlab-panel-title">⚙️ ' + esc(np ? np.title : "Thông số nhãn máy (Nameplate)") + '</h3>' +
            '<div class="table-wrap"><table class="vlab-nameplate-table"><tbody>' + npRows + '</tbody></table></div>' +
            '<div style="font-size:0.8rem;color:var(--text-muted);margin:8px 0;">' + esc(np ? np.presetNote : "") + '</div>' +
            '<button type="button" class="btn ' + (presetOk ? "btn-done-active" : "btn-primary") + '" id="vwPresetBtn">' +
              (presetOk ? "✅ Đã nhập Preset ActiveServo (Step = 10)" : "Confirm Preset ActiveServo (Step = 10)") +
            '</button>' +
          '</div>' +
          '<div class="vlab-panel">' +
            '<h3 class="vlab-panel-title">📐 Đối chiếu Sơ đồ CAD gốc &amp; An toàn</h3>' +
            '<div id="vwCadSlot"></div>' +
          '</div>' +
        '</div>';

      // Mount CAD preview for current sub-exp
      const cadSlot = container.querySelector("#vwCadSlot");
      if (cadSlot && cb && cb.getCadHtml) cadSlot.innerHTML = cb.getCadHtml();

      // Node clicks
      container.querySelectorAll(".vlab-node").forEach((el) => {
        el.onclick = () => {
          const nid = el.dataset.nodeId;
          if (!benchState.selNode) {
            benchState.selNode = nid;
            redraw();
            return;
          }
          if (benchState.selNode === nid) {
            benchState.selNode = null;
            redraw();
            return;
          }
          const a = benchState.selNode, b = nid;
          const k = pairKey(a, b);
          if (!wires.some((x) => pairKey(x[0], x[1]) === k)) {
            const col = (nodeById[a] && nodeById[a].color) || "#0f4c81";
            wires.push([a, b, col]);
            benchState.wiringOk[labId] = false;
            benchState.wireMsg[labId] = { cls: "ok", text: "Đã nối dây " + nodeById[a].label + " — " + nodeById[b].label + ". Nhấn 🧑‍🏫 GV kiểm tra mạch khi xong." };
          }
          benchState.selNode = null;
          redraw();
        };
      });

      // Cord click to delete
      container.querySelectorAll(".vlab-cord").forEach((el) => {
        el.onclick = () => {
          const idx = Number(el.dataset.cordIdx);
          if (Number.isFinite(idx)) {
            wires.splice(idx, 1);
            benchState.wiringOk[labId] = false;
            redraw();
          }
        };
      });

      container.querySelector("#vwUndo").onclick = () => { wires.pop(); benchState.wiringOk[labId] = false; redraw(); };
      container.querySelector("#vwClear").onclick = () => { wires.length = 0; benchState.selNode = null; benchState.wiringOk[labId] = false; benchState.wireMsg[labId] = { cls: "warn", text: "Đã tháo toàn bộ dây nối." }; redraw(); };
      container.querySelector("#vwAuto").onclick = () => {
        wires.length = 0;
        w.required.forEach((r) => wires.push([r[0], r[1], r[2]]));
        benchState.selNode = null;
        benchState.wiringOk[labId] = true;
        benchState.wireMsg[labId] = { cls: "ok", text: "✅ Đã tự động đấu đúng mẫu " + w.required.length + "/" + w.required.length + " dây! Sẵn sàng sang Bước 2 (Vận hành)." };
        if (cb && cb.onChange) cb.onChange();
        redraw();
      };
      container.querySelector("#vwCheck").onclick = () => {
        // Hazard check first
        for (const h of (w.hazards || [])) {
          const hk = pairKey(h.pair[0], h.pair[1]);
          if (wires.some((x) => pairKey(x[0], x[1]) === hk)) {
            benchState.wiringOk[labId] = false;
            benchState.wireMsg[labId] = { cls: "danger", text: "🛑 " + h.msg };
            if (cb && cb.onHazard) cb.onHazard(h.msg, h.penalty || 2);
            redraw();
            return;
          }
        }
        const missing = w.required.filter((r) => !wires.some((x) => pairKey(x[0], x[1]) === pairKey(r[0], r[1])));
        if (!missing.length) {
          benchState.wiringOk[labId] = true;
          benchState.wireMsg[labId] = { cls: "ok", text: "🎉 GV duyệt mạch ĐẠT (" + w.required.length + "/" + w.required.length + " dây đúng, không có lỗi ngắn mạch)! Chuyển sang Bước 2 để đóng nguồn." };
        } else {
          benchState.wiringOk[labId] = false;
          benchState.wireMsg[labId] = { cls: "warn", text: "Chưa đủ mạch: còn thiếu " + missing.length + " dây (" + missing.map((m) => m[3]).slice(0, 2).join("; ") + (missing.length > 2 ? "..." : "") + ")." };
        }
        if (cb && cb.onChange) cb.onChange();
        redraw();
      };
      container.querySelector("#vwPresetBtn").onclick = () => {
        benchState.presetDone[labId] = !benchState.presetDone[labId];
        if (cb && cb.onChange) cb.onChange();
        redraw();
      };
    }

    redraw();
  }

  // ==================== 2. OFFICIAL EVALUATION QUIZ ====================
  function renderQuizStage(container, labId, spec, quizState, onUpdate) {
    const qs = spec.quiz || [];
    if (!qs.length) { container.innerHTML = "<p>Chưa có câu hỏi đánh giá.</p>"; return; }

    const store = loadStore();
    store.quiz = store.quiz || {};
    const saved = store.quiz[labId] || { picks: {}, graded: false };
    quizState[labId] = saved;

    function sameSet(a, b) {
      if (a.length !== b.length) return false;
      const sa = a.slice().sort((x, y) => x - y);
      const sb = b.slice().sort((x, y) => x - y);
      return sa.every((v, i) => v === sb[i]);
    }

    function draw() {
      let correctCount = 0;
      const cardsHtml = qs.map((q, qi) => {
        const picked = Array.isArray(saved.picks[qi]) ? saved.picks[qi] : [];
        const isRight = saved.graded && sameSet(picked, q.ans);
        if (isRight) correctCount++;

        const optsHtml = q.opts.map((opt, oi) => {
          const chk = picked.includes(oi);
          let cls = "vlab-q-opt";
          if (saved.graded) {
            if (q.ans.includes(oi)) cls += " ok";
            else if (chk) cls += " bad";
          }
          return (
            '<label class="' + cls + '">' +
              '<input type="' + (q.multi ? "checkbox" : "radio") + '" name="vq_' + labId + '_' + qi + '" data-qi="' + qi + '" data-oi="' + oi + '" ' + (chk ? "checked" : "") + ' ' + (saved.graded ? "disabled" : "") + ' />' +
              '<span>' + esc(opt) + '</span>' +
            '</label>'
          );
        }).join("");

        const badge = q.multi ? '<span class="lvl-pill lvl-mid">Chọn nhiều</span>' : '<span class="lvl-pill lvl-basic">1 đáp án</span>';
        const whyHtml = saved.graded
          ? '<div class="quiz-why">' + (isRight ? "✓ Chính xác! " : "✗ Chưa đúng. ") + esc(q.why) + '</div>'
          : "";

        return (
          '<div class="quiz-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<span class="quiz-tag">Câu ' + (qi + 1) + ' / ' + qs.length + '</span>' + badge +
            '</div>' +
            '<h2>' + esc(q.q) + '</h2>' +
            optsHtml + whyHtml +
          '</div>'
        );
      }).join("");

      const ptsLine = saved.graded
        ? '<div class="vlab-status ' + (correctCount / qs.length >= 0.7 ? "ok" : "warn") + '">🎯 Kết quả: <strong>' + correctCount + '/' + qs.length + ' câu đúng</strong>' + (labId === "lab6" ? " (tương đương " + (correctCount * 2) + "/20đ phần đánh giá Lab 6!)" : "") + '</div>'
        : "";

      container.innerHTML =
        '<div class="vlab-panel">' +
          '<div class="vlab-log-head">' +
            '<div><h3 class="vlab-panel-title" style="margin:0;">✅ Câu hỏi đánh giá cuối bài (' + esc(spec.reportFile) + ')</h3>' +
            '<div style="font-size:0.82rem;color:var(--text-muted);">Gồm nguyên văn các câu hỏi ôn tập trong báo cáo thực hành EIU (tự động lưu trong trình duyệt).</div></div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-primary" id="vqGrade" ' + (saved.graded ? "disabled" : "") + '>✅ Chấm điểm</button>' +
              '<button type="button" class="btn" id="vqReset">🔁 Làm lại</button>' +
            '</div>' +
          '</div>' +
          ptsLine + cardsHtml +
        '</div>';

      container.querySelectorAll("[data-qi]").forEach((inp) => {
        inp.onchange = () => {
          const qi = Number(inp.dataset.qi), oi = Number(inp.dataset.oi);
          if (qs[qi].multi) {
            const set = new Set(Array.isArray(saved.picks[qi]) ? saved.picks[qi] : []);
            if (inp.checked) set.add(oi); else set.delete(oi);
            saved.picks[qi] = Array.from(set);
          } else {
            saved.picks[qi] = [oi];
          }
          store.quiz[labId] = saved;
          saveStore(store);
        };
      });
      container.querySelector("#vqGrade").onclick = () => {
        saved.graded = true;
        store.quiz[labId] = saved;
        saveStore(store);
        if (onUpdate) onUpdate();
        draw();
      };
      container.querySelector("#vqReset").onclick = () => {
        saved.picks = {};
        saved.graded = false;
        store.quiz[labId] = saved;
        saveStore(store);
        if (onUpdate) onUpdate();
        draw();
      };
    }

    draw();
  }

  // ==================== 3. PRINTABLE EIU LAB REPORT SHEET ====================
  function renderReportStage(container, labId, spec, benchState, logs, quizState, cb) {
    const store = loadStore();
    store.reports = store.reports || {};
    const rep = store.reports[labId] || {
      group: "",
      students: "",
      date: new Date().toISOString().slice(0, 10),
      comment: "",
    };

    const npRows = spec.nameplate
      ? spec.nameplate.rows.map((r) => "<tr><td><strong>" + esc(r[0]) + "</strong></td><td>" + esc(r[1]) + "</td></tr>").join("")
      : "";

    const rows = logs || [];
    let tableHtml = '<p style="font-size:0.86rem;color:var(--text-muted);font-style:italic;">Chưa ghi dữ liệu đo nào. Hãy quay lại <strong>Bước 2 (Vận hành &amp; ActiveServo)</strong> nhấn <strong>⚡ Đo theo bảng báo cáo EIU</strong>.</p>';
    if (rows.length) {
      const keys = Object.keys(rows[0]);
      tableHtml = '<div class="table-wrap"><table class="vlab-log-table"><thead><tr><th>#</th>' +
        keys.map((k) => "<th>" + esc(k) + "</th>").join("") + '</tr></thead><tbody>' +
        rows.map((r, i) => "<tr><td>" + (i + 1) + "</td>" + keys.map((k) => "<td>" + esc(r[k]) + "</td>").join("") + "</tr>").join("") +
        "</tbody></table></div>";
    }

    const qInfo = quizState && quizState[labId];
    let qScoreTxt = "Chưa làm";
    if (qInfo && qInfo.graded && spec.quiz) {
      const ok = spec.quiz.filter((q, qi) => {
        const p = Array.isArray(qInfo.picks[qi]) ? qInfo.picks[qi].slice().sort((a, b) => a - b) : [];
        const a = q.ans.slice().sort((x, y) => x - y);
        return p.length === a.length && p.every((v, idx) => v === a[idx]);
      }).length;
      qScoreTxt = ok + "/" + spec.quiz.length + " câu đúng";
    }

    const wireTxt = benchState.wiringOk && benchState.wiringOk[labId] ? "Đạt ✓" : "Chưa duyệt";

    container.innerHTML =
      '<div class="vlab-report-actions no-print">' +
        '<button type="button" class="btn btn-primary" id="vrPrint">🖨 In / Lưu PDF Phiếu Báo Cáo</button>' +
        '<button type="button" class="btn" id="vrCsv">📥 Xuất bảng số liệu (.csv)</button>' +
        '<button type="button" class="btn" id="vrAutoHint">💡 Điền gợi ý nhận xét mẫu</button>' +
      '</div>' +
      '<section class="vlab-report-sheet" id="vlabPrintSheet">' +
        '<div class="vlab-rep-header">' +
          '<div class="vlab-rep-logos">' +
            '<img src="../assets/images/eiu_logo.png" alt="EIU" style="height:52px;width:auto;" />' +
            '<img src="../assets/images/roy_logo.png" alt="RoyEngineering" style="height:36px;width:auto;" />' +
          '</div>' +
          '<div style="text-align:right;">' +
            '<div style="font-size:0.78rem;font-weight:700;color:#0f4c81;">EASTERN INTERNATIONAL UNIVERSITY (EIU)</div>' +
            '<div style="font-size:0.86rem;font-weight:700;">PHIẾU BÁO CÁO THÍ NGHIỆM EE 301</div>' +
            '<div style="font-size:0.78rem;color:#475569;">' + esc(spec.reportFile) + ' · ' + esc(spec.totalPoints) + '</div>' +
          '</div>' +
        '</div>' +
        '<h2 class="vlab-rep-title">' + esc(spec.title) + '</h2>' +
        '<div class="vlab-rep-meta-grid">' +
          '<label>Nhóm báo cáo:<input type="text" id="vrGroup" placeholder="VD: Nhóm 03" value="' + esc(rep.group) + '" /></label>' +
          '<label>Ngày báo cáo:<input type="date" id="vrDate" value="' + esc(rep.date) + '" /></label>' +
          '<label style="grid-column:1/-1;">Họ tên thành viên:<input type="text" id="vrStudents" placeholder="1. Nguyễn Văn A · 2. Trần Thị B ..." value="' + esc(rep.students) + '" /></label>' +
        '</div>' +
        '<div class="vlab-rep-status-row">' +
          '<span><strong>Đấu dây:</strong> ' + wireTxt + '</span>' +
          '<span><strong>An toàn Rubric:</strong> ' + benchState.rubricSafety + '/10đ</span>' +
          '<span><strong>Câu hỏi đánh giá:</strong> ' + qScoreTxt + '</span>' +
        '</div>' +
        '<h3>I. Thông số nhãn máy &amp; Thiết bị</h3>' +
        '<div style="font-size:0.82rem;margin-bottom:6px;color:#475569;">' + esc(spec.devices) + '</div>' +
        '<div class="table-wrap"><table class="vlab-nameplate-table"><tbody>' + npRows + '</tbody></table></div>' +
        '<h3>II. Bảng số liệu đo được (' + rows.length + ' điểm đo)</h3>' +
        tableHtml +
        '<h3>III. Nhận xét &amp; Đánh giá kết quả</h3>' +
        '<textarea id="vrComment" rows="5" class="vlab-rep-textarea" placeholder="Nhập nhận xét, giải thích hình dạng đồ thị và trả lời câu hỏi trong báo cáo...">' + esc(rep.comment) + '</textarea>' +
        '<div class="vlab-rep-footer">EIU — Tài liệu hỗ trợ học qua môn EE 301, tổng hợp từ tài liệu biên soạn của thầy Cao Thanh Việt · Thực hiện bởi RoyEngineering</div>' +
      '</section>';

    function persist() {
      store.reports[labId] = rep;
      saveStore(store);
    }
    container.querySelector("#vrGroup").oninput = (e) => { rep.group = e.target.value; persist(); };
    container.querySelector("#vrDate").onchange = (e) => { rep.date = e.target.value; persist(); };
    container.querySelector("#vrStudents").oninput = (e) => { rep.students = e.target.value; persist(); };
    container.querySelector("#vrComment").oninput = (e) => { rep.comment = e.target.value; persist(); };
    container.querySelector("#vrAutoHint").onclick = () => {
      const hint = cb && cb.getHint ? cb.getHint() : "";
      if (!hint) return;
      rep.comment = rep.comment ? rep.comment + "\n\n" + hint : hint;
      container.querySelector("#vrComment").value = rep.comment;
      persist();
    };
    container.querySelector("#vrCsv").onclick = () => { if (cb && cb.onExportCsv) cb.onExportCsv(); };
    container.querySelector("#vrPrint").onclick = () => window.print();
  }

  window.EE301_VLAB_MODULES = {
    renderWiringStage,
    renderQuizStage,
    renderReportStage,
  };
})();
