"use client";

import { useCallback, useEffect, useState } from "react";
import { Copy, Plus } from "lucide-react";
import { PROGRAM_LABELS, formatRupiah } from "@/lib/format";

interface TutorRow {
  id: string;
  name: string;
  phoneWa: string;
  accessToken: string;
}

interface DistanceTierRow {
  id: string;
  label: string;
  tutorBonusFee: number;
  studentExtra: number;
}

interface TutorRateRow {
  id: string;
  educationLevel: string;
  program: string;
  attendanceStatus: string;
  durationMinutes: number | null;
  amount: number;
}

export default function SettingsAdminPage() {
  const [tutors, setTutors] = useState<TutorRow[]>([]);
  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([]);
  const [rooms, setRooms] = useState<{ id: string; name: string }[]>([]);
  const [tiers, setTiers] = useState<DistanceTierRow[]>([]);
  const [tutorRates, setTutorRates] = useState<TutorRateRow[]>([]);

  const [tutorName, setTutorName] = useState("");
  const [tutorWa, setTutorWa] = useState("");
  const [subjectName, setSubjectName] = useState("");
  const [roomName, setRoomName] = useState("");

  const [rateLevel, setRateLevel] = useState("SD");
  const [rateProgram, setRateProgram] = useState("PRIVAT");
  const [rateStatus, setRateStatus] = useState("HADIR");
  const [rateAmount, setRateAmount] = useState("50000");

  const [copiedToken, setCopiedToken] = useState("");

  const loadAll = useCallback(async () => {
    const [mRes, rRes] = await Promise.all([
      fetch("/api/admin/masters"),
      fetch("/api/admin/rates"),
    ]);
    const m = await mRes.json();
    const r = await rRes.json();
    setTutors(m.tutors || []);
    setSubjects(m.subjects || []);
    setRooms(m.rooms || []);
    setTiers(m.distanceTiers || []);
    setTutorRates(r.tutorRates || []);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/admin/masters").then((r) => r.json()),
      fetch("/api/admin/rates").then((r) => r.json()),
    ]).then(([m, r]) => {
      if (!active) return;
      setTutors(m.tutors || []);
      setSubjects(m.subjects || []);
      setRooms(m.rooms || []);
      setTiers(m.distanceTiers || []);
      setTutorRates(r.tutorRates || []);
    });
    return () => {
      active = false;
    };
  }, []);

  async function addTutor(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/admin/masters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "tutor", name: tutorName, phoneWa: tutorWa }),
    });
    setTutorName("");
    setTutorWa("");
    await loadAll();
  }

  async function addMaster(kind: "subject" | "room", name: string) {
    if (!name.trim()) return;
    await fetch("/api/admin/masters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, name }),
    });
    if (kind === "subject") setSubjectName("");
    if (kind === "room") setRoomName("");
    await loadAll();
  }

  async function saveTutorRate(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/admin/rates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        target: "tutor",
        rule: {
          educationLevel: rateLevel,
          program: rateProgram,
          attendanceStatus: rateStatus,
          durationMinutes: null,
          amount: Number(rateAmount),
          isActive: true,
        },
      }),
    });
    await loadAll();
  }

  function copyTutorLink(token: string) {
    const url = `${window.location.origin}/presensi?t=${token}`;
    navigator.clipboard.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(""), 2000);
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-black font-serif text-[#1F366A]">
          Data Master &amp; Tarif Dinamis
        </h2>
        <p className="text-xs text-slate-500">
          Kelola tentor (beserta link presensi unik), mapel, ruangan, jarak Home Privat, dan aturan honor.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="font-black text-sm text-[#1F366A] font-serif">
            Daftar Tentor &amp; Link Presensi
          </h3>
          <form onSubmit={addTutor} className="flex gap-2">
            <input
              type="text"
              required
              value={tutorName}
              onChange={(e) => setTutorName(e.target.value)}
              placeholder="Nama tentor..."
              className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="tel"
              required
              value={tutorWa}
              onChange={(e) => setTutorWa(e.target.value)}
              placeholder="No WA..."
              className="w-32 rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <button className="px-3.5 py-2 rounded-xl btn-cemerlang-navy text-xs inline-flex items-center gap-1">
              <Plus className="w-3.5 h-3.5 text-[#FFBE2A]" /> Tambah
            </button>
          </form>

          <div className="divide-y divide-slate-100 text-xs">
            {tutors.map((t) => (
              <div
                key={t.id}
                className="py-3 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="font-bold text-[#1F366A]">{t.name}</p>
                  <p className="text-slate-500">{t.phoneWa}</p>
                </div>
                <button
                  onClick={() => copyTutorLink(t.accessToken)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFF7E9] border border-amber-200 text-[#1F366A] font-bold hover:border-[#FFBE2A]"
                >
                  <Copy className="w-3 h-3" />
                  {copiedToken === t.accessToken ? "Tersalin!" : "Link Presensi"}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="font-black text-sm text-[#1F366A] font-serif">
              Mata Pelajaran &amp; Ruangan
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={subjectName}
                    onChange={(e) => setSubjectName(e.target.value)}
                    placeholder="Mapel baru..."
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    onClick={() => addMaster("subject", subjectName)}
                    className="px-3 py-2 rounded-xl btn-cemerlang-navy text-xs"
                  >
                    +
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {subjects.map((s) => (
                    <span
                      key={s.id}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-semibold text-slate-700"
                    >
                      {s.name}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    placeholder="Ruang baru..."
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    onClick={() => addMaster("room", roomName)}
                    className="px-3 py-2 rounded-xl btn-cemerlang-navy text-xs"
                  >
                    +
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {rooms.map((r) => (
                    <span
                      key={r.id}
                      className="px-2.5 py-1 rounded-lg bg-[#FFF7E9] border border-amber-200 text-xs font-bold text-[#1F366A]"
                    >
                      {r.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-2">
            <h3 className="font-black text-sm text-[#1F366A] font-serif">
              Penyesuaian Jarak Home Privat
            </h3>
            <div className="divide-y divide-slate-100 text-xs">
              {tiers.map((t) => (
                <div key={t.id} className="py-2.5 flex justify-between">
                  <span className="font-bold text-[#1F366A]">{t.label}</span>
                  <span className="text-slate-600">
                    Bonus Tentor:{" "}
                    <strong className="text-emerald-700">
                      {formatRupiah(t.tutorBonusFee)}
                    </strong>{" "}
                    | Tambahan Siswa: {formatRupiah(t.studentExtra)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h3 className="font-black text-sm text-[#1F366A] font-serif">
          Aturan Tarif Honor Tentor (Jenjang × Program × Status)
        </h3>

        <form onSubmit={saveTutorRate} className="flex flex-wrap gap-2 text-xs">
          <select
            value={rateLevel}
            onChange={(e) => setRateLevel(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 bg-white font-semibold"
          >
            <option value="TK">TK</option>
            <option value="SD">SD</option>
            <option value="SMP">SMP</option>
            <option value="SMA">SMA</option>
            <option value="UTBK">UTBK</option>
          </select>
          <select
            value={rateProgram}
            onChange={(e) => setRateProgram(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 bg-white font-semibold"
          >
            <option value="PRIVAT">Privat</option>
            <option value="HOME_PRIVAT">Home Privat</option>
            <option value="KELOMPOK">Kelompok</option>
            <option value="CLASSICAL">Classical</option>
          </select>
          <select
            value={rateStatus}
            onChange={(e) => setRateStatus(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 bg-white font-semibold"
          >
            <option value="HADIR">HADIR</option>
            <option value="ALFA">ALFA</option>
          </select>
          <input
            type="number"
            required
            min={0}
            value={rateAmount}
            onChange={(e) => setRateAmount(e.target.value)}
            className="w-32 rounded-xl border border-slate-300 px-3 py-2"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl btn-cemerlang-yellow shadow-sm"
          >
            Simpan / Update Tarif
          </button>
        </form>

        <div className="overflow-x-auto max-h-72 overflow-y-auto border border-slate-200 rounded-2xl">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500 sticky top-0">
              <tr>
                <th className="px-4 py-2.5">Jenjang</th>
                <th className="px-4 py-2.5">Program</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Honor per Sesi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tutorRates.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2.5 font-bold text-[#1F366A]">
                    {r.educationLevel}
                  </td>
                  <td className="px-4 py-2.5">
                    {PROGRAM_LABELS[r.program] ?? r.program}
                  </td>
                  <td className="px-4 py-2.5">{r.attendanceStatus}</td>
                  <td className="px-4 py-2.5 text-right font-bold text-[#1F366A]">
                    {formatRupiah(r.amount)}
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
