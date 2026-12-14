import React, { useState, useRef } from "react";
import {
  HeartPulse,
  Activity,
  Droplets,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Info,
  HelpCircle,
  RotateCcw,
  Stethoscope,
  Clock,
  ChevronDown,
  ChevronUp,
  FileText,
  PhoneCall,
  Home,
} from "lucide-react";
import { SCREENING_STEPS, SAMPLE_PROFILES } from "./formConfig";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

const FIELD_KEYS = [
  "blood_urea",
  "pth",
  "il6",
  "potassium",
  "serum_albumin",
  "egfr",
  "cystatin_c",
  "serum_phosphate",
  "crp",
  "cholesterol",
  "sodium",
  "serum_creatinine",
  "bmi",
  "serum_calcium",
  "wbc_count",
];

const parseDetailMessage = (detail) => {
  if (!detail)
    return "Data input belum sesuai. Silakan periksa kembali isian kamu.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((errItem) => {
        const col = Array.isArray(errItem?.loc)
          ? errItem.loc[errItem.loc.length - 1]
          : "";
        const text = errItem?.msg || "nilai tidak valid";
        return col ? `${col}: ${text}` : text;
      })
      .join(" • ");
  }
  return JSON.stringify(detail);
};

const STEP_ICONS = {
  HeartPulse,
  Activity,
  Droplets,
  Sparkles,
};

const STATUS_STYLES = {
  Normal: {
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    badge: "bg-emerald-600 text-white",
    text: "text-emerald-900",
    subtext: "text-emerald-700",
    bar: "bg-emerald-500",
    icon: ShieldCheck,
  },
  "Risiko Rendah": {
    bg: "bg-sky-50",
    border: "border-sky-200",
    badge: "bg-sky-600 text-white",
    text: "text-sky-900",
    subtext: "text-sky-700",
    bar: "bg-sky-500",
    icon: CheckCircle2,
  },
  "Risiko Menengah": {
    bg: "bg-amber-50",
    border: "border-amber-200",
    badge: "bg-amber-500 text-white",
    text: "text-amber-950",
    subtext: "text-amber-800",
    bar: "bg-amber-500",
    icon: AlertTriangle,
  },
  "Risiko Tinggi": {
    bg: "bg-rose-50",
    border: "border-rose-200",
    badge: "bg-rose-600 text-white",
    text: "text-rose-950",
    subtext: "text-rose-800",
    bar: "bg-rose-600",
    icon: AlertTriangle,
  },
};

