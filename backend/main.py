import glob
import os
from typing import Any, Dict, List

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import joblib
import pandas as pd
from pydantic import BaseModel

app = FastAPI(
    title="Prima Medical Center - Layanan Skrining Ginjal",
    version="2.2.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_PATH = None
search_patterns = [
    os.path.join("model", "*.joblib"),
    os.path.join("model", "*.pth"),
    os.path.join("model", "*.pkl"),
    "*.joblib",
    "*.pth",
    "*.pkl",
]
for pattern in search_patterns:
    found = glob.glob(pattern)
    if found:
        MODEL_PATH = found[0]
        break

model_artifact = None
if MODEL_PATH and os.path.exists(MODEL_PATH):
    try:
        model_artifact = joblib.load(MODEL_PATH)
        print(f"Model berhasil dimuat dari: {MODEL_PATH}")
    except Exception as e:
        print(f"Gagal memuat model dari {MODEL_PATH}: {e}")
else:
    print("Peringatan: File model (.joblib/.pkl/.pth) belum ditemukan.")

# Sesuai urutan Top 15 fitur terpilih di notebook
TOP_15_FEATURES = [
    "Blood urea (mg/dl)",
    "Parathyroid hormone (PTH) level",
    "Interleukin-6 (IL-6) level",
    "Potassium level (mEq/L)",
    "Serum albumin level",
    "Estimated Glomerular Filtration Rate (eGFR)",
    "Cystatin C level",
    "Serum phosphate level",
    "C-reactive protein (CRP) level",
    "Cholesterol level",
    "Sodium level (mEq/L)",
    "Serum creatinine (mg/dl)",
    "Body Mass Index (BMI)",
    "Serum calcium level",
    "White blood cell count (cells/cumm)",
]

FOUR_CLASSES = ["Normal", "Risiko Rendah", "Risiko Menengah", "Risiko Tinggi"]

LABEL_MAPPING = {
    "No_Disease": "Normal",
    "Normal": "Normal",
    "Low_Risk": "Risiko Rendah",
    "Risiko Rendah": "Risiko Rendah",
    "Moderate_Risk": "Risiko Menengah",
    "Risiko Menengah": "Risiko Menengah",
    "High_Risk": "Risiko Tinggi",
    "Severe_Disease": "Risiko Tinggi",
    "Risiko Tinggi": "Risiko Tinggi",
    "Risiko Tinggi & Berat": "Risiko Tinggi",
}

RECOMMENDATIONS: Dict[str, Dict[str, Any]] = {
    "Normal": {
        "headline": "Kondisi Ginjal Terpantau Baik",
        "summary": (
            "Berdasarkan hasil pemeriksaan yang kamu masukkan, parameter "
            "fungsi ginjal berada dalam rentang normal."
        ),
        "actions": [
            (
                "Pertahankan kebiasaan minum air putih yang cukup setiap hari "
                "(sekitar 1,5 - 2 liter)."
            ),
            (
                "Jaga pola makan seimbang dengan membatasi konsumsi garam dan "
                "gula berlebih."
            ),
            (
                "Lakukan olahraga ringan secara teratur dan cek kesehatan "
                "berkala minimal setahun sekali."
            ),
        ],
        "urgency": "low",
    },
    "Risiko Rendah": {
        "headline": "Perlu Pemantauan Ringan & Pola Hidup Sehat",
        "summary": (
            "Terdapat beberapa indikator yang mulai mendekati batas perhatian. "
            "Belum tergolong berat, namun baik untuk mulai dijaga sejak dini."
        ),
        "actions": [
            (
                "Perhatikan asupan cairan harian dan kurangi makanan tinggi "
                "natrium (garam) maupun olahan."
            ),
            "Pantau tekanan darah dan kadar gula darah secara berkala.",
            (
                "Konsultasikan hasil lab ini saat kunjungan kontrol rutin "
                "berikutnya."
            ),
        ],
        "urgency": "low_mod",
    },
    "Risiko Menengah": {
        "headline": "Disarankan Pemeriksaan Lanjutan dengan Dokter",
        "summary": (
            "Beberapa parameter laboratorium dan tanda vital menunjukkan adanya "
            "indikasi beban pada fungsi ginjal yang perlu dievaluasi lebih "
            "lanjut."
        ),
        "actions": [
            (
                "Jadwalkan konsultasi dengan dokter umum atau dokter penyakit "
                "dalam dalam waktu dekat."
            ),
            (
                "Hindari konsumsi obat pereda nyeri tanpa resep dokter karena "
                "dapat memengaruhi ginjal."
            ),
            (
                "Bawa catatan hasil pemeriksaan lab lengkap saat berkonsultasi "
                "ke Prima Medical Center."
            ),
        ],
        "urgency": "moderate",
    },
    "Risiko Tinggi": {
        "headline": "Segera Konsultasikan ke Dokter Spesialis",
        "summary": (
            "Hasil pemeriksaan menunjukkan perubahan signifikan pada indikator "
            "fungsi ginjal yang memerlukan evaluasi dan penanganan medis "
            "segera."
        ),
        "actions": [
            (
                "Segera buat janji temu dengan dokter spesialis penyakit dalam / "
                "konsultan ginjal."
            ),
            (
                "Jangan menunda pemeriksaan penunjang lanjutan yang "
                "direkomendasikan dokter."
            ),
            (
                "Jika disertai keluhan seperti bengkak pada kaki, sesak napas, "
                "atau lemas berat, segera kunjungi fasilitas kesehatan terdekat."
            ),
        ],
        "urgency": "high",
    },
}


class ScreeningInput(BaseModel):
    blood_urea: float
    pth: float
    il6: float
    potassium: float
    serum_albumin: float
    egfr: float
    cystatin_c: float
    serum_phosphate: float
    crp: float
    cholesterol: float
    sodium: float
    serum_creatinine: float
    bmi: float
    serum_calcium: float
    wbc_count: float


def _extract_estimator_and_features(artifact: Any):
    estimator = None
    feature_cols: List[str] = list(TOP_15_FEATURES)

    if isinstance(artifact, dict):
        estimator = (
            artifact.get("model")
            or artifact.get("pipeline")
            or artifact.get("best_model")
        )
        saved_features = artifact.get("feature_columns") or artifact.get(
            "features"
        )
        if saved_features:
            feature_cols = list(saved_features)
    else:
        estimator = artifact

    return estimator, feature_cols


def _validate_model_features(
    estimator: Any, feature_cols: List[str]
) -> List[str]:
    expected_features = set(TOP_15_FEATURES)
    if (
        len(feature_cols) != len(TOP_15_FEATURES)
        or set(feature_cols) != expected_features
    ):
        raise HTTPException(
            status_code=503,
            detail=(
                "File model tidak cocok dengan 15 fitur pemeriksaan yang aktif. "
                "Gunakan model yang dilatih dengan fitur pemeriksaan terbaru."
            ),
        )

    model_features = getattr(estimator, "feature_names_in_", None)
    if model_features is not None:
        model_features = [str(feature) for feature in model_features]
        if (
            len(model_features) != len(TOP_15_FEATURES)
            or set(model_features) != expected_features
        ):
            raise HTTPException(
                status_code=503,
                detail=(
                    "Fitur pada file model berbeda dari formulir pemeriksaan. "
                    "Gunakan model yang dilatih dengan 15 fitur pemeriksaan terbaru."
                ),
            )
        feature_cols = model_features

    model_feature_count = getattr(estimator, "n_features_in_", None)
    if (
        model_feature_count is not None
        and model_feature_count != len(TOP_15_FEATURES)
    ):
        raise HTTPException(
            status_code=503,
            detail=(
                "Jumlah fitur pada file model tidak cocok dengan formulir pemeriksaan. "
                "Gunakan model yang dilatih dengan 15 fitur pemeriksaan terbaru."
            ),
        )

    return feature_cols


@app.get("/")
def health_check():
    estimator, _ = _extract_estimator_and_features(model_artifact)
    return {
        "status": "online",
        "service": "Prima Medical Center Health Check",
        "model_loaded": estimator is not None,
        "model_path": MODEL_PATH,
    }


@app.post("/predict")
def predict_ckd(data: ScreeningInput):
    estimator, feature_cols = _extract_estimator_and_features(model_artifact)
    if estimator is None:
        raise HTTPException(
            status_code=503,
            detail=(
                "Layanan pemeriksaan sedang disiapkan. Pastikan file model "
                "(.joblib/.pkl/.pth) tersedia."
            ),
        )
    feature_cols = _validate_model_features(estimator, feature_cols)

    top15_values = {
        "Blood urea (mg/dl)": data.blood_urea,
        "Parathyroid hormone (PTH) level": data.pth,
        "Interleukin-6 (IL-6) level": data.il6,
        "Potassium level (mEq/L)": data.potassium,
        "Serum albumin level": data.serum_albumin,
        "Estimated Glomerular Filtration Rate (eGFR)": data.egfr,
        "Cystatin C level": data.cystatin_c,
        "Serum phosphate level": data.serum_phosphate,
        "C-reactive protein (CRP) level": data.crp,
        "Cholesterol level": data.cholesterol,
        "Sodium level (mEq/L)": data.sodium,
        "Serum creatinine (mg/dl)": data.serum_creatinine,
        "Body Mass Index (BMI)": data.bmi,
        "Serum calcium level": data.serum_calcium,
        "White blood cell count (cells/cumm)": data.wbc_count,
    }

    full_row: Dict[str, Any] = {
        col: top15_values[col] for col in feature_cols
    }

    df_input = pd.DataFrame([full_row], columns=feature_cols)

    try:
        raw_pred = estimator.predict(df_input)[0]
        mapped_label = LABEL_MAPPING.get(str(raw_pred), str(raw_pred))
        if mapped_label not in FOUR_CLASSES:
            raise HTTPException(
                status_code=503,
                detail=(
                    "Model menghasilkan kategori yang tidak dikenali. "
                    "Hasil pemeriksaan tidak dapat ditampilkan."
                ),
            )

        probabilities = None
        if hasattr(estimator, "predict_proba"):
            probs = estimator.predict_proba(df_input)[0]
            classes = [
                LABEL_MAPPING.get(str(c), str(c)) for c in estimator.classes_
            ]
            if any(cls_name not in FOUR_CLASSES for cls_name in classes):
                raise HTTPException(
                    status_code=503,
                    detail=(
                        "Kategori pada file model tidak sesuai dengan "
                        "kategori hasil pemeriksaan yang aktif."
                    ),
                )
            probabilities = {k: 0.0 for k in FOUR_CLASSES}
            for cls_name, p in zip(classes, probs):
                probabilities[cls_name] = round(
                    probabilities[cls_name] + float(p) * 100.0, 1
                )

        rec = RECOMMENDATIONS[mapped_label]

        return {
            "status": mapped_label,
            "headline": rec["headline"],
            "summary": rec["summary"],
            "actions": rec["actions"],
            "urgency": rec["urgency"],
            "probabilities": probabilities,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Terjadi kendala saat memproses hasil pemeriksaan: {str(e)}",
        )