"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUpCircle, Plus, Trash2, UserPlus, Users, X } from "lucide-react";
import { PROGRAM_LABELS } from "@/lib/format";

interface StudentRow {
  id: string;
  fullName: string;
  schoolName: string;
  studentWa: string;
  parentWa: string;
  educationLevel: string;
  gradeNumber: number | null;
  program: string;
  status: "ACTIVE" | "INACTIVE";
  groupMemberships: { studyGroup: { id: string; name: string } }[];
}

interface GroupRow {
  id: string;
  name: string;
  program: string;
  educationLevel: string;
  members: {
    student: {
      id: string;
      fullName: string;
      educationLevel: string;
      gradeNumber: number | null;
      status: string;
    };
  }[];
}

interface PromotionItem {
  studentId: string;
  fullName: string;
  fromLevel: string;
  fromGrade: number | null;
  toLevel: string;
  toGrade: number | null;
  toStatus: string;
  changed: boolean;
}

export default function StudentsAndGroupsPage() {
  const [tab, setTab] = useState<"students" | "groups">("students");
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [groups, setGroups] = useState<GroupRow[]>([]);
  const [statusFilter, setStatusFilter] = useState<"" | "ACTIVE" | "INACTIVE">("");

  const [promoOpen, setPromoOpen] = useState(false);
  const [gradBehavior, setGradBehavior] = useState<"UTBK" | "INACTIVE">("UTBK");
  const [promoItems, setPromoItems] = useState<PromotionItem[]>([]);
  const [promoBusy, setPromoBusy] = useState(false);

  // Add Student Modal
  const [addOpen, setAddOpen] = useState(false);
  const [addBusy, setAddBusy] = useState(false);
  const [addError, setAddError] = useState("");
  const [newName, setNewName] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [newStudentWa, setNewStudentWa] = useState("");
  const [newParentWa, setNewParentWa] = useState("");
  const [newSchool, setNewSchool] = useState("");
  const [newLevel, setNewLevel] = useState("SD");
  const [newGrade, setNewGrade] = useState("6");
  const [newProgram, setNewProgram] = useState("PRIVAT");

  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupLevel, setNewGroupLevel] = useState("SMP");
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [addStudentId, setAddStudentId] = useState("");

  const loadAll = useCallback(async () => {
    const [sRes, gRes] = await Promise.all([
      fetch(`/api/admin/students${statusFilter ? `?status=${statusFilter}` : ""}`),
      fetch("/api/admin/groups"),
    ]);
    const sJson = await sRes.json();
    const gJson = await gRes.json();
    setStudents(sJson.students || []);
    const groupList: GroupRow[] = gJson.groups || [];
    setGroups(groupList);
    setSelectedGroupId((prev) => prev || groupList[0]?.id || "");
  }, [statusFilter]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`/api/admin/students${statusFilter ? `?status=${statusFilter}` : ""}`).then(
        (r) => r.json()
      ),
      fetch("/api/admin/groups").then((r) => r.json()),
    ]).then(([sJson, gJson]) => {
      if (!active) return;
      setStudents(sJson.students || []);
      const groupList: GroupRow[] = gJson.groups || [];
      setGroups(groupList);
      setSelectedGroupId((prev) => prev || groupList[0]?.id || "");
    });
    return () => {
      active = false;
    };
  }, [statusFilter]);

  async function toggleStatus(s: StudentRow) {
    const nextStatus = s.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    await fetch(`/api/admin/students/${s.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    await loadAll();
  }

  async function openPromoPreview(behavior: "UTBK" | "INACTIVE") {
    setGradBehavior(behavior);
    setPromoOpen(true);
    const res = await fetch(
      `/api/admin/students/promote?graduateBehavior=${behavior}`
    );
    const json = await res.json();
    setPromoItems((json.items || []).filter((i: PromotionItem) => i.changed));
  }

  async function executePromotion() {
    setPromoBusy(true);
    try {
      await fetch("/api/admin/students/promote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ graduateBehavior: gradBehavior }),
      });
      setPromoOpen(false);
      await loadAll();
    } finally {
      setPromoBusy(false);
    }
  }

  async function handleCreateGroup(e: React.FormEvent) {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    await fetch("/api/admin/groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newGroupName,
        educationLevel: newGroupLevel,
        program: "KELOMPOK",
      }),
    });
    setNewGroupName("");
    await loadAll();
  }

  async function handleAddMember() {
    if (!selectedGroupId || !addStudentId) return;
    await fetch(`/api/admin/groups/${selectedGroupId}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId: addStudentId }),
    });
    setAddStudentId("");
    await loadAll();
  }

  async function handleRemoveMember(groupId: string, studentId: string) {
    await fetch(
      `/api/admin/groups/${groupId}/members?studentId=${encodeURIComponent(studentId)}`,
      { method: "DELETE" }
    );
    await loadAll();
  }

  async function handleCreateStudent(e: React.FormEvent) {
    e.preventDefault();
    setAddError("");
    setAddBusy(true);
    try {
      const needsGrade = ["SD", "SMP", "SMA"].includes(newLevel);
      const res = await fetch("/api/admin/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: newName,
          address: newAddress,
          studentWa: newStudentWa,
          parentWa: newParentWa,
          schoolName: newSchool,
          educationLevel: newLevel,
          gradeNumber: needsGrade && newGrade ? Number(newGrade) : null,
          program: newProgram,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAddError(json.error || "Gagal menambah siswa.");
        return;
      }
      setAddOpen(false);
      setNewName("");
      setNewAddress("");
      setNewStudentWa("");
      setNewParentWa("");
      setNewSchool("");
      await loadAll();
    } finally {
      setAddBusy(false);
    }
  }

  const activeGroup = groups.find((g) => g.id === selectedGroupId);
  const activeStudents = students.filter((s) => s.status === "ACTIVE");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black font-serif text-[#1F366A]">
            Master Database Siswa &amp; Kelompok
          </h2>
          <p className="text-xs text-slate-500">
            Hanya siswa Aktif yang muncul di sistem jadwal, presensi, dan tagihan.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setAddError("");
              setAddOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl btn-cemerlang-navy text-xs shadow"
          >
            <UserPlus className="w-4 h-4 text-[#FFBE2A]" />
            Tambah Siswa Manual
          </button>
          <button
            onClick={() => openPromoPreview("UTBK")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl btn-cemerlang-yellow text-xs shadow"
          >
            <ArrowUpCircle className="w-4 h-4" />
            Kenaikan Kelas Massal
          </button>
        </div>
      </div>

      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setTab("students")}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition ${
            tab === "students"
              ? "border-[#1F366A] text-[#1F366A]"
              : "border-transparent text-slate-500 hover:text-[#1F366A]"
          }`}
        >
          Tabel Induk Siswa ({students.length})
        </button>
        <button
          onClick={() => setTab("groups")}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition ${
            tab === "groups"
              ? "border-[#1F366A] text-[#1F366A]"
              : "border-transparent text-slate-500 hover:text-[#1F366A]"
          }`}
        >
          Database Kelompok ({groups.length})
        </button>
      </div>

      {tab === "students" ? (
        <div className="space-y-3">
          <div className="flex gap-2">
            {(["", "ACTIVE", "INACTIVE"] as const).map((st) => (
              <button
                key={st || "ALL"}
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
                  statusFilter === st
                    ? "bg-[#1F366A] text-[#FFBE2A] border-[#1F366A]"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {st === "" ? "Semua" : st === "ACTIVE" ? "Aktif" : "Nonaktif"}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Nama Siswa</th>
                  <th className="px-5 py-3.5">Sekolah &amp; Kelas</th>
                  <th className="px-5 py-3.5">Program &amp; Kelompok</th>
                  <th className="px-5 py-3.5">WA Ortu</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Ubah Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-bold text-[#1F366A] text-sm">
                      {s.fullName}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      <p className="font-semibold">
                        {s.educationLevel}
                        {s.gradeNumber ? ` Kelas ${s.gradeNumber}` : ""}
                      </p>
                      <p className="text-slate-400">{s.schoolName}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold">
                        {PROGRAM_LABELS[s.program] ?? s.program}
                      </p>
                      {s.groupMemberships.length > 0 && (
                        <p className="text-[#1F366A] font-bold">
                          {s.groupMemberships
                            .map((m) => m.studyGroup.name)
                            .join(", ")}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{s.parentWa}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          s.status === "ACTIVE"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {s.status === "ACTIVE" ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => toggleStatus(s)}
                        className="px-3 py-1.5 rounded-xl border border-slate-300 font-bold text-slate-700 hover:bg-slate-100"
                      >
                        {s.status === "ACTIVE" ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-4">
            <h3 className="font-black text-sm text-[#1F366A] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#FFBE2A]" />
              Daftar Kelompok Belajar
            </h3>
            <form onSubmit={handleCreateGroup} className="space-y-2">
              <input
                type="text"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="Nama kelompok baru..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <div className="flex gap-2">
                <select
                  value={newGroupLevel}
                  onChange={(e) => setNewGroupLevel(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-300 px-2.5 py-2 text-xs bg-white"
                >
                  <option value="TK">TK</option>
                  <option value="SD">SD</option>
                  <option value="SMP">SMP</option>
                  <option value="SMA">SMA</option>
                  <option value="UTBK">UTBK</option>
                </select>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl btn-cemerlang-navy text-xs"
                >
                  <Plus className="w-3.5 h-3.5 text-[#FFBE2A]" /> Buat
                </button>
              </div>
            </form>

            <div className="space-y-1.5">
              {groups.map((g) => (
                <button
                  key={g.id}
                  onClick={() => setSelectedGroupId(g.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs flex justify-between items-center transition ${
                    selectedGroupId === g.id
                      ? "bg-[#1F366A] text-[#FFBE2A] font-extrabold shadow-sm"
                      : "hover:bg-slate-50 text-slate-700 font-semibold"
                  }`}
                >
                  <span>{g.name}</span>
                  <span
                    className={
                      selectedGroupId === g.id ? "text-white/80" : "text-slate-400"
                    }
                  >
                    {g.members.length} siswa
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            {activeGroup ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-black text-base text-[#1F366A] font-serif">
                      {activeGroup.name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Jenjang {activeGroup.educationLevel}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <select
                      value={addStudentId}
                      onChange={(e) => setAddStudentId(e.target.value)}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                    >
                      <option value="">-- Tambah Siswa Aktif --</option>
                      {activeStudents.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.fullName} ({s.educationLevel})
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={handleAddMember}
                      className="px-4 py-2 rounded-xl btn-cemerlang-yellow text-xs shadow-sm"
                    >
                      Masukkan
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                  {activeGroup.members.length === 0 && (
                    <p className="p-6 text-xs text-slate-500 text-center">
                      Belum ada anggota di kelompok ini.
                    </p>
                  )}
                  {activeGroup.members.map((m) => (
                    <div
                      key={m.student.id}
                      className="px-4 py-3 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-bold text-[#1F366A]">
                          {m.student.fullName}
                        </span>
                        <span className="text-slate-500 ml-2">
                          ({m.student.educationLevel}
                          {m.student.gradeNumber
                            ? ` Kls ${m.student.gradeNumber}`
                            : ""}
                          )
                        </span>
                      </div>
                      <button
                        onClick={() =>
                          handleRemoveMember(activeGroup.id, m.student.id)
                        }
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-500">Pilih kelompok di sebelah kiri.</p>
            )}
          </div>
        </div>
      )}

      {promoOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border-4 border-[#1F366A] max-w-xl w-full p-6 space-y-4 max-h-[85vh] flex flex-col shadow-2xl">
            <h3 className="text-lg font-black font-serif text-[#1F366A]">
              Preview Kenaikan Kelas Massal
            </h3>
            <div className="flex items-center gap-3 text-xs">
              <span className="text-slate-600 font-semibold">
                Siswa Lulus Kelas 12 SMA menjadi:
              </span>
              <select
                value={gradBehavior}
                onChange={(e) =>
                  openPromoPreview(e.target.value as "UTBK" | "INACTIVE")
                }
                className="rounded-xl border border-slate-300 px-2.5 py-1.5 bg-white font-semibold"
              >
                <option value="UTBK">UTBK (Tetap Aktif)</option>
                <option value="INACTIVE">Alumni (Nonaktif)</option>
              </select>
            </div>

            <div className="flex-1 overflow-y-auto border border-slate-200 rounded-2xl divide-y divide-slate-100 text-xs">
              {promoItems.length === 0 && (
                <p className="p-4 text-slate-500 text-center">
                  Tidak ada siswa aktif yang perlu dinaikkan.
                </p>
              )}
              {promoItems.map((item) => (
                <div key={item.studentId} className="px-4 py-2.5 flex justify-between">
                  <span className="font-bold text-[#1F366A]">{item.fullName}</span>
                  <span className="text-slate-600">
                    {item.fromLevel} {item.fromGrade ?? ""} &rarr;{" "}
                    <strong className="text-[#1F366A]">
                      {item.toLevel} {item.toGrade ?? ""}
                    </strong>{" "}
                    ({item.toStatus})
                  </span>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setPromoOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              >
                Batal
              </button>
              <button
                disabled={promoBusy || promoItems.length === 0}
                onClick={executePromotion}
                className="px-4 py-2 rounded-xl btn-cemerlang-navy disabled:opacity-50 text-xs"
              >
                {promoBusy
                  ? "Memproses..."
                  : `Naikkan ${promoItems.length} Siswa Sekarang`}
              </button>
            </div>
          </div>
        </div>
      )}

      {addOpen && (
        <div
          onClick={() => setAddOpen(false)}
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleCreateStudent}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border-4 border-[#1F366A] max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-black font-serif text-[#1F366A]">
                Tambah Siswa Manual
              </h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {addError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {addError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-bold text-[#1F366A] mb-1">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-[#1F366A] mb-1">
                  Alamat *
                </label>
                <input
                  type="text"
                  required
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-[#1F366A] mb-1">
                  No. WA Siswa *
                </label>
                <input
                  type="tel"
                  required
                  value={newStudentWa}
                  onChange={(e) => setNewStudentWa(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-[#1F366A] mb-1">
                  No. WA Ortu *
                </label>
                <input
                  type="tel"
                  required
                  value={newParentWa}
                  onChange={(e) => setNewParentWa(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-[#1F366A] mb-1">
                  Asal Sekolah *
                </label>
                <input
                  type="text"
                  required
                  value={newSchool}
                  onChange={(e) => setNewSchool(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-[#1F366A] mb-1">
                  Program *
                </label>
                <select
                  value={newProgram}
                  onChange={(e) => setNewProgram(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                >
                  <option value="PRIVAT">Privat</option>
                  <option value="HOME_PRIVAT">Home Privat</option>
                  <option value="KELOMPOK">Kelompok</option>
                  <option value="CLASSICAL">Classical</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-[#1F366A] mb-1">
                  Jenjang *
                </label>
                <select
                  value={newLevel}
                  onChange={(e) => {
                    const v = e.target.value;
                    setNewLevel(v);
                    if (v === "SD") setNewGrade("6");
                    else if (v === "SMP") setNewGrade("7");
                    else if (v === "SMA") setNewGrade("10");
                    else setNewGrade("");
                  }}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                >
                  <option value="TK">TK</option>
                  <option value="SD">SD</option>
                  <option value="SMP">SMP</option>
                  <option value="SMA">SMA</option>
                  <option value="UTBK">UTBK</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-[#1F366A] mb-1">
                  Kelas
                </label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  disabled={!["SD", "SMP", "SMA"].includes(newLevel)}
                  value={newGrade}
                  onChange={(e) => setNewGrade(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 disabled:bg-slate-100"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={addBusy}
                className="px-4 py-2 rounded-xl btn-cemerlang-yellow text-xs shadow-sm"
              >
                {addBusy ? "Menyimpan..." : "Simpan Siswa"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
