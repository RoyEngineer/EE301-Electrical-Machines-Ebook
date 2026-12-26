// EE 301 — Máy điện và Khí cụ điện — Reader Interactions & Study Utilities
(function () {
  const THEME_KEY = "ee301_ebook_theme";
  const FONT_KEY = "ee301_ebook_font";
  const KW_KEY = "ee301_ebook_kw";
  const SIDEBAR_KEY = "ee301_ebook_sidebar";
  const LAST_READ_KEY = "ee301_ebook_last_read";
  const DONE_UNITS_KEY = "ee301_ebook_done_units";
  const BOOKMARKS_KEY = "ee301_ebook_bookmarks";

  const UTIL_IDS = ["__home__", "search", "glossary", "roadmap", "quiz"];
  const themes = ["light", "sepia", "dark"];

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
    const btn = document.getElementById("btnTheme");
    if (btn) btn.textContent = t === "light" ? "☀ Sáng" : t === "sepia" ? "📜 Sepia" : "🌙 Tối";
    try { localStorage.setItem(THEME_KEY, t); } catch {}
  }

  function applyFont(px) {
    const clamped = Math.max(13, Math.min(24, px));
    document.documentElement.style.setProperty("--font-size", clamped + "px");
    try { localStorage.setItem(FONT_KEY, String(clamped)); } catch {}
  }

  function applyKw(on) {
    document.body.classList.toggle("highlight-kw", !!on);
    const btn = document.getElementById("btnKw");
    if (btn) btn.classList.toggle("active", !!on);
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
    const threshold = window.scrollY + 130;
    let nearestHeading = { id: "", text: "" };
    document.querySelectorAll(".reader-content h2[id], .reader-content h3[id]").forEach((h) => {
      const top = h.getBoundingClientRect().top + window.scrollY;
      if (top <= threshold) {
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
      if (!isNaN(y) && y > 0) setTimeout(() => window.scrollTo({ top: y, behavior: "smooth" }), 220);
    } else if (params.get("resume") === "1") {
      const last = loadJson(LAST_READ_KEY, null);
      if (last && last.uid === uid && last.scrollY > 0) {
        setTimeout(() => window.scrollTo({ top: last.scrollY, behavior: "smooth" }), 250);
      }
    }

    let timer = null;
    function savePos() {
      const info = getNearestAnchor();
      saveJson(LAST_READ_KEY, {
        uid,
        file,
        title,
        scrollY: Math.round(window.scrollY),
        section: info.heading.text,
        anchor: info.heading.id,
        ts: Date.now(),
      });
    }
    window.addEventListener("scroll", () => {
      if (timer) return;
      timer = setTimeout(() => { timer = null; savePos(); }, 700);
    }, { passive: true });
    savePos();
  }

  function initDoneUnits() {
    const uid = document.body.dataset.unitId || "";
    const homeCards = document.querySelectorAll(".unit-card[data-unit-id]");
    const sidebarUnits = document.querySelectorAll(".toc-unit[data-unit-id]");
    const totalStudyable = homeCards.length || sidebarUnits.length || 22;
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

      document.querySelectorAll(".unit-card[data-unit-id]").forEach((card) => {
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
        scrollY: Math.round(window.scrollY),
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
          renderBookmarks();
          if (typeof window.EE301_refreshDoneUI === "function") window.EE301_refreshDoneUI();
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

  document.addEventListener("DOMContentLoaded", () => {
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
  });
})();
