"use client";

import { useEffect, useState } from "react";
import { FileDown } from "lucide-react";
import { PROGRAM_LABELS, formatDateId } from "@/lib/format";

interface RecapRow {
  id: string;
  sessionDate: string;
  subjectName: string;
  tutorName: string;
  program: string;
  groupName: string | null;
  durationMinutes: number;
  status: string;
  materialNotes: string | null;
}

export default function LearningRecapPage() {
  const [students, setStudents] = useState<{ id: string; fullName: string }[]>([]);
  const [groups, setGroups] = useState<{ id: string; name: string }[]>([]);
  const [studentId, setStudentId] = useState("");
  const [studyGroupId, setStudyGroupId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [rows, setRows] = useState<RecapRow[]>([]);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/students").then((r) => r.json()),
      fetch("/api/admin/groups").then((r) => r.json()),
    ]).then(([s, g]) => {
      setStudents(s.students || []);
      setGroups(g.groups || []);
    });
  }, []);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (studentId) params.set("studentId", studentId);
    if (studyGroupId) params.set("studyGroupId", studyGroupId);
    if (from) params.set("from", from);
    if (to) params.set("to", to);

    fetch(`/api/admin/recaps?${params.toString()}`)
      .then((r) => r.json())
      .then((json) => {
        if (active) setRows(json.rows || []);
      });
    return () => {
      active = false;
    };
  }, [studentId, studyGroupId, from, to]);

  const canDownloadPdf = Boolean(studentId || studyGroupId);
  const pdfParams = new URLSearchParams();
  if (studentId) pdfParams.set("studentId", studentId);
  if (studyGroupId) pdfParams.set("studyGroupId", studyGroupId);
  if (from) pdfParams.set("from", from);
  if (to) pdfParams.set("to", to);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black font-serif text-[#1F366A]">
            Presensi &amp; Rekap Belajar Otomatis
          </h2>
          <p className="text-xs text-slate-500">
            Riwayat presensi dikelompokkan rapi untuk screenshot atau unduh PDF laporan orang tua.
          </p>
        </div>

        {canDownloadPdf && (
          <a
            href={`/api/admin/recaps/pdf?${pdfParams.toString()}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl btn-cemerlang-yellow text-xs shadow"
          >
            <FileDown className="w-4 h-4" />
            Unduh PDF Ringkas
          </a>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs shadow-sm">
        <div>
          <label className="block font-bold text-[#1F366A] mb-1">Filter Siswa</label>
          <select
            value={studentId}
            onChange={(e) => {
              setStudentId(e.target.value);
              if (e.target.value) setStudyGroupId("");
            }}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
          >
            <option value="">-- Semua Siswa --</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-bold text-[#1F366A] mb-1">
            Filter Kelompok
          </label>
          <select
            value={studyGroupId}
            onChange={(e) => {
              setStudyGroupId(e.target.value);
              if (e.target.value) setStudentId("");
            }}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
          >
            <option value="">-- Semua Kelompok --</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-bold text-[#1F366A] mb-1">
            Dari Tanggal
          </label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2"
          />
        </div>

        <div>
          <label className="block font-bold text-[#1F366A] mb-1">
            Sampai Tanggal
          </label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2"
          />
        </div>
      </div>

      {/* Kartu Rekap Siap Screenshot */}
      <div className="bg-white rounded-3xl border-2 border-[#1F366A]/15 p-6 space-y-4 shadow-sm">
        <div className="flex flex-wrap justify-between items-center border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-black text-base text-[#1F366A] font-serif">
              Laporan Rekap Pertemuan
            </h3>
            <p className="text-xs text-slate-500">
              Total pertemuan tercatat:{" "}
              <strong className="text-[#1F366A]">{rows.length}</strong> sesi
            </p>
          </div>
          {!canDownloadPdf && (
            <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-[#FFF7E9] text-[#1F366A] border border-amber-200">
              Pilih 1 Siswa atau Kelompok untuk mengaktifkan ekspor PDF
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#1F366A] text-white font-bold uppercase text-[10px]">
              <tr>
                <th className="px-4 py-3 rounded-tl-xl">Tanggal</th>
                <th className="px-4 py-3">Mapel</th>
                <th className="px-4 py-3">Tentor</th>
                <th className="px-4 py-3">Program / Target</th>
                <th className="px-4 py-3">Durasi</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 rounded-tr-xl">Catatan Materi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Belum ada riwayat presensi pada filter ini.
                  </td>
                </tr>
              )}
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                    {formatDateId(r.sessionDate)}
                  </td>
                  <td className="px-4 py-3 font-bold text-[#1F366A]">
                    {r.subjectName}
                  </td>
                  <td className="px-4 py-3">{r.tutorName}</td>
                  <td className="px-4 py-3">
                    {PROGRAM_LABELS[r.program] ?? r.program}
                    {r.groupName ? ` • ${r.groupName}` : ""}
                  </td>
                  <td className="px-4 py-3">{r.durationMinutes} mnt</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        r.status === "HADIR"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {r.materialNotes || "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
