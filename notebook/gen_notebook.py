# -*- coding: utf-8 -*-
"""Generate notebook/analysis.ipynb (analisis tren model AI di Hugging Face)."""
import nbformat as nbf

nb = nbf.v4.new_notebook()
cells = []
nb['cells'] = cells
md = lambda t: cells.append(nbf.v4.new_markdown_cell(t))
code = lambda t: cells.append(nbf.v4.new_code_cell(t))

md("""# Tren Pertumbuhan Model AI di Hugging Face: Model Teks, Gambar, dan Video (2022–2026)

Analisis dan visualisasi data time series pertumbuhan model AI open-source di Hugging Face.

**Sumber data:** [Hugging Face Models API](https://huggingface.co/api/models) — **1.097.646 model dipindai** (15 Des 2026); setelah difilter ke 3 `pipeline_tag` dan periode valid, **564.079 model** yang dianalisis (teks 453.391 · gambar 106.400 · video 4.288), diagregasi per bulan berdasarkan field `createdAt` (UTC). Rincian per tag diverifikasi pada sel "Total per tag" di bawah.

> **Catatan penting (bukan anomali):** API Hugging Face menampilkan `createdAt` = **2022-03-02** sebagai nilai *default* untuk semua model yang dibuat sebelum tanggal tersebut. Artinya jumlah model per bulan sebelum Maret 2022 tidak valid. Periode analisis valid: **Maret 2022 – Desember 2026** (58 bulan).
""")

md("## 1. Import & Load Data")
code("""import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import matplotlib.dates as mdates
import json

plt.rcParams['figure.figsize'] = (12, 5)
plt.rcParams['axes.grid'] = True
plt.rcParams['grid.alpha'] = 0.3

TAGS = ['text-generation', 'text-to-image', 'text-to-video']
df = pd.read_csv('../data/processed/hf_monthly.csv', parse_dates=['month'])
df = df.sort_values('month').reset_index(drop=True)  # pastikan kolom waktu terurut

# validasi periode >= 2022-03 (createdAt default API mulai 2022-03-02)
assert df['month'].min() >= pd.Timestamp('2022-03-01')
assert df['month'].is_monotonic_increasing and df['month'].is_unique
df.info()
df.head()""")

md("""Data bulanan periode 2022-03 s/d 2026-12 (58 baris), sudah terurut dan tanpa duplikat. Total per tag:""")
code("df[TAGS].sum().to_frame('total model')")

md("## 2. Line Plot — Jumlah Model Baru per Bulan")
code("""fig, ax = plt.subplots()
for tag in TAGS:
    ax.plot(df['month'], df[tag], label=tag, linewidth=1.5)
ax.set_title('Model Baru di Hugging Face per Bulan (2022–2026)')
ax.set_ylabel('Jumlah model baru')
ax.xaxis.set_major_locator(mdates.MonthLocator(interval=6))
ax.xaxis.set_major_formatter(mdates.DateFormatter('%Y-%m'))
ax.legend()
plt.tight_layout()
plt.show()""")

md("""**Insight:** `text-generation` mendominasi sejak awal dan melonjak tajam awal 2024 (relevansi LLM pasca ChatGPT). `text-to-image` tumbuh pesat akhir 2022–2023 (boom Stable Diffusion) lalu melandai. `text-to-video` baru muncul akhir 2024 dan tumbuh cepat sejak 2025, namun volumenya masih jauh di bawah dua lainnya.""")

md("## 3. Area Plot (Stacked) — Komposisi Total Model Baru")
code("""fig, ax = plt.subplots()
ax.stackplot(df['month'], [df[t] for t in TAGS], labels=TAGS, alpha=0.85)
ax.set_title('Komposisi Model Baru per Bulan (Stacked Area)')
ax.set_ylabel('Jumlah model baru')
ax.xaxis.set_major_locator(mdates.MonthLocator(interval=6))
ax.xaxis.set_major_formatter(mdates.DateFormatter('%Y-%m'))
ax.legend(loc='upper left')
plt.tight_layout()
plt.show()""")

md("""**Insight:** Volume total per bulan naik dari ratusan (2022) menjadi 25–30 ribu (2026). `text-generation` menyumbang porsi dominan (±75–85%), `text-to-image` signifikan pada 2023–2025, dan `text-to-video` baru terlihat tipis namun konsisten sejak 2025.""")

md("""## 4. Multiple Time Series dengan Direct Labeling

Tiga series total kumulatif dengan **direct labeling** di ujung garis (tanpa legend).""")

