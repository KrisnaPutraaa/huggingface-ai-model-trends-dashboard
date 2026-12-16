"use client";

import { useEffect, useMemo, useState } from "react";
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip,
} from "recharts";
// import statis: data ter-bundle saat build, chart dirender sinkron (tanpa race fetch)
import dataJson from "../public/data/hf_monthly.json";

type Tag = "text-generation" | "text-to-image" | "text-to-video";
type Row = { month: string } & Record<Tag, number>;
type Data = {
  meta: { source: string; retrieved: string; valid_from: string; note: string };
  monthly: Row[];
};

const TAGS: Tag[] = ["text-generation", "text-to-image", "text-to-video"];
// Warna sistem Apple
const COLORS: Record<Tag, string> = { "text-generation": "#007aff", "text-to-image": "#34c759", "text-to-video": "#ff9500" };
const label = (t: string) => (t === "text-generation" ? "Teks" : t === "text-to-image" ? "Gambar" : "Video");
const YEAR_COLORS = ["#d2d2d7", "#a1a1a6", "#5ac8fa", "#007aff", "#5856d6"];

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const BULAN_PANJANG = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const fmt = (n: number) => Math.round(n).toLocaleString("id-ID");
const pct = (n: number) => `${n.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;
const fmtShort = (n: number) => (Math.abs(n) >= 1000 ? `${(n / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })}rb` : `${Math.round(n)}`);
const fmtMonth = (m: string) => `${BULAN[Number(m.slice(5, 7)) - 1]} ’${m.slice(2, 4)}`;
const fmtMonthLong = (m: string) => `${BULAN_PANJANG[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
const PARTIAL = "2026-12"; // data diambil 15 Des 2026

// Gaya chart bersama
const W = 1020, H = 340, HALF = 460;
const grid = <CartesianGrid stroke="#ececf0" vertical={false} />;
const tick = { fill: "#86868b", fontSize: 11 };
const axis = { tick, axisLine: false, tickLine: false } as const;
const tooltipStyle = {
  contentStyle: {
    background: "var(--tooltip)", color: "var(--text)", border: "none", borderRadius: 12,
    boxShadow: "0 8px 30px rgba(0,0,0,0.12)", fontSize: 12, padding: "10px 14px",
  },
  labelStyle: { color: "var(--text)", fontWeight: 600, marginBottom: 4 },
  cursor: { stroke: "#d2d2d7", strokeWidth: 1 },
};

function ThemeToggle() {
  const [theme, setTheme] = useState<string | null>(null);
  useEffect(() => setTheme(document.documentElement.dataset.theme ?? "light"), []);
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch {}
    setTheme(next);
  };
  return (
    <button className="theme-btn" onClick={toggle} aria-label="Ganti mode terang/malam" title="Mode terang/malam">
      {theme === "dark" ? (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="4.5" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
          <path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1z" />
        </svg>
      )}
    </button>
  );
}

function Legend({ items }: { items: { name: string; color: string; dashed?: boolean }[] }) {
  return (
    <div className="legend">
      {items.map((it) => (
        <span key={it.name}>
          <i className="dot" style={{ background: it.color, borderRadius: it.dashed ? 2 : "50%", width: it.dashed ? 14 : 9, height: it.dashed ? 3 : 9 }} />
          {it.name}
        </span>
      ))}
    </div>
  );
}

// Regresi linear (setara numpy.polyfit derajat 1) pada indeks bulan
function linfit(vals: number[]) {
  const n = vals.length;
  if (n < 2) return { slope: 0, intercept: vals[0] ?? 0 };
  const xm = (n - 1) / 2, ym = vals.reduce((a, b) => a + b, 0) / n;
  let num = 0, den = 0;
  vals.forEach((v, i) => { num += (i - xm) * (v - ym); den += (i - xm) ** 2; });
  const slope = num / den;
  return { slope, intercept: ym - slope * xm };
}

export default function Dashboard() {
  const data = dataJson as unknown as Data;
  const allYears = useMemo(() => [...new Set(data.monthly.map((r) => r.month.slice(0, 4)))], [data]);

  // ---------- State filter ----------
  const [cats, setCats] = useState<Tag[]>([...TAGS]);
  const [yFrom, setYFrom] = useState(allYears[0]);
  const [yTo, setYTo] = useState(allYears[allYears.length - 1]);
  const [focus, setFocus] = useState<Tag>("text-generation");

  const toggleCat = (t: Tag) =>
    setCats((c) => (c.includes(t) ? (c.length > 1 ? c.filter((x) => x !== t) : c) : TAGS.filter((x) => c.includes(x) || x === t)));
  const reset = () => { setCats([...TAGS]); setYFrom(allYears[0]); setYTo(allYears[allYears.length - 1]); setFocus("text-generation"); };
  const isDefault = cats.length === 3 && yFrom === allYears[0] && yTo === allYears[allYears.length - 1] && focus === "text-generation";

  // ---------- Data turunan ----------
  const rows = useMemo(() => data.monthly.filter((r) => r.month.slice(0, 4) >= yFrom && r.month.slice(0, 4) <= yTo), [data, yFrom, yTo]);
  const years = allYears.filter((y) => y >= yFrom && y <= yTo);
  const sumCats = (r: Row) => cats.reduce((s, t) => s + r[t], 0);

  const totals = useMemo(() => {
    const acc = { "text-generation": 0, "text-to-image": 0, "text-to-video": 0 } as Record<Tag, number>;
    rows.forEach((r) => TAGS.forEach((t) => (acc[t] += r[t])));
    return acc;
  }, [rows]);
  const totalSel = cats.reduce((s, t) => s + totals[t], 0);

  const cum = useMemo(() => {
    const acc = { "text-generation": 0, "text-to-image": 0, "text-to-video": 0 } as Record<Tag, number>;
    return rows.map((r) => { TAGS.forEach((t) => (acc[t] += r[t])); return { month: r.month, ...acc }; });
  }, [rows]);

  const perYear = useMemo(() => years.map((y) => {
    const o: Record<string, number | string> = { year: y === "2026" ? "2026*" : y };
    TAGS.forEach((t) => (o[t] = rows.filter((r) => r.month.startsWith(y)).reduce((s, r) => s + r[t], 0)));
    return o;
  }), [rows, years]);

  const donut = cats.map((t) => ({ name: label(t), tag: t, value: totals[t] }));

  const seasonal = useMemo(() => Array.from({ length: 12 }, (_, i) => {
    const o: Record<string, number | string | null> = { m: i + 1 };
    years.forEach((y) => {
      const r = rows.find((x) => x.month === `${y}-${String(i + 1).padStart(2, "0")}`);
      o[y] = r ? r[focus] : null;
    });
    return o;
  }), [rows, years, focus]);

  const trend = useMemo(() => {
    const vals = rows.map((r) => r[focus]);
    const { slope, intercept } = linfit(vals);
    const ma = (w: number, i: number) => (i < w - 1 ? null : vals.slice(i - w + 1, i + 1).reduce((a, b) => a + b, 0) / w);
    return {
      slope,
      points: rows.map((r, i) => ({ month: r.month, raw: vals[i], ma3: ma(3, i), ma6: ma(6, i), trend: slope * i + intercept })),
    };
  }, [rows, focus]);

  const heatMax = Math.max(1, ...rows.map((r) => r[focus]));
  const top5 = [...rows].sort((a, b) => sumCats(b) - sumCats(a)).slice(0, 5);

  // ---------- Insight otomatis (berubah mengikuti filter) ----------
  const insights = useMemo(() => {
    const out: string[] = [];
    if (!rows.length) return out;
    const dom = [...cats].sort((a, b) => totals[b] - totals[a])[0];
    out.push(`${label(dom)} mendominasi dengan ${fmt(totals[dom])} model (${pct((totals[dom] / totalSel) * 100)}) dari ${fmt(totalSel)} model baru pada ${yFrom === yTo ? yFrom : `${yFrom}–${yTo}`}.`);
    const peak = [...rows].sort((a, b) => sumCats(b) - sumCats(a))[0];
    out.push(`Puncak bulanan terjadi pada ${fmtMonthLong(peak.month)} dengan ${fmt(sumCats(peak))} model baru.`);
    const lastY = years[years.length - 1], prevY = years[years.length - 2];
    if (prevY) {
      const ms = rows.filter((r) => r.month.startsWith(lastY) && r.month !== PARTIAL).map((r) => r.month.slice(5));
      const s = (y: string) => rows.filter((r) => r.month.startsWith(y) && ms.includes(r.month.slice(5))).reduce((a, r) => a + sumCats(r), 0);
      const a = s(lastY), b = s(prevY);
      if (ms.length && b > 0) {
        const span = ms.length === 12 ? "" : ` (periode ${BULAN[Number(ms[0]) - 1]}–${BULAN[Number(ms[ms.length - 1]) - 1]})`;
        out.push(`Model baru ${lastY} ${a >= b ? "naik" : "turun"} ${pct(Math.abs((a / b - 1) * 100))} dibanding ${prevY}${span}.`);
      }
    }
    const slopes = cats.map((t) => ({ t, s: linfit(rows.map((r) => r[t])).slope }));
    out.push(`Kemiringan tren linear: ${slopes.map(({ t, s }) => `${label(t)} ${s >= 0 ? "+" : ""}${s.toLocaleString("id-ID", { maximumFractionDigits: 1 })}`).join(" · ")} model/bulan.`);
    if (cats.includes("text-to-video")) {
      const firstVid = data.monthly.find((r) => r["text-to-video"] > 0);
      out.push(`Model video masih kecil (${pct((totals["text-to-video"] / totalSel) * 100)} dari total); model video pertama dalam data muncul ${firstVid ? fmtMonthLong(firstVid.month) : "-"}.`);
    }
    if (yTo === "2026") out.push("Desember 2026 hanya berisi data sampai 15 Desember, jadi nilainya tidak sebanding dengan bulan penuh.");
    return out;
  }, [data, rows, cats, totals, totalSel, years, yFrom, yTo]); // eslint-disable-line react-hooks/exhaustive-deps

  const tagLegend = cats.map((t) => ({ name: label(t), color: COLORS[t] }));
  const range = yFrom === yTo ? yFrom : `${yFrom}–${yTo}`;

  return (
    <>
      <nav className="nav">
        <div className="nav-inner">
          <span className="nav-brand">HF Model Trends</span>
          <div className="nav-right">
            <div className="nav-links">
              <a href="#ringkasan">Ringkasan</a>
              <a href="#visualisasi">Visualisasi</a>
              <a href="#tren">Analisis Tren</a>
              <a href="#insight">Insight</a>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </nav>

      <main className="container">
        <header className="hero">
          <p className="eyebrow">Data Visualization · Hugging Face API</p>
          <h1>Tren Pertumbuhan Model AI di Hugging Face.</h1>
          <p className="lead">
            Bagaimana model teks, gambar, dan video berkembang dari Maret 2022 hingga Desember 2026, dibaca dari {fmt(data.monthly.reduce((s, r) => s + TAGS.reduce((a, t) => a + r[t], 0), 0))} model.
          </p>
        </header>

        {/* ---------- Filter ---------- */}
        <div className="filters" id="ringkasan">
          <div className="filter-group">
            <span className="filter-label">Kategori</span>
            <div className="chips">
              {TAGS.map((t) => (
                <button key={t} className={`chip ${cats.includes(t) ? "on" : ""}`} onClick={() => toggleCat(t)} aria-pressed={cats.includes(t)}>
                  <i className="dot" style={{ background: COLORS[t] }} />{label(t)}
                </button>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <span className="filter-label">Rentang tahun</span>
            <div className="selects">
              <select value={yFrom} onChange={(e) => { setYFrom(e.target.value); if (e.target.value > yTo) setYTo(e.target.value); }} aria-label="Tahun awal">
                {allYears.map((y) => <option key={y}>{y}</option>)}
              </select>
              <span className="filter-sep">s/d</span>
              <select value={yTo} onChange={(e) => { setYTo(e.target.value); if (e.target.value < yFrom) setYFrom(e.target.value); }} aria-label="Tahun akhir">
                {allYears.map((y) => <option key={y}>{y}</option>)}
              </select>
            </div>
          </div>
          <button className="reset" onClick={reset} disabled={isDefault}>Reset</button>
        </div>

        <section>
          <div className="stats">
            <div className="stat dark">
              <div className="label">Model baru · {range}</div>
              <div className="value">{fmt(totalSel)}</div>
              <div className="sub">{rows.length} bulan · {cats.length === 3 ? "semua kategori" : cats.map(label).join(" + ")}</div>
            </div>
            {TAGS.map((t) => (
              <div className={`stat ${cats.includes(t) ? "" : "muted"}`} key={t}>
                <div className="label"><i className="dot" style={{ background: COLORS[t] }} />{label(t)}</div>
                <div className="value">{fmt(totals[t])}</div>
                <div className="sub">{cats.includes(t) ? `${pct((totals[t] / totalSel) * 100)} dari kategori terpilih` : "tidak dipilih"} · {t}</div>
              </div>
            ))}
          </div>
          <div className="note">
            Catatan data: <code>createdAt</code> sebelum {data.meta.valid_from} adalah nilai default API, sehingga periode valid dimulai Maret 2022.
            Data diambil {data.meta.retrieved}; Desember 2026 belum satu bulan penuh (ditandai *). Total dipindai: 1.097.646 model.
          </div>
        </section>

        <section id="visualisasi">
          <div className="section-head">
            <h2>Empat cara membaca datanya.</h2>
            <p>Line, area, multiple series, dan seasonal plot. Semua mengikuti filter di atas.</p>
          </div>

          <div className="chart-card">
            <div className="kicker">01 · Line Plot</div>
            <h3>Model baru per bulan</h3>
            <p className="desc">Jumlah model baru yang diunggah setiap bulan untuk tiap kategori.</p>
            <Legend items={tagLegend} />
            <div className="chart-scroll">
              <LineChart data={rows} width={W} height={H} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                {grid}
                <XAxis dataKey="month" tickFormatter={fmtMonth} {...axis} interval="preserveStartEnd" minTickGap={28} />
                <YAxis tickFormatter={fmtShort} {...axis} width={48} />
                <Tooltip {...tooltipStyle} labelFormatter={(m) => fmtMonth(String(m))} formatter={(v, n) => [fmt(Number(v)), label(String(n))]} />
                {cats.map((t) => (
                  <Line key={t} type="monotone" dataKey={t} stroke={COLORS[t]} dot={false} strokeWidth={2.25} activeDot={{ r: 4 }} />
                ))}
              </LineChart>
            </div>
          </div>

          <div className="chart-card">
            <div className="kicker">02 · Stacked Area</div>
            <h3>Komposisi model baru per bulan</h3>
            <p className="desc">Volume total model baru per bulan, ditumpuk per kategori untuk melihat porsi masing-masing.</p>
            <Legend items={tagLegend} />
            <div className="chart-scroll">
              <AreaChart data={rows} width={W} height={H} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  {TAGS.map((t) => (
                    <linearGradient key={t} id={`g-${t}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={COLORS[t]} stopOpacity={0.55} />
                      <stop offset="100%" stopColor={COLORS[t]} stopOpacity={0.12} />
                    </linearGradient>
                  ))}
                </defs>
                {grid}
                <XAxis dataKey="month" tickFormatter={fmtMonth} {...axis} interval="preserveStartEnd" minTickGap={28} />
                <YAxis tickFormatter={fmtShort} {...axis} width={48} />
                <Tooltip {...tooltipStyle} labelFormatter={(m) => fmtMonth(String(m))} formatter={(v, n) => [fmt(Number(v)), label(String(n))]} />
                {cats.map((t) => (
                  <Area key={t} type="monotone" dataKey={t} stackId="1" stroke={COLORS[t]} strokeWidth={1.5} fill={`url(#g-${t})`} />
                ))}
              </AreaChart>
            </div>
          </div>

          <div className="chart-card">
            <div className="kicker">03 · Multiple Time Series</div>
            <h3>Akumulasi total model</h3>
            <p className="desc">Jumlah kumulatif tiap kategori sejak awal rentang terpilih. Label langsung di ujung garis, tanpa legend, agar tidak menjadi spaghetti chart.</p>
            <div className="chart-scroll">
              <LineChart data={cum} width={W} height={H} margin={{ top: 8, right: 90, left: 0, bottom: 0 }}>
                {grid}
                <XAxis dataKey="month" tickFormatter={fmtMonth} {...axis} interval="preserveStartEnd" minTickGap={28} />
                <YAxis tickFormatter={fmtShort} {...axis} width={48} />
                <Tooltip {...tooltipStyle} labelFormatter={(m) => fmtMonth(String(m))} formatter={(v, n) => [fmt(Number(v)), label(String(n))]} />
                {cats.map((t) => (
                  <Line key={t} type="monotone" dataKey={t} stroke={COLORS[t]} dot={false} strokeWidth={2.25} isAnimationActive={false}
                    label={({ x, y, index }) =>
                      index === cum.length - 1 && typeof x === "number" && typeof y === "number" ? (
                        <text x={x + 10} y={y + 4} fill={COLORS[t]} fontWeight={600} fontSize={13}>{label(t)}</text>
                      ) : null
                    }
                  />
                ))}
              </LineChart>
            </div>
          </div>

          <div className="chart-card">
            <div className="kicker">04 · Seasonal Plot</div>
            <h3>Pola bulanan antar tahun · {label(focus)}</h3>
            <p className="desc">Model baru per bulan (Jan–Des) untuk kategori terpilih; setiap garis mewakili satu tahun untuk melihat pola musiman.</p>
            <div className="seg">
              {TAGS.map((t) => (
                <button key={t} className={focus === t ? "on" : ""} onClick={() => setFocus(t)}>{label(t)}</button>
              ))}
            </div>
            <Legend items={years.map((y) => ({ name: y, color: YEAR_COLORS[allYears.indexOf(y) % YEAR_COLORS.length] }))} />
            <div className="chart-scroll">
              <LineChart data={seasonal} width={W} height={H} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                {grid}
                <XAxis dataKey="m" tickFormatter={(m) => BULAN[Number(m) - 1]} {...axis} />
                <YAxis tickFormatter={fmtShort} {...axis} width={48} />
                <Tooltip {...tooltipStyle} labelFormatter={(m) => BULAN[Number(m) - 1]} formatter={(v, n) => [fmt(Number(v)), String(n)]} />
                {years.map((y, i) => (
                  <Line key={y} type="monotone" dataKey={y} name={y} dot={false}
                    strokeWidth={i === years.length - 1 ? 2.5 : 1.75} stroke={YEAR_COLORS[allYears.indexOf(y) % YEAR_COLORS.length]} />
                ))}
              </LineChart>
            </div>
          </div>

          <div className="chart-card">
            <div className="kicker">05 · Calendar Heatmap</div>
            <h3>Kepadatan model baru · {label(focus)}</h3>
            <p className="desc">Setiap kotak adalah satu bulan; makin pekat warnanya, makin banyak model baru. Kotak kosong berarti di luar periode data.</p>
            <div className="seg">
              {TAGS.map((t) => (
                <button key={t} className={focus === t ? "on" : ""} onClick={() => setFocus(t)}>{label(t)}</button>
              ))}
            </div>
            <div className="chart-scroll">
              <div className="heatmap" style={{ ["--hm" as string]: COLORS[focus] }}>
                <div />
                {BULAN.map((b) => <div key={b} className="hm-head">{b}</div>)}
                {years.map((y) => (
                  <div key={y} style={{ display: "contents" }}>
                    <div className="hm-year">{y}</div>
                    {BULAN.map((b, i) => {
                      const m = `${y}-${String(i + 1).padStart(2, "0")}`;
                      const r = rows.find((x) => x.month === m);
                      if (!r) return <div key={m} className="hm-cell empty" />;
                      const v = r[focus];
                      return (
                        <div key={m} className="hm-cell" title={`${fmtMonthLong(m)}: ${fmt(v)} model${m === PARTIAL ? " (s/d 15 Des)" : ""}`}
                          style={{ background: `color-mix(in srgb, ${COLORS[focus]} ${Math.round(10 + 90 * (v / heatMax))}%, var(--card))`, color: v / heatMax > 0.55 ? "#fff" : "var(--text)" }}>
                          <span>{fmtShort(v)}{m === PARTIAL ? "*" : ""}</span>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid2">
            <div className="chart-card">
              <div className="kicker">06 · Donut</div>
              <h3>Porsi kategori</h3>
              <p className="desc">Kontribusi tiap kategori terhadap total model baru {range}.</p>
              <div className="donut-wrap">
                <PieChart width={HALF} height={280}>
                  <Pie data={donut} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={78} outerRadius={118} paddingAngle={2} stroke="none" isAnimationActive={false}>
                    {donut.map((d) => <Cell key={d.tag} fill={COLORS[d.tag]} />)}
                  </Pie>
                  <Tooltip {...tooltipStyle} formatter={(v, n) => [`${fmt(Number(v))} (${pct((Number(v) / totalSel) * 100)})`, String(n)]} />
                </PieChart>
                <div className="donut-center">
                  <div className="v">{fmtShort(totalSel)}</div>
                  <div className="l">model</div>
                </div>
              </div>
              <div className="legend" style={{ justifyContent: "center", margin: 0 }}>
                {donut.map((d) => (
                  <span key={d.tag}><i className="dot" style={{ background: COLORS[d.tag] }} />{d.name} {pct((d.value / totalSel) * 100)}</span>
                ))}
              </div>
            </div>

            <div className="chart-card">
              <div className="kicker">07 · Bar Chart</div>
              <h3>Total per tahun</h3>
              <p className="desc">Model baru per tahun, ditumpuk per kategori. *2026 sampai 15 Desember.</p>
              <div className="chart-scroll">
                <BarChart data={perYear} width={HALF} height={300} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  {grid}
                  <XAxis dataKey="year" {...axis} />
                  <YAxis tickFormatter={fmtShort} {...axis} width={48} />
                  <Tooltip {...tooltipStyle} cursor={{ fill: "rgba(128,128,128,0.08)" }} formatter={(v, n) => [fmt(Number(v)), label(String(n))]} />
                  {cats.map((t, i) => (
                    <Bar key={t} dataKey={t} stackId="y" fill={COLORS[t]} radius={i === cats.length - 1 ? [6, 6, 0, 0] : [0, 0, 0, 0]} maxBarSize={56} />
                  ))}
                </BarChart>
              </div>
            </div>
          </div>
        </section>

        <div className="spacer" />

        <section id="tren">
          <div className="section-head">
            <h2>Arah trennya.</h2>
            <p>Moving average 3 &amp; 6 bulan dan regresi linear (polyfit derajat 1).</p>
          </div>

          <div className="chart-card">
            <div className="kicker">08 · Analisis Tren</div>
            <h3>Moving average dan garis tren · {label(focus)}</h3>
            <p className="desc">
              Window 6 bulan menghasilkan kurva lebih halus dibanding 3 bulan, tetapi kehilangan lebih banyak titik di awal periode (NaN).
              Garis putus-putus merah adalah tren linear hasil least squares, dengan kemiringan{" "}
              <b>{trend.slope >= 0 ? "+" : ""}{trend.slope.toLocaleString("id-ID", { maximumFractionDigits: 1 })} model/bulan</b> pada rentang terpilih.
            </p>
            <div className="seg">
              {TAGS.map((t) => (
                <button key={t} className={focus === t ? "on" : ""} onClick={() => setFocus(t)}>{label(t)}</button>
              ))}
            </div>
            <Legend items={[
              { name: "Bulanan", color: "#c7c7cc" },
              { name: "MA 3 bulan", color: "#007aff" },
              { name: "MA 6 bulan", color: "#34c759" },
              { name: "Polyfit d1", color: "#ff3b30", dashed: true },
            ]} />
            <div className="chart-scroll">
              <LineChart data={trend.points} width={W} height={H} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                {grid}
                <XAxis dataKey="month" tickFormatter={fmtMonth} {...axis} interval="preserveStartEnd" minTickGap={28} />
                <YAxis tickFormatter={fmtShort} {...axis} width={48} />
                <Tooltip {...tooltipStyle} labelFormatter={(m) => fmtMonth(String(m))} formatter={(v, n) => [fmt(Number(v)), String(n)]} />
                <Line type="monotone" dataKey="raw" name="Bulanan" stroke="#c7c7cc" dot={false} strokeWidth={1.5} connectNulls />
                <Line type="monotone" dataKey="ma3" name="MA 3 bulan" stroke="#007aff" dot={false} strokeWidth={2.25} connectNulls />
                <Line type="monotone" dataKey="ma6" name="MA 6 bulan" stroke="#34c759" dot={false} strokeWidth={2.25} connectNulls />
                <Line type="linear" dataKey="trend" name="Polyfit d1" stroke="#ff3b30" dot={false} strokeWidth={1.75} strokeDasharray="6 5" />
              </LineChart>
            </div>
          </div>
        </section>

        <div className="spacer" />

        <section id="insight">
          <div className="section-head">
            <h2>Apa yang bisa disimpulkan.</h2>
            <p>Insight dihitung otomatis dan berubah mengikuti filter.</p>
          </div>

          <div className="grid2 insight-grid">
            <div className="chart-card">
              <div className="kicker">Insight utama</div>
              <h3>Ringkasan · {range}</h3>
              <ol className="insights">
                {insights.map((s, i) => <li key={i}>{s}</li>)}
              </ol>
            </div>

            <div className="chart-card">
              <div className="kicker">Tabel</div>
              <h3>5 bulan dengan model baru terbanyak</h3>
              <p className="desc">Diurutkan dari jumlah kategori terpilih.</p>
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th><th>Bulan</th>
                    {cats.map((t) => <th key={t} className="num">{label(t)}</th>)}
                    <th className="num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {top5.map((r, i) => (
                    <tr key={r.month}>
                      <td className="rank">{i + 1}</td>
                      <td>{fmtMonthLong(r.month)}{r.month === PARTIAL ? "*" : ""}</td>
                      {cats.map((t) => <td key={t} className="num">{fmt(r[t])}</td>)}
                      <td className="num strong">{fmt(sumCats(r))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="chart-card about">
            <div><div className="kicker">Sumber</div><p>Hugging Face Models API (<code>{data.meta.source}</code>), diambil {data.meta.retrieved}.</p></div>
            <div><div className="kicker">Unit analisis</div><p>Jumlah model baru per bulan berdasarkan <code>createdAt</code> (UTC) untuk <code>text-generation</code>, <code>text-to-image</code>, <code>text-to-video</code>.</p></div>
            <div><div className="kicker">Batasan</div><p>Tag adalah klasifikasi platform, bukan seluruh produksi AI dunia. Data sebelum Maret 2022 tidak valid dan Desember 2026 belum lengkap.</p></div>
          </div>
        </section>

        <footer className="footer">
          HF Model Trends · Dibangun dengan Next.js &amp; Recharts<br />
          Data: <a href={data.meta.source} style={{ color: "inherit" }}>Hugging Face Models API</a> · Diambil {data.meta.retrieved}
        </footer>
      </main>
    </>
  );
}
