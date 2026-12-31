// EE 301 — Máy điện và Khí cụ điện — Reader Interactions & Study Utilities
(function () {
  const THEME_KEY = "ee301_ebook_theme";
  const FONT_KEY = "ee301_ebook_font";
  const KW_KEY = "ee301_ebook_kw";
  const SIDEBAR_KEY = "ee301_ebook_sidebar";
  const LAST_READ_KEY = "ee301_ebook_last_read";
  const DONE_UNITS_KEY = "ee301_ebook_done_units";
  const BOOKMARKS_KEY = "ee301_ebook_bookmarks";
  const HIGHLIGHTS_KEY = "ee301_ebook_highlights";
  const SPLIT_OPEN_KEY = "ee301_ebook_split_open";
  const SPLIT_W_KEY = "ee301_ebook_split_w";
  const SPLIT_TAB_KEY = "ee301_ebook_split_tab";
  const NOTES_KEY = "ee301_ebook_notes";
  const IS_EMBED = new URLSearchParams(window.location.search).get("embed") === "1";

  const UTIL_IDS = ["__home__", "theory_room", "lab_room", "search", "glossary", "roadmap", "quiz", "vlab"];
  const themes = ["light", "sepia", "dark"];

  function isSplitActive() {
    return document.body.classList.contains("split-open") && window.innerWidth >= 1180;
  }
  function getMainScrollEl() {
    return isSplitActive() ? document.querySelector(".layout-main") : null;
  }
  function getMainScrollY() {
    const el = getMainScrollEl();
    return el ? el.scrollTop : window.scrollY;
  }
  function scrollMainTo(y, behavior) {
    const el = getMainScrollEl();
    if (el) el.scrollTo({ top: y, behavior: behavior || "smooth" });
    else window.scrollTo({ top: y, behavior: behavior || "smooth" });
  }
  function syncChildIframes(kind, val) {
    document.querySelectorAll("#spIframe, #spAllFormulasIframe").forEach((fr) => {
      try {
        const doc = fr.contentDocument;
        if (!doc || !doc.body) return;
        if (kind === "theme") {
          doc.body.classList.remove("theme-sepia", "theme-dark");
          if (val === "sepia") doc.body.classList.add("theme-sepia");
          if (val === "dark") doc.body.classList.add("theme-dark");
        } else if (kind === "font") {
          doc.documentElement.style.setProperty("--font-size", val + "px");
        }
      } catch {}
    });
  }

  // Vietnamese diacritic folding for accent-insensitive search
  function normalizeVi(s) {
    return (s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "d");
  }
  window.EE301_normalizeVi = normalizeVi;

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const val = JSON.parse(raw);
      return val == null ? fallback : val;
    } catch {
      return fallback;
    }
  }
  function saveJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  function rootPrefix() {
    return document.body.dataset.rootPrefix === "./" ? "" : "../";
  }

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  function applyTheme(t) {
    document.body.classList.remove("theme-sepia", "theme-dark");
    if (t === "sepia") document.body.classList.add("theme-sepia");
    if (t === "dark") document.body.classList.add("theme-dark");
    const label = t === "light" ? "☀ Sáng" : t === "sepia" ? "📜 Sepia" : "🌙 Tối";
    const btn = document.getElementById("btnTheme");
    if (btn) btn.textContent = label;
    const mBtn = document.querySelector('[data-mobile-act="theme"]');
    if (mBtn) mBtn.textContent = label;
    try { localStorage.setItem(THEME_KEY, t); } catch {}
    if (!IS_EMBED) syncChildIframes("theme", t);
  }

  function applyFont(px) {
    const clamped = Math.max(13, Math.min(24, px));
    document.documentElement.style.setProperty("--font-size", clamped + "px");
    try { localStorage.setItem(FONT_KEY, String(clamped)); } catch {}
    if (!IS_EMBED) syncChildIframes("font", clamped);
  }

  function applyKw(on) {
    document.body.classList.toggle("highlight-kw", !!on);
    const btn = document.getElementById("btnKw");
    if (btn) btn.classList.toggle("active", !!on);
    const mBtn = document.querySelector('[data-mobile-act="kw"]');
    if (mBtn) mBtn.classList.toggle("active", !!on);
    try { localStorage.setItem(KW_KEY, on ? "1" : "0"); } catch {}
  }

  function annotateKeywords() {
    const uid = document.body.dataset.unitId || "";
    const container = document.querySelector(".reader-content");
    if (!container || UTIL_IDS.includes(uid)) return;
    const kwRegex = /\(([A-Za-z][A-Za-z0-9\s\-/,.&]{1,68})\)/g;
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        if (p.closest(".katex, pre, code, figcaption, table, .quiz-wrap, .eq-box")) {
          return NodeFilter.FILTER_REJECT;
        }
        if (!node.nodeValue || !node.nodeValue.includes("(")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const text = node.nodeValue;
      if (text.includes("\\(") || text.includes("\\[")) continue;
      if (!kwRegex.test(text)) continue;
      kwRegex.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let last = 0;
      let m;
      while ((m = kwRegex.exec(text)) !== null) {
        if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        const span = document.createElement("span");
        span.className = "en-kw";
        span.textContent = m[0];
        frag.appendChild(span);
        last = kwRegex.lastIndex;
      }
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      node.parentNode.replaceChild(frag, node);
    }
  }

  function getNearestAnchor() {
    let nearestHeading = { id: "", text: "" };
    document.querySelectorAll(".reader-content h2[id], .reader-content h3[id]").forEach((h) => {
      const top = h.getBoundingClientRect().top;
      if (top <= 145) {
        nearestHeading = { id: h.id, text: h.textContent.trim().slice(0, 70) };
      }
    });
    return { heading: nearestHeading };
  }

  function initReadingTracker() {
    const uid = document.body.dataset.unitId || "";
    const file = document.body.dataset.unitFile || "";
    const title = document.body.dataset.unitTitle || "";
    const isContentUnit = uid && !UTIL_IDS.includes(uid);

    const resumeBanner = document.getElementById("resumeBanner");
    if (resumeBanner) {
      const last = loadJson(LAST_READ_KEY, null);
      if (last && last.file && last.title) {
        const secLabel = last.section ? ` · ${last.section}` : "";
        resumeBanner.innerHTML =
          `<div><strong>📖 Tiếp tục đọc:</strong> ${escapeHtml(last.title)}${escapeHtml(secLabel)}</div>` +
          `<a class="btn btn-primary" href="chapters/${encodeURIComponent(last.file)}?resume=1">Mở lại đúng vị trí →</a>`;
        resumeBanner.classList.add("visible");
      }
    }

    if (!isContentUnit) return;

    const params = new URLSearchParams(window.location.search);
    if (params.get("scroll")) {
      const y = parseInt(params.get("scroll"), 10);
      if (!isNaN(y) && y > 0) setTimeout(() => scrollMainTo(y, "smooth"), 260);
    } else if (params.get("resume") === "1") {
      const last = loadJson(LAST_READ_KEY, null);
      if (last && last.uid === uid && last.scrollY > 0) {
        setTimeout(() => scrollMainTo(last.scrollY, "smooth"), 280);
      }
    }

    let timer = null;
    function savePos() {
      const info = getNearestAnchor();
      saveJson(LAST_READ_KEY, {
        uid,
        file,
        title,
        scrollY: Math.round(getMainScrollY()),
        section: info.heading.text,
        anchor: info.heading.id,
        ts: Date.now(),
      });
    }
    const onScroll = () => {
      if (timer) return;
      timer = setTimeout(() => { timer = null; savePos(); }, 700);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    document.querySelector(".layout-main")?.addEventListener("scroll", onScroll, { passive: true });
    savePos();
  }

  function initDoneUnits() {
    const uid = document.body.dataset.unitId || "";
    const homeCards = document.querySelectorAll(".unit-card[data-unit-id], .lab-hub-card[data-unit-id]");
    const sidebarUnits = document.querySelectorAll(".toc-unit[data-unit-id]");
    const totalStudyable = homeCards.length || sidebarUnits.length || 23;
    const validIds = new Set(
      Array.from(homeCards.length ? homeCards : sidebarUnits).map((el) => el.dataset.unitId)
    );

    function renderDoneUI() {
      const doneList = loadJson(DONE_UNITS_KEY, []);
      const doneSet = new Set(Array.isArray(doneList) ? doneList : []);

      const btn = document.getElementById("btnMarkDone");
      if (btn && uid) {
        const isDone = doneSet.has(uid);
        btn.textContent = isDone ? "✅ Đã học xong" : "☐ Đánh dấu đã học xong";
        btn.classList.toggle("btn-done-active", isDone);
      }

      document.querySelectorAll(".toc-unit[data-unit-id]").forEach((li) => {
        const id = li.dataset.unitId;
        const studied = doneSet.has(id);
        li.classList.toggle("studied", studied);
        const badge = li.querySelector(".toc-badge");
        if (badge) {
          if (studied) {
            badge.textContent = "✓";
            badge.className = "toc-badge studied-pill";
          } else {
            badge.textContent = "○";
            badge.className = "toc-badge todo";
          }
        }
      });

      document.querySelectorAll(".unit-card[data-unit-id], .lab-hub-card[data-unit-id]").forEach((card) => {
        const id = card.dataset.unitId;
        const studied = doneSet.has(id);
        card.classList.toggle("studied", studied);
        const badge = card.querySelector(".toc-badge");
        if (badge) {
          badge.textContent = studied ? "✓ Đã học" : "Chưa học";
          badge.className = "toc-badge " + (studied ? "studied-pill" : "todo");
        }
      });

      // Update per-stage progress counters on home page
      document.querySelectorAll(".stage-section[data-stage-id]").forEach((sec) => {
        const cards = sec.querySelectorAll(".unit-card[data-unit-id]");
        let stageDone = 0;
        cards.forEach((c) => { if (doneSet.has(c.dataset.unitId)) stageDone++; });
        const pill = sec.querySelector(".stage-progress");
        if (pill) {
          pill.textContent = `${stageDone}/${cards.length} đã học`;
          pill.classList.toggle("complete", cards.length > 0 && stageDone === cards.length);
        }
      });

      const studiedText = document.getElementById("studiedCountText");
      const studiedBar = document.getElementById("studyProgressFill");
      if (studiedText) {
        let cnt = 0;
        doneSet.forEach((id) => { if (validIds.size === 0 || validIds.has(id)) cnt++; });
        const pct = totalStudyable ? (cnt / totalStudyable * 100).toFixed(1) : "0.0";
        studiedText.textContent = `Tiến độ tự học: ${cnt}/${totalStudyable} phần (${pct}%)`;
        if (studiedBar) studiedBar.style.width = pct + "%";
      }
    }

    const btn = document.getElementById("btnMarkDone");
    if (btn && uid) {
      btn.addEventListener("click", () => {
        const doneList = loadJson(DONE_UNITS_KEY, []);
        const doneSet = new Set(Array.isArray(doneList) ? doneList : []);
        if (doneSet.has(uid)) doneSet.delete(uid);
        else doneSet.add(uid);
        saveJson(DONE_UNITS_KEY, Array.from(doneSet));
        renderDoneUI();
      });
    }
    window.EE301_refreshDoneUI = renderDoneUI;
    renderDoneUI();
  }

  function initBookmarksDrawer() {
    const btnOpen = document.getElementById("btnBookmarks");
    const btnClose = document.getElementById("btnCloseDrawer");
    const drawer = document.getElementById("studyDrawer");
    const backdrop = document.getElementById("drawerBackdrop");
    const btnAdd = document.getElementById("btnAddBookmark");
    const listEl = document.getElementById("bmList");
    const badge = document.getElementById("bmBadge");
    const btnExport = document.getElementById("btnExportStudy");
    const inpImport = document.getElementById("inpImportStudy");
    const uid = document.body.dataset.unitId || "";
    const file = document.body.dataset.unitFile || "";
    const title = document.body.dataset.unitTitle || "";
    const isContentUnit = uid && !UTIL_IDS.includes(uid);

    if (btnAdd && !isContentUnit) btnAdd.style.display = "none";

    function renderBookmarks() {
      const bms = loadJson(BOOKMARKS_KEY, []);
      if (badge) badge.textContent = String(bms.length);
      if (!listEl) return;
      if (!bms.length) {
        listEl.innerHTML = '<li style="font-size:0.84rem;color:var(--text-muted);">Chưa có đánh dấu nào. Mở một chương bất kỳ và bấm "+ Lưu vị trí hiện tại".</li>';
        return;
      }
      const pfx = rootPrefix();
      listEl.innerHTML = bms
        .slice()
        .reverse()
        .map((bm, revIdx) => {
          const origIdx = bms.length - 1 - revIdx;
          const hash = bm.anchor ? `#${encodeURIComponent(bm.anchor)}` : "";
          const href = `${pfx}chapters/${encodeURIComponent(bm.file)}?scroll=${bm.scrollY || 0}${hash}`;
          const meta = bm.section || "";
          const noteHtml = bm.note ? `<div class="bm-note">📝 ${escapeHtml(bm.note)}</div>` : "";
          return (
            `<li class="bm-item">` +
            `  <div style="flex:1;min-width:0;">` +
            `    <a href="${href}">${escapeHtml(bm.title)}</a>` +
            (meta ? `    <div class="bm-meta">${escapeHtml(meta)}</div>` : "") +
            `${noteHtml}` +
            `  </div>` +
            `  <button class="bm-del" type="button" data-idx="${origIdx}" title="Xóa bookmark">×</button>` +
            `</li>`
          );
        })
        .join("");
      listEl.querySelectorAll(".bm-del").forEach((b) => {
        b.addEventListener("click", () => {
          const idx = parseInt(b.dataset.idx, 10);
          const arr = loadJson(BOOKMARKS_KEY, []);
          arr.splice(idx, 1);
          saveJson(BOOKMARKS_KEY, arr);
          renderBookmarks();
        });
      });
    }

    function openDrawer() {
      drawer?.classList.add("open");
      backdrop?.classList.add("open");
      renderBookmarks();
    }
    function closeDrawer() {
      drawer?.classList.remove("open");
      backdrop?.classList.remove("open");
    }

    btnOpen?.addEventListener("click", () => (drawer?.classList.contains("open") ? closeDrawer() : openDrawer()));
    btnClose?.addEventListener("click", closeDrawer);
    backdrop?.addEventListener("click", closeDrawer);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });

    btnAdd?.addEventListener("click", () => {
      if (!isContentUnit) return;
      const info = getNearestAnchor();
      const note = window.prompt("Ghi chú ngắn cho vị trí này (có thể bỏ trống):", "");
      if (note === null) return;
      const bms = loadJson(BOOKMARKS_KEY, []);
      bms.push({
        uid,
        file,
        title,
        scrollY: Math.round(getMainScrollY()),
        section: info.heading.text,
        anchor: info.heading.id,
        note: note.trim(),
        ts: Date.now(),
      });
      saveJson(BOOKMARKS_KEY, bms);
      renderBookmarks();
    });

    btnExport?.addEventListener("click", () => {
      const payload = {
        app: "EE301_Machines_Ebook",
        exportedAt: new Date().toISOString(),
        lastRead: loadJson(LAST_READ_KEY, null),
        doneUnits: loadJson(DONE_UNITS_KEY, []),
        bookmarks: loadJson(BOOKMARKS_KEY, []),
        highlights: loadJson(HIGHLIGHTS_KEY, []),
        notes: loadJson(NOTES_KEY, {}),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "ee301_machines_study_progress.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });

    inpImport?.addEventListener("change", () => {
      const f = inpImport.files?.[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(String(reader.result || "{}"));
          if (data.lastRead) saveJson(LAST_READ_KEY, data.lastRead);
          if (Array.isArray(data.doneUnits)) saveJson(DONE_UNITS_KEY, data.doneUnits);
          if (Array.isArray(data.bookmarks)) saveJson(BOOKMARKS_KEY, data.bookmarks);
          if (Array.isArray(data.highlights)) saveJson(HIGHLIGHTS_KEY, data.highlights);
          if (data.notes && typeof data.notes === "object") saveJson(NOTES_KEY, data.notes);
          renderBookmarks();
          if (typeof window.EE301_refreshDoneUI === "function") window.EE301_refreshDoneUI();
          if (typeof window.EE301_refreshHighlights === "function") window.EE301_refreshHighlights();
          if (typeof window.EE301_refreshSplitNotes === "function") window.EE301_refreshSplitNotes();
          alert("Đã nhập dữ liệu tiến độ học tập thành công!");
        } catch {
          alert("File JSON không hợp lệ.");
        }
      };
      reader.readAsText(f);
      inpImport.value = "";
    });

    renderBookmarks();
  }

  function initTopSearch() {
    const form = document.getElementById("topSearchForm");
    if (!form) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = document.getElementById("topSearchInput");
      const q = (inp?.value || "").trim();
      const pfx = rootPrefix();
      window.location.href = `${pfx}chapters/search.html${q ? "?q=" + encodeURIComponent(q) : ""}`;
    });
  }

  function initLightbox() {
    let lb = document.getElementById("lightbox");
    if (!lb) {
      lb = document.createElement("div");
      lb.id = "lightbox";
      lb.className = "lightbox";
      lb.innerHTML = '<img alt="Zoomed figure" />';
      document.body.appendChild(lb);
    }
    const lbImg = lb.querySelector("img");
    document.addEventListener("click", (e) => {
      const target = e.target;
      if (target && target.matches(".ebook-figure img")) {
        lbImg.src = target.src;
        lb.classList.add("open");
      } else if (target === lb || target === lbImg) {
        lb.classList.remove("open");
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") lb.classList.remove("open");
    });
  }

  function initSidebar() {
    const btn = document.getElementById("btnSidebar");
    const saved = (() => { try { return localStorage.getItem(SIDEBAR_KEY); } catch { return null; } })();
    if (saved === "collapsed") document.body.classList.add("sidebar-collapsed");
    if (btn) {
      btn.addEventListener("click", () => {
        if (window.innerWidth <= 900) {
          document.body.classList.toggle("sidebar-open-mobile");
        } else {
          document.body.classList.toggle("sidebar-collapsed");
          try {
            localStorage.setItem(SIDEBAR_KEY, document.body.classList.contains("sidebar-collapsed") ? "collapsed" : "open");
          } catch {}
        }
      });
    }
    const search = document.getElementById("tocSearch");
    if (search) {
      const groups = Array.from(document.querySelectorAll("details.toc-group"));
      const origOpen = groups.map((g) => g.open);
      search.addEventListener("input", () => {
        const q = normalizeVi(search.value.trim());
        document.querySelectorAll(".toc-unit").forEach((unitEl) => {
          const text = normalizeVi(unitEl.textContent);
          unitEl.style.display = !q || text.includes(q) ? "" : "none";
        });
        groups.forEach((g, idx) => {
          if (!q) {
            g.style.display = "";
            g.open = origOpen[idx];
            return;
          }
          const hasMatch = Array.from(g.querySelectorAll(".toc-unit")).some(
            (li) => li.style.display !== "none"
          );
          g.style.display = hasMatch ? "" : "none";
          if (hasMatch) g.open = true;
        });
      });
    }
    const active = document.querySelector(".toc-unit.active");
    if (active) active.scrollIntoView({ block: "center" });
  }

  function initHomeFilters() {
    const bar = document.getElementById("stageFilterBar");
    const btnToggle = document.getElementById("btnToggleStages");
    const sections = Array.from(document.querySelectorAll(".stage-section[data-track]"));
    if (!sections.length) return;

    function updateToggleLabel() {
      if (!btnToggle) return;
      const visible = sections.filter((s) => s.style.display !== "none");
      const anyClosed = visible.some((s) => !s.open);
      btnToggle.textContent = anyClosed ? "Mở tất cả" : "Thu gọn tất cả";
    }

    if (bar) {
      const pills = Array.from(bar.querySelectorAll(".filter-pill[data-track]"));
      pills.forEach((pill) => {
        pill.addEventListener("click", () => {
          const track = pill.dataset.track;
          pills.forEach((p) => p.classList.toggle("active", p === pill));
          sections.forEach((sec) => {
            const match = track === "all" || sec.dataset.track === track;
            sec.style.display = match ? "" : "none";
            if (match && track !== "all") sec.open = true;
          });
          updateToggleLabel();
        });
      });
    }

    if (btnToggle) {
      btnToggle.addEventListener("click", () => {
        const visible = sections.filter((s) => s.style.display !== "none");
        const anyClosed = visible.some((s) => !s.open);
        visible.forEach((s) => { s.open = anyClosed; });
        updateToggleLabel();
      });
    }
    updateToggleLabel();
  }

  function initToggleAnswers() {
    const btn = document.getElementById("btnToggleAnswers");
    const content = document.querySelector(".reader-content");
    if (!btn || !content) return;
    btn.addEventListener("click", () => {
      const hidden = content.classList.toggle("answers-hidden");
      btn.textContent = hidden ? "👁 Hiện đáp án" : "🙈 Ẩn đáp án";
      btn.classList.toggle("active", hidden);
    });
  }

  function initHighlighter() {
    const uid = document.body.dataset.unitId || "";
    const file = document.body.dataset.unitFile || "";
    const title = document.body.dataset.unitTitle || "";
    const container = document.querySelector(".reader-content");
    const isContentUnit = !!(container && uid && !UTIL_IDS.includes(uid));

    const btnOpen = document.getElementById("btnHighlights");
    const badge = document.getElementById("hlBadge");
    const countEl = document.getElementById("hlDrawerCount");
    const listEl = document.getElementById("hlList");
    const btnFilterAll = document.getElementById("hlFilterAll");
    const btnFilterPage = document.getElementById("hlFilterPage");
    const btnClearPage = document.getElementById("hlClearPage");
    const drawer = document.getElementById("studyDrawer");
    const backdrop = document.getElementById("drawerBackdrop");
    const secEl = document.getElementById("drawerHighlightsSec");

    const COLORS = ["yellow", "green", "blue", "pink"];
    const COLOR_LABELS = { yellow: "Vàng", green: "Xanh lá", blue: "Xanh dương", pink: "Hồng" };
    let filterMode = "all";
    let pendingRange = null; // { start, end, text }
    let activeEditId = null;

    function loadAll() {
      const arr = loadJson(HIGHLIGHTS_KEY, []);
      return Array.isArray(arr) ? arr : [];
    }
    function saveAll(arr) {
      saveJson(HIGHLIGHTS_KEY, arr);
      if (typeof window.EE301_refreshSplitNotes === "function") window.EE301_refreshSplitNotes();
    }

    function getEligibleTextNodes(root) {
      const nodes = [];
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const p = node.parentElement;
          if (!p) return NodeFilter.FILTER_REJECT;
          if (p.closest(".katex, .katex-mathml, script, style, textarea, input, button, .chapter-nav")) {
            return NodeFilter.FILTER_REJECT;
          }
          if (!node.nodeValue || node.nodeValue.length === 0) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      });
      while (walker.nextNode()) nodes.push(walker.currentNode);
      return nodes;
    }

    function getRangeOffsets(root, range) {
      if (!range || range.collapsed) return null;
      if (!root.contains(range.commonAncestorContainer)) return null;
      const nodes = getEligibleTextNodes(root);
      let pos = 0;
      let start = -1;
      let end = -1;
      const pieces = [];
      for (const n of nodes) {
        const len = n.nodeValue.length;
        if (range.intersectsNode(n)) {
          const s = n === range.startContainer ? range.startOffset : 0;
          const e = n === range.endContainer ? range.endOffset : len;
          if (e > s) {
            if (start === -1) start = pos + s;
            end = pos + e;
            pieces.push(n.nodeValue.slice(s, e));
          }
        }
        pos += len;
      }
      const text = pieces.join("").replace(/\s+/g, " ").trim();
      if (start === -1 || end <= start || text.length < 2) return null;
      return { start, end, text };
    }

    function unwrapHighlight(id) {
      if (!container) return;
      const marks = Array.from(container.querySelectorAll(`mark.user-hl[data-hl-id="${CSS.escape(id)}"]`));
      for (const m of marks) {
        const parent = m.parentNode;
        while (m.firstChild) parent.insertBefore(m.firstChild, m);
        parent.removeChild(m);
        parent.normalize();
      }
    }

    function clearAllMarksInDom() {
      if (!container) return;
      const marks = Array.from(container.querySelectorAll("mark.user-hl"));
      for (const m of marks) {
        const parent = m.parentNode;
        while (m.firstChild) parent.insertBefore(m.firstChild, m);
        parent.removeChild(m);
        parent.normalize();
      }
    }

    function applyHighlightToDom(hl) {
      if (!container || !hl || !hl.id) return false;
      const nodes = getEligibleTextNodes(container);
      let total = 0;
      const spans = nodes.map((n) => {
        const st = total;
        total += n.nodeValue.length;
        return { node: n, start: st, end: total };
      });
      let s = typeof hl.start === "number" ? hl.start : -1;
      let e = typeof hl.end === "number" ? hl.end : -1;
      const fullText = nodes.map((n) => n.nodeValue).join("");
      const normSnippet = (hl.text || "").trim();
      const sliceCheck = s >= 0 && e > s && e <= fullText.length
        ? fullText.slice(s, e).replace(/\s+/g, " ").trim()
        : "";
      if (!sliceCheck || (normSnippet && sliceCheck !== normSnippet)) {
        const idx = normSnippet ? fullText.indexOf(normSnippet) : -1;
        if (idx === -1) return false;
        s = idx;
        e = idx + normSnippet.length;
      }

      const targets = spans.filter((sp) => sp.end > s && sp.start < e);
      // Wrap from last node to first so earlier offsets stay valid
      for (let i = targets.length - 1; i >= 0; i--) {
        const sp = targets[i];
        let targetNode = sp.node;
        const localStart = Math.max(0, s - sp.start);
        const localEnd = Math.min(targetNode.nodeValue.length, e - sp.start);
        if (localEnd <= localStart) continue;
        if (localEnd < targetNode.nodeValue.length) targetNode.splitText(localEnd);
        if (localStart > 0) targetNode = targetNode.splitText(localStart);
        if (targetNode.parentElement?.closest("mark.user-hl")) continue;
        const mark = document.createElement("mark");
        const color = COLORS.includes(hl.color) ? hl.color : "yellow";
        mark.className = `user-hl hl-${color}`;
        mark.dataset.hlId = hl.id;
        mark.dataset.hasNote = hl.note ? "1" : "0";
        mark.title = hl.note ? `📝 ${hl.note} (bấm để sửa/xóa)` : "Bấm để đổi màu, thêm ghi chú hoặc xóa";
        targetNode.parentNode.insertBefore(mark, targetNode);
        mark.appendChild(targetNode);
      }
      return targets.length > 0;
    }

    function applyPageHighlights() {
      if (!isContentUnit) return;
      clearAllMarksInDom();
      const mine = loadAll().filter((h) => h.uid === uid);
      // Apply longest / later offsets first to avoid nesting shifts
      mine.slice().sort((a, b) => (b.start || 0) - (a.start || 0)).forEach(applyHighlightToDom);
    }

    // Floating popover
    let pop = document.getElementById("hlPopover");
    if (!pop) {
      pop = document.createElement("div");
      pop.id = "hlPopover";
      pop.className = "hl-popover";
      pop.setAttribute("role", "dialog");
      pop.setAttribute("aria-label", "Tùy chọn highlight");
      document.body.appendChild(pop);
    }

    function closePopover() {
      pop.classList.remove("open");
      pendingRange = null;
      activeEditId = null;
    }

    function positionPopover(rect) {
      if (!rect) return;
      pop.classList.add("open");
      const pw = pop.offsetWidth || 220;
      const ph = pop.offsetHeight || 42;
      let left = rect.left + rect.width / 2 - pw / 2;
      left = Math.max(8, Math.min(window.innerWidth - pw - 8, left));
      let top = rect.top - ph - 10;
      if (top < 64) top = Math.min(window.innerHeight - ph - 8, rect.bottom + 10);
      pop.style.left = Math.round(left) + "px";
      pop.style.top = Math.round(top) + "px";
    }

    function renderCreatePopover(rect) {
      activeEditId = null;
      const dots = COLORS.map(
        (c) => `<button type="button" class="hl-dot ${c}" data-color="${c}" title="Highlight màu ${COLOR_LABELS[c]}"></button>`
      ).join("");
      pop.innerHTML = `<div class="hl-popover-row">${dots}<button type="button" class="hl-act" data-act="note">📝 Ghi chú</button></div>`;
      positionPopover(rect);
      pop.querySelectorAll(".hl-dot").forEach((b) => {
        b.addEventListener("mousedown", (ev) => ev.preventDefault());
        b.addEventListener("click", () => createHighlight(b.dataset.color, ""));
      });
      pop.querySelector('[data-act="note"]')?.addEventListener("mousedown", (ev) => ev.preventDefault());
      pop.querySelector('[data-act="note"]')?.addEventListener("click", () => {
        const note = window.prompt("Nhập ghi chú cho đoạn highlight này:", "");
        if (note === null) return;
        createHighlight("yellow", note.trim());
      });
    }

    function renderEditPopover(hl, rect) {
      pendingRange = null;
      activeEditId = hl.id;
      const dots = COLORS.map(
        (c) => `<button type="button" class="hl-dot ${c}${hl.color === c ? " active" : ""}" data-color="${c}" title="Đổi sang màu ${COLOR_LABELS[c]}"></button>`
      ).join("");
      const noteHtml = hl.note ? `<div class="hl-note-preview">📝 ${escapeHtml(hl.note)}</div>` : "";
      pop.innerHTML =
        `${noteHtml}` +
        `<div class="hl-popover-row">${dots}` +
        `<button type="button" class="hl-act" data-act="edit-note">📝</button>` +
        `<button type="button" class="hl-act danger" data-act="del" title="Xóa highlight">🗑</button></div>`;
      positionPopover(rect);
      pop.querySelectorAll(".hl-dot").forEach((b) => {
        b.addEventListener("click", () => {
          const arr = loadAll();
          const item = arr.find((x) => x.id === hl.id);
          if (!item) return;
          item.color = b.dataset.color;
          saveAll(arr);
          container.querySelectorAll(`mark.user-hl[data-hl-id="${CSS.escape(hl.id)}"]`).forEach((m) => {
            m.className = `user-hl hl-${item.color}`;
          });
          renderList();
          closePopover();
        });
      });
      pop.querySelector('[data-act="edit-note"]')?.addEventListener("click", () => {
        const arr = loadAll();
        const item = arr.find((x) => x.id === hl.id);
        if (!item) return;
        const nextNote = window.prompt("Sửa ghi chú cho highlight (để trống để xóa ghi chú):", item.note || "");
        if (nextNote === null) return;
        item.note = nextNote.trim();
        saveAll(arr);
        container.querySelectorAll(`mark.user-hl[data-hl-id="${CSS.escape(hl.id)}"]`).forEach((m) => {
          m.dataset.hasNote = item.note ? "1" : "0";
          m.title = item.note ? `📝 ${item.note} (bấm để sửa/xóa)` : "Bấm để đổi màu, thêm ghi chú hoặc xóa";
        });
        renderList();
        closePopover();
      });
      pop.querySelector('[data-act="del"]')?.addEventListener("click", () => {
        deleteHighlight(hl.id);
        closePopover();
      });
    }

    function createHighlight(color, note) {
      if (!pendingRange || !isContentUnit) return;
      const arr = loadAll();
      const id = "hl_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
      const hl = {
        id,
        uid,
        file,
        title,
        color: COLORS.includes(color) ? color : "yellow",
        text: pendingRange.text.slice(0, 500),
        start: pendingRange.start,
        end: pendingRange.end,
        note: note || "",
        ts: Date.now(),
      };
      arr.push(hl);
      saveAll(arr);
      applyPageHighlights();
      renderList();
      try { window.getSelection()?.removeAllRanges(); } catch {}
      closePopover();
    }

    function deleteHighlight(id) {
      const arr = loadAll().filter((x) => x.id !== id);
      saveAll(arr);
      unwrapHighlight(id);
      renderList();
    }

    function jumpToHighlight(id) {
      if (!container) return false;
      const mark = container.querySelector(`mark.user-hl[data-hl-id="${CSS.escape(id)}"]`);
      if (!mark) return false;
      mark.scrollIntoView({ behavior: "smooth", block: "center" });
      container.querySelectorAll(`mark.user-hl[data-hl-id="${CSS.escape(id)}"]`).forEach((m) => {
        m.classList.remove("user-hl-flash");
        void m.offsetWidth;
        m.classList.add("user-hl-flash");
      });
      return true;
    }

    function renderList() {
      const all = loadAll();
      if (badge) badge.textContent = String(all.length);
      if (countEl) countEl.textContent = String(all.length);
      if (btnFilterPage) btnFilterPage.style.display = isContentUnit ? "" : "none";
      if (btnClearPage) btnClearPage.style.display = isContentUnit ? "" : "none";
      if (!listEl) return;

      const shown = filterMode === "page" && isContentUnit ? all.filter((h) => h.uid === uid) : all;
      if (!shown.length) {
        listEl.innerHTML = '<li style="font-size:0.82rem;color:var(--text-muted);">Chưa có highlight nào' + (filterMode === "page" ? " ở trang này" : "") + '. Bôi đen văn bản trong bài để tô màu!</li>';
        return;
      }
      const pfx = rootPrefix();
      listEl.innerHTML = shown
        .slice()
        .reverse()
        .map((hl) => {
          const snippet = hl.text.length > 130 ? hl.text.slice(0, 130) + "…" : hl.text;
          const href = `${pfx}chapters/${encodeURIComponent(hl.file)}?hl=${encodeURIComponent(hl.id)}`;
          const noteHtml = hl.note ? `<div class="hl-item-note">📝 ${escapeHtml(hl.note)}</div>` : "";
          const cClass = COLORS.includes(hl.color) ? hl.color : "yellow";
          return (
            `<li class="hl-item hl-${cClass}">` +
            `  <div style="flex:1;min-width:0;">` +
            `    <a href="${href}" data-hl-jump="${escapeHtml(hl.id)}" data-hl-uid="${escapeHtml(hl.uid)}">“${escapeHtml(snippet)}”</a>` +
            `    <div class="hl-item-meta">${escapeHtml(hl.title)}</div>` +
            `    ${noteHtml}` +
            `  </div>` +
            `  <button class="bm-del" type="button" data-hl-del="${escapeHtml(hl.id)}" title="Xóa highlight">×</button>` +
            `</li>`
          );
        })
        .join("");

      listEl.querySelectorAll("[data-hl-del]").forEach((b) => {
        b.addEventListener("click", () => deleteHighlight(b.dataset.hlDel));
      });
      listEl.querySelectorAll("[data-hl-jump]").forEach((a) => {
        a.addEventListener("click", (ev) => {
          if (a.dataset.hlUid === uid && jumpToHighlight(a.dataset.hlJump)) {
            ev.preventDefault();
            drawer?.classList.remove("open");
            backdrop?.classList.remove("open");
          }
        });
      });
    }

    if (isContentUnit) {
      applyPageHighlights();

      function handleSelection() {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
        const range = sel.getRangeAt(0);
        const offsets = getRangeOffsets(container, range);
        if (!offsets) return;
        pendingRange = offsets;
        const rect = range.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) return;
        renderCreatePopover(rect);
      }

      container.addEventListener("mouseup", () => setTimeout(handleSelection, 10));
      container.addEventListener("touchend", () => setTimeout(handleSelection, 60), { passive: true });

      container.addEventListener("click", (ev) => {
        const mark = ev.target && ev.target.closest ? ev.target.closest("mark.user-hl") : null;
        if (!mark) return;
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed) return; // user is creating a new selection
        const id = mark.dataset.hlId;
        const hl = loadAll().find((x) => x.id === id);
        if (!hl) return;
        ev.stopPropagation();
        renderEditPopover(hl, mark.getBoundingClientRect());
      });

      const hlParam = new URLSearchParams(window.location.search).get("hl");
      if (hlParam) setTimeout(() => jumpToHighlight(hlParam), 320);
    }

    document.addEventListener("mousedown", (ev) => {
      if (!pop.classList.contains("open")) return;
      if (pop.contains(ev.target)) return;
      if (ev.target && ev.target.closest && ev.target.closest("mark.user-hl")) return;
      closePopover();
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closePopover(); });
    window.addEventListener("scroll", () => { if (pop.classList.contains("open")) closePopover(); }, { passive: true });
    document.querySelector(".layout-main")?.addEventListener("scroll", () => { if (pop.classList.contains("open")) closePopover(); }, { passive: true });

    btnOpen?.addEventListener("click", () => {
      drawer?.classList.add("open");
      backdrop?.classList.add("open");
      renderList();
      if (secEl) setTimeout(() => secEl.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
    });
    btnFilterAll?.addEventListener("click", () => {
      filterMode = "all";
      btnFilterAll.classList.add("active");
      btnFilterPage?.classList.remove("active");
      renderList();
    });
    btnFilterPage?.addEventListener("click", () => {
      filterMode = "page";
      btnFilterPage.classList.add("active");
      btnFilterAll?.classList.remove("active");
      renderList();
    });
    btnClearPage?.addEventListener("click", () => {
      if (!isContentUnit) return;
      const mine = loadAll().filter((h) => h.uid === uid);
      if (!mine.length) return;
      if (!window.confirm(`Xóa toàn bộ ${mine.length} highlight trên trang này?`)) return;
      saveAll(loadAll().filter((h) => h.uid !== uid));
      clearAllMarksInDom();
      renderList();
      closePopover();
    });

    window.EE301_refreshHighlights = () => {
      applyPageHighlights();
      renderList();
    };
    renderList();
  }

  function initSplitPane() {
    if (IS_EMBED) return;
    const pane = document.getElementById("splitPane");
    const resizer = document.getElementById("splitResizer");
    const btnToggle = document.getElementById("btnSplitPane");
    const btnClose = document.getElementById("btnCloseSplit");
    if (!pane || !btnToggle) return;

    const uid = document.body.dataset.unitId || "";
    const contentEl = document.querySelector(".reader-content");
    const LAB_IDS = new Set(["lab00", "lab01", "lab02", "lab03", "lab04", "lab05", "lab06", "lab07"]);
    const COMPANION_MAP = {
      c01: "plA_congthuc.html#a-0-ky-hieu",
      c02a: "lab01_mba.html",
      c02b: "lab01_mba.html",
      c03a: "lab02_dc.html",
      c03b: "lab02_dc.html",
      c04a: "lab04_kdb1.html",
      c04b: "lab05_kdb2.html",
      c05: "lab06_db.html",
      c06: "lab03_1pha.html",
      c07: "lab07_khicu.html",
      lab00: "mo_dau.html",
      lab01: "c02a.html",
      lab02: "c03a.html",
      lab03: "c06.html",
      lab04: "c04a.html",
      lab05: "c04b.html",
      lab06: "c05.html",
      lab07: "c07.html",
    };

    function clampSplitW(w) {
      const maxW = Math.max(360, Math.floor(window.innerWidth * 0.58));
      return Math.max(320, Math.min(maxW, Math.round(w)));
    }

    function applySplitWidth(w) {
      const cw = clampSplitW(w);
      document.documentElement.style.setProperty("--split-w", cw + "px");
      return cw;
    }

    const savedW = parseInt((() => { try { return localStorage.getItem(SPLIT_W_KEY) || ""; } catch { return ""; } })(), 10);
    if (!isNaN(savedW) && savedW >= 320) applySplitWidth(savedW);

    function setOpen(open, persist) {
      document.body.classList.toggle("split-open", !!open);
      btnToggle.classList.toggle("active", !!open);
      if (open && window.innerWidth >= 1180 && window.innerWidth <= 1480) {
        document.body.classList.add("sidebar-collapsed");
      } else if (!open && window.innerWidth >= 1180) {
        const sbSaved = (() => { try { return localStorage.getItem(SIDEBAR_KEY); } catch { return null; } })();
        if (sbSaved !== "collapsed") document.body.classList.remove("sidebar-collapsed");
      }
      if (persist) {
        try { localStorage.setItem(SPLIT_OPEN_KEY, open ? "1" : "0"); } catch {}
      }
    }

    const savedOpen = (() => { try { return localStorage.getItem(SPLIT_OPEN_KEY); } catch { return null; } })();
    if (savedOpen === null) {
      setOpen(window.innerWidth >= 1360, false);
    } else {
      setOpen(savedOpen === "1", false);
    }

    btnToggle.addEventListener("click", () => setOpen(!document.body.classList.contains("split-open"), true));
    btnClose?.addEventListener("click", () => setOpen(false, true));

    let resizeTimer = null;
    window.addEventListener("resize", () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const curW = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--split-w"), 10);
        if (!isNaN(curW)) applySplitWidth(curW);
        const pref = (() => { try { return localStorage.getItem(SPLIT_OPEN_KEY); } catch { return null; } })();
        if (pref === null) {
          setOpen(window.innerWidth >= 1360, false);
        } else if (pref === "1") {
          setOpen(window.innerWidth >= 1180, false);
        }
      }, 120);
    });

    // Drag resize
    if (resizer) {
      let dragging = false;
      resizer.addEventListener("mousedown", (e) => {
        e.preventDefault();
        dragging = true;
        document.body.classList.add("split-dragging");
      });
      window.addEventListener("mousemove", (e) => {
        if (!dragging) return;
        applySplitWidth(window.innerWidth - e.clientX);
      });
      window.addEventListener("mouseup", () => {
        if (!dragging) return;
        dragging = false;
        document.body.classList.remove("split-dragging");
        const cur = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--split-w"), 10);
        if (!isNaN(cur)) {
          try { localStorage.setItem(SPLIT_W_KEY, String(clampSplitW(cur))); } catch {}
        }
      });
    }

    // Helper: nearest preceding heading text for any element in .reader-content
    function headingBefore(el) {
      if (!contentEl) return "";
      const headings = Array.from(contentEl.querySelectorAll("h2, h3"));
      let best = "";
      for (const h of headings) {
        if (h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) {
          best = h.textContent.trim();
        }
      }
      return best;
    }

    // ---- TAB 1: Formulas & Symbol Legends ----
    const formulaList = document.getElementById("spFormulaList");
    const formulaFilter = document.getElementById("spFormulaFilter");
    const btnModePage = document.getElementById("spFormulaModePage");
    const btnModeAll = document.getElementById("spFormulaModeAll");
    const allWrap = document.getElementById("spAllFormulasWrap");
    const allIframe = document.getElementById("spAllFormulasIframe");
    let formulaBuilt = false;
    let allFormulasLoaded = false;

    function buildFormulas() {
      if (formulaBuilt || !formulaList || !contentEl) return;
      formulaBuilt = true;
      const items = Array.from(contentEl.querySelectorAll(".math-block, .symbol-legend"));
      if (!items.length) {
        formulaList.innerHTML = '<div class="sp-empty">Trang này không có công thức riêng.<br/>Chuyển sang tab <strong>Toàn môn (56 ký hiệu)</strong> để tra cứu!</div>';
        return;
      }
      formulaList.innerHTML = "";
      items.forEach((origEl) => {
        const isLegend = origEl.classList.contains("symbol-legend");
        const sec = headingBefore(origEl) || (isLegend ? "Giải thích ký hiệu" : "Công thức");
        const card = document.createElement("div");
        card.className = "sp-card";
        card.dataset.search = normalizeVi(sec + " " + origEl.textContent);

        const head = document.createElement("div");
        head.className = "sp-card-head";
        const lbl = document.createElement("span");
        lbl.textContent = (isLegend ? "📖 " : "∑ ") + sec;
        lbl.title = sec;
        const jump = document.createElement("button");
        jump.type = "button";
        jump.className = "sp-jump";
        jump.textContent = "↗ Tới vị trí";
        jump.addEventListener("click", () => {
          origEl.scrollIntoView({ behavior: "smooth", block: "center" });
          origEl.classList.add("hl-flash");
          setTimeout(() => origEl.classList.remove("hl-flash"), 1400);
        });
        head.append(lbl, jump);

        const body = document.createElement("div");
        body.className = "sp-card-body";
        body.appendChild(origEl.cloneNode(true));
        card.append(head, body);
        formulaList.appendChild(card);
      });
    }

    function setFormulaMode(mode) {
      const isAll = mode === "all";
      btnModePage?.classList.toggle("active", !isAll);
      btnModeAll?.classList.toggle("active", isAll);
      if (formulaList) formulaList.style.display = isAll ? "none" : "";
      if (formulaFilter) formulaFilter.style.display = isAll ? "none" : "";
      allWrap?.classList.toggle("active", isAll);
      if (isAll && !allFormulasLoaded && allIframe) {
        allFormulasLoaded = true;
        allIframe.src = "plA_congthuc.html?embed=1#a-0-ky-hieu";
      }
    }
    btnModePage?.addEventListener("click", () => setFormulaMode("page"));
    btnModeAll?.addEventListener("click", () => setFormulaMode("all"));
    formulaFilter?.addEventListener("input", () => {
      const q = normalizeVi(formulaFilter.value.trim());
      if (!formulaList) return;
      formulaList.querySelectorAll(".sp-card").forEach((c) => {
        c.style.display = !q || (c.dataset.search || "").includes(q) ? "" : "none";
      });
    });

    // ---- TAB 2: Visuals (Figures, Tables & Simulations) ----
    const visualList = document.getElementById("spVisualList");
    let visualBuilt = false;
    function buildVisuals() {
      if (visualBuilt || !visualList || !contentEl) return;
      visualBuilt = true;
      const figs = Array.from(contentEl.querySelectorAll("figure.ebook-figure"));
      const sims = Array.from(contentEl.querySelectorAll(".theory-sim"));
      if (!figs.length && !sims.length) {
        visualList.innerHTML = '<div class="sp-empty">Trang này chưa có hình vẽ hoặc mô phỏng tương tác.</div>';
        return;
      }
      visualList.innerHTML = "";
      sims.forEach((simEl, idx) => {
        const renderedTitle = simEl.querySelector(".tsim-head strong")?.textContent.trim();
        const title = renderedTitle || headingBefore(simEl) || `Mô phỏng tương tác #${idx + 1}`;
        const card = document.createElement("div");
        card.className = "sp-card";
        const head = document.createElement("div");
        head.className = "sp-card-head";
        const lbl = document.createElement("span");
        lbl.textContent = renderedTitle ? title : "🚀 Mô phỏng · " + title;
        const jump = document.createElement("button");
        jump.type = "button";
        jump.className = "sp-jump";
        jump.textContent = "↗ Mở mô phỏng";
        jump.addEventListener("click", () => simEl.scrollIntoView({ behavior: "smooth", block: "center" }));
        head.append(lbl, jump);
        const body = document.createElement("div");
        body.className = "sp-card-body";
        body.style.fontSize = "0.82rem";
        body.style.color = "var(--text-muted)";
        body.textContent = "Bấm nút phía trên để cuộn khung trái tới mô phỏng Canvas tương tác của bài học này.";
        card.append(head, body);
        visualList.appendChild(card);
      });
      figs.forEach((fig) => {
        const cap = fig.querySelector("figcaption")?.textContent.trim() || headingBefore(fig) || "Hình / Bảng";
        const isImg = !!fig.querySelector("img");
        const card = document.createElement("div");
        card.className = "sp-card";
        const head = document.createElement("div");
        head.className = "sp-card-head";
        const lbl = document.createElement("span");
        lbl.textContent = (isImg ? "🖼 " : "📊 ") + cap;
        lbl.title = cap;
        const jump = document.createElement("button");
        jump.type = "button";
        jump.className = "sp-jump";
        jump.textContent = "↗ Xem trong bài";
        jump.addEventListener("click", () => fig.scrollIntoView({ behavior: "smooth", block: "center" }));
        head.append(lbl, jump);
        const body = document.createElement("div");
        body.className = "sp-card-body";
        const clone = fig.cloneNode(true);
        body.appendChild(clone);
        card.append(head, body);
        visualList.appendChild(card);
      });
    }

    // ---- TAB 3: Parallel Document Iframe ----
    const pageSelect = document.getElementById("spPageSelect");
    const openFull = document.getElementById("spOpenFull");
    const spIframe = document.getElementById("spIframe");
    let parallelLoaded = false;

    function toEmbedUrl(rawTarget) {
      const parts = String(rawTarget || "plA_congthuc.html").split("#");
      const base = parts[0];
      const hash = parts[1] ? "#" + parts[1] : "";
      const sep = base.includes("?") ? "&" : "?";
      return `${base}${sep}embed=1${hash}`;
    }

    function loadParallel(rawTarget) {
      const target = rawTarget || COMPANION_MAP[uid] || "plA_congthuc.html#a-0-ky-hieu";
      if (spIframe) spIframe.src = toEmbedUrl(target);
      if (openFull) openFull.href = target;
      if (pageSelect) {
        const match = Array.from(pageSelect.options).find((o) => o.value === target)
          || Array.from(pageSelect.options).find((o) => o.value.split("#")[0] === target.split("#")[0]);
        if (match) pageSelect.value = match.value;
      }
      parallelLoaded = true;
    }

    pageSelect?.addEventListener("change", () => loadParallel(pageSelect.value));
    pane.querySelectorAll(".sp-pill[data-sp-src]").forEach((btn) => {
      btn.addEventListener("click", () => loadParallel(btn.dataset.spSrc));
    });

    // ---- TAB 4: Per-unit Lecture Notes & Page Highlights ----
    const noteArea = document.getElementById("spNoteArea");
    const noteStatus = document.getElementById("spNoteStatus");
    const btnCopyNote = document.getElementById("spCopyNote");
    const pageHlList = document.getElementById("spPageHlList");

    function renderSplitNotes() {
      if (noteArea) {
        const notes = loadJson(NOTES_KEY, {});
        const entry = notes && notes[uid];
        const nextVal = entry && typeof entry.text === "string" ? entry.text : "";
        if (document.activeElement !== noteArea) noteArea.value = nextVal;
      }
      if (pageHlList) {
        const allHl = loadJson(HIGHLIGHTS_KEY, []);
        const mine = (Array.isArray(allHl) ? allHl : []).filter((h) => h.uid === uid);
        if (!mine.length) {
          pageHlList.innerHTML = '<li style="font-size:0.82rem;color:var(--text-muted);list-style:none;">Chưa có highlight nào trên trang này. Bôi đen đoạn chữ bên trái để đánh dấu!</li>';
        } else {
          pageHlList.innerHTML = mine
            .slice()
            .reverse()
            .map((h) => {
              const snippet = h.text.length > 90 ? h.text.slice(0, 90) + "…" : h.text;
              const noteHtml = h.note ? `<div class="hl-meta">📝 ${escapeHtml(h.note)}</div>` : "";
              return (
                `<li class="hl-item c-${h.color}" data-hl-jump="${escapeHtml(h.id)}" style="cursor:pointer;">` +
                `  <div style="flex:1;min-width:0;">` +
                `    <div class="hl-quote">“${escapeHtml(snippet)}”</div>${noteHtml}` +
                `  </div>` +
                `</li>`
              );
            })
            .join("");
          pageHlList.querySelectorAll("[data-hl-jump]").forEach((li) => {
            li.addEventListener("click", () => {
              const target = document.querySelector(`mark.user-hl[data-hl-id="${CSS.escape(li.dataset.hlJump)}"]`);
              if (target) {
                target.scrollIntoView({ behavior: "smooth", block: "center" });
                target.classList.add("hl-flash");
                setTimeout(() => target.classList.remove("hl-flash"), 1400);
              }
            });
          });
        }
      }
    }
    window.EE301_refreshSplitNotes = renderSplitNotes;

    if (noteArea) {
      let noteTimer = null;
      noteArea.addEventListener("input", () => {
        if (noteStatus) noteStatus.textContent = "Đang lưu...";
        if (noteTimer) clearTimeout(noteTimer);
        noteTimer = setTimeout(() => {
          const notes = loadJson(NOTES_KEY, {});
          notes[uid] = { text: noteArea.value, updatedAt: new Date().toISOString() };
          saveJson(NOTES_KEY, notes);
          if (noteStatus) noteStatus.textContent = "✓ Đã lưu tự động";
        }, 250);
      });
    }
    btnCopyNote?.addEventListener("click", async () => {
      if (!noteArea) return;
      try {
        await navigator.clipboard.writeText(noteArea.value);
        if (noteStatus) noteStatus.textContent = "✓ Đã copy";
      } catch {
        noteArea.select();
        document.execCommand("copy");
        if (noteStatus) noteStatus.textContent = "✓ Đã copy";
      }
    });

    const btnExportAllNotes = document.getElementById("spExportAllNotes");
    btnExportAllNotes?.addEventListener("click", () => {
      const notes = loadJson(NOTES_KEY, {}) || {};
      const allHl = Array.isArray(loadJson(HIGHLIGHTS_KEY, [])) ? loadJson(HIGHLIGHTS_KEY, []) : [];
      const titles = {};
      document.querySelectorAll(".toc-unit[data-unit-id]").forEach((li) => {
        const sp = li.querySelector("a span");
        if (sp) titles[li.dataset.unitId] = sp.textContent.trim();
      });
      if (uid && document.body.dataset.unitTitle) titles[uid] = document.body.dataset.unitTitle;

      const byUnit = new Map();
      const ensure = (id, fallbackTitle) => {
        if (!byUnit.has(id)) byUnit.set(id, { title: titles[id] || fallbackTitle || id, note: "", hls: [] });
        return byUnit.get(id);
      };
      for (const [k, v] of Object.entries(notes)) {
        const txt = v && typeof v.text === "string" ? v.text.trim() : "";
        if (!txt) continue;
        ensure(k, k).note = txt;
      }
      for (const h of allHl) {
        if (!h || !h.uid) continue;
        ensure(h.uid, h.title).hls.push(h);
      }

      if (!byUnit.size) {
        if (noteStatus) noteStatus.textContent = "Chưa có ghi chú/highlight để xuất";
        return;
      }
      const lines = [
        "# Ghi chú & Highlight ôn thi — EE 301 Máy điện & Khí cụ điện",
        "",
        `- Ngày xuất: ${new Date().toLocaleString("vi-VN")}`,
        `- Số bài có ghi chú / highlight: ${byUnit.size}`,
        "",
      ];
      for (const [, entry] of byUnit.entries()) {
        lines.push(`## ${entry.title}`, "");
        if (entry.note) {
          lines.push("### 📝 Ghi chú bài giảng", "", entry.note, "");
        }
        if (entry.hls.length) {
          lines.push("### 🖍 Highlight đã đánh dấu", "");
          for (const h of entry.hls) {
            lines.push(`> ${h.text.replace(/\s+/g, " ").trim()}`);
            if (h.note) lines.push(`> — *Ghi chú:* ${h.note}`);
            lines.push("");
          }
        }
        lines.push("---", "");
      }
      const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "EE301_Ghi_Chu_On_Thi.md";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      if (noteStatus) noteStatus.textContent = "✓ Đã xuất file .md";
    });

    // ---- Tab Switching ----
    const tabBtns = Array.from(pane.querySelectorAll(".split-tab[data-sp-tab]"));
    function activateTab(tabId) {
      tabBtns.forEach((b) => b.classList.toggle("active", b.dataset.spTab === tabId));
      pane.querySelectorAll(".split-panel").forEach((p) => {
        p.classList.toggle("active", p.id === "spPanel-" + tabId);
      });
      try { localStorage.setItem(SPLIT_TAB_KEY, tabId); } catch {}
      if (tabId === "formulas") buildFormulas();
      if (tabId === "visuals") buildVisuals();
      if (tabId === "parallel" && !parallelLoaded) loadParallel(COMPANION_MAP[uid]);
      if (tabId === "notes") renderSplitNotes();
    }

    tabBtns.forEach((b) => b.addEventListener("click", () => activateTab(b.dataset.spTab)));

    const savedTab = (() => { try { return localStorage.getItem(SPLIT_TAB_KEY); } catch { return null; } })();
    const defaultTab = LAB_IDS.has(uid) || uid.startsWith("pl") || uid === "mo_dau" ? "parallel" : "formulas";
    const validTabs = new Set(["formulas", "visuals", "parallel", "notes"]);
    activateTab(validTabs.has(savedTab) ? savedTab : defaultTab);

    window.EE301_openSplitTab = (tabId) => {
      if (!validTabs.has(tabId)) return;
      if (!document.body.classList.contains("split-open")) setOpen(true, true);
      activateTab(tabId);
    };
  }

  function initMobileTopMenu() {
    const btn = document.getElementById("btnTopMore");
    const menu = document.getElementById("topMoreMenu");
    if (!btn || !menu) return;
    function setMenuOpen(open) {
      menu.classList.toggle("open", !!open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    }
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      setMenuOpen(!menu.classList.contains("open"));
    });
    menu.querySelectorAll("[data-mobile-act]").forEach((mBtn) => {
      mBtn.addEventListener("click", () => {
        const act = mBtn.dataset.mobileAct;
        const map = { theme: "btnTheme", "font-down": "btnFontDown", "font-up": "btnFontUp", kw: "btnKw" };
        document.getElementById(map[act])?.click();
      });
    });
    menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenuOpen(false)));
    document.addEventListener("click", (e) => {
      if (!menu.classList.contains("open")) return;
      if (menu.contains(e.target) || btn.contains(e.target)) return;
      setMenuOpen(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    });
  }

  function initKeyboardShortcuts() {
    if (IS_EMBED) return;
    document.addEventListener("keydown", (e) => {
      const t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) {
        return;
      }
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const searchEl = document.getElementById("searchQuery") || document.getElementById("topSearchInput");
        if (searchEl) {
          e.preventDefault();
          searchEl.focus();
          searchEl.select?.();
        }
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "s") {
        const spBtn = document.getElementById("btnSplitPane");
        if (spBtn) { e.preventDefault(); spBtn.click(); }
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey && ["1", "2", "3", "4"].includes(e.key)) {
        const tabs = ["formulas", "visuals", "parallel", "notes"];
        if (typeof window.EE301_openSplitTab === "function") {
          e.preventDefault();
          window.EE301_openSplitTab(tabs[parseInt(e.key, 10) - 1]);
        }
        return;
      }
      if ((e.key === "[" && !e.ctrlKey && !e.metaKey && !e.altKey) || (e.altKey && e.key === "ArrowLeft")) {
        const prev = document.querySelector(".chapter-nav a:first-child");
        if (prev && prev.getAttribute("href")) { e.preventDefault(); window.location.href = prev.href; }
        return;
      }
      if ((e.key === "]" && !e.ctrlKey && !e.metaKey && !e.altKey) || (e.altKey && e.key === "ArrowRight")) {
        const next = document.querySelector(".chapter-nav a:last-child");
        if (next && next.getAttribute("href")) { e.preventDefault(); window.location.href = next.href; }
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (IS_EMBED) {
      document.body.classList.add("embed-mode");
      window.addEventListener("storage", (e) => {
        if (e.key === THEME_KEY && e.newValue) applyTheme(e.newValue);
        if (e.key === FONT_KEY && e.newValue) applyFont(parseFloat(e.newValue));
      });
    }
    const savedTheme = (() => { try { return localStorage.getItem(THEME_KEY) || "light"; } catch { return "light"; } })();
    applyTheme(savedTheme);
    const savedFont = parseFloat((() => { try { return localStorage.getItem(FONT_KEY) || "16.5"; } catch { return "16.5"; } })());
    applyFont(savedFont);
    annotateKeywords();
    const savedKw = (() => { try { return localStorage.getItem(KW_KEY); } catch { return null; } })();
    applyKw(savedKw === null ? true : savedKw === "1");

    document.getElementById("btnTheme")?.addEventListener("click", () => {
      const cur = (() => { try { return localStorage.getItem(THEME_KEY) || "light"; } catch { return "light"; } })();
      applyTheme(themes[(themes.indexOf(cur) + 1) % themes.length]);
    });
    document.getElementById("btnFontDown")?.addEventListener("click", () => {
      const cur = parseFloat((() => { try { return localStorage.getItem(FONT_KEY) || "16.5"; } catch { return "16.5"; } })());
      applyFont(cur - 1);
    });
    document.getElementById("btnFontUp")?.addEventListener("click", () => {
      const cur = parseFloat((() => { try { return localStorage.getItem(FONT_KEY) || "16.5"; } catch { return "16.5"; } })());
      applyFont(cur + 1);
    });
    document.getElementById("btnKw")?.addEventListener("click", () => {
      applyKw(!document.body.classList.contains("highlight-kw"));
    });

    initSidebar();
    initHomeFilters();
    initTopSearch();
    initLightbox();
    initToggleAnswers();
    initDoneUnits();
    initBookmarksDrawer();

    if (typeof renderMathInElement === "function") {
      renderMathInElement(document.body, {
        delimiters: [
          { left: "\\[", right: "\\]", display: true },
          { left: "\\(", right: "\\)", display: false },
        ],
        throwOnError: false,
      });
    }

    initReadingTracker();
    initHighlighter();
    initSplitPane();
    initMobileTopMenu();
    initKeyboardShortcuts();

    // Auto-open collapsible <details> sections when jumping via hash links
    function openHashTarget() {
      const id = (location.hash || "").replace(/^#/, "");
      if (!id) return;
      const el = document.getElementById(id);
      if (el && el.tagName === "DETAILS") el.open = true;
    }
    openHashTarget();
    window.addEventListener("hashchange", openHashTarget);
  });
})();
