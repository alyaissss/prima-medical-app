# Klasifikasi Tingkat Risiko Penyakit Ginjal Kronis di Prima Medical Center Menggunakan Decision Tree dan Random Forest

- **Nama:** Cantik Alya Isnaeni
- **NPM:** 202343501574
- **Mata Kuliah:** Machine Learning R7T

## Deskripsi Proyek

Proyek ini merupakan implementasi sistem skrining awal tingkat risiko Penyakit Ginjal Kronis untuk studi kasus ilustrasi **Prima Medical Center**. Sistem dibangun menggunakan kerangka kerja **CRISP-DM** dengan membandingkan algoritma **Decision Tree** dan **Random Forest**, kemudian diintegrasikan secara _end-to-end_ dari pelatihan model di **Google Colab** menuju layanan **Backend API (FastAPI)** dan antarmuka **Web React**.

> **Catatan Medis (Disclaimer):** Aplikasi ini dirancang sebagai alat bantu skrining awal untuk memprioritaskan pemantauan dan edukasi kesehatan, bukan sebagai pengganti diagnosis medis resmi dari dokter.

## Karakteristik Model & Dataset

- **Sumber Data:** `kidney_disease_dataset.csv` (20.538 baris data pasien).
- **Pembagian Data:** _Stratified Split_ **70% Train (14.376) : 10% Validation (2.054) : 20% Test (4.108)** dengan alur pencegahan _data leakage_.
- **Algoritma Terpilih:** **Random Forest Classifier**, dibandingkan dengan **Decision Tree Classifier** sebagai _baseline_.
- **4 Kategori Klasifikasi Risiko:**
  1. **Normal** (asal: `No_Disease`)
  2. **Risiko Rendah** (asal: `Low_Risk`)
  3. **Risiko Menengah** (asal: `Moderate_Risk`)
  4. **Risiko Tinggi** (gabungan: `High_Risk` dan `Severe_Disease`)

## Arsitektur & Struktur Proyek

```text
prima-medical-app/
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   └── model/
│       ├── klasifikasi_risiko_ginjal_kronis.joblib
│       └── README_MODEL.txt
├── frontend/
│   ├── package.json
│   └── src/
│       ├── App.jsx
│       ├── formConfig.js
│       ├── index.css
│       └── main.jsx
└── README.md
```

## Cara Menjalankan Aplikasi

### 1. Menjalankan Backend API (FastAPI)

Pastikan file artefak model `.joblib` tersedia di `backend/model/`, lalu jalankan dari root proyek:

```bash
cd backend
py -m pip install -r requirements.txt
py -m uvicorn main:app --reload --port 8000
```

Backend berjalan di `http://127.0.0.1:8000`. Dokumentasi API tersedia di `http://127.0.0.1:8000/docs`, dengan endpoint prediksi utama `POST /predict`.

### 2. Menjalankan Frontend Web (React)

Buka terminal baru, lalu jalankan dari root proyek:

```bash
cd frontend
npm install
npm run dev
```

Buka alamat lokal yang ditampilkan di terminal (biasanya `http://localhost:5173`) untuk mencoba formulir skrining atau preset data simulasi.
