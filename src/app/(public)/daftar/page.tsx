"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Copy, Upload, UserPlus } from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";

interface StudyGroupOption {
  id: string;
  name: string;
  educationLevel: string;
  program: string;
}

interface DistanceTierOption {
  id: string;
  label: string;
  studentExtra: number;
}

interface PaymentChannelOption {
  id: string;
  name: string;
  type: "CASH" | "TRANSFER";
  accountName: string | null;
  accountNumber: string | null;
  qrisImageUrl: string | null;
  instructions: string | null;
}

export default function PublicRegistrationPage() {
  const [studyGroups, setStudyGroups] = useState<StudyGroupOption[]>([]);
  const [distanceTiers, setDistanceTiers] = useState<DistanceTierOption[]>([]);
  const [paymentChannels, setPaymentChannels] = useState<PaymentChannelOption[]>([]);

  const [studentName, setStudentName] = useState("");
  const [address, setAddress] = useState("");
  const [studentWa, setStudentWa] = useState("");
  const [parentWa, setParentWa] = useState("");
  const [schoolName, setSchoolName] = useState("");
  const [educationLevel, setEducationLevel] = useState("SD");
  const [gradeNumber, setGradeNumber] = useState<string>("6");
  const [program, setProgram] = useState("PRIVAT");
  const [studyGroupId, setStudyGroupId] = useState("");
  const [distanceTierId, setDistanceTierId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "TRANSFER">("TRANSFER");
  const [paymentChannelId, setPaymentChannelId] = useState("");
  const [copiedRek, setCopiedRek] = useState(false);
  const [registrationFee, setRegistrationFee] = useState("100000");
  const [paymentProofUrl, setPaymentProofUrl] = useState("");
  const [uploading, setUploading] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successName, setSuccessName] = useState("");

  useEffect(() => {
    fetch("/api/public/registration-options")
      .then((r) => r.json())
      .then((data) => {
        setStudyGroups(data.studyGroups || []);
        setDistanceTiers(data.distanceTiers || []);
        const channels: PaymentChannelOption[] = data.paymentChannels || [];
        setPaymentChannels(channels);
        if (channels.length > 0) {
          setPaymentChannelId(channels[0].id);
          setPaymentMethod(channels[0].type);
        }
      })
      .catch(() => {});
  }, []);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/public/upload-proof", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal mengunggah bukti bayar.");
        return;
      }
      setPaymentProofUrl(json.url);
    } catch {
      setError("Gagal mengunggah file.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const needsGrade = ["SD", "SMP", "SMA"].includes(educationLevel);
      const res = await fetch("/api/public/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName,
          address,
          studentWa,
          parentWa,
          schoolName,
          educationLevel,
          gradeNumber: needsGrade && gradeNumber ? Number(gradeNumber) : null,
          program,
          studyGroupId:
            program === "KELOMPOK" || program === "CLASSICAL"
              ? studyGroupId || null
              : null,
          distanceTierId: program === "HOME_PRIVAT" ? distanceTierId || null : null,
          paymentMethod,
          paymentChannelId: paymentChannelId || null,
          registrationFee: Number(registrationFee || 0),
          paymentProofUrl: paymentProofUrl || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal mengirim pendaftaran.");
        return;
      }
      setSuccessName(studentName);
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F8FD]">
      <PublicNavbar />

      {successName ? (
        <main className="flex-1 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl border-4 border-[#1F366A] p-8 text-center space-y-4 shadow-xl">
            <div className="w-16 h-16 rounded-2xl bg-[#FFF7E9] border-2 border-[#FFBE2A] text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h1 className="text-xl font-black font-serif text-[#1F366A]">
              Pendaftaran Berhasil Dikirim!
            </h1>
            <p className="text-sm text-slate-600">
              Data atas nama <strong className="text-[#1F366A]">{successName}</strong> saat
              ini berstatus{" "}
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-xs">
                Menunggu Verifikasi
              </span>
              . Admin akan mengecek bukti pembayaran dan menghubungi via WhatsApp.
            </p>
            <div className="pt-2 flex justify-center gap-3">
              <button
                onClick={() => {
                  setSuccessName("");
                  setStudentName("");
                  setPaymentProofUrl("");
                }}
                className="px-5 py-2.5 rounded-xl btn-cemerlang-yellow text-xs shadow"
              >
                Daftarkan Siswa Lain
              </button>
              <Link
                href="/"
                className="px-5 py-2.5 rounded-xl border border-slate-300 text-[#1F366A] text-xs font-bold hover:bg-slate-50"
              >
                Beranda
              </Link>
            </div>
          </div>
        </main>
      ) : (
        <main className="flex-1 py-8 px-4">
          <div className="max-w-2xl mx-auto space-y-5">
            <div className="bg-[#1F366A] text-white rounded-3xl p-6 shadow-lg border-b-4 border-[#FFBE2A] flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#FFBE2A] text-[#1F366A] flex items-center justify-center shrink-0 shadow">
                <UserPlus className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-black font-serif tracking-tight">
                  Formulir Pendaftaran Siswa Baru
                </h1>
                <p className="text-xs text-blue-100 mt-0.5">
                  Lengkapi biodata siswa &amp; bukti pembayaran tanpa perlu login akun.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5 shadow-sm"
            >
              {error && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1.5">
                    Nama Lengkap Siswa *
                  </label>
                  <input
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Contoh: Nadia Putri"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1F366A]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1.5">
                    Alamat Lengkap *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Jl. Melati No. 12, Kel..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1F366A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1.5">
                    No. WhatsApp Siswa *
                  </label>
                  <input
                    type="tel"
                    required
                    value={studentWa}
                    onChange={(e) => setStudentWa(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1F366A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1.5">
                    No. WhatsApp Orang Tua *
                  </label>
                  <input
                    type="tel"
                    required
                    value={parentWa}
                    onChange={(e) => setParentWa(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1F366A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1.5">
                    Asal Sekolah *
                  </label>
                  <input
                    type="text"
                    required
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    placeholder="Contoh: SMPN 2"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1F366A]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1.5">
                      Jenjang *
                    </label>
                    <select
                      value={educationLevel}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEducationLevel(val);
                        if (val === "SD") setGradeNumber("6");
                        else if (val === "SMP") setGradeNumber("7");
                        else if (val === "SMA") setGradeNumber("10");
                        else setGradeNumber("");
                      }}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
                    >
                      <option value="TK">TK</option>
                      <option value="SD">SD</option>
                      <option value="SMP">SMP</option>
                      <option value="SMA">SMA</option>
                      <option value="UTBK">UTBK</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1.5">
                      Kelas
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      disabled={!["SD", "SMP", "SMA"].includes(educationLevel)}
                      value={gradeNumber}
                      onChange={(e) => setGradeNumber(e.target.value)}
                      placeholder="-"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm disabled:bg-slate-100"
                    />
                  </div>
                </div>
              </div>

              <hr className="border-slate-200" />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1.5">
                    Program Belajar *
                  </label>
                  <select
                    value={program}
                    onChange={(e) => setProgram(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                  >
                    <option value="PRIVAT">Privat (di Bimbel)</option>
                    <option value="HOME_PRIVAT">Home Privat (Guru ke Rumah)</option>
                    <option value="KELOMPOK">Kelompok Belajar</option>
                    <option value="CLASSICAL">Classical</option>
                  </select>
                </div>

                {(program === "KELOMPOK" || program === "CLASSICAL") && (
                  <div>
                    <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1.5">
                      Kelompok Tersedia (Opsional)
                    </label>
                    <select
                      value={studyGroupId}
                      onChange={(e) => setStudyGroupId(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                    >
                      <option value="">-- Diatur Admin --</option>
                      {studyGroups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name} ({g.educationLevel})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {program === "HOME_PRIVAT" && (
                  <div>
                    <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1.5">
                      Estimasi Jarak Rumah
                    </label>
                    <select
                      value={distanceTierId}
                      onChange={(e) => setDistanceTierId(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                    >
                      <option value="">-- Pilih Jarak --</option>
                      {distanceTiers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <hr className="border-slate-200" />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1.5">
                    Pilih Metode Pembayaran *
                  </label>
                  {paymentChannels.length > 0 ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {paymentChannels.map((ch) => {
                          const selected = paymentChannelId === ch.id;
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              onClick={() => {
                                setPaymentChannelId(ch.id);
                                setPaymentMethod(ch.type);
                              }}
                              className={`text-left p-3 rounded-xl border-2 transition ${
                                selected
                                  ? "border-[#1F366A] bg-[#1F366A] text-white shadow-sm"
                                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`text-xs font-extrabold ${
                                    selected ? "text-[#FFBE2A]" : "text-[#1F366A]"
                                  }`}
                                >
                                  {ch.name}
                                </span>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                    selected
                                      ? "bg-white/15 text-white"
                                      : "bg-slate-100 text-slate-600"
                                  }`}
                                >
                                  {ch.type}
                                </span>
                              </div>
                              {ch.accountNumber && (
                                <p
                                  className={`text-[11px] font-mono mt-1 ${
                                    selected ? "text-blue-100" : "text-slate-500"
                                  }`}
                                >
                                  {ch.accountNumber}
                                </p>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {(() => {
                        const activeCh = paymentChannels.find(
                          (c) => c.id === paymentChannelId
                        );
                        if (!activeCh) return null;
                        return (
                          <div className="rounded-2xl bg-[#FFF7E9] border border-amber-200 p-4 text-xs space-y-2">
                            <p className="font-black text-[#1F366A]">
                              Info Pembayaran: {activeCh.name}
                            </p>
                            {activeCh.accountNumber && (
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono font-bold text-sm text-[#1F366A]">
                                  {activeCh.accountNumber}
                                </span>
                                {activeCh.accountName && (
                                  <span className="text-slate-600">
                                    a.n. <strong>{activeCh.accountName}</strong>
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(
                                      activeCh.accountNumber || ""
                                    );
                                    setCopiedRek(true);
                                    setTimeout(() => setCopiedRek(false), 1800);
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-amber-300 text-[11px] font-bold text-[#1F366A]"
                                >
                                  <Copy className="w-3 h-3" />
                                  {copiedRek ? "Disalin!" : "Salin"}
                                </button>
                              </div>
                            )}
                            {activeCh.qrisImageUrl && (
                              <div>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={activeCh.qrisImageUrl}
                                  alt={`QRIS ${activeCh.name}`}
                                  className="h-44 rounded-xl border border-amber-200 bg-white p-1 object-contain"
                                />
                              </div>
                            )}
                            {activeCh.instructions && (
                              <p className="text-slate-600">{activeCh.instructions}</p>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {(["TRANSFER", "CASH"] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setPaymentMethod(m)}
                          className={`py-2.5 px-3 rounded-xl border-2 text-xs font-bold transition ${
                            paymentMethod === m
                              ? "border-[#1F366A] bg-[#1F366A] text-[#FFBE2A]"
                              : "border-slate-200 text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          {m === "TRANSFER" ? "Transfer Bank" : "Cash / Tunai"}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1.5">
                    Nominal Pendaftaran (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={registrationFee}
                    onChange={(e) => setRegistrationFee(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1.5">
                    Upload Bukti Bayar {paymentMethod === "TRANSFER" ? "*" : "(Opsional)"}
                  </label>
                  <label className="flex items-center justify-center gap-2 border-2 border-dashed border-amber-300 rounded-2xl p-5 cursor-pointer hover:border-[#FFBE2A] transition bg-[#FFF7E9]">
                    <Upload className="w-5 h-5 text-[#1F366A]" />
                    <span className="text-xs font-bold text-[#1F366A]">
                      {uploading
                        ? "Mengunggah gambar..."
                        : paymentProofUrl
                          ? "Bukti terunggah (klik untuk ganti)"
                          : "Pilih gambar JPG / PNG / WEBP (maks 3 MB)"}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                  </label>
                  {paymentProofUrl && (
                    <div className="mt-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={paymentProofUrl}
                        alt="Preview bukti bayar"
                        className="h-36 rounded-xl border border-slate-200 object-contain"
                      />
                    </div>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || uploading}
                className="w-full py-3.5 rounded-2xl btn-cemerlang-yellow disabled:opacity-60 text-sm shadow-md"
              >
                {submitting ? "Mengirim Pendaftaran..." : "Kirim Pendaftaran Sekarang"}
              </button>
            </form>
          </div>
        </main>
      )}
    </div>
  );
}
