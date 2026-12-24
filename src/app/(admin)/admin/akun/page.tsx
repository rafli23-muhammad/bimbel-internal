"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardCheck, Copy, Eye, EyeOff, KeyRound, Save, ShieldCheck } from "lucide-react";

export default function AdminAccountPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Password / PIN Presensi Tentor
  const [attendancePin, setAttendancePin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [pinBusy, setPinBusy] = useState(false);
  const [pinMsg, setPinMsg] = useState("");
  const [pinErr, setPinErr] = useState("");
  const [copiedPin, setCopiedPin] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/account")
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        if (json.admin) {
          setName(json.admin.name);
          setEmail(json.admin.email);
        }
        if (typeof json.attendancePin === "string") {
          setAttendancePin(json.attendancePin);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setError("");

    if (newPassword && newPassword !== confirmPassword) {
      setError("Konfirmasi password baru tidak sama.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/admin/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          currentPassword: currentPassword || undefined,
          newPassword: newPassword || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal memperbarui akun.");
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage(
        json.passwordChanged
          ? "Profil dan password admin berhasil diperbarui!"
          : "Profil admin berhasil diperbarui!"
      );
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveAttendancePin(e: React.FormEvent) {
    e.preventDefault();
    setPinMsg("");
    setPinErr("");
    setPinBusy(true);
    try {
      const res = await fetch("/api/admin/account", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attendancePin }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPinErr(json.error || "Gagal menyimpan password presensi tentor.");
        return;
      }
      setAttendancePin(json.attendancePin);
      setPinMsg("Password / PIN presensi tentor berhasil diperbarui!");
    } finally {
      setPinBusy(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-xl font-black font-serif text-[#1F366A]">
          Kelola Akun, Password Admin &amp; Presensi Tentor
        </h2>
        <p className="text-xs text-slate-500">
          Atur identitas login admin dan password/PIN bersama untuk form presensi tentor.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5 shadow-sm"
      >
        {message && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
            {message}
          </div>
        )}
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#1F366A]">
            <ShieldCheck className="w-4 h-4 text-[#FFBE2A]" />
            <span>Identitas Admin</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#1F366A] mb-1">
                Nama Admin *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1F366A] mb-1">
                Email Login *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        </div>

        <hr className="border-slate-200" />

        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#1F366A]">
            <KeyRound className="w-4 h-4 text-[#FFBE2A]" />
            <span>Ganti Password Admin (Opsional)</span>
          </div>
          <p className="text-xs text-slate-500">
            Kosongkan kolom di bawah jika hanya ingin mengubah nama atau email.
          </p>

          <div>
            <label className="block text-xs font-bold text-[#1F366A] mb-1">
              Password Saat Ini
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Masukkan password saat ini"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#1F366A] mb-1">
                Password Baru
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1F366A] mb-1">
                Ulangi Password Baru
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ketik ulang password baru"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl btn-cemerlang-navy text-xs shadow disabled:opacity-60"
        >
          <Save className="w-4 h-4 text-[#FFBE2A]" />
          {busy ? "Menyimpan..." : "Simpan Pengaturan Akun Admin"}
        </button>
      </form>

      {/* Card Password / PIN Presensi Tentor */}
      <form
        onSubmit={handleSaveAttendancePin}
        className="bg-white rounded-3xl border-2 border-amber-200 p-6 space-y-4 shadow-sm"
      >
        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#1F366A]">
          <ClipboardCheck className="w-4 h-4 text-[#FFBE2A]" />
          <span>Password / PIN Form Presensi Tentor</span>
        </div>
        <p className="text-xs text-slate-600">
          Digunakan oleh tentor saat membuka form presensi umum (<code>/presensi</code>).
          Selain PIN bersama ini, tiap tentor tetap memiliki link token pribadi di menu{" "}
          <strong>Master &amp; Tarif</strong>.
        </p>

        {pinMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
            {pinMsg}
          </div>
        )}
        {pinErr && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            {pinErr}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <input
              type={showPin ? "text" : "password"}
              required
              minLength={4}
              maxLength={32}
              value={attendancePin}
              onChange={(e) => setAttendancePin(e.target.value)}
              placeholder="Minimal 4 karakter..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm font-mono font-bold text-[#1F366A]"
            />
            <button
              type="button"
              onClick={() => setShowPin(!showPin)}
              className="absolute inset-y-0 right-0 px-3 text-slate-500 hover:text-[#1F366A]"
              title={showPin ? "Sembunyikan" : "Tampilkan"}
            >
              {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(attendancePin);
              setCopiedPin(true);
              setTimeout(() => setCopiedPin(false), 1800);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-[#1F366A] hover:bg-slate-50"
          >
            <Copy className="w-3.5 h-3.5" />
            {copiedPin ? "Disalin!" : "Salin PIN"}
          </button>

          <button
            type="submit"
            disabled={pinBusy}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl btn-cemerlang-yellow text-xs shadow-sm disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {pinBusy ? "Menyimpan..." : "Simpan Password Presensi"}
          </button>
        </div>
      </form>
    </div>
  );
}
