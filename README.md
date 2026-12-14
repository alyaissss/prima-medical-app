# Prima Medical Center — Sistem Skrining Awal Risiko Penyakit Ginjal Kronis (CKD)

Aplikasi web **Prima Medical Center** berbasis **FastAPI (Backend)** dan **React + Vite (Frontend)** untuk melakukan skrining awal tingkat risiko Penyakit Ginjal Kronis (CKD) ke dalam 4 kelas (**Normal**, **Risiko Rendah**, **Risiko Menengah**, **Risiko Tinggi**) menggunakan **Top 15 Fitur** hasil pemodelan di Google Colab.

## Struktur Folder
```text
prima-medical-app/
├── backend/
│   ├── model/
│   │   └── README_MODEL.txt       <-- Letakkan file model (.joblib / .pth) dari Google Colab di sini
│   ├── main.py
│   └── requirements.txt
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
├── .gitignore
└── README.md
```

## Cara Menjalankan Aplikasi

### 1. Masukkan File Model dari Google Colab
Salin file model yang sudah diunduh dari Google Colab (`prima_ckd_4class_top15_model.joblib` atau `prima_ckd_model.pth`) ke dalam folder:
`prima-medical-app/backend/model/`

### 2. Jalankan Backend (FastAPI)
Buka terminal pertama:
```bash
cd prima-medical-app/backend
pip install -r requirements.txt
uvicorn main:app --reload
```
Backend akan aktif di `http://127.0.0.1:8000` (dokumentasi API otomatis tersedia di `http://127.0.0.1:8000/docs`).

### 3. Jalankan Frontend (React)
Buka terminal kedua:
```bash
cd prima-medical-app/frontend
npm install
npm run dev
```
Buka alamat yang muncul di terminal (biasanya `http://localhost:5173`) di browser.
