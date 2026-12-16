# Hugging Face AI Model Trends Dashboard

Interactive dashboard and time-series analysis of how open-source AI models on **Hugging Face** have grown, comparing **text**, **image** and **video** models from March 2022 to December 2026.

![Dashboard (light mode)](docs/screenshot-light.png)

## Highlights

- **564,079 models analysed** out of 1,097,646 scanned through the public Hugging Face Models API, aggregated into 58 monthly data points.
- **Interactive filters:** pick categories (text / image / video) and a year range. Every chart, KPI, insight and table updates with them.
- **Time-series visualisations:**
  - line plot;
  - stacked area;
  - cumulative multi-series chart with direct labels;
  - seasonal plot;
  - calendar heatmap;
  - donut chart;
  - yearly stacked bar chart.
- **Trend analysis:** 3- and 6-month moving averages plus a linear least-squares fit (equivalent to `numpy.polyfit` degree 1), switchable per category.
- **Auto-generated insights** that are recomputed from the filtered data.
- **Apple-inspired UI** with light and dark mode. The theme follows the system setting and is remembered per visitor.
- **Fully static**, so it can be hosted anywhere with no backend, API calls or rate limits at runtime.

![Dashboard (dark mode)](docs/screenshot-dark.png)

## Tech stack

| Layer | Tools |
|---|---|
| Data collection & analysis | Python, pandas, NumPy, Matplotlib, Jupyter |
| Dashboard | Next.js 15 (static export), React 19, TypeScript, Recharts |
| Deployment | Vercel (or any static host) |

## Project structure

```
app/                         Next.js dashboard
  app/page.tsx               Charts, filters, insights
  app/globals.css            Design system (light & dark themes)
  public/data/hf_monthly.json
notebook/
  analysis.ipynb             Exploratory analysis, 4 core charts, MA & polyfit
  gen_notebook.py            Script that generates the notebook
data/
  processed/hf_monthly.csv   Final monthly aggregate (58 months x 3 categories)
  processed/hf_monthly.json
  raw/README.md              Notes on how the data was collected
```

## Run locally

```bash
cd app
npm install
npm run dev        # http://localhost:3000
```

To produce the static site in `app/out/`, run `npm run build`.

The notebook reads `data/processed/hf_monthly.csv`. Open `notebook/analysis.ipynb` in Jupyter and run all cells.

## Data notes

- **Source:** [Hugging Face Models API](https://huggingface.co/api/models), collected on 15 Dec 2026.
- **Categories:** filtered by `pipeline_tag` to `text-generation`, `text-to-image` and `text-to-video`.
- **Counting:** models are counted per month by `createdAt` (UTC).
- **Start date:** the API returns `2022-03-02` as a default `createdAt` for older models, so the analysis starts in March 2022.
- **Partial month:** December 2026 only covers data up to the 15th.
- **No per-model data stored:** only monthly aggregates are kept, because of size and API rate limits.

## Deploy to Vercel

Import the repository on Vercel and set **Root Directory** to `app`. The default Next.js settings work as-is.

## Author

**Putu Satya Krisna Putra** · [GitHub @KrisnaPutraaa](https://github.com/KrisnaPutraaa)
