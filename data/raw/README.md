# Folder data/raw/ — Penjelasan

File `hf_models.csv` di folder ini adalah **salinan agregasi bulanan** (identik dengan
`data/processed/hf_monthly.csv`), **bukan** data mentah per-model.

## Latar belakang
- Data diambil dari `https://huggingface.co/api/models` pada **15 Desember 2026**.
- Total **1.097.646 model dipindai** dari API (seluruh katalog).
- Setelah difilter ke 3 `pipeline_tag` (`text-generation`, `text-to-image`,
  `text-to-video`) dan periode valid (≥ Maret 2022), yang dianalisis
  **564.079 model** — teks 453.391 · gambar 106.400 · video 4.288.
- Karena keterbatasan ukuran (file per-model ±300–500 MB) dan rate-limit API,
  data per-model **tidak disimpan** — langsung diagregasi ke hitungan bulanan
  saat proses pengambilan.

## Verifikasi
Jumlah total dapat diverifikasi kapan pun dengan menjumlahkan kolom di
`data/processed/hf_monthly.csv` (58 bulan × 3 kategori = 564.079 model).
