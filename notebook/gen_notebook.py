# -*- coding: utf-8 -*-
"""Generate notebook/analysis.ipynb (trend analysis of AI models on Hugging Face)."""
import nbformat as nbf

nb = nbf.v4.new_notebook()
cells = []
nb['cells'] = cells
md = lambda t: cells.append(nbf.v4.new_markdown_cell(t))
code = lambda t: cells.append(nbf.v4.new_code_cell(t))

md("""# AI Model Growth Trends on Hugging Face: Text, Image and Video Models (2022–2026)

Time-series analysis and visualisation of how open-source AI models on Hugging Face have grown.

**Data source:** [Hugging Face Models API](https://huggingface.co/api/models) — **1,097,646 models scanned** (15 Dec 2026); after filtering to 3 `pipeline_tag` values and the valid period, **564,079 models** were analysed (text 453,391 · image 106,400 · video 4,288), aggregated per month by the `createdAt` field (UTC). The per-tag breakdown is verified in the "Total per tag" cell below.

> **Important note (not an anomaly):** the Hugging Face API returns `createdAt` = **2022-03-02** as a *default* value for every model created before that date, so monthly counts before March 2022 are not valid. Valid analysis period: **March 2022 – December 2026** (58 months).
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
df = df.sort_values('month').reset_index(drop=True)  # make sure the time column is sorted

# validate period >= 2022-03 (the API's default createdAt is 2022-03-02)
assert df['month'].min() >= pd.Timestamp('2022-03-01')
assert df['month'].is_monotonic_increasing and df['month'].is_unique
df.info()
df.head()""")

md("""Monthly data from 2022-03 to 2026-12 (58 rows), sorted and without duplicates. Total per tag:""")
code("df[TAGS].sum().to_frame('total models')")

md("## 2. Line Plot — New Models per Month")
code("""fig, ax = plt.subplots()
for tag in TAGS:
    ax.plot(df['month'], df[tag], label=tag, linewidth=1.5)
ax.set_title('New Models on Hugging Face per Month (2022–2026)')
ax.set_ylabel('New models')
ax.xaxis.set_major_locator(mdates.MonthLocator(interval=6))
ax.xaxis.set_major_formatter(mdates.DateFormatter('%Y-%m'))
ax.legend()
plt.tight_layout()
plt.show()""")

md("""**Insight:** `text-generation` dominates from the start and jumps sharply in early 2024 (the post-ChatGPT LLM wave). `text-to-image` grows fast in late 2022–2023 (the Stable Diffusion boom) and then levels off. `text-to-video` only appears in late 2024 and grows quickly from 2025, but its volume is still far below the other two.""")

md("## 3. Area Plot (Stacked) — Composition of New Models")
code("""fig, ax = plt.subplots()
ax.stackplot(df['month'], [df[t] for t in TAGS], labels=TAGS, alpha=0.85)
ax.set_title('Composition of New Models per Month (Stacked Area)')
ax.set_ylabel('New models')
ax.xaxis.set_major_locator(mdates.MonthLocator(interval=6))
ax.xaxis.set_major_formatter(mdates.DateFormatter('%Y-%m'))
ax.legend(loc='upper left')
plt.tight_layout()
plt.show()""")

md("""**Insight:** Total monthly volume rises from hundreds (2022) to 25–30 thousand (2026). `text-generation` makes up the dominant share (about 75–85%), `text-to-image` is significant in 2023–2025, and `text-to-video` is a thin but consistent layer from 2025 onward.""")

md("""## 4. Multiple Time Series with Direct Labeling

Three cumulative total series with **direct labels** at the end of each line (no legend).""")

# no extra table here; continue
code("""cum = df.set_index('month')[TAGS].cumsum()

fig, ax = plt.subplots(figsize=(12, 6))
for tag in TAGS:
    ax.plot(cum.index, cum[tag], linewidth=2)
    # label at the end of each line (direct labeling, not a legend)
    ax.annotate(tag, xy=(cum.index[-1], cum[tag].iloc[-1]),
                xytext=(8, 0), textcoords='offset points',
                va='center', fontweight='bold', color=ax.lines[-1].get_color())
ax.set_xlim(cum.index[0], cum.index[-1] + pd.Timedelta(days=210))  # room for the labels
ax.set_title('Cumulative Models per Category (Direct Labeling)')
ax.set_ylabel('Total models (cumulative)')
ax.xaxis.set_major_locator(mdates.MonthLocator(interval=6))
ax.xaxis.set_major_formatter(mdates.DateFormatter('%Y-%m'))
plt.tight_layout()
plt.show()

print(cum.iloc[-1])""")

