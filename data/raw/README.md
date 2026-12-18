# Folder data/raw/ — Notes

The `hf_models.csv` file in this folder is a **copy of the monthly aggregate** (identical to
`data/processed/hf_monthly.csv`), **not** raw per-model data.

## Background
- Data was collected from `https://huggingface.co/api/models` on **15 December 2026**.
- A total of **1,097,646 models were scanned** from the API (the whole catalogue).
- After filtering to 3 `pipeline_tag` values (`text-generation`, `text-to-image`,
  `text-to-video`) and the valid period (≥ March 2022), **564,079 models** were
  analysed — text 453,391 · image 106,400 · video 4,288.
- Because of size limits (a per-model file is about 300–500 MB) and API rate limits,
  per-model data was **not stored**; it was aggregated into monthly counts
  during collection.

## Verification
The total can be verified at any time by summing the columns in
`data/processed/hf_monthly.csv` (58 months × 3 categories = 564,079 models).
