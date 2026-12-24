"use client";

import { useEffect, useState } from "react";
import { Check, Eye, X } from "lucide-react";
import { PROGRAM_LABELS, formatDateId, formatRupiah } from "@/lib/format";

interface RegistrationRow {
  id: string;
  studentName: string;
  address: string;
  studentWa: string;
  parentWa: string;
  schoolName: string;
  educationLevel: string;
  gradeNumber: number | null;
  program: string;
  paymentMethod: string;
  registrationFee: number;
  paymentProofUrl: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
  studyGroup: { name: string } | null;
  distanceTier: { label: string } | null;
  paymentChannel: { name: string } | null;
}

export default function RegistrationsAdminPage() {
  const [statusFilter, setStatusFilter] = useState<
    "PENDING" | "APPROVED" | "REJECTED"
  >("PENDING");
  const [rows, setRows] = useState<RegistrationRow[]>([]);
  const [selectedProof, setSelectedProof] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<RegistrationRow | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busyId, setBusyId] = useState("");
  const [feedback, setFeedback] = useState("");

  async function reloadData(status: "PENDING" | "APPROVED" | "REJECTED") {
    const res = await fetch(`/api/admin/registrations?status=${status}`);
    const json = await res.json();
    setRows(json.registrations || []);
  }

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/registrations?status=${statusFilter}`)
      .then((r) => r.json())
      .then((json) => {
        if (active) setRows(json.registrations || []);
      });
    return () => {
      active = false;
    };
  }, [statusFilter]);

  async function handleApprove(id: string) {
    setBusyId(id);
    setFeedback("");
    try {
      const res = await fetch(`/api/admin/registrations/${id}/approve`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(json.error || "Gagal verifikasi.");
      } else {
        setFeedback("Siswa diterima dan otomatis masuk Master Database.");
        await reloadData(statusFilter);
      }
    } finally {
      setBusyId("");
    }
  }

  async function submitReject(e: React.FormEvent) {
    e.preventDefault();
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    try {
      await fetch(`/api/admin/registrations/${rejectTarget.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: rejectReason || undefined }),
      });
      setRejectTarget(null);
      setRejectReason("");
      await reloadData(statusFilter);
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black font-serif text-[#1F366A]">
            Verifikasi Pendaftar Baru
          </h2>
          <p className="text-xs text-slate-500">
            Cek bukti pembayaran dan klik Terima untuk memasukkan siswa ke Master Database.
          </p>
        </div>

        <div className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          {(["PENDING", "APPROVED", "REJECTED"] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition ${
                statusFilter === st
                  ? "bg-[#1F366A] text-[#FFBE2A] shadow-sm"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {st === "PENDING"
                ? "Menunggu Verifikasi"
                : st === "APPROVED"
                  ? "Diterima"
                  : "Ditolak"}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
          {feedback}
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3.5">Tanggal</th>
              <th className="px-5 py-3.5">Calon Siswa</th>
              <th className="px-5 py-3.5">Kontak WA</th>
              <th className="px-5 py-3.5">Program &amp; Kelas</th>
              <th className="px-5 py-3.5">Pembayaran</th>
              <th className="px-5 py-3.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                  Tidak ada data pendaftar pada status ini.
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50/70 transition">
                <td className="px-5 py-3.5 whitespace-nowrap text-slate-500">
                  {formatDateId(r.createdAt)}
                </td>
                <td className="px-5 py-3.5">
                  <p className="font-bold text-[#1F366A] text-sm">
                    {r.studentName}
                  </p>
                  <p className="text-slate-500">{r.schoolName}</p>
                </td>
                <td className="px-5 py-3.5">
                  <p className="font-semibold text-slate-700">Siswa: {r.studentWa}</p>
                  <p className="text-slate-500">Ortu: {r.parentWa}</p>
                </td>
                <td className="px-5 py-3.5">
                  <p className="font-bold text-[#1F366A]">
                    {PROGRAM_LABELS[r.program] ?? r.program}
                    {r.studyGroup ? ` (${r.studyGroup.name})` : ""}
                  </p>
                  <p className="text-slate-500">
                    {r.educationLevel}
                    {r.gradeNumber ? ` Kelas ${r.gradeNumber}` : ""}
                    {r.distanceTier ? ` • ${r.distanceTier.label}` : ""}
                  </p>
                </td>
                <td className="px-5 py-3.5">
                  <p className="font-bold text-slate-800">
                    {r.paymentChannel?.name || r.paymentMethod} •{" "}
                    {formatRupiah(r.registrationFee)}
                  </p>
                  {r.paymentProofUrl && (
                    <button
                      onClick={() => setSelectedProof(r.paymentProofUrl)}
                      className="inline-flex items-center gap-1 text-[#1F366A] font-bold hover:underline mt-0.5"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#E5A817]" /> Lihat Bukti
                    </button>
                  )}
                </td>
                <td className="px-5 py-3.5 text-right whitespace-nowrap">
                  {r.status === "PENDING" && (
                    <div className="inline-flex gap-1.5">
                      <button
                        disabled={busyId === r.id}
                        onClick={() => handleApprove(r.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-sm"
                      >
                        <Check className="w-3.5 h-3.5" /> Terima
                      </button>
                      <button
                        disabled={busyId === r.id}
                        onClick={() => {
                          setRejectTarget(r);
                          setRejectReason("");
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold"
                      >
                        <X className="w-3.5 h-3.5" /> Tolak
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedProof && (
        <div
          onClick={() => setSelectedProof(null)}
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border-4 border-[#1F366A] p-5 max-w-lg w-full space-y-3 shadow-2xl"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-black text-sm text-[#1F366A]">
                Bukti Pembayaran
              </h3>
              <button
                onClick={() => setSelectedProof(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selectedProof}
              alt="Bukti pembayaran"
              className="w-full max-h-[70vh] object-contain rounded-2xl border border-slate-200"
            />
          </div>
        </div>
      )}

      {rejectTarget && (
        <div
          onClick={() => setRejectTarget(null)}
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
        >
          <form
            onSubmit={submitReject}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border-4 border-[#1F366A] p-6 max-w-md w-full space-y-4 shadow-2xl"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-black text-base text-[#1F366A] font-serif">
                Tolak Pendaftaran
              </h3>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Pendaftar: <strong className="text-[#1F366A]">{rejectTarget.studentName}</strong>
            </p>
            <div>
              <label className="block text-xs font-bold text-[#1F366A] mb-1">
                Alasan Penolakan (Opsional)
              </label>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Contoh: Bukti transfer belum terbaca / nominal belum sesuai"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busyId === rejectTarget.id}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                Konfirmasi Tolak
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