export default function App() {
  // 'welcome' | 'form' | 'result'
  const [screen, setScreen] = useState("welcome");
  const [currentStep, setCurrentStep] = useState(0);
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [openHints, setOpenHints] = useState({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [result, setResult] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const topRef = useRef(null);

  const scrollToTop = () => {
    if (topRef.current) {
      topRef.current.scrollIntoView({ behavior: "smooth" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleStart = () => {
    setScreen("form");
    setCurrentStep(0);
    setApiError("");
    scrollToTop();
  };

  const handleChange = (key, rawVal) => {
    setValues((prev) => ({ ...prev, [key]: rawVal }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const toggleHint = (key) => {
    setOpenHints((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const applySample = (profileKey) => {
    const sample = SAMPLE_PROFILES[profileKey];
    if (!sample) return;
    setValues({ ...sample.values });
    setErrors({});
    setApiError("");
  };

  const validateStep = (stepIndex) => {
    const step = SCREENING_STEPS[stepIndex];
    const newErrors = {};
    step.fields.forEach((f) => {
      const val = values[f.key];
      if (val === undefined || val === "" || val === null) {
        newErrors[f.key] = "Mohon isi angka pemeriksaan ini terlebih dahulu";
      } else if (Number.isNaN(Number(String(val).replace(",", ".").trim()))) {
        newErrors[f.key] = "Masukkan angka yang valid";
      }
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNextStep = () => {
    if (!validateStep(currentStep)) return;
    if (currentStep < SCREENING_STEPS.length - 1) {
      setCurrentStep((prev) => prev + 1);
      scrollToTop();
    } else {
      handleSubmit();
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
      scrollToTop();
    } else {
      setScreen("welcome");
      scrollToTop();
    }
  };

  const handleSubmit = async (e) => {
    if (e && typeof e.preventDefault === "function") {
      e.preventDefault();
    }

    // 1. Validasi semua langkah form terlebih dahulu
    for (let i = 0; i < SCREENING_STEPS.length; i++) {
      if (!validateStep(i)) {
        setCurrentStep(i);
        return;
      }
    }

    setApiError("");

    // 2. Normalisasi koma ke titik & pastikan semua 15 kolom bernilai angka valid
    const payload = {};
    for (const key of FIELD_KEYS) {
      const cleanStr = String(values[key] ?? "")
        .replace(",", ".")
        .trim();
      const numVal = Number(cleanStr);
      if (cleanStr === "" || Number.isNaN(numVal) || !Number.isFinite(numVal)) {
        setApiError(`Kolom "${key}" belum terisi dengan angka yang valid.`);
        return;
      }
      payload[key] = numVal;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(parseDetailMessage(data?.detail));
      }

      setResult(data);
      setScreen("result");
      scrollToTop();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isLocal =
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1";

      if (msg === "Failed to fetch") {
        setApiError(
          isLocal
            ? "Belum bisa terhubung ke server pemeriksaan lokal (port 8000). Pastikan server FastAPI sedang berjalan."
            : "Belum bisa terhubung ke layanan pemeriksaan. Silakan coba beberapa saat lagi atau hubungi petugas.",
        );
      } else {
        setApiError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setValues({});
    setErrors({});
    setResult(null);
    setApiError("");
    setShowDetails(false);
    setCurrentStep(0);
    setScreen("form");
    scrollToTop();
  };

  const totalFields = SCREENING_STEPS.reduce(
    (acc, s) => acc + s.fields.length,
    0,
  );
  const filledFields = Object.values(values).filter(
    (v) => v !== "" && v !== undefined && v !== null,
  ).length;
  const progressPercent = Math.round(
    ((currentStep + 1) / SCREENING_STEPS.length) * 100,
  );

  return (
    <div
      ref={topRef}
      className="min-h-screen flex flex-col bg-gradient-to-b from-brand-50/70 via-slate-50 to-slate-100"
    >
      {/* Header Navigasi Ringkas & Ramah Mobile */}
      <header className="sticky top-0 z-30 px-4 pt-3 sm:pt-4">
        <div className="max-w-3xl mx-auto h-16 px-4 sm:px-5 flex items-center justify-between bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl shadow-sm">
          <button
            onClick={() => {
              setScreen("welcome");
              scrollToTop();
            }}
            className="flex items-center gap-2.5 text-left group focus:outline-none"
          >
            <div className="brand-mark w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-sm group-hover:bg-brand-700">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <span className="block font-bold text-slate-900 text-sm sm:text-base leading-tight">
                Prima Medical Center
              </span>
              <span className="block text-[11px] sm:text-xs text-brand-700 font-medium">
                Layanan Cek Kesehatan Ginjal
              </span>
            </div>
          </button>

          {screen !== "welcome" && (
            <button
              onClick={() => {
                setScreen("welcome");
                scrollToTop();
              }}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-brand-700 bg-brand-50 hover:bg-brand-100 border border-brand-100 px-3.5 py-2 rounded-xl shadow-sm hover:shadow transition"
            >
              <Home className="w-4 h-4" />
              Beranda
            </button>
          )}
        </div>
      </header>

      {/* Konten Utama */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-6 sm:py-10">
        {/* ==================== HALAMAN AWAL (WELCOME) ==================== */}
        {screen === "welcome" && (
          <div className="space-y-6 sm:space-y-8 animate-fadeIn">
            {/* Hero Card */}
            <section className="interactive-card bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-slate-200/80 relative overflow-hidden">
              <div className="absolute -right-12 -top-12 w-48 h-48 bg-brand-100/60 rounded-full blur-2xl pointer-events-none" />
              <div className="relative space-y-5">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-50 border border-brand-200 text-brand-800 text-xs sm:text-sm font-semibold">
                  <HeartPulse className="w-4 h-4 text-brand-600" />
                  <span>Peduli Kesehatan Ginjal Sejak Dini</span>
                </div>

                <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-snug">
                  Selamat Datang di Layanan Cek Kesehatan Ginjal{" "}
                  <span className="text-brand-600">Prima Medical Center</span>
                </h1>

                <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                  Jaga kesehatan ginjalmu lebih awal dengan langkah sederhana.
                  Masukkan hasil pemeriksaan laboratorium dan tanda vitalmu
                  untuk mendapatkan gambaran kondisi ginjal serta saran
                  perawatan yang mudah dipahami.
                </p>

                {/* Info Cepat */}
                <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-1">
                  <div className="interactive-card bg-slate-50 rounded-2xl p-3 sm:p-4 border border-slate-100">
                    <Clock className="w-5 h-5 text-brand-600 mb-1.5" />
                    <p className="font-bold text-slate-900 text-xs sm:text-sm">
                      ± 2 Menit
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-500">
                      Pengisian cepat
                    </p>
                  </div>
                  <div className="interactive-card bg-slate-50 rounded-2xl p-3 sm:p-4 border border-slate-100">
                    <FileText className="w-5 h-5 text-brand-600 mb-1.5" />
                    <p className="font-bold text-slate-900 text-xs sm:text-sm">
                      4 Langkah
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-500">
                      Bertahap & jelas
                    </p>
                  </div>
                  <div className="interactive-card bg-slate-50 rounded-2xl p-3 sm:p-4 border border-slate-100">
                    <ShieldCheck className="w-5 h-5 text-brand-600 mb-1.5" />
                    <p className="font-bold text-slate-900 text-xs sm:text-sm">
                      Hasil Instan
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-500">
                      Saran tindak lanjut
                    </p>
                  </div>
                </div>

                {/* Tombol CTA Utama */}
                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={handleStart}
                    className="primary-action w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-2.5 bg-brand-600 hover:bg-brand-700 active:scale-[0.99] text-white font-bold text-base px-7 py-4 rounded-2xl shadow-md shadow-brand-600/20"
                  >
                    <span>Ayo Cek Sekarang</span>
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </section>

            {/* Panduan Persiapan Sebelum Mengisi */}
            <section className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200/80 space-y-4">
              <h2 className="font-bold text-slate-900 text-base sm:text-lg">
                Apa saja yang perlu disiapkan?
              </h2>
              <div className="grid sm:grid-cols-2 gap-3.5 text-sm">
                <div className="interactive-card flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50">
                  <div className="w-8 h-8 rounded-xl bg-brand-100 text-brand-700 font-bold flex items-center justify-center shrink-0">
                    1
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800">
                      Data Fisik & Tensi
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Tekanan darah atas, tinggi & berat badan (IMT), serta
                      perkiraan volume urin harian.
                    </p>
                  </div>
                </div>

                <div className="interactive-card flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50">
                  <div className="w-8 h-8 rounded-xl bg-brand-100 text-brand-700 font-bold flex items-center justify-center shrink-0">
                    2
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800">
                      Lembar Hasil Cek Darah
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Angka kreatinin, eGFR, urea, hemoglobin, albumin, serta
                      mineral tubuh dari hasil lab.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200/70 text-xs text-amber-900">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p>
                  <strong>Catatan:</strong> Layanan ini merupakan alat bantu
                  skrining awal kesehatan ginjal dan{" "}
                  <strong>bukan pengganti diagnosis dokter</strong>. Jika kamu
                  belum punya hasil lab, tersedia tombol simulasi contoh data di
                  dalam formulir untuk mencoba layanan ini.
                </p>
              </div>
            </section>
          </div>
        )}

        {/* ==================== HALAMAN FORM INTERAKTIF (STEPPER) ==================== */}
        {screen === "form" && (
          <div className="space-y-5 animate-fadeIn">
            {/* Progress Bar & Step Indicator */}
            <div className="interactive-card bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-200/80 space-y-3">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="font-bold text-brand-700">
                  Langkah {currentStep + 1} dari {SCREENING_STEPS.length}
                </span>
                <span className="text-slate-500 font-medium">
                  {filledFields}/{totalFields} data terisi
                </span>
              </div>

              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="progress-fill h-full rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              {/* Tab Langkah Kecil (Clickable jika sudah diisi) */}
              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {SCREENING_STEPS.map((st, idx) => {
                  const isActive = idx === currentStep;
                  const isDone = idx < currentStep;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        if (idx <= currentStep) {
                          setCurrentStep(idx);
                          scrollToTop();
                        }
                      }}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold truncate transition text-center ${
                        isActive
                          ? "bg-brand-600 text-white"
                          : isDone
                            ? "bg-brand-50 text-brand-700 hover:bg-brand-100"
                            : "bg-slate-100 text-slate-400 cursor-default"
                      }`}
                    >
                      {idx + 1}. {st.title.split(" ")[0]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Banner Contoh Pengisian Cepat (Membantu user awam mencoba) */}
            <div className="interactive-card bg-white rounded-2xl p-4 shadow-sm border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs sm:text-sm text-slate-600">
                <span className="font-semibold text-slate-800">
                  Belum pegang kertas hasil lab?
                </span>{" "}
                Coba isi otomatis dengan data simulasi:
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => applySample("sehat")}
                  className="sample-button flex-1 sm:flex-initial text-xs font-semibold px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                >
                  Contoh Sehat
                </button>
                <button
                  type="button"
                  onClick={() => applySample("perhatian")}
                  className="sample-button flex-1 sm:flex-initial text-xs font-semibold px-3 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
                >
                  Contoh Perlu Kontrol
                </button>
              </div>
            </div>

            {/* Card Formulir Langkah Aktif */}
            {(() => {
              const step = SCREENING_STEPS[currentStep];
              const IconComponent = STEP_ICONS[step.icon] || Activity;
              return (
                <section className="interactive-card bg-white rounded-3xl p-5 sm:p-8 shadow-sm border border-slate-200/80 space-y-6">
                  <div className="flex items-start gap-3.5 border-b border-slate-100 pb-4">
                    <div className="w-11 h-11 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                      <IconComponent className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                        {step.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        {step.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-5">
                    {step.fields.map((field) => {
                      const hasError = Boolean(errors[field.key]);
                      const isHintOpen = Boolean(openHints[field.key]);
                      return (
                        <div key={field.key} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <label
                              htmlFor={field.key}
                              className="block text-sm font-bold text-slate-800"
                            >
                              {field.label}
                            </label>
                            <button
                              type="button"
                              onClick={() => toggleHint(field.key)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:text-brand-800 bg-brand-50 px-2.5 py-1 rounded-full shrink-0"
                            >
                              <HelpCircle className="w-3.5 h-3.5" />
                              <span>
                                {isHintOpen ? "Tutup info" : "Apa ini?"}
                              </span>
                            </button>
                          </div>

                          {/* Penjelasan Bahasa Awam yang Bisa Dibuka/Tutup */}
                          {isHintOpen && (
                            <div className="p-3 rounded-xl bg-brand-50/70 border border-brand-100 text-xs text-slate-700 space-y-1">
                              <p>{field.hint}</p>
                              <p className="font-semibold text-brand-800">
                                {field.normalRange}
                              </p>
                            </div>
                          )}

                          <div className="relative flex items-center">
                            <input
                              id={field.key}
                              type="number"
                              inputMode="decimal"
                              step={field.step}
                              placeholder={field.placeholder}
                              value={values[field.key] ?? ""}
                              onChange={(e) =>
                                handleChange(field.key, e.target.value)
                              }
                              className={`field-control w-full rounded-2xl border px-4 py-3.5 pr-24 text-base font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                                hasError
                                  ? "border-rose-400 bg-rose-50/40 focus:ring-rose-500/20"
                                  : "border-slate-300 bg-slate-50/50 focus:bg-white focus:border-brand-600 focus:ring-brand-600/20"
                              }`}
                            />
                            <span className="absolute right-3.5 text-xs font-bold text-slate-500 bg-slate-200/70 px-2.5 py-1 rounded-lg pointer-events-none">
                              {field.unit}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-[11px] px-1">
                            <span className="text-slate-500">
                              {field.normalRange}
                            </span>
                            {hasError && (
                              <span className="font-semibold text-rose-600">
                                {errors[field.key]}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {apiError && (
                    <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-start gap-2.5">
                      <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                      <p>{apiError}</p>
                    </div>
                  )}

                  {/* Navigasi Bawah Form */}
                  <div className="pt-3 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handlePrevStep}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm sm:text-base transition"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>
                        {currentStep === 0 ? "Kembali" : "Sebelumnya"}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleNextStep}
                      className="primary-action flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-bold text-sm sm:text-base shadow-md shadow-brand-600/20"
                    >
                      <span>
                        {loading
                          ? "Sedang Memeriksa..."
                          : currentStep === SCREENING_STEPS.length - 1
                            ? "Lihat Hasil Pemeriksaan"
                            : "Lanjut"}
                      </span>
                      {!loading && <ArrowRight className="w-4 h-4" />}
                    </button>
                  </div>
                </section>
              );
            })()}
          </div>
        )}

        {/* ==================== HALAMAN HASIL PEMERIKSAAN (RESULT) ==================== */}
        {screen === "result" && result && (
          <div className="space-y-6 animate-fadeIn">
            {(() => {
              const style =
                STATUS_STYLES[result.status] || STATUS_STYLES.Normal;
              const StatusIcon = style.icon;
              return (
                <>
                  {/* Kartu Utama Status Kesehatan */}
                  <section
                    className={`rounded-3xl p-6 sm:p-8 border-2 ${style.bg} ${style.border} shadow-sm space-y-5`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold ${style.badge}`}
                      >
                        Status: {result.status}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        Prima Medical Center
                      </span>
                    </div>

                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center shrink-0">
                        <StatusIcon className={`w-7 h-7 ${style.subtext}`} />
                      </div>
                      <div className="space-y-1.5">
                        <h1
                          className={`text-xl sm:text-2xl font-extrabold ${style.text}`}
                        >
                          {result.headline}
                        </h1>
                        <p
                          className={`text-sm sm:text-base leading-relaxed ${style.subtext}`}
                        >
                          {result.summary}
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* Kartu Saran Langkah Selanjutnya */}
                  <section className="interactive-card bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200/80 space-y-4">
                    <h2 className="text-base sm:text-lg font-bold text-slate-900">
                      Saran Langkah Perawatan untuk Kamu
                    </h2>
                    <ul className="space-y-3">
                      {result.actions.map((item, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-sm text-slate-700"
                        >
                          <span className="w-6 h-6 rounded-full bg-brand-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <span className="leading-relaxed">{item}</span>
                        </li>
                      ))}
                    </ul>

                    {(result.urgency === "moderate" ||
                      result.urgency === "high") && (
                      <div className="pt-2">
                        <div className="p-4 rounded-2xl bg-brand-50 border border-brand-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <PhoneCall className="w-5 h-5 text-brand-700 shrink-0" />
                            <div className="text-xs sm:text-sm">
                              <p className="font-bold text-brand-900">
                                Butuh Konsultasi Dokter?
                              </p>
                              <p className="text-brand-700">
                                Tim medis Prima Medical Center siap membantu
                                pemeriksaan lanjutan.
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-bold text-brand-800 bg-white px-3.5 py-2 rounded-xl border border-brand-200 text-center">
                            Poli Penyakit Dalam • 08.00–20.00
                          </span>
                        </div>
                      </div>
                    )}
                  </section>

                  {/* Rincian Gambaran Kecenderungan (Collapsible agar tidak membingungkan) */}
                  {result.probabilities && (
                    <section className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border border-slate-200/80">
                      <button
                        type="button"
                        onClick={() => setShowDetails((prev) => !prev)}
                        className="w-full flex items-center justify-between text-left"
                      >
                        <div>
                          <h3 className="text-sm sm:text-base font-bold text-slate-900">
                            Lihat Rincian Tingkat Kecenderungan
                          </h3>
                          <p className="text-xs text-slate-500">
                            Perbandingan persentase pada masing-masing kategori
                            risiko
                          </p>
                        </div>
                        {showDetails ? (
                          <ChevronUp className="w-5 h-5 text-slate-500" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-slate-500" />
                        )}
                      </button>

                      {showDetails && (
                        <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                          {[
                            "Normal",
                            "Risiko Rendah",
                            "Risiko Menengah",
                            "Risiko Tinggi",
                          ].map((cat) => {
                            const pct = result.probabilities[cat] ?? 0;
                            const barColor = (
                              STATUS_STYLES[cat] || STATUS_STYLES.Normal
                            ).bar;
                            return (
                              <div key={cat} className="space-y-1">
                                <div className="flex justify-between text-xs font-semibold text-slate-700">
                                  <span>{cat}</span>
                                  <span>{pct}%</span>
                                </div>
                                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${barColor} transition-all duration-500`}
                                    style={{
                                      width: `${Math.min(100, Math.max(2, pct))}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  )}

                  {/* Disclaimer Medis & Tombol Cek Ulang */}
                  <div className="p-4 rounded-2xl bg-slate-200/60 text-xs text-slate-600 leading-relaxed flex items-start gap-2.5">
                    <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                    <p>
                      <strong>Informasi Penting:</strong> Hasil pemeriksaan di
                      atas disusun sebagai panduan skrining awal berdasarkan
                      angka yang kamu masukkan, bukan diagnosis medis resmi.
                      Selalu diskusikan hasil laboratorium kamu bersama dokter
                      di Prima Medical Center.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={handleReset}
                      className="primary-action flex-1 inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm sm:text-base shadow-md shadow-brand-600/20"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Cek Data Lainnya</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setScreen("welcome");
                        scrollToTop();
                      }}
                      className="px-6 py-4 rounded-2xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm sm:text-base transition"
                    >
                      Kembali ke Beranda
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </main>

      {/* Footer Sederhana */}
      <footer className="border-t border-slate-200/80 bg-white py-5 mt-8">
        <div className="max-w-3xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p className="font-semibold text-slate-700">
            © 2026 Prima Medical Center
          </p>
          <p>Layanan Informasi & Skrining Kesehatan Ginjal</p>
        </div>
      </footer>
    </div>
  );
}