# skip tabel kode pun tidak ada; lanjut
code("""cum = df.set_index('month')[TAGS].cumsum()

fig, ax = plt.subplots(figsize=(12, 6))
for tag in TAGS:
    ax.plot(cum.index, cum[tag], linewidth=2)
    # label langsung di ujung garis (direct labeling, bukan legend)
    ax.annotate(tag, xy=(cum.index[-1], cum[tag].iloc[-1]),
                xytext=(8, 0), textcoords='offset points',
                va='center', fontweight='bold', color=ax.lines[-1].get_color())
ax.set_xlim(cum.index[0], cum.index[-1] + pd.Timedelta(days=210))  # ruang untuk label
ax.set_title('Akumulasi Total Model per Kategori (Direct Labeling)')
ax.set_ylabel('Total model (kumulatif)')
ax.xaxis.set_major_locator(mdates.MonthLocator(interval=6))
ax.xaxis.set_major_formatter(mdates.DateFormatter('%Y-%m'))
plt.tight_layout()
plt.show()

print(cum.iloc[-1])""")

md("""**Insight:** Kumulatif akhir `text-generation` jauh tertinggi (453.391), disusul `text-to-image` (106.400), sedangkan `text-to-video` baru 4.288 namun kurvanya paling curam dalam 1 tahun terakhir.""")

md("""## 5. Seasonal Plot — Pola Bulanan Antar Tahun

Jumlah model baru per bulan-of-year, tiap garis mewakili satu tahun. Januari dianggap bulan ke-1 dsb.""")

code("""seas = df.copy()
seas['year'] = seas['month'].dt.year
seas['m'] = seas['month'].dt.month
fig, axes = plt.subplots(3, 1, figsize=(12, 10), sharex=True)
for ax, tag in zip(axes, TAGS):
    for y, g in seas.groupby('year'):
        # buat lengkap 12 bulan agar garis tidak terputus
        s = g.set_index('m')[tag].reindex(range(1, 13))
        ax.plot(range(1, 13), s, marker='o', label=str(y))
    ax.set_title(f'Seasonal Plot — {tag}')
    ax.set_ylabel('model baru')
    ax.set_xticks(range(1, 13))
    ax.set_xticklabels(['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'])
    ax.legend(ncol=5, fontsize=8)
plt.tight_layout()
plt.show()""")

md("""**Insight:** Pola musiman tidak terlalu kuat, namun terlihat pola lonjakan awal tahun (Jan–Mar) pada `text-generation` tiap tahun sejak 2024 — kemungkinan efek rilis model besar akhir tahun + aktivitas komunitas awal tahun. Pertumbuhan antar tahun dominan (level naik), bukan pola musiman.""")

md("""## 6. Analisis Tren — Moving Average & Regresi Linear (polyfit)

- **Moving average 3 bulan**: responsif terhadap perubahan, tapi lebih berisik dan menghasilkan 2 NaN di awal.
- **Moving average 6 bulan**: lebih halus/menangkap tren jangka panjang, tapi lebih lambat mendeteksi perubahan dan menghasilkan 5 NaN di awal (window yang lebih panjang memerlukan lebih banyak titik data).
- **numpy.polyfit derajat 1**: regresi linear global, memberi estimasi kecenderungan keseluruhan (slope) per tag.""")
code("""fig, axes = plt.subplots(3, 1, figsize=(12, 11), sharex=True)
slopes = {}
for ax, tag in zip(axes, TAGS):
    s = df.set_index('month')[tag]
    ma3 = s.rolling(3).mean()   # NaN di 2 bulan pertama
    ma6 = s.rolling(6).mean()   # NaN di 5 bulan pertama
    ax.plot(s.index, s, alpha=0.35, color='gray', label='bulanan (raw)')
    ax.plot(ma3.index, ma3, label='MA 3 bulan', linewidth=2)
    ax.plot(ma6.index, ma6, label='MA 6 bulan', linewidth=2)
    # regresi linear derajat 1 terhadap indeks bulan ke-i
    x = np.arange(len(s))
    a, b = np.polyfit(x, s.values, 1)  # slope = a (model/bulan^linear)
    slopes[tag] = a
    ax.plot(s.index, a * x + b, '--', color='red', linewidth=1.5,
            label=f'polyfit d1 (slope≈{a:+.0f}/bln)')
    ax.set_title(f'Tren — {tag}')
    ax.legend(fontsize=9)
plt.tight_layout()
plt.show()

for tag, a in slopes.items():
    print(f'{tag}: slope polyfit ≈ {a:+.1f} model/bulan (tren linear rata-rata)')""")

md("""**Kesimpulan analisis tren:**
- Semua kategori bertren **positif**. Slope tertinggi: `text-generation` (±200+ model/bulan), disusul `text-to-image`, lalu `text-to-video` (kecil tapi konsisten naik).
- MA 3 bulan lebih tajam menangkap lonjakan (mis. April 2024, Februari 2026), MA 6 bulan lebih cocok untuk melihat tren jangka panjang; trade-off-nya lebih banyak NaN di awal dan sinyal tertunda.
- Pertumbuhan bersifat non-linear (eksponensial di 2023–2024 lalu stabil di 2025–2026), sehingga garis linear polyfit adalah aproksimasi kecenderungan keseluruhan, bukan prediksi.""")

import nbformat as _n
_n.write(nb, 'analysis.ipynb')
print('written')