md("""**Insight:** The final cumulative count for `text-generation` is by far the highest (453,391), followed by `text-to-image` (106,400), while `text-to-video` is only 4,288 but has the steepest curve over the last year.""")

md("""## 5. Seasonal Plot — Monthly Pattern Across Years

New models per month of the year; each line is one year. January is month 1, and so on.""")

code("""seas = df.copy()
seas['year'] = seas['month'].dt.year
seas['m'] = seas['month'].dt.month
fig, axes = plt.subplots(3, 1, figsize=(12, 10), sharex=True)
for ax, tag in zip(axes, TAGS):
    for y, g in seas.groupby('year'):
        # fill all 12 months so the line is continuous
        s = g.set_index('m')[tag].reindex(range(1, 13))
        ax.plot(range(1, 13), s, marker='o', label=str(y))
    ax.set_title(f'Seasonal Plot — {tag}')
    ax.set_ylabel('new models')
    ax.set_xticks(range(1, 13))
    ax.set_xticklabels(['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'])
    ax.legend(ncol=5, fontsize=8)
plt.tight_layout()
plt.show()""")

md("""**Insight:** Seasonality is not very strong, but `text-generation` shows an early-year spike (Jan–Mar) every year since 2024, likely from large model releases at the end of the year plus community activity in the new year. Year-over-year growth (a rising level) dominates, not a seasonal pattern.""")

md("""## 6. Trend Analysis — Moving Average & Linear Regression (polyfit)

- **3-month moving average**: responsive to changes, but noisier, and produces 2 NaN values at the start.
- **6-month moving average**: smoother and captures the long-term trend, but reacts more slowly and produces 5 NaN values at the start (a longer window needs more data points).
- **numpy.polyfit degree 1**: a global linear regression that estimates the overall tendency (slope) per tag.""")
code("""fig, axes = plt.subplots(3, 1, figsize=(12, 11), sharex=True)
slopes = {}
for ax, tag in zip(axes, TAGS):
    s = df.set_index('month')[tag]
    ma3 = s.rolling(3).mean()   # NaN for the first 2 months
    ma6 = s.rolling(6).mean()   # NaN for the first 5 months
    ax.plot(s.index, s, alpha=0.35, color='gray', label='monthly (raw)')
    ax.plot(ma3.index, ma3, label='3-month MA', linewidth=2)
    ax.plot(ma6.index, ma6, label='6-month MA', linewidth=2)
    # degree-1 linear regression over the month index i
    x = np.arange(len(s))
    a, b = np.polyfit(x, s.values, 1)  # slope = a (models per month, linear)
    slopes[tag] = a
    ax.plot(s.index, a * x + b, '--', color='red', linewidth=1.5,
            label=f'polyfit d1 (slope≈{a:+.0f}/mo)')
    ax.set_title(f'Trend — {tag}')
    ax.legend(fontsize=9)
plt.tight_layout()
plt.show()

for tag, a in slopes.items():
    print(f'{tag}: polyfit slope ≈ {a:+.1f} models/month (average linear trend)')""")

md("""**Trend analysis conclusions:**
- Every category trends **upward**. Highest slope: `text-generation` (about 200+ models/month), then `text-to-image`, then `text-to-video` (small but rising steadily).
- The 3-month MA catches spikes more sharply (e.g. April 2024, February 2026), while the 6-month MA is better for the long-term trend; the trade-off is more NaN values at the start and a lagging signal.
- Growth is non-linear (exponential in 2023–2024, then stable in 2025–2026), so the linear polyfit line approximates the overall tendency and is not a forecast.""")

import nbformat as _n
_n.write(nb, 'analysis.ipynb')
print('written')
