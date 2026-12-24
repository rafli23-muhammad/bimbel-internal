"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, ClipboardCheck, KeyRound, Search, Sparkles, X } from "lucide-react";
import { minutesToTime } from "@/lib/format";
import { PublicNavbar } from "@/components/PublicNavbar";

interface OptionItem {
  id: string;
  name: string;
}

interface StudentOption {
  id: string;
  fullName: string;
  educationLevel: string;
  gradeNumber: number | null;
  program: string;
}

interface GroupOption {
  id: string;
  name: string;
  educationLevel: string;
  program: string;
  members: { id: string; fullName: string }[];
}

interface TodayScheduleOption {
  id: string;
  tutorId: string;
  tutorName: string;
  subjectId: string;
  subjectName: string;
  studentId: string | null;
  studyGroupId: string | null;
  targetName: string;
  program: string;
  educationLevel: string;
  startMinute: number;
  endMinute: number;
}

function AttendanceFormInner() {
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get("t") || "";

  const [pin, setPin] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [lockedTutor, setLockedTutor] = useState<OptionItem | null>(null);
  const [tutors, setTutors] = useState<OptionItem[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [studyGroups, setStudyGroups] = useState<GroupOption[]>([]);
  const [subjects, setSubjects] = useState<OptionItem[]>([]);
  const [todaySchedules, setTodaySchedules] = useState<TodayScheduleOption[]>([]);
  const [authError, setAuthError] = useState("");

  const [sessionDate, setSessionDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [tutorId, setTutorId] = useState("");
  const [program, setProgram] = useState("PRIVAT");
  const [subjectId, setSubjectId] = useState("");
  const [useManualTarget, setUseManualTarget] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [studentSearch, setStudentSearch] = useState("");
  const [studyGroupId, setStudyGroupId] = useState("");
  const [manualTargetName, setManualTargetName] = useState("");
  const [educationLevel, setEducationLevel] = useState("SD");
  const [presentStudentIds, setPresentStudentIds] = useState<string[]>([]);
  const [durationMinutes, setDurationMinutes] = useState<60 | 90 | 120>(90);
  const [status, setStatus] = useState<"HADIR" | "ALFA">("HADIR");
  const [materialNotes, setMaterialNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submittedSummary, setSubmittedSummary] = useState("");

  const applyOptionsPayload = useCallback(
    (json: {
      lockedTutor?: OptionItem | null;
      tutors?: OptionItem[];
      students?: StudentOption[];
      studyGroups?: GroupOption[];
      subjects?: OptionItem[];
      todaySchedules?: TodayScheduleOption[];
    }) => {
      setLockedTutor(json.lockedTutor || null);
      setTutors(json.tutors || []);
      setStudents(json.students || []);
      setStudyGroups(json.studyGroups || []);
      setSubjects(json.subjects || []);
      setTodaySchedules(json.todaySchedules || []);
      if (json.lockedTutor) {
        setTutorId(json.lockedTutor.id);
      } else if (json.tutors?.length) {
        setTutorId(json.tutors[0].id);
      }
      if (json.subjects?.length) {
        setSubjectId(json.subjects[0].id);
      }
      setUnlocked(true);
    },
    []
  );

  const loadOptions = useCallback(
    async (token: string, sharedPin: string) => {
      setAuthError("");
      const qs = token
        ? `t=${encodeURIComponent(token)}`
        : `pin=${encodeURIComponent(sharedPin)}`;
      const res = await fetch(`/api/public/attendance-options?${qs}`);
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.error || "Akses ditolak.");
        return;
      }
      applyOptionsPayload(json);
    },
    [applyOptionsPayload]
  );

  useEffect(() => {
    if (!tokenFromUrl) return;
    let active = true;
    fetch(`/api/public/attendance-options?t=${encodeURIComponent(tokenFromUrl)}`)
      .then(async (res) => ({ ok: res.ok, json: await res.json() }))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok) {
          setAuthError(json.error || "Akses ditolak.");
          return;
        }
        applyOptionsPayload(json);
      });
    return () => {
      active = false;
    };
  }, [tokenFromUrl, applyOptionsPayload]);

  const isGroupProgram = program === "KELOMPOK" || program === "CLASSICAL";
  const selectedGroup = studyGroups.find((g) => g.id === studyGroupId);

  function handleSelectGroup(id: string) {
    setStudyGroupId(id);
    const found = studyGroups.find((g) => g.id === id);
    if (found) {
      setPresentStudentIds(found.members.map((m) => m.id));
      setEducationLevel(found.educationLevel);
    } else {
      setPresentStudentIds([]);
    }
  }

  function toggleSelectedStudent(id: string) {
    setSelectedStudentIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      const first = students.find((s) => s.id === next[0]);
      if (first) {
        setEducationLevel(first.educationLevel);
      }
      return next;
    });
  }

  function applySchedulePreset(sched: TodayScheduleOption) {
    setUseManualTarget(false);
    setTutorId(sched.tutorId);
    setSubjectId(sched.subjectId);
    setProgram(sched.program);
    setEducationLevel(sched.educationLevel);

    const diff = sched.endMinute - sched.startMinute;
    if (diff <= 70) setDurationMinutes(60);
    else if (diff >= 105) setDurationMinutes(120);
    else setDurationMinutes(90);

    if (sched.studyGroupId) {
      handleSelectGroup(sched.studyGroupId);
      setSelectedStudentIds([]);
    } else if (sched.studentId) {
      handleSelectGroup("");
      setSelectedStudentIds([sched.studentId]);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError("");
    if (!useManualTarget && !isGroupProgram && selectedStudentIds.length === 0) {
      setSubmitError("Pilih minimal 1 siswa.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/public/attendances", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tutorToken: tokenFromUrl || undefined,
          sharedPin: tokenFromUrl ? undefined : pin,
          tutorId,
          sessionDate,
          program,
          educationLevel,
          subjectId: subjectId || null,
          studentIds:
            !useManualTarget && !isGroupProgram ? selectedStudentIds : [],
          studyGroupId:
            !useManualTarget && isGroupProgram ? studyGroupId || null : null,
          manualTargetName: useManualTarget ? manualTargetName : null,
          durationMinutes,
          status,
          materialNotes: materialNotes || null,
          presentStudentIds:
            !useManualTarget && isGroupProgram ? presentStudentIds : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSubmitError(json.error || "Gagal menyimpan presensi.");
        return;
      }
      setSubmittedSummary(
        `Presensi tanggal ${sessionDate} (${durationMinutes} menit, ${status}) berhasil tercatat.`
      );
      setMaterialNotes("");
    } catch {
      setSubmitError("Gagal terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F8FD]">
      <PublicNavbar />

      {!unlocked ? (
        <main className="flex-1 flex items-center justify-center p-4">
          <div className="max-w-sm w-full bg-white rounded-3xl border-4 border-[#1F366A] p-7 space-y-4 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-[#1F366A] text-[#FFBE2A] text-[10px] font-extrabold px-3 py-1 rounded-bl-xl uppercase">
              Tentor
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#1F366A] text-[#FFBE2A] flex items-center justify-center mx-auto shadow">
              <KeyRound className="w-5 h-5" />
            </div>
            <div className="text-center space-y-1">
              <h1 className="text-lg font-black font-serif text-[#1F366A]">
                Akses Presensi Tentor
              </h1>
              <p className="text-xs text-slate-500">
                Masukkan PIN internal bimbel atau gunakan link unik tentor Anda.
              </p>
            </div>
            {authError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {authError}
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadOptions("", pin);
              }}
              className="space-y-3"
            >
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Masukkan Password / PIN Presensi"
                required
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-center tracking-widest focus:outline-none focus:ring-2 focus:ring-[#1F366A]"
              />
              <button
                type="submit"
                className="w-full py-3 rounded-xl btn-cemerlang-navy text-xs shadow"
              >
                Buka Form Presensi
              </button>
            </form>
            <div className="text-center">
              <Link href="/" className="text-xs font-bold text-[#1F366A] hover:underline">
                &larr; Kembali ke Beranda
              </Link>
            </div>
          </div>
        </main>
      ) : submittedSummary ? (
        <main className="flex-1 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl border-4 border-[#1F366A] p-7 text-center space-y-4 shadow-xl">
            <div className="w-14 h-14 rounded-2xl bg-[#FFF7E9] border-2 border-[#FFBE2A] text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h1 className="text-xl font-black font-serif text-[#1F366A]">
              Presensi Tersimpan
            </h1>
            <p className="text-sm text-slate-600">{submittedSummary}</p>
            <button
              onClick={() => setSubmittedSummary("")}
              className="px-5 py-2.5 rounded-xl btn-cemerlang-yellow text-xs shadow"
            >
              Input Presensi Sesi Lain
            </button>
          </div>
        </main>
      ) : (
        <main className="flex-1 py-6 px-4">
          <div className="max-w-xl mx-auto space-y-5">
            <div className="bg-[#1F366A] text-white rounded-3xl p-5 shadow-lg border-b-4 border-[#FFBE2A] flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#FFBE2A] text-[#1F366A] flex items-center justify-center shrink-0">
                <ClipboardCheck className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-black font-serif">
                  Form Presensi Tentor
                </h1>
                <p className="text-xs text-blue-100">
                  Catat kehadiran, durasi belajar, dan materi pembelajaran tanpa login.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm"
            >
              {(() => {
                const tutorPresets = todaySchedules.filter(
                  (s) => !tutorId || s.tutorId === tutorId
                );
                if (tutorPresets.length === 0) return null;
                return (
                  <div className="rounded-2xl bg-[#FFF7E9] border border-amber-200 p-3.5 space-y-2">
                    <p className="text-[11px] font-black text-[#1F366A] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#E5A817]" />
                      Pintasan Jadwal Hari Ini (klik 1x untuk isi otomatis):
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {tutorPresets.map((sched) => (
                        <button
                          key={sched.id}
                          type="button"
                          onClick={() => applySchedulePreset(sched)}
                          className="px-2.5 py-1.5 rounded-xl bg-white border border-amber-300 hover:bg-[#1F366A] hover:text-[#FFBE2A] hover:border-[#1F366A] text-[11px] font-bold text-[#1F366A] transition"
                        >
                          {minutesToTime(sched.startMinute)}-{minutesToTime(sched.endMinute)} &bull;{" "}
                          {sched.targetName} ({sched.subjectName})
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {submitError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                  {submitError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1">
                    Tanggal *
                  </label>
                  <input
                    type="date"
                    required
                    value={sessionDate}
                    onChange={(e) => setSessionDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1">
                    Nama Tentor *
                  </label>
                  {lockedTutor ? (
                    <input
                      type="text"
                      disabled
                      value={lockedTutor.name}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-slate-100 font-bold text-[#1F366A]"
                    />
                  ) : (
                    <select
                      value={tutorId}
                      onChange={(e) => setTutorId(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      {tutors.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1">
                    Program *
                  </label>
                  <select
                    value={program}
                    onChange={(e) => {
                      setProgram(e.target.value);
                      setSelectedStudentIds([]);
                      handleSelectGroup("");
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="PRIVAT">Privat</option>
                    <option value="HOME_PRIVAT">Home Privat</option>
                    <option value="KELOMPOK">Kelompok</option>
                    <option value="CLASSICAL">Classical</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1">
                    Mata Pelajaran
                  </label>
                  <select
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">-- Pilih Mapel --</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider">
                    {isGroupProgram ? "Nama Kelompok *" : "Nama Siswa *"}
                  </label>
                  <button
                    type="button"
                    onClick={() => setUseManualTarget(!useManualTarget)}
                    className="text-xs text-[#1F366A] hover:underline font-bold"
                  >
                    {useManualTarget ? "Pilih dari daftar" : "Ketik manual"}
                  </button>
                </div>

                {useManualTarget ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      value={manualTargetName}
                      onChange={(e) => setManualTargetName(e.target.value)}
                      placeholder="Ketik nama siswa/kelompok"
                      className="sm:col-span-2 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <select
                      value={educationLevel}
                      onChange={(e) => setEducationLevel(e.target.value)}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="TK">TK</option>
                      <option value="SD">SD</option>
                      <option value="SMP">SMP</option>
                      <option value="SMA">SMA</option>
                      <option value="UTBK">UTBK</option>
                    </select>
                  </div>
                ) : isGroupProgram ? (
                  <select
                    required
                    value={studyGroupId}
                    onChange={(e) => handleSelectGroup(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">-- Pilih Kelompok --</option>
                    {studyGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} ({g.educationLevel})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="space-y-2.5">
                    {selectedStudentIds.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {selectedStudentIds.map((sid) => {
                          const s = students.find((item) => item.id === sid);
                          if (!s) return null;
                          return (
                            <span
                              key={sid}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1F366A] text-[#FFBE2A] text-xs font-bold"
                            >
                              {s.fullName}
                              <button
                                type="button"
                                onClick={() => toggleSelectedStudent(sid)}
                                className="hover:text-white"
                                aria-label={`Hapus ${s.fullName}`}
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}

                    <div className="rounded-2xl border border-slate-300 bg-white overflow-hidden">
                      <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-200 bg-slate-50">
                        <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <input
                          type="text"
                          value={studentSearch}
                          onChange={(e) => setStudentSearch(e.target.value)}
                          placeholder="Cari & pilih 1 atau beberapa siswa..."
                          className="w-full bg-transparent text-xs focus:outline-none"
                        />
                        {selectedStudentIds.length > 0 && (
                          <span className="text-[10px] font-bold text-[#1F366A] whitespace-nowrap">
                            {selectedStudentIds.length} dipilih
                          </span>
                        )}
                      </div>

                      <div className="max-h-44 overflow-y-auto divide-y divide-slate-100">
                        {students
                          .filter((s) =>
                            s.fullName
                              .toLowerCase()
                              .includes(studentSearch.trim().toLowerCase())
                          )
                          .map((s) => {
                            const checked = selectedStudentIds.includes(s.id);
                            return (
                              <label
                                key={s.id}
                                className={`flex items-center justify-between px-3 py-2 text-xs cursor-pointer transition ${
                                  checked
                                    ? "bg-[#FFF7E9] font-bold text-[#1F366A]"
                                    : "hover:bg-slate-50 text-slate-700"
                                }`}
                              >
                                <span className="flex items-center gap-2">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleSelectedStudent(s.id)}
                                    className="rounded border-slate-300 accent-[#1F366A]"
                                  />
                                  <span>{s.fullName}</span>
                                </span>
                                <span className="text-[10px] text-slate-500">
                                  {s.educationLevel}
                                  {s.gradeNumber ? ` Kls ${s.gradeNumber}` : ""}
                                </span>
                              </label>
                            );
                          })}
                      </div>
                    </div>
                  </div>
                )}

                {!useManualTarget && selectedGroup && selectedGroup.members.length > 0 && (
                  <div className="rounded-2xl bg-[#FFF7E9] border border-amber-200 p-3.5 space-y-2">
                    <p className="text-xs font-bold text-[#1F366A]">
                      Siswa Hadir di Kelompok (honor tentor tetap 1x per sesi):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {selectedGroup.members.map((m) => {
                        const checked = presentStudentIds.includes(m.id);
                        return (
                          <label
                            key={m.id}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                              checked
                                ? "bg-[#1F366A] border-[#1F366A] text-[#FFBE2A]"
                                : "bg-white border-slate-300 text-slate-500"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setPresentStudentIds([...presentStudentIds, m.id]);
                                } else {
                                  setPresentStudentIds(
                                    presentStudentIds.filter((id) => id !== m.id)
                                  );
                                }
                              }}
                            />
                            {m.fullName}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1.5">
                    Durasi Belajar *
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {([
                      { val: 60, label: "1 Jam" },
                      { val: 90, label: "1,5 Jam" },
                      { val: 120, label: "2 Jam" },
                    ] as const).map((d) => (
                      <button
                        key={d.val}
                        type="button"
                        onClick={() => setDurationMinutes(d.val)}
                        className={`py-2.5 rounded-xl border-2 text-xs font-bold transition ${
                          durationMinutes === d.val
                            ? "bg-[#1F366A] text-[#FFBE2A] border-[#1F366A]"
                            : "border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1.5">
                    Status Kehadiran *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(["HADIR", "ALFA"] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatus(st)}
                        className={`py-2.5 rounded-xl border-2 text-xs font-bold transition ${
                          status === st
                            ? st === "HADIR"
                              ? "bg-emerald-600 text-white border-emerald-600"
                              : "bg-rose-600 text-white border-rose-600"
                            : "border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {st === "HADIR" ? "Hadir" : "Alfa"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1">
                  Catatan Materi
                </label>
                <textarea
                  rows={3}
                  value={materialNotes}
                  onChange={(e) => setMaterialNotes(e.target.value)}
                  placeholder="Contoh: Persamaan kuadrat & latihan soal halaman 14-16"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-2xl btn-cemerlang-yellow disabled:opacity-60 text-sm shadow-md"
              >
                {submitting ? "Menyimpan..." : "Simpan Presensi Sekarang"}
              </button>
            </form>
          </div>
        </main>
      )}
    </div>
  );
}

export default function PublicAttendancePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
          Memuat form presensi...
        </div>
      }
    >
      <AttendanceFormInner />
    </Suspense>
  );
}
