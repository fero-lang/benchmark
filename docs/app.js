(() => {
  const LANG_VAR = {
    fero: "--fero",
    rust: "--rust",
    go: "--go",
    cpp: "--cpp",
    node: "--node",
    java: "--java",
  };

  const CAT_ORDER = ["cpu", "memory", "concurrency", "io"];
  const CAT_SHORT = {
    cpu: "CPU",
    memory: "Memory",
    concurrency: "Concurrency",
    io: "I/O",
    compile: "Compile",
  };
  const INC_ORDER = ["inc_cold", "inc_single_edit", "inc_early_cutoff", "inc_abi_change"];
  const INC_SHORT = {
    inc_cold: "Cold (~25k)",
    inc_single_edit: "Single 1-Line",
    inc_early_cutoff: "Early Cutoff",
    inc_abi_change: "ABI Change",
  };

  const METRIC_INFO = {
    median_ms: {
      label: "Execution Time",
      unit: "ms",
      hint: "Lower is better · Median wall time across 5 runs (verified by identical checksum)",
      overallTitle: "Overall Execution Speed Relative to Fero",
      overallDesc: "Geometric mean of execution time vs Fero (> 1.00× means Fero runs faster).",
      catTitle: "Execution Speed by Category (vs Fero)",
      betterWord: "faster",
      worseWord: "faster",
    },
    compile_ms: {
      label: "Compile Time",
      unit: "ms",
      hint: "Lower is better · Cold build of benchmark & dependencies (core stdlib prebuilt)",
      overallTitle: "Overall Compile Speed Relative to Fero",
      overallDesc: "Geometric mean of cold compile time vs Fero (> 1.00× means Fero compiles faster; JIT excluded).",
      catTitle: "Compile Speed by Category (vs Fero)",
      betterWord: "faster to compile",
      worseWord: "faster to compile",
    },
    incremental: {
      label: "Incremental Compile",
      unit: "ms",
      hint: "Lower is better · Median end-to-end build time across 5 real edits on ~20–25k LOC projects (verified by runtime checksum)",
      overallTitle: "Overall Incremental Compile Speed Relative to Fero",
      overallDesc: "Geometric mean across all compile scenarios vs Fero (> 1.00× means Fero compiles faster; JIT excluded).",
      catTitle: "Compile Speed by Scenario (vs Fero)",
      betterWord: "faster to compile",
      worseWord: "faster to compile",
    },
    peak_rss_mb: {
      label: "Peak Memory",
      unit: "MB",
      hint: "Lower is better · Median peak resident set size (RSS) across timed runs",
      overallTitle: "Overall Memory Efficiency Relative to Fero",
      overallDesc: "Geometric mean of peak RSS vs Fero (> 1.00× means the other language uses more RAM than Fero).",
      catTitle: "Peak Memory by Category (vs Fero)",
      betterWord: "less memory",
      worseWord: "less memory",
    },
    binary_kb: {
      label: "Binary Size",
      unit: "KB",
      hint: "Lower is better · Stripped executable size (Node.js/Java report script/bytecode size)",
      overallTitle: "Overall Binary Size Relative to Fero",
      overallDesc: "Geometric mean of artifact size vs Fero (> 1.00× means larger than Fero).",
      catTitle: "Binary Size by Category (vs Fero)",
      betterWord: "smaller",
      worseWord: "smaller",
    },
  };

  const METRIC_ALIAS = {
    median_ms: "median_ms",
    execution: "median_ms",
    runtime: "median_ms",
    compile_ms: "compile_ms",
    compile: "compile_ms",
    incremental: "incremental",
    peak_rss_mb: "peak_rss_mb",
    memory: "peak_rss_mb",
    binary_kb: "binary_kb",
    binary: "binary_kb",
  };

  function resolveMetricParam() {
    const params = new URLSearchParams(window.location.search);
    const raw = (params.get("metric") || "").trim().toLowerCase();
    return METRIC_ALIAS[raw] || "median_ms";
  }

  let data = null;
  let activeCat = "all";
  let activeMetric = resolveMetricParam();
  let activeScale = "linear";
  let searchQuery = "";
  let sortCol = null;
  let sortAsc = true;
  let overallChart = null;
  let categoryChart = null;

  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#888";
  }

  function langColor(lang) {
    return cssVar(LANG_VAR[lang] || "--accent");
  }

  function setSelectValue(el, val) {
    if (!el) return;
    el.setAttribute("value", val);
    el.value = val;
    queueMicrotask(() => {
      el.value = val;
    });
  }

  // Theme selector (auto / light / dark, synchronized with Shoelace .sl-theme-dark)
  function isDarkActive(mode) {
    if (mode === "dark") return true;
    if (mode === "light") return false;
    return Boolean(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  }

  function applyTheme(mode) {
    if (mode === "light" || mode === "dark") {
      document.documentElement.setAttribute("data-theme", mode);
    } else {
      document.documentElement.removeAttribute("data-theme");
      mode = "auto";
    }
    document.documentElement.classList.toggle("sl-theme-dark", isDarkActive(mode));
    const sel = document.getElementById("theme-select");
    setSelectValue(sel, mode);
    const ic = document.getElementById("theme-icon");
    if (ic) {
      ic.setAttribute("name", mode === "light" ? "sun" : mode === "dark" ? "moon" : "circle-half");
    }
    if (data) renderAll();
  }

  applyTheme(localStorage.getItem("fero-theme") || "auto");
  const themeSel = document.getElementById("theme-select");
  if (themeSel) {
    themeSel.addEventListener("sl-change", () => {
      const mode = themeSel.value || "auto";
      if (mode === "auto") localStorage.removeItem("fero-theme");
      else localStorage.setItem("fero-theme", mode);
      applyTheme(mode);
    });
  }
  if (window.matchMedia) {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      if (!localStorage.getItem("fero-theme")) applyTheme("auto");
    });
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtVal(metric, val) {
    if (val === null || val === undefined) return "—";
    if (metric === "median_ms") return val < 10 ? `${val.toFixed(2)} ms` : `${val.toFixed(1)} ms`;
    if (metric === "peak_rss_mb") return `${val.toFixed(1)} MB`;
    if (metric === "compile_ms" || metric === "incremental") {
      if (val === 0) return "JIT";
      return val >= 1000 ? `${(val / 1000).toFixed(2)} s` : `${val.toFixed(0)} ms`;
    }
    if (metric === "binary_kb") {
      return val >= 1024 ? `${(val / 1024).toFixed(2)} MB` : `${val.toFixed(0)} KB`;
    }
    return String(val);
  }

  function activeBenchList() {
    if (!data) return [];
    if (activeMetric === "incremental") {
      return Array.isArray(data.compile_benchmarks) ? data.compile_benchmarks : [];
    }
    return Array.isArray(data.benchmarks) ? data.benchmarks : [];
  }

  function metricOf(bench, lang, metric) {
    const r = bench.results[lang];
    if (!r || r.error) return null;
    const field = metric === "incremental" ? "median_ms" : metric;
    const v = r[field];
    if (v === null || v === undefined) return null;
    return v;
  }

  function geomean(xs) {
    if (!xs.length) return null;
    const sumLog = xs.reduce((acc, x) => acc + Math.log(x), 0);
    return Math.exp(sumLog / xs.length);
  }

  function medianNum(xs) {
    if (!xs.length) return null;
    const s = xs.slice().sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  }

  function computeMetricSummary(langs, metric) {
    const out = {};
    const list = activeBenchList();
    const isInc = metric === "incremental";
    const groupKeys = isInc ? INC_ORDER : CAT_ORDER;
    for (const l of langs) {
      const ratios = [];
      const byCat = {};
      const rawVals = [];
      let wins = 0;
      let totalValid = 0;

      for (const b of list) {
        const fv = metricOf(b, "fero", metric);
        const lv = metricOf(b, l, metric);
        if (lv !== null && lv > 0) {
          rawVals.push(lv);
          totalValid += 1;
          const positiveVals = langs
            .map((x) => metricOf(b, x, metric))
            .filter((x) => x !== null && x > 0);
          if (positiveVals.length && lv <= Math.min(...positiveVals) * 1.05) {
            wins += 1;
          }
        }
        if (fv !== null && fv > 0 && lv !== null && lv > 0) {
          const ratio = lv / fv;
          ratios.push(ratio);
          const gk = isInc ? b.id : b.category;
          if (!byCat[gk]) byCat[gk] = [];
          byCat[gk].push(ratio);
        }
      }

      const byCatGeo = {};
      for (const c of groupKeys) {
        if (byCat[c] && byCat[c].length) {
          byCatGeo[c] = geomean(byCat[c]);
        }
      }
      const sumVal = rawVals.reduce((a, b) => a + b, 0);
      out[l] = {
        geomean: l === "fero" ? (rawVals.length ? 1.0 : null) : geomean(ratios),
        byCat: byCatGeo,
        sum: rawVals.length ? sumVal : null,
        median: medianNum(rawVals),
        count: totalValid,
        wins,
      };
    }
    return out;
  }

  function ratioBadge(otherVal, feroVal, isFero, metric) {
    if (isFero) return `<span class="ratio-badge ratio-base">1.00×</span>`;
    if (!otherVal || otherVal <= 0 || !feroVal || feroVal <= 0) return "";
    const ratio = otherVal / feroVal;
    const cls = ratio >= 1.0 ? "ratio-win" : "ratio-lose";
    const info = METRIC_INFO[metric];
    const tip = ratio >= 1.0
      ? `Fero is ${ratio.toFixed(2)}× ${info.betterWord}`
      : `Other is ${(1 / ratio).toFixed(2)}× ${info.worseWord}`;
    return `<sl-tooltip content="${escapeHtml(tip)}" hoist><span class="ratio-badge ${cls}">${ratio.toFixed(2)}×</span></sl-tooltip>`;
  }

  function envChip(icon, label, value) {
    return `<sl-tag class="env-chip" size="medium"><sl-icon name="${icon}"></sl-icon><span><strong>${label}:</strong> ${escapeHtml(value)}</span></sl-tag>`;
  }

  function renderEnv(meta) {
    const el = document.getElementById("env-bar");
    const m = meta.machine || {};
    const dt = meta.timestamp ? new Date(meta.timestamp).toLocaleString() : "—";
    const cores = m.physical_cores
      ? `${m.physical_cores}C / ${m.logical_cores || meta.cores || "?"}T`
      : `${m.logical_cores || meta.cores || "?"}T`;
    const cacheParts = [];
    if (m.l2_cache_kb) cacheParts.push(`L2 ${(m.l2_cache_kb / 1024).toFixed(0)} MB`);
    if (m.l3_cache_kb) cacheParts.push(`L3 ${(m.l3_cache_kb / 1024).toFixed(0)} MB`);
    const clock = m.cpu_base_mhz ? ` @ ${(m.cpu_base_mhz / 1000).toFixed(2)} GHz` : "";
    el.innerHTML = [
      envChip("cpu", "CPU", `${m.cpu || meta.cpu || "Unknown"} (${cores}${clock})`),
      cacheParts.length ? envChip("layers", "Cache", cacheParts.join(" / ")) : "",
      (m.ram_gb || meta.ram_gb) ? envChip("memory", "RAM", `${m.ram_gb || meta.ram_gb} GB`) : "",
      envChip("hdd", "OS", meta.os || m.os || "Unknown"),
      envChip("speedometer2", "Runs", `${meta.warmup || 1} warmup + ${meta.runs || 5} timed`),
      envChip("clock-history", "Updated", dt),
    ].filter(Boolean).join("");
  }

  function renderLegend(langs, meta) {
    const el = document.getElementById("legend");
    el.innerHTML = langs.map((l) =>
      `<span class="legend-item"><span class="lang-dot" style="background:var(${LANG_VAR[l]})"></span>${escapeHtml(meta.languages[l].label)}</span>`
    ).join("");
  }

  function fmtAggStat(metric, st) {
    if (!st || st.count === 0) return (metric === "compile_ms" || metric === "incremental") ? "JIT (no AOT step)" : "No data";
    if (metric === "compile_ms" || metric === "incremental") return `Total ${fmtVal(metric, st.sum)} (${st.count} scenarios)`;
    if (metric === "peak_rss_mb") return `Median ${fmtVal("peak_rss_mb", st.median)}`;
    if (metric === "binary_kb") return `Median ${fmtVal("binary_kb", st.median)}`;
    return `Total ${st.sum >= 1000 ? (st.sum / 1000).toFixed(2) + " s" : st.sum.toFixed(0) + " ms"}`;
  }

  function renderSummary(langs, meta, msum) {
    const el = document.getElementById("summary-grid");
    const cards = [];

    const fs = msum.fero;
    const feroSub = activeMetric === "compile_ms"
      ? `Total <strong>${fmtVal("compile_ms", fs.sum)}</strong> across ${fs.count} cold builds`
      : activeMetric === "incremental"
        ? (fs.count ? `Total <strong>${fmtVal("incremental", fs.sum)}</strong> across ${fs.count} compile scenarios` : "No incremental compile data in this snapshot")
        : activeMetric === "peak_rss_mb"
          ? `Median <strong>${fmtVal("peak_rss_mb", fs.median)}</strong> · Top-tier ${fs.wins}/${fs.count}`
          : activeMetric === "binary_kb"
            ? `Median <strong>${fmtVal("binary_kb", fs.median)}</strong> stripped binary`
            : `Top-tier (≤5%) on <strong>${fs.wins}/${data.benchmarks.length}</strong> tests`;

    cards.push(`
      <div class="kpi-card highlight" style="--card-accent:var(--fero)">
        <div class="kpi-head">
          <span class="kpi-head-left"><span class="lang-dot" style="background:var(--fero)"></span>Fero</span>
          <sl-tag class="kpi-pill" variant="warning" size="small" pill>baseline</sl-tag>
        </div>
        <div class="kpi-val" style="color:var(--fero)">1.00×</div>
        <div class="kpi-sub">${feroSub}</div>
      </div>
    `);

    for (const l of langs) {
      if (l === "fero") continue;
      const st = msum[l];
      const g = st.geomean;
      const label = meta.languages[l].label;
      let valText = "—";
      let color = "var(--muted)";
      let desc = fmtAggStat(activeMetric, st);
      let pillHtml = "";

      if (g !== null) {
        valText = `${g.toFixed(2)}×`;
        const feroBetter = g >= 1.0;
        color = feroBetter ? "var(--win)" : "var(--lose)";
        pillHtml = feroBetter
          ? `<sl-tag class="kpi-pill" variant="success" size="small" pill>Fero leads</sl-tag>`
          : "";
        if (activeMetric === "compile_ms" || activeMetric === "incremental") {
          desc = feroBetter
            ? `Fero <strong>${g.toFixed(2)}× faster</strong> · ${fmtVal(activeMetric, st.sum)} total`
            : `${label} <strong>${(1 / g).toFixed(2)}× faster</strong> · ${fmtVal(activeMetric, st.sum)} total`;
        } else if (activeMetric === "peak_rss_mb") {
          desc = feroBetter
            ? `Uses <strong>${g.toFixed(2)}× more</strong> RAM · med ${fmtVal("peak_rss_mb", st.median)}`
            : `Uses <strong>${(1 / g).toFixed(2)}× less</strong> RAM · med ${fmtVal("peak_rss_mb", st.median)}`;
        } else if (activeMetric === "binary_kb") {
          const note = l === "node" ? "script" : l === "java" ? ".class" : "med " + fmtVal("binary_kb", st.median);
          desc = feroBetter
            ? `<strong>${g.toFixed(2)}× larger</strong> · ${note}`
            : `<strong>${(1 / g).toFixed(2)}× smaller</strong> · ${note}`;
        } else {
          desc = feroBetter
            ? `Fero is <strong>${g.toFixed(2)}× faster</strong> (geomean)`
            : `${label} is <strong>${(1 / g).toFixed(2)}× faster</strong> (geomean)`;
        }
      }

      cards.push(`
        <div class="kpi-card" style="--card-accent:var(${LANG_VAR[l]})">
          <div class="kpi-head">
            <span class="kpi-head-left"><span class="lang-dot" style="background:var(${LANG_VAR[l]})"></span>vs ${escapeHtml(label)}</span>
            ${pillHtml}
          </div>
          <div class="kpi-val" style="color:${color}">${valText}</div>
          <div class="kpi-sub">${desc}</div>
        </div>
      `);
    }
    el.innerHTML = cards.join("");
  }

  const overallOverlayPlugin = {
    id: "overallOverlay",
    afterDatasetsDraw(chart) {
      const { ctx, scales, chartArea } = chart;
      if (!scales.x || !scales.y) return;
      const x1 = scales.x.getPixelForValue(1.0);
      if (x1 >= chartArea.left && x1 <= chartArea.right) {
        ctx.save();
        ctx.strokeStyle = cssVar("--fero");
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(x1, chartArea.top);
        ctx.lineTo(x1, chartArea.bottom);
        ctx.stroke();
        ctx.restore();
      }
      const meta = chart.getDatasetMeta(0);
      const ds = chart.data.datasets[0];
      ctx.save();
      ctx.font = '600 12px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = cssVar("--fg");
      ctx.textBaseline = "middle";
      meta.data.forEach((bar, idx) => {
        const v = ds.data[idx];
        const txt = v === null || v === undefined ? "JIT" : (v < 0.01 ? `${v.toFixed(3)}×` : `${v.toFixed(2)}×`);
        const rawX = v === null || v === undefined || !Number.isFinite(bar.x) ? chartArea.left + 8 : bar.x + 8;
        const xPos = Math.max(chartArea.left + 6, Math.min(rawX, chartArea.right - 50));
        ctx.fillText(txt, xPos, bar.y);
      });
      ctx.restore();
    },
  };

  function renderFallbackBars(containerId, langs, meta, msum) {
    const el = document.getElementById(containerId);
    const vals = langs.map((l) => msum[l]?.geomean || 0);
    const maxV = Math.max(1.5, ...vals);
    el.hidden = false;
    el.innerHTML = langs.map((l) => {
      const g = msum[l]?.geomean;
      const pct = g ? Math.max(2, (g / maxV) * 100) : 0;
      const isFero = l === "fero";
      const label = meta.languages[l].label;
      return `
        <div class="bar-row">
          <div class="bar-label ${isFero ? "is-fero" : ""}">${escapeHtml(label)}</div>
          <div class="bar-track">
            <div class="bar-fill ${isFero ? "is-fero" : ""}" style="width:${pct.toFixed(1)}%;background:var(${LANG_VAR[l]})"></div>
          </div>
          <div class="bar-metric">${g ? g.toFixed(2) + "×" : "JIT"}</div>
        </div>
      `;
    }).join("");
  }

  function renderOverviewCharts(langs, meta, msum) {
    const info = METRIC_INFO[activeMetric];
    document.getElementById("metric-hint").textContent = info.hint;
    document.getElementById("overall-title").textContent = info.overallTitle;
    document.getElementById("overall-desc").textContent = info.overallDesc;
    document.getElementById("category-title").textContent = info.catTitle;

    const overallCanvas = document.getElementById("overall-canvas");
    const catCanvas = document.getElementById("category-canvas");
    const overallFallback = document.getElementById("overall-fallback");
    const catFallback = document.getElementById("category-fallback");

    if (typeof window.Chart === "undefined") {
      overallCanvas.hidden = true;
      catCanvas.hidden = true;
      renderFallbackBars("overall-fallback", langs, meta, msum);
      catFallback.hidden = false;
      catFallback.innerHTML = `<p style="color:var(--muted);font-size:13px">Chart.js unavailable offline.</p>`;
      return;
    }

    overallCanvas.hidden = false;
    catCanvas.hidden = false;
    overallFallback.hidden = true;
    catFallback.hidden = true;

    const fg = cssVar("--fg");
    const muted = cssVar("--muted");
    const grid = cssVar("--grid");

    const labels = langs.map((l) => meta.languages[l].label);
    const values = langs.map((l) => msum[l]?.geomean ?? null);
    const colors = langs.map((l) => langColor(l));
    const posOverall = values.filter((v) => v !== null && v > 0);
    const maxOverall = Math.max(1.5, ...posOverall);
    const minOverall = Math.min(1.0, ...posOverall);
    const useOverallLog = maxOverall >= 10 || minOverall < 0.1;
    const logMinOverall = Math.pow(10, Math.floor(Math.log10(Math.max(minOverall, 0.001))));
    const fmtTick = (v) => {
      const n = Number(v);
      if (n >= 10) return `${n.toFixed(0)}×`;
      if (n >= 1) return `${n.toFixed(1).replace(/\.0$/, "")}×`;
      return `${n}×`;
    };

    if (overallChart) overallChart.destroy();
    overallChart = new Chart(overallCanvas.getContext("2d"), {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Ratio vs Fero",
            data: values,
            backgroundColor: colors,
            borderRadius: 6,
            barPercentage: 0.7,
          },
        ],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 280 },
        layout: { padding: { right: 58 } },
        plugins: {
          legend: { display: false },
          tooltip: {
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label(ctx) {
                const l = langs[ctx.dataIndex];
                const st = msum[l];
                if (!st || st.geomean === null) return ` ${meta.languages[l].label}: JIT / N/A`;
                const agg = fmtAggStat(activeMetric, st);
                return ` ${st.geomean.toFixed(2)}× vs Fero (${agg})`;
              },
            },
          },
        },
        scales: {
          x: {
            type: useOverallLog ? "logarithmic" : "linear",
            min: useOverallLog ? logMinOverall : 0,
            suggestedMax: useOverallLog ? undefined : maxOverall * 1.15,
            grid: { color: grid },
            ticks: {
              color: muted,
              font: { family: '"JetBrains Mono", monospace', size: 11.5 },
              callback: fmtTick,
            },
          },
          y: {
            grid: { display: false },
            ticks: {
              color: fg,
              font: { family: '"Inter", sans-serif', weight: "600", size: 12.5 },
            },
          },
        },
      },
      plugins: [overallOverlayPlugin],
    });

    const activeLangs = langs.filter((l) => msum[l]?.geomean !== null);
    const isInc = activeMetric === "incremental";
    const groupOrder = isInc ? INC_ORDER : CAT_ORDER;
    const groupLabels = isInc ? INC_SHORT : CAT_SHORT;
    const allCatVals = [];
    for (const l of activeLangs) {
      for (const c of groupOrder) {
        const v = msum[l]?.byCat?.[c];
        if (v && v > 0) allCatVals.push(v);
      }
    }
    const maxCat = Math.max(1.5, ...allCatVals);
    const minCat = Math.min(1.0, ...allCatVals);
    const useCatLog = maxCat >= 8 || minCat < 0.1;
    const logMinCat = Math.pow(10, Math.floor(Math.log10(Math.max(minCat, 0.001))));

    const catDatasets = activeLangs.map((l) => ({
      label: meta.languages[l].label,
      data: groupOrder.map((c) => {
        const v = msum[l]?.byCat?.[c];
        return v ? Number(v.toFixed(3)) : null;
      }),
      backgroundColor: langColor(l),
      borderRadius: 5,
    }));

    if (categoryChart) categoryChart.destroy();
    categoryChart = new Chart(catCanvas.getContext("2d"), {
      type: "bar",
      data: {
        labels: groupOrder.map((c) => groupLabels[c] || c),
        datasets: catDatasets,
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 280 },
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              color: muted,
              boxWidth: 10,
              boxHeight: 10,
              usePointStyle: true,
              pointStyle: "circle",
              padding: 14,
              font: { family: '"Inter", sans-serif', size: 12 },
            },
          },
          tooltip: {
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label(ctx) {
                const v = ctx.parsed.y;
                if (v === null || v === undefined) return "";
                return ` ${ctx.dataset.label}: ${v.toFixed(2)}× vs Fero`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: fg, font: { family: '"Inter", sans-serif', weight: "600", size: 12.5 } },
          },
          y: {
            type: useCatLog ? "logarithmic" : "linear",
            min: useCatLog ? logMinCat : 0,
            grid: { color: grid },
            ticks: {
              color: muted,
              font: { family: '"JetBrains Mono", monospace', size: 11.5 },
              callback: fmtTick,
            },
          },
        },
      },
    });
  }

  function filteredBenchmarks() {
    const base = activeBenchList();
    let list = (activeMetric === "incremental" || activeCat === "all")
      ? base
      : base.filter((b) => b.category === activeCat);
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((b) =>
        b.name.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q) ||
        (b.description || "").toLowerCase().includes(q)
      );
    }
    return list;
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
    if (!list.length) {
      const msg = activeMetric === "incremental" && !searchQuery.trim()
        ? "This historical snapshot does not include incremental compile benchmarks."
        : `No benchmarks match "<strong>${escapeHtml(searchQuery)}</strong>".`;
      el.innerHTML = `<div class="empty-state surface-card">${msg}</div>`;
      return;
    }
    el.innerHTML = list.map((b) => {
      const values = langs.map((l) => metricOf(b, l, activeMetric)).filter((v) => v !== null && v > 0);
      const maxVal = values.length ? Math.max(...values) : 1;
      const feroBase = metricOf(b, "fero", activeMetric);
      const rows = langs.map((l) => {
        const v = metricOf(b, l, activeMetric);
        const isFero = l === "fero";
        const pct = scalePct(v, maxVal);
        const badge = ratioBadge(v, feroBase, isFero, activeMetric);
        return `
          <div class="bar-row">
            <div class="bar-label ${isFero ? "is-fero" : ""}">
              <span class="lang-dot" style="background:var(${LANG_VAR[l]})"></span>${escapeHtml(meta.languages[l].label)}
            </div>
            <div class="bar-track">
              <div class="bar-fill ${isFero ? "is-fero" : ""}" style="width:${pct.toFixed(1)}%;background:var(${LANG_VAR[l]})"></div>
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
            <sl-tag class="cat-tag" size="small" pill>${escapeHtml(CAT_SHORT[b.category] || b.category)}</sl-tag>
          </div>
          ${rows}
        </article>
      `;
    }).join("");
  }

  function renderTable(langs, meta) {
    const tbl = document.getElementById("results-table");
    const info = METRIC_INFO[activeMetric];
    document.getElementById("table-title").textContent = `Detailed Results — ${info.label}`;

    let list = filteredBenchmarks().slice();
    if (sortCol) {
      list.sort((a, b) => {
        if (sortCol === "_name") {
          return sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name);
        }
        if (sortCol === "_cat") {
          return sortAsc ? a.category.localeCompare(b.category) : b.category.localeCompare(a.category);
        }
        const av = metricOf(a, sortCol, activeMetric);
        const bv = metricOf(b, sortCol, activeMetric);
        const na = av === null || av <= 0 ? Infinity : av;
        const nb = bv === null || bv <= 0 ? Infinity : bv;
        return sortAsc ? na - nb : nb - na;
      });
    }

    const thCls = (key) => sortCol === key ? (sortAsc ? "sorted" : "sorted desc") : "";
    const thead = `
      <thead>
        <tr>
          <th data-sort="_name" class="${thCls("_name")}">Benchmark</th>
          <th data-sort="_cat" class="${thCls("_cat")}">Category</th>
          ${langs.map((l) => `<th data-sort="${l}" class="${thCls(l)}"><span class="lang-dot" style="background:var(${LANG_VAR[l]})"></span>${escapeHtml(meta.languages[l].label)}</th>`).join("")}
        </tr>
      </thead>
    `;
    const tbody = list.map((b) => {
      const feroVal = metricOf(b, "fero", activeMetric);
      const positiveVals = langs
        .map((l) => metricOf(b, l, activeMetric))
        .filter((v) => v !== null && v > 0);
      const best = positiveVals.length ? Math.min(...positiveVals) : Infinity;

      const cols = langs.map((l) => {
        const r = b.results[l];
        if (!r || r.error) return `<td class="mono">—</td>`;
        const v = metricOf(b, l, activeMetric);
        const isBest = v !== null && v > 0 && v <= best * 1.001;
        const cls = ["mono", l === "fero" ? "fero-col" : "", isBest ? "fastest" : ""].filter(Boolean).join(" ");
        let sub = "";
        if (activeMetric === "median_ms" || (activeMetric === "incremental" && v !== null && v > 0)) {
          const ratioStr = l === "fero" ? "1.00×" : (feroVal ? `${(r.median_ms / feroVal).toFixed(2)}×` : "");
          sub = `<span class="sub-num">±${r.stddev_ms.toFixed(1)} · ${ratioStr}</span>`;
        } else if (v !== null && v > 0 && feroVal && feroVal > 0) {
          const ratioStr = l === "fero" ? "1.00×" : `${(v / feroVal).toFixed(2)}×`;
          sub = `<span class="sub-num">${ratioStr}</span>`;
        }
        return `<td class="${cls}">${fmtVal(activeMetric, v)}${sub}</td>`;
      }).join("");
      return `
        <tr>
          <td><strong>${escapeHtml(b.name)}</strong><span class="sub-num">${escapeHtml(b.id)}</span></td>
          <td><sl-tag class="cat-tag" size="small" pill>${escapeHtml(CAT_SHORT[b.category] || b.category)}</sl-tag></td>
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
          <div class="tc-head">
            <strong><span class="lang-dot" style="background:var(${LANG_VAR[l]})"></span>${escapeHtml(info.label)}</strong>
          </div>
          <code>${escapeHtml(info.version || "—")}</code>
          <code><span class="tc-meta-label">Flags:</span> ${escapeHtml(info.flags || "—")}</code>
          <code><span class="tc-meta-label">Libraries:</span> ${libsHtml}</code>
        </div>
      `;
    }).join("");
  }

  function renderAll() {
    if (!data) return;
    const catTabs = document.getElementById("category-tabs");
    if (catTabs) catTabs.hidden = activeMetric === "incremental";
    const langs = Object.keys(data.meta.languages);
    const msum = computeMetricSummary(langs, activeMetric);
    renderEnv(data.meta);
    renderLegend(langs, data.meta);
    renderSummary(langs, data.meta, msum);
    renderOverviewCharts(langs, data.meta, msum);
    renderCharts(langs, data.meta);
    renderTable(langs, data.meta);
    renderToolchains(langs, data.meta);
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
    // Top-level Metric radio group (initialized from ?metric=... deep-link if present)
    const metricGroup = document.getElementById("metric-tabs");
    if (metricGroup) {
      setSelectValue(metricGroup, activeMetric);
      metricGroup.addEventListener("sl-change", () => {
        if (!metricGroup.value) return;
        activeMetric = metricGroup.value;
        try {
          const url = new URL(window.location.href);
          if (activeMetric === "median_ms") url.searchParams.delete("metric");
          else url.searchParams.set("metric", activeMetric);
          window.history.replaceState(null, "", url.toString());
        } catch {
          // ignore history errors on file://
        }
        renderAll();
      });
    }

    // Category filter radio group
    const catGroup = document.getElementById("category-tabs");
    catGroup.addEventListener("sl-change", () => {
      if (!catGroup.value || !data) return;
      activeCat = catGroup.value;
      renderCharts(Object.keys(data.meta.languages), data.meta);
      renderTable(Object.keys(data.meta.languages), data.meta);
    });

    // Live benchmark search filter
    const searchInput = document.getElementById("bench-search");
    const onSearch = () => {
      searchQuery = searchInput.value || "";
      if (!data) return;
      renderCharts(Object.keys(data.meta.languages), data.meta);
      renderTable(Object.keys(data.meta.languages), data.meta);
    };
    searchInput.addEventListener("sl-input", onSearch);
    searchInput.addEventListener("sl-clear", onSearch);

    // Bar scale selector
    const scaleSel = document.getElementById("scale-select");
    scaleSel.addEventListener("sl-change", () => {
      activeScale = scaleSel.value || "linear";
      if (data) renderCharts(Object.keys(data.meta.languages), data.meta);
    });

    // Table column sorting
    document.getElementById("results-table").addEventListener("click", (ev) => {
      const th = ev.target.closest("th[data-sort]");
      if (!th || !data) return;
      const key = th.dataset.sort;
      if (sortCol === key) {
        sortAsc = !sortAsc;
      } else {
        sortCol = key;
        sortAsc = true;
      }
      renderTable(Object.keys(data.meta.languages), data.meta);
    });

    const histBar = document.getElementById("history-bar");
    const verSel = document.getElementById("filter-version");
    const platSel = document.getElementById("filter-platform");
    const runSel = document.getElementById("run-selector");
    const countEl = document.getElementById("history-count");

    let allRuns = [];
    let versions = [];
    let platforms = [];
    let filteredRuns = [];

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

    function applyRunFilters(autoLoad) {
      const verKey = verSel.value || "all";
      const platKey = platSel.value || "all";
      const wantVer = verKey === "all" ? null : versions[Number(verKey)];
      const wantPlat = platKey === "all" ? null : platforms[Number(platKey)];
      filteredRuns = allRuns.filter((r) =>
        (!wantVer || r.fero_version === wantVer) &&
        (!wantPlat || r.platform === wantPlat)
      );
      if (!filteredRuns.length) {
        runSel.innerHTML = `<sl-option value="none" disabled>No matching runs</sl-option>`;
        setSelectValue(runSel, "none");
        countEl.textContent = `0 / ${allRuns.length} snapshots`;
        return;
      }
      const latestFile = allRuns.length > 0 ? allRuns[0].file : "";
      runSel.innerHTML = filteredRuns.map((r, idx) => {
        const isLatest = r.file === latestFile;
        return `<sl-option value="r${idx}">${escapeHtml(fmtRunLabel(r, isLatest))}</sl-option>`;
      }).join("");
      setSelectValue(runSel, "r0");
      countEl.textContent = `${filteredRuns.length} / ${allRuns.length} snapshot${allRuns.length === 1 ? "" : "s"}`;
      if (autoLoad) {
        loadReport(filteredRuns[0].file).catch((e) => {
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
          versions = [...new Set(allRuns.map((r) => r.fero_version).filter(Boolean))];
          platforms = [...new Set(allRuns.map((r) => r.platform).filter(Boolean))];
          verSel.innerHTML = `<sl-option value="all">All (${versions.length})</sl-option>` +
            versions.map((v, i) => `<sl-option value="${i}">${escapeHtml(fmtVersion(v))}</sl-option>`).join("");
          platSel.innerHTML = `<sl-option value="all">All (${platforms.length})</sl-option>` +
            platforms.map((p, i) => `<sl-option value="${i}">${escapeHtml(p)}</sl-option>`).join("");
          setSelectValue(verSel, "all");
          setSelectValue(platSel, "all");

          verSel.addEventListener("sl-change", () => applyRunFilters(true));
          platSel.addEventListener("sl-change", () => applyRunFilters(true));
          runSel.addEventListener("sl-change", () => {
            const val = runSel.value || "";
            if (val.startsWith("r")) {
              const r = filteredRuns[Number(val.slice(1))];
              if (r) loadReport(r.file);
            }
          });
          histBar.hidden = false;
          applyRunFilters(false);
          // Re-sync Shoelace select display labels once custom elements finish upgrading.
          if (window.customElements && customElements.whenDefined) {
            Promise.allSettled([
              customElements.whenDefined("sl-select"),
              customElements.whenDefined("sl-option"),
              customElements.whenDefined("sl-radio-group"),
              customElements.whenDefined("sl-radio-button"),
            ]).then(() => {
              requestAnimationFrame(() => {
                setSelectValue(metricGroup, activeMetric);
                setSelectValue(verSel, verSel.value || "all");
                setSelectValue(platSel, platSel.value || "all");
                setSelectValue(runSel, runSel.value || "r0");
                setSelectValue(themeSel, localStorage.getItem("fero-theme") || "auto");
                setSelectValue(scaleSel, activeScale);
              });
            });
          }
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
