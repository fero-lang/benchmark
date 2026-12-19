(() => {
  const LANG_COLORS = {
    fero: "var(--fero)",
    rust: "var(--rust)",
    go: "var(--go)",
    cpp: "var(--cpp)",
    node: "var(--node)",
    java: "var(--java)",
  };

  const CAT_LABELS = {
    cpu: "CPU Compute",
    memory: "Memory & Data",
    concurrency: "Concurrency",
    io: "I/O Intensive",
  };

  let data = null;
  let activeCat = "all";
  let activeMetric = "median_ms";
  let activeScale = "linear";

  // Theme selector (auto / light / dark, shared across fero-lang.github.io)
  function applyTheme(mode) {
    if (mode === "light" || mode === "dark") {
      document.documentElement.setAttribute("data-theme", mode);
    } else {
      document.documentElement.removeAttribute("data-theme");
      mode = "auto";
    }
    const sel = document.getElementById("theme-select");
    if (sel) sel.value = mode;
  }
  applyTheme(localStorage.getItem("fero-theme") || "auto");
  const themeSel = document.getElementById("theme-select");
  if (themeSel) {
    themeSel.addEventListener("change", () => {
      const mode = themeSel.value;
      if (mode === "auto") localStorage.removeItem("fero-theme");
      else localStorage.setItem("fero-theme", mode);
      applyTheme(mode);
    });
  }

  function fmtVal(metric, val) {
    if (val === null || val === undefined) return "—";
    if (metric === "median_ms") return val < 10 ? `${val.toFixed(2)} ms` : `${val.toFixed(1)} ms`;
    if (metric === "ratio") return `${val.toFixed(2)}×`;
    if (metric === "peak_rss_mb") return `${val.toFixed(1)} MB`;
    if (metric === "compile_ms") return val === 0 ? "JIT (0 ms)" : `${val.toFixed(0)} ms`;
    if (metric === "binary_kb") return val >= 1024 ? `${(val / 1024).toFixed(2)} MB` : `${val.toFixed(0)} KB`;
    return String(val);
  }

  function metricOf(bench, lang, metric) {
    const r = bench.results[lang];
    if (!r || r.error) return null;
    if (metric === "ratio") {
      const f = bench.results.fero;
      if (!f || !f.median_ms || !r.median_ms) return null;
      return r.median_ms / f.median_ms;
    }
    return r[metric] ?? null;
  }

  function ratioBadge(otherVal, feroVal, isFero, metric) {
    if (isFero) return `<span class="ratio-badge ratio-base">1.00×</span>`;
    if (!otherVal || !feroVal) return "";
    const ratio = otherVal / feroVal;
    const isMem = metric === "peak_rss_mb";
    if (ratio >= 1.0) {
      const tip = isMem
        ? `Uses ${ratio.toFixed(2)}× more memory than Fero`
        : `Fero is ${ratio.toFixed(2)}× faster`;
      return `<span class="ratio-badge ratio-win" title="${tip}">${ratio.toFixed(2)}×</span>`;
    }
    const tip = isMem
      ? `Uses ${(1 / ratio).toFixed(2)}× less memory than Fero`
      : `Fero is ${(1 / ratio).toFixed(2)}× slower`;
    return `<span class="ratio-badge ratio-lose" title="${tip}">${ratio.toFixed(2)}×</span>`;
  }

  function renderEnv(meta) {
    const el = document.getElementById("env-bar");
    const m = meta.machine || {};
    const dt = meta.timestamp ? new Date(meta.timestamp).toLocaleString() : "—";
    const cores = m.physical_cores
      ? `${m.physical_cores}C / ${m.logical_cores || meta.cores || "?"}T`
      : `${m.logical_cores || meta.cores || "?"} threads`;
    const cacheParts = [];
    if (m.l2_cache_kb) cacheParts.push(`L2 ${(m.l2_cache_kb / 1024).toFixed(0)} MB`);
    if (m.l3_cache_kb) cacheParts.push(`L3 ${(m.l3_cache_kb / 1024).toFixed(0)} MB`);
    const clock = m.cpu_base_mhz ? ` @ ${(m.cpu_base_mhz / 1000).toFixed(2)} GHz` : "";
    el.innerHTML = [
      `<span><strong>CPU:</strong> ${escapeHtml(m.cpu || meta.cpu || "Unknown")} (${cores}${clock})</span>`,
      cacheParts.length ? `<span><strong>Cache:</strong> ${escapeHtml(cacheParts.join(" / "))}</span>` : "",
      (m.ram_gb || meta.ram_gb) ? `<span><strong>RAM:</strong> ${m.ram_gb || meta.ram_gb} GB</span>` : "",
      `<span><strong>OS:</strong> ${escapeHtml(meta.os || m.os || "Unknown")}</span>`,
      `<span><strong>Methodology:</strong> ${meta.warmup || 1} warmup + ${meta.runs || 5} timed runs (median)</span>`,
      `<span><strong>Updated:</strong> ${escapeHtml(dt)}</span>`,
    ].filter(Boolean).join("");
  }

  function renderLegend(langs, meta) {
    const el = document.getElementById("legend");
    el.innerHTML = langs.map((l) =>
      `<span class="legend-item"><span class="lang-dot" style="background:${LANG_COLORS[l]}"></span>${escapeHtml(meta.languages[l].label)}</span>`
    ).join("");
  }

  function renderSummary(langs, meta, summary) {
    const el = document.getElementById("summary-grid");
    const cards = [];

    // Fero baseline card
    const feroWins = data.benchmarks.filter((b) => {
      const fr = b.results.fero;
      if (!fr || !fr.median_ms) return false;
      const fastest = Math.min(...langs.map((l) => b.results[l]?.median_ms || Infinity));
      return fr.median_ms <= fastest * 1.05;
    }).length;
    cards.push(`
      <div class="kpi-card highlight">
        <div class="kpi-head">
          <span><span class="lang-dot" style="background:${LANG_COLORS.fero}"></span>Fero Baseline</span>
          <span>${data.benchmarks.length} scenarios</span>
        </div>
        <div class="kpi-val" style="color:var(--fero)">1.00×</div>
        <div class="kpi-sub">Top-tier (within 5% of fastest) on ${feroWins}/${data.benchmarks.length} tests</div>
      </div>
    `);

    for (const l of langs) {
      if (l === "fero") continue;
      const s = summary[l] || {};
      const g = s.geomean_vs_fero;
      const faster = g && g >= 1.0;
      const valText = g ? `${g.toFixed(2)}×` : "—";
      const desc = !g
        ? "No data"
        : faster
          ? `Fero is <strong>${g.toFixed(2)}× faster</strong> (geomean)`
          : `${meta.languages[l].label} is <strong>${(1 / g).toFixed(2)}× faster</strong> (geomean)`;
      cards.push(`
        <div class="kpi-card">
          <div class="kpi-head">
            <span><span class="lang-dot" style="background:${LANG_COLORS[l]}"></span>Fero vs ${escapeHtml(meta.languages[l].label)}</span>
          </div>
          <div class="kpi-val" style="color:${faster ? "var(--win)" : "var(--lose)"}">${valText}</div>
          <div class="kpi-sub">${desc}</div>
        </div>
      `);
    }
    el.innerHTML = cards.join("");
  }

  function renderGeomeanChart(langs, meta, summary) {
    const el = document.getElementById("geomean-chart");
    const vals = langs.map((l) => summary[l]?.geomean_vs_fero || 0);
    const maxV = Math.max(1.5, ...vals);
    el.innerHTML = langs.map((l) => {
      const g = summary[l]?.geomean_vs_fero;
      const pct = g ? Math.max(2, (g / maxV) * 100) : 0;
      const isFero = l === "fero";
      const label = meta.languages[l].label;
      const cats = summary[l]?.by_category_vs_fero || {};
      const tip = Object.entries(cats).map(([k, v]) => `${CAT_LABELS[k] || k}: ${v?.toFixed(2)}×`).join(" · ");
      return `
        <div class="bar-row" title="${escapeHtml(tip)}">
          <div class="bar-label ${isFero ? "is-fero" : ""}">${escapeHtml(label)}</div>
          <div class="bar-track">
            <div class="bar-fill ${isFero ? "is-fero" : ""}" style="width:${pct.toFixed(1)}%;background:${LANG_COLORS[l]}"></div>
          </div>
          <div class="bar-metric">
            ${g ? g.toFixed(2) + "×" : "—"}
            ${isFero ? `<span class="ratio-badge ratio-base">base</span>` : g >= 1 ? `<span class="ratio-badge ratio-win">Fero faster</span>` : `<span class="ratio-badge ratio-lose">${escapeHtml(label)} faster</span>`}
          </div>
        </div>
      `;
    }).join("");
  }

  function filteredBenchmarks() {
    if (activeCat === "all") return data.benchmarks;
    return data.benchmarks.filter((b) => b.category === activeCat);
  }

  function scalePct(val, maxVal) {
    if (val === null || val === undefined || val <= 0 || maxVal <= 0) return 0;
    if (activeScale === "log") {
      const num = Math.log10(val + 1);
      const den = Math.log10(maxVal + 1);
      return den > 0 ? Math.max(2, (num / den) * 100) : 0;
    }
    return Math.max(2, (val / maxVal) * 100);
  }

  function renderCharts(langs, meta) {
    const el = document.getElementById("charts-grid");
    const list = filteredBenchmarks();
    el.innerHTML = list.map((b) => {
      const values = langs.map((l) => metricOf(b, l, activeMetric)).filter((v) => v !== null && v > 0);
      const maxVal = values.length ? Math.max(...values) : 1;
      const feroBase = metricOf(b, "fero", activeMetric);
      const rows = langs.map((l) => {
        const v = metricOf(b, l, activeMetric);
        const isFero = l === "fero";
        const pct = scalePct(v, maxVal);
        const badge = (activeMetric === "median_ms" || activeMetric === "peak_rss_mb")
          ? ratioBadge(v, feroBase, isFero, activeMetric)
          : "";
        return `
          <div class="bar-row">
            <div class="bar-label ${isFero ? "is-fero" : ""}">${escapeHtml(meta.languages[l].label)}</div>
            <div class="bar-track">
              <div class="bar-fill ${isFero ? "is-fero" : ""}" style="width:${pct.toFixed(1)}%;background:${LANG_COLORS[l]}"></div>
            </div>
            <div class="bar-metric">${fmtVal(activeMetric, v)}${badge}</div>
          </div>
        `;
      }).join("");
      return `
        <article class="bench-card">
          <div class="bench-card-head">
            <div>
              <h3>${escapeHtml(b.name)}</h3>
              <p class="bench-desc">${escapeHtml(b.description)}</p>
            </div>
            <span class="cat-pill">${escapeHtml(CAT_LABELS[b.category] || b.category)}</span>
          </div>
          ${rows}
        </article>
      `;
    }).join("");
  }

  function renderTable(langs, meta) {
    const tbl = document.getElementById("results-table");
    const list = filteredBenchmarks();
    const thead = `
      <thead>
        <tr>
          <th>Benchmark</th>
          <th>Category</th>
          ${langs.map((l) => `<th><span class="lang-dot" style="background:${LANG_COLORS[l]}"></span>${escapeHtml(meta.languages[l].label)}</th>`).join("")}
        </tr>
      </thead>
    `;
    const tbody = list.map((b) => {
      const feroMs = b.results.fero?.median_ms;
      const best = Math.min(...langs.map((l) => {
        const v = metricOf(b, l, activeMetric);
        return v !== null && v > 0 ? v : Infinity;
      }));
      const cols = langs.map((l) => {
        const r = b.results[l];
        if (!r || r.error) return `<td class="mono">—</td>`;
        const v = metricOf(b, l, activeMetric);
        const isFastest = v !== null && v > 0 && v <= best * 1.001;
        const cls = ["mono", l === "fero" ? "fero-col" : "", isFastest ? "fastest" : ""].filter(Boolean).join(" ");
        let sub = "";
        if (activeMetric === "median_ms") {
          const ratioStr = l === "fero" ? "1.00×" : (feroMs ? `${(r.median_ms / feroMs).toFixed(2)}×` : "");
          sub = `<span class="sub-num">±${r.stddev_ms.toFixed(1)} · ${ratioStr}</span>`;
        } else if (activeMetric === "peak_rss_mb") {
          const feroMem = b.results.fero?.peak_rss_mb;
          if (v && feroMem) {
            const ratioStr = l === "fero" ? "1.00×" : `${(v / feroMem).toFixed(2)}×`;
            sub = `<span class="sub-num">${ratioStr}</span>`;
          }
        }
        return `<td class="${cls}">${fmtVal(activeMetric, v)}${sub}</td>`;
      }).join("");
      return `
        <tr>
          <td><strong>${escapeHtml(b.name)}</strong><span class="sub-num">${escapeHtml(b.id)}</span></td>
          <td><span class="cat-pill">${escapeHtml(CAT_LABELS[b.category] || b.category)}</span></td>
          ${cols}
        </tr>
      `;
    }).join("");
    tbl.innerHTML = thead + `<tbody>${tbody}</tbody>`;
  }

  function renderToolchains(langs, meta) {
    const el = document.getElementById("toolchains-grid");
    el.innerHTML = langs.map((l) => {
      const info = meta.languages[l];
      const libs = Array.isArray(info.libraries) ? info.libraries : [];
      const libsHtml = libs.length > 0
        ? libs.map((item) => `${escapeHtml(item.lib)} <span style="opacity:0.75">(${escapeHtml((item.benchmarks || []).join(", "))})</span>`).join(" · ")
        : "Standard library only";
      return `
        <div class="tc-item">
          <strong><span class="lang-dot" style="background:${LANG_COLORS[l]}"></span>${escapeHtml(info.label)}</strong>
          <code>${escapeHtml(info.version || "—")}</code>
          <code>Flags: ${escapeHtml(info.flags || "—")}</code>
          <code>Libraries: ${libsHtml}</code>
        </div>
      `;
    }).join("");
  }

  function renderAll() {
    if (!data) return;
    const langs = Object.keys(data.meta.languages);
    renderEnv(data.meta);
    renderLegend(langs, data.meta);
    renderSummary(langs, data.meta, data.summary || {});
    renderGeomeanChart(langs, data.meta, data.summary || {});
    renderCharts(langs, data.meta);
    renderTable(langs, data.meta);
    renderToolchains(langs, data.meta);
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function loadReport(relPath) {
    const url = `results/${relPath}`;
    document.getElementById("json-link").href = url;
    document.getElementById("json-link").textContent = url;
    const resp = await fetch(url, { cache: "no-store" });
    if (!resp.ok) throw new Error(`Failed to fetch ${url}: HTTP ${resp.status}`);
    data = await resp.json();
    renderAll();
  }

  async function init() {
    // Bind controls
    document.getElementById("category-tabs").addEventListener("click", (ev) => {
      const btn = ev.target.closest(".tab");
      if (!btn) return;
      document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeCat = btn.dataset.cat;
      renderAll();
    });
    document.getElementById("metric-select").addEventListener("change", (ev) => {
      activeMetric = ev.target.value;
      renderAll();
    });
    document.getElementById("scale-select").addEventListener("change", (ev) => {
      activeScale = ev.target.value;
      renderAll();
    });

    const histBar = document.getElementById("history-bar");
    const verSel = document.getElementById("filter-version");
    const platSel = document.getElementById("filter-platform");
    const runSel = document.getElementById("run-selector");
    const countEl = document.getElementById("history-count");

    let allRuns = [];
    function fmtVersion(v) {
      return String(v || "").replace(/^fero\b/i, "Fero");
    }
    function fmtPlatformShort(p) {
      return String(p || "")
        .replace(/\s*\(Build [^)]+\)/i, "")
        .replace(/[()]/g, "")
        .replace(/\s+/g, " ")
        .trim();
    }
    function fmtRunLabel(r, isLatest) {
      const dt = r.timestamp ? new Date(r.timestamp).toLocaleString() : r.file.replace("history/", "").replace(".json", "");
      const parts = [dt];
      if (r.fero_version) parts.push(fmtVersion(r.fero_version));
      if (r.platform) parts.push(fmtPlatformShort(r.platform));
      return parts.join(" · ") + (isLatest ? " (latest)" : "");
    }

    function syncLatestSelectStyle() {
      const latestFile = allRuns.length > 0 ? allRuns[0].file : "";
      runSel.classList.toggle("is-latest", Boolean(latestFile && runSel.value === latestFile));
    }

    function applyRunFilters(autoLoad) {
      const wantVer = verSel.value;
      const wantPlat = platSel.value;
      const filtered = allRuns.filter((r) =>
        (wantVer === "all" || r.fero_version === wantVer) &&
        (wantPlat === "all" || r.platform === wantPlat)
      );
      if (!filtered.length) {
        runSel.innerHTML = `<option value="">No matching runs</option>`;
        runSel.classList.remove("is-latest");
        countEl.textContent = `0 / ${allRuns.length} snapshots`;
        return;
      }
      const latestFile = allRuns.length > 0 ? allRuns[0].file : "";
      runSel.innerHTML = filtered.map((r) => {
        const isLatest = r.file === latestFile;
        const attrs = isLatest ? ` class="latest-run" style="font-weight:700"` : "";
        return `<option value="${escapeHtml(r.file)}"${attrs}>${escapeHtml(fmtRunLabel(r, isLatest))}</option>`;
      }).join("");
      syncLatestSelectStyle();
      countEl.textContent = `${filtered.length} / ${allRuns.length} snapshot${allRuns.length === 1 ? "" : "s"}`;
      if (autoLoad) {
        loadReport(filtered[0].file).catch((e) => {
          document.getElementById("env-bar").textContent = `Could not load benchmark results: ${e.message}`;
        });
      }
    }

    let loaded = false;
    try {
      const mr = await fetch("results/manifest.json", { cache: "no-store" });
      if (mr.ok) {
        const manifest = await mr.json();
        if (Array.isArray(manifest.runs) && manifest.runs.length > 0) {
          allRuns = manifest.runs;
        } else if (Array.isArray(manifest.history) && manifest.history.length > 0) {
          allRuns = manifest.history.map((h) => ({ file: h, timestamp: "", fero_version: "unknown", platform: "Unknown" }));
        }
        if (allRuns.length > 0) {
          const versions = [...new Set(allRuns.map((r) => r.fero_version).filter(Boolean))];
          const platforms = [...new Set(allRuns.map((r) => r.platform).filter(Boolean))];
          verSel.innerHTML = `<option value="all">All versions (${versions.length})</option>` +
            versions.map((v) => `<option value="${escapeHtml(v)}">${escapeHtml(fmtVersion(v))}</option>`).join("");
          platSel.innerHTML = `<option value="all">All platforms (${platforms.length})</option>` +
            platforms.map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join("");
          verSel.addEventListener("change", () => applyRunFilters(true));
          platSel.addEventListener("change", () => applyRunFilters(true));
          runSel.addEventListener("change", () => {
            syncLatestSelectStyle();
            if (runSel.value) loadReport(runSel.value);
          });
          histBar.hidden = false;
          applyRunFilters(false);
          await loadReport(allRuns[0].file);
          loaded = true;
        }
      }
    } catch {
      // Fallback to latest.json
    }

    if (!loaded) {
      try {
        await loadReport("latest.json");
      } catch (e) {
        document.getElementById("env-bar").textContent = `Could not load benchmark results: ${e.message}`;
      }
    }
  }

  init();
})();
