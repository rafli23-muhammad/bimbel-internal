"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import {
  AlertTriangle,
  CalendarDays,
  Copy,
  Download,
  LayoutGrid,
  Plus,
  Table2,
  Trash2,
} from "lucide-react";
import { DAY_NAMES, minutesToTime } from "@/lib/format";

interface ScheduleRow {
  id: string;
  mode: "REGULAR" | "EXAM";
  dayOfWeek: number;
  specificDate: string | null;
  startMinute: number;
  endMinute: number;
  tutor: { id: string; name: string };
  subject: { id: string; name: string };
  room: { id: string; name: string } | null;
  student: { id: string; fullName: string } | null;
  studyGroup: { id: string; name: string } | null;
}

interface OptionItem {
  id: string;
  name: string;
}

export default function SchedulesAdminPage() {
  const [mode, setMode] = useState<"REGULAR" | "EXAM">("REGULAR");
  const [viewLayout, setViewLayout] = useState<"grid" | "table">("grid");
  const [schedules, setSchedules] = useState<ScheduleRow[]>([]);
  const [tutors, setTutors] = useState<OptionItem[]>([]);
  const [subjects, setSubjects] = useState<OptionItem[]>([]);
  const [rooms, setRooms] = useState<OptionItem[]>([]);
  const [students, setStudents] = useState<{ id: string; fullName: string }[]>([]);
  const [groups, setGroups] = useState<OptionItem[]>([]);

  const [filterTutorId, setFilterTutorId] = useState("");
  const [filterStudentId, setFilterStudentId] = useState("");

  const [tutorId, setTutorId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [roomId, setRoomId] = useState("");
  const [targetType, setTargetType] = useState<"student" | "group">("student");
  const [studentId, setStudentId] = useState("");
  const [studyGroupId, setStudyGroupId] = useState("");
  const [dayOfWeek, setDayOfWeek] = useState("1");
  const [specificDate, setSpecificDate] = useState("");
  const [startTime, setStartTime] = useState("15:00");
  const [endTime, setEndTime] = useState("16:30");

  const [conflictAlert, setConflictAlert] = useState("");
  const [copyMsg, setCopyMsg] = useState("");
  const posterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/masters").then((r) => r.json()),
      fetch("/api/admin/students?status=ACTIVE").then((r) => r.json()),
      fetch("/api/admin/groups").then((r) => r.json()),
    ]).then(([m, s, g]) => {
      setTutors(m.tutors || []);
      setSubjects(m.subjects || []);
      setRooms(m.rooms || []);
      setStudents(s.students || []);
      setGroups(g.groups || []);
      if (m.tutors?.[0]) setTutorId(m.tutors[0].id);
      if (m.subjects?.[0]) setSubjectId(m.subjects[0].id);
    });
  }, []);

  const loadSchedules = useCallback(async () => {
    const params = new URLSearchParams({ mode });
    if (filterTutorId) params.set("tutorId", filterTutorId);
    if (filterStudentId) params.set("studentId", filterStudentId);
    const res = await fetch(`/api/admin/schedules?${params.toString()}`);
    const json = await res.json();
    setSchedules(json.schedules || []);
  }, [mode, filterTutorId, filterStudentId]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ mode });
    if (filterTutorId) params.set("tutorId", filterTutorId);
    if (filterStudentId) params.set("studentId", filterStudentId);
    fetch(`/api/admin/schedules?${params.toString()}`)
      .then((r) => r.json())
      .then((json) => {
        if (active) setSchedules(json.schedules || []);
      });
    return () => {
      active = false;
    };
  }, [mode, filterTutorId, filterStudentId]);

  async function handleAddSchedule(e: React.FormEvent) {
    e.preventDefault();
    setConflictAlert("");

    const res = await fetch("/api/admin/schedules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode,
        tutorId,
        subjectId,
        roomId: roomId || null,
        studentId: targetType === "student" ? studentId || null : null,
        studyGroupId: targetType === "group" ? studyGroupId || null : null,
        dayOfWeek: Number(dayOfWeek),
        specificDate: mode === "EXAM" && specificDate ? specificDate : null,
        startTime,
        endTime,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setConflictAlert(json.error || "Gagal menyimpan jadwal.");
      return;
    }
    await loadSchedules();
  }

  async function handleDelete(id: string) {
    await fetch(`/api/admin/schedules/${id}`, { method: "DELETE" });
    await loadSchedules();
  }

  const activeTutorFilterName =
    tutors.find((t) => t.id === filterTutorId)?.name || "";
  const activeStudentFilterName =
    students.find((s) => s.id === filterStudentId)?.fullName || "";

  const filterBadgeText = [
    activeStudentFilterName ? `Siswa: ${activeStudentFilterName}` : "",
    activeTutorFilterName ? `Tentor: ${activeTutorFilterName}` : "",
  ]
    .filter(Boolean)
    .join(" • ");

  function handleCopyWa() {
    const title = mode === "REGULAR" ? "JADWAL BIMBEL TETAP" : "JADWAL UJIAN BIMBEL";
    const lines: string[] = [
      `*${title}*${filterBadgeText ? ` (${filterBadgeText})` : ""}`,
      "",
    ];
    let currentDay = -1;
    for (const s of schedules) {
      if (s.dayOfWeek !== currentDay) {
        currentDay = s.dayOfWeek;
        lines.push(`*${DAY_NAMES[currentDay]}*`);
      }
      const target = s.studyGroup?.name || s.student?.fullName || "-";
      const room = s.room ? ` | Ruang: ${s.room.name}` : "";
      lines.push(
        `• ${minutesToTime(s.startMinute)}-${minutesToTime(s.endMinute)} | ${
          s.subject.name
        } (${target}) - Tentor: ${s.tutor.name}${room}`
      );
    }
    navigator.clipboard.writeText(lines.join("\n"));
    setCopyMsg("Teks jadwal WA disalin!");
    setTimeout(() => setCopyMsg(""), 2000);
  }

  async function handleDownloadPng() {
    if (!posterRef.current) return;
    const dataUrl = await toPng(posterRef.current, {
      backgroundColor: "#ffffff",
      pixelRatio: 2,
    });
    const link = document.createElement("a");
    link.download = `jadwal-bimbel-cemerlang-${mode.toLowerCase()}.png`;
    link.href = dataUrl;
    link.click();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black font-serif text-[#1F366A]">
            Penjadwalan Anti-Bentrok
          </h2>
          <p className="text-xs text-slate-500">
            Deteksi otomatis jadwal ganda Tentor atau Ruangan, lengkap dengan tampilan Grid Mingguan &amp; Poster PNG.
          </p>
        </div>

        <div className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            onClick={() => setMode("REGULAR")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
              mode === "REGULAR"
                ? "bg-[#1F366A] text-[#FFBE2A] shadow-sm"
                : "text-slate-600"
            }`}
          >
            Jadwal Tetap
          </button>
          <button
            onClick={() => setMode("EXAM")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
              mode === "EXAM"
                ? "bg-[#1F366A] text-[#FFBE2A] shadow-sm"
                : "text-slate-600"
            }`}
          >
            Jadwal Ujian
          </button>
        </div>
      </div>

      {/* Form Tambah Jadwal */}
      <form
        onSubmit={handleAddSchedule}
        className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm"
      >
        <h3 className="font-black text-xs uppercase tracking-wider text-[#1F366A]">
          Tambah {mode === "REGULAR" ? "Jadwal Tetap" : "Jadwal Ujian"}
        </h3>

        {conflictAlert && (
          <div className="p-3.5 rounded-xl bg-amber-50 border-2 border-amber-300 text-xs font-bold text-amber-900 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{conflictAlert}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-bold text-[#1F366A] mb-1">Tentor *</label>
            <select
              value={tutorId}
              onChange={(e) => setTutorId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 bg-white"
            >
              {tutors.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-[#1F366A] mb-1">Mapel *</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 bg-white"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-[#1F366A] mb-1">
              Target ({targetType === "student" ? "Siswa" : "Kelompok"}) *
            </label>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() =>
                  setTargetType(targetType === "student" ? "group" : "student")
                }
                className="px-2.5 rounded-xl border border-slate-300 font-bold bg-[#FFF7E9] text-[#1F366A]"
              >
                {targetType === "student" ? "Siswa" : "Klmpk"}
              </button>
              {targetType === "student" ? (
                <select
                  required
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-300 px-2.5 py-2.5 bg-white"
                >
                  <option value="">-- Pilih Siswa --</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  required
                  value={studyGroupId}
                  onChange={(e) => setStudyGroupId(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-300 px-2.5 py-2.5 bg-white"
                >
                  <option value="">-- Pilih Kelompok --</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div>
            <label className="block font-bold text-[#1F366A] mb-1">Ruangan</label>
            <select
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 bg-white"
            >
              <option value="">(Tanpa Ruangan / Home)</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          {mode === "EXAM" ? (
            <div>
              <label className="block font-bold text-[#1F366A] mb-1">
                Tanggal Ujian
              </label>
              <input
                type="date"
                value={specificDate}
                onChange={(e) => setSpecificDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5"
              />
            </div>
          ) : (
            <div>
              <label className="block font-bold text-[#1F366A] mb-1">Hari *</label>
              <select
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 bg-white"
              >
                {Object.entries(DAY_NAMES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block font-bold text-[#1F366A] mb-1">
              Jam Mulai *
            </label>
            <input
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5"
            />
          </div>

          <div>
            <label className="block font-bold text-[#1F366A] mb-1">
              Jam Selesai *
            </label>
            <input
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl btn-cemerlang-navy shadow"
            >
              <Plus className="w-4 h-4 text-[#FFBE2A]" /> Simpan Jadwal
            </button>
          </div>
        </div>
      </form>

      {/* Filter, View Switch & Bagikan Jadwal */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterTutorId}
            onChange={(e) => setFilterTutorId(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white font-semibold"
          >
            <option value="">Filter Tentor: Semua</option>
            {tutors.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <select
            value={filterStudentId}
            onChange={(e) => setFilterStudentId(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white font-semibold"
          >
            <option value="">Filter Siswa: Semua</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-xl border border-slate-200 p-0.5 bg-slate-50">
            <button
              type="button"
              onClick={() => setViewLayout("grid")}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                viewLayout === "grid"
                  ? "bg-white text-[#1F366A] shadow-sm"
                  : "text-slate-500"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Grid Mingguan
            </button>
            <button
              type="button"
              onClick={() => setViewLayout("table")}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                viewLayout === "table"
                  ? "bg-white text-[#1F366A] shadow-sm"
                  : "text-slate-500"
              }`}
            >
              <Table2 className="w-3.5 h-3.5" /> Tabel
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {copyMsg && (
            <span className="text-xs text-emerald-600 font-bold">{copyMsg}</span>
          )}
          <button
            onClick={handleCopyWa}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-[#1F366A] hover:bg-slate-50"
          >
            <Copy className="w-3.5 h-3.5" /> Copy Teks WA
          </button>
          <button
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl btn-cemerlang-yellow text-xs shadow-sm"
          >
            <Download className="w-3.5 h-3.5" /> Download Poster PNG
          </button>
        </div>
      </div>

      {/* Poster Jadwal (Target Export PNG) */}
      <div
        ref={posterRef}
        className="bg-white rounded-3xl border-2 border-[#1F366A]/20 overflow-hidden shadow-sm"
      >
        {/* Branded Poster Header */}
        <div className="bg-[#1F366A] text-white px-6 py-4 border-b-4 border-[#FFBE2A] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo.png"
              alt="Logo Bimbel Cemerlang"
              className="w-10 h-10 bg-white rounded-xl p-1 object-contain"
            />
            <div>
              <h3 className="font-black text-base font-serif tracking-wide">
                {mode === "REGULAR"
                  ? "JADWAL TETAP BIMBEL CEMERLANG"
                  : "JADWAL UJIAN BIMBEL CEMERLANG"}
              </h3>
              <p className="text-[11px] text-[#FFBE2A] font-bold">
                {filterBadgeText || "Seluruh Jadwal Aktif"}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-white/10 text-white">
            <CalendarDays className="w-3.5 h-3.5 text-[#FFBE2A]" />
            Total {schedules.length} sesi
          </span>
        </div>

        <div className="p-5">
          {viewLayout === "grid" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
              {Object.entries(DAY_NAMES).map(([dayKey, dayLabel]) => {
                const dayNum = Number(dayKey);
                const dayItems = schedules.filter((s) => s.dayOfWeek === dayNum);
                return (
                  <div
                    key={dayKey}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col min-h-[180px]"
                  >
                    <div className="px-3 py-2 bg-[#FFF7E9] border-b border-amber-200 rounded-t-2xl flex items-center justify-between">
                      <span className="text-xs font-black text-[#1F366A]">
                        {dayLabel}
                      </span>
                      <span className="text-[10px] font-bold text-amber-800">
                        {dayItems.length}
                      </span>
                    </div>
                    <div className="p-2 space-y-2 flex-1">
                      {dayItems.length === 0 && (
                        <p className="text-[11px] text-slate-400 text-center pt-6">
                          Kosong
                        </p>
                      )}
                      {dayItems.map((s) => (
                        <div
                          key={s.id}
                          className="rounded-xl bg-white border border-slate-200 p-2.5 shadow-xs space-y-1 relative group"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-mono font-black text-[#1F366A] bg-[#EEF5FF] px-1.5 py-0.5 rounded">
                              {minutesToTime(s.startMinute)}-
                              {minutesToTime(s.endMinute)}
                            </span>
                            <button
                              onClick={() => handleDelete(s.id)}
                              className="opacity-70 hover:opacity-100 text-rose-500 p-0.5"
                              title="Hapus jadwal"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                          <p className="text-xs font-black text-[#1F366A] leading-tight">
                            {s.studyGroup?.name || s.student?.fullName || "-"}
                          </p>
                          <p className="text-[11px] font-semibold text-slate-700">
                            {s.subject.name}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            {s.tutor.name} • {s.room?.name || "Home"}
                          </p>
                          {s.specificDate && (
                            <p className="text-[10px] font-bold text-amber-700">
                              {new Date(s.specificDate).toLocaleDateString("id-ID")}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 text-[#1F366A] font-bold uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-3 rounded-tl-xl">Hari</th>
                    <th className="px-4 py-3">Jam</th>
                    <th className="px-4 py-3">Mapel</th>
                    <th className="px-4 py-3">Siswa / Kelompok</th>
                    <th className="px-4 py-3">Tentor</th>
                    <th className="px-4 py-3">Ruangan</th>
                    <th className="px-4 py-3 text-right rounded-tr-xl">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {schedules.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        Belum ada jadwal untuk filter ini.
                      </td>
                    </tr>
                  )}
                  {schedules.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-bold text-[#1F366A]">
                        {DAY_NAMES[s.dayOfWeek]}
                        {s.specificDate
                          ? ` (${new Date(s.specificDate).toLocaleDateString(
                              "id-ID"
                            )})`
                          : ""}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono font-semibold">
                        {minutesToTime(s.startMinute)} -{" "}
                        {minutesToTime(s.endMinute)}
                      </td>
                      <td className="px-4 py-3 font-semibold">{s.subject.name}</td>
                      <td className="px-4 py-3 font-bold text-[#1F366A]">
                        {s.studyGroup?.name || s.student?.fullName || "-"}
                      </td>
                      <td className="px-4 py-3">{s.tutor.name}</td>
                      <td className="px-4 py-3 text-slate-600">
                        {s.room?.name || "Home / Online"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleDelete(s.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
