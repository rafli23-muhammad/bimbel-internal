"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Banknote, BarChart3, Copy, GraduationCap } from "lucide-react";
import { formatRupiah } from "@/lib/format";

interface MonthlyTrendItem {
  key: string;
  label: string;
  income: number;
  expense: number;
}

interface LevelCountItem {
  level: string;
  count: number;
}

interface OverviewStats {
  pendingRegistrations: number;
  activeStudents: number;
  activeTutors: number;
  totalGroups: number;
  unpaidInvoices: number;
  overdueInvoices: number;
  monthlyIncome: number;
  monthlyExpense: number;
  monthlyNetProfit: number;
  monthlyTrend: MonthlyTrendItem[];
  studentsByLevel: LevelCountItem[];
}

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    fetch("/api/admin/overview")
      .then((r) => r.json())
      .then((data) => setStats(data))
      .catch(() => {});
  }, []);

  function copyPath(path: string, label: string) {
    const url = `${window.location.origin}${path}`;
    navigator.clipboard.writeText(url);
    setCopied(label);
    setTimeout(() => setCopied(""), 2000);
  }

  const pending = stats?.pendingRegistrations ?? 0;
  const overdue = stats?.overdueInvoices ?? 0;
  const trend = stats?.monthlyTrend ?? [];
  const maxTrendVal = Math.max(
    1,
    ...trend.flatMap((t) => [t.income, t.expense])
  );
  const levels = stats?.studentsByLevel ?? [];
  const totalLevelStudents = Math.max(
    1,
    levels.reduce((acc, item) => acc + item.count, 0)
  );

  return (
    <div className="space-y-6">
      {/* Alert Perlu Tindakan */}
      {(pending > 0 || overdue > 0) && (
        <div className="bg-[#FFF7E9] border-2 border-amber-300 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs font-bold text-[#1F366A]">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Perlu Perhatian:{" "}
              {pending > 0 && `${pending} pendaftar menunggu verifikasi`}
              {pending > 0 && overdue > 0 && " • "}
              {overdue > 0 && `${overdue} tagihan melewati jatuh tempo`}
            </span>
          </div>
          <div className="flex gap-2">
            {pending > 0 && (
              <Link
                href="/admin/pendaftar"
                className="px-3 py-1.5 rounded-xl btn-cemerlang-navy text-[11px]"
              >
                Verifikasi Sekarang
              </Link>
            )}
            {overdue > 0 && (
              <Link
                href="/admin/tagihan"
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px]"
              >
                Cek Tagihan Telat
              </Link>
            )}
          </div>
        </div>
      )}

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div
          className={`bg-white rounded-2xl p-4 shadow-sm ${
            pending > 0
              ? "border-2 border-amber-400 bg-amber-50/40"
              : "border border-slate-200"
          }`}
        >
          <span className="text-[10px] font-bold text-amber-800 uppercase block mb-1">
            Verifikasi Daftar
          </span>
          <div
            className={`text-2xl font-black ${
              pending > 0 ? "text-amber-600" : "text-[#1F366A]"
            }`}
          >
            {stats?.pendingRegistrations ?? "-"}
          </div>
          <Link
            href="/admin/pendaftar"
            className="text-[10px] text-amber-700 hover:underline font-bold mt-1 block"
          >
            Cek Bukti &rarr;
          </Link>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
            Siswa Aktif
          </span>
          <div className="text-2xl font-black text-[#1F366A]">
            {stats?.activeStudents ?? "-"}
          </div>
          <Link
            href="/admin/siswa"
            className="text-[10px] text-emerald-600 hover:underline font-bold mt-1 block"
          >
            Kelola Siswa &rarr;
          </Link>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
            Kelompok Belajar
          </span>
          <div className="text-2xl font-black text-[#1F366A]">
            {stats?.totalGroups ?? "-"}
          </div>
          <Link
            href="/admin/siswa"
            className="text-[10px] text-[#E5A817] hover:underline font-bold mt-1 block"
          >
            Atur Kelompok &rarr;
          </Link>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
            Tentor Aktif
          </span>
          <div className="text-2xl font-black text-[#1F366A]">
            {stats?.activeTutors ?? "-"}
          </div>
          <Link
            href="/admin/pengaturan"
            className="text-[10px] text-slate-500 hover:underline font-bold mt-1 block"
          >
            Link Presensi &rarr;
          </Link>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
            Tagihan Terbuka
          </span>
          <div className="text-2xl font-black text-rose-600">
            {stats?.unpaidInvoices ?? "-"}
          </div>
          <Link
            href="/admin/tagihan"
            className="text-[10px] text-rose-600 hover:underline font-bold mt-1 block"
          >
            Lihat Tagihan &rarr;
          </Link>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
          <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
            Laba Bersih
          </span>
          <div className="text-lg sm:text-xl font-black text-emerald-600 truncate">
            {stats ? formatRupiah(stats.monthlyNetProfit) : "-"}
          </div>
          <Link
            href="/admin/kas"
            className="text-[10px] text-emerald-700 hover:underline font-bold mt-1 block"
          >
            Detail Kas &rarr;
          </Link>
        </div>
      </div>

      {/* Quick Action Banners */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-[#FFF7E9] rounded-2xl p-6 border-2 border-amber-300 shadow-sm flex items-center justify-between">
          <div>
            <h2 className="font-black text-[#1F366A] text-base mb-1 font-serif">
              Jadwal Anti-Bentrok
            </h2>
            <p className="text-xs text-slate-600">
              Atur Jadwal Tetap &amp; Ujian, Grid Mingguan, atau unduh Poster PNG.
            </p>
          </div>
          <Link
            href="/admin/jadwal"
            className="btn-cemerlang-navy text-xs px-4 py-2.5 rounded-xl shrink-0 ml-4 shadow"
          >
            Buka Jadwal
          </Link>
        </div>

        <div className="bg-emerald-50 rounded-2xl p-6 border-2 border-emerald-300 shadow-sm flex items-center justify-between">
          <div>
            <h2 className="font-black text-emerald-950 text-base mb-1 font-serif">
              Verifikasi Pembayaran
            </h2>
            <p className="text-xs text-slate-600">
              Cek bukti bayar pendaftar baru dan aktifkan siswa otomatis.
            </p>
          </div>
          <Link
            href="/admin/pendaftar"
            className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl shrink-0 ml-4 shadow"
          >
            Lihat Bukti
          </Link>
        </div>

        <div className="bg-blue-50 rounded-2xl p-6 border-2 border-blue-300 shadow-sm flex items-center justify-between">
          <div>
            <h2 className="font-black text-blue-950 text-base mb-1 font-serif">
              Rekap &amp; Gaji Otomatis
            </h2>
            <p className="text-xs text-slate-600">
              Unduh PDF rekap belajar dan Slip Gaji PNG tentor.
            </p>
          </div>
          <Link
            href="/admin/gaji"
            className="bg-blue-800 hover:bg-blue-900 text-white text-xs font-bold px-4 py-2.5 rounded-xl shrink-0 ml-4 shadow"
          >
            Hitung Gaji
          </Link>
        </div>
      </div>

      {/* Grafik Analitik Keuangan 6 Bulan & Sebaran Siswa */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-black text-sm text-[#1F366A] uppercase tracking-wider flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#FFBE2A]" />
              Tren Omset vs Pengeluaran (6 Bulan)
            </h3>
            <div className="flex items-center gap-3 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1.5 text-[#1F366A]">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#1F366A]" /> Omset
              </span>
              <span className="inline-flex items-center gap-1.5 text-amber-700">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#FFBE2A]" /> Pengeluaran
              </span>
            </div>
          </div>

          <div className="h-44 flex items-end justify-between gap-3 pt-4 border-b border-slate-100 pb-2">
            {trend.map((item) => {
              const incHeight = Math.round((item.income / maxTrendVal) * 100);
              const expHeight = Math.round((item.expense / maxTrendVal) * 100);
              return (
                <div
                  key={item.key}
                  className="flex-1 flex flex-col items-center gap-2 h-full justify-end group"
                >
                  <div className="w-full flex items-end justify-center gap-1.5 h-32">
                    <div
                      title={`Omset ${item.label}: ${formatRupiah(item.income)}`}
                      style={{ height: `${Math.max(4, incHeight)}%` }}
                      className="w-4 sm:w-6 rounded-t-lg bg-[#1F366A] transition-all group-hover:opacity-90"
                    />
                    <div
                      title={`Pengeluaran ${item.label}: ${formatRupiah(item.expense)}`}
                      style={{ height: `${Math.max(4, expHeight)}%` }}
                      className="w-4 sm:w-6 rounded-t-lg bg-[#FFBE2A] transition-all group-hover:opacity-90"
                    />
                  </div>
                  <span className="text-[10px] font-bold text-slate-500">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="font-black text-sm text-[#1F366A] uppercase tracking-wider flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-[#FFBE2A]" />
            Sebaran Siswa Aktif
          </h3>

          <div className="space-y-3">
            {levels.map((lv) => {
              const pct = Math.round((lv.count / totalLevelStudents) * 100);
              return (
                <div key={lv.level} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-[#1F366A]">{lv.level}</span>
                    <span className="text-slate-600">{lv.count} siswa</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      style={{ width: `${lv.count > 0 ? Math.max(8, pct) : 0}%` }}
                      className="h-full rounded-full bg-[#1F366A]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Ringkasan Arus Kas & Bagikan Tautan Publik */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-sm text-[#1F366A] uppercase tracking-wider flex items-center">
              <Banknote className="w-4 h-4 mr-2 text-[#FFBE2A]" />
              Arus Kas Bulan Berjalan
            </h3>
            <Link
              href="/admin/kas"
              className="text-xs text-[#1F366A] font-bold hover:underline"
            >
              Semua &rarr;
            </Link>
          </div>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between p-3 rounded-xl bg-slate-50">
              <span className="text-slate-600 font-medium">
                Total Omset / Pemasukan
              </span>
              <span className="font-black text-emerald-700">
                {stats ? formatRupiah(stats.monthlyIncome) : "-"}
              </span>
            </div>
            <div className="flex justify-between p-3 rounded-xl bg-slate-50">
              <span className="text-slate-600 font-medium">
                Total Pengeluaran (Gaji &amp; Ops)
              </span>
              <span className="font-black text-rose-600">
                {stats ? formatRupiah(stats.monthlyExpense) : "-"}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="font-black text-sm text-[#1F366A] uppercase tracking-wider">
            Bagikan Tautan Publik (Tanpa Login)
          </h3>
          <p className="text-xs text-slate-500">
            Salin link di bawah ini untuk dibagikan ke calon siswa atau grup tentor.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => copyPath("/daftar", "Form Pendaftaran")}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl btn-cemerlang-yellow text-xs shadow-sm"
            >
              <Copy className="w-3.5 h-3.5" />
              Salin Link Form Daftar
            </button>
            <button
              onClick={() => copyPath("/presensi", "Form Presensi")}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl btn-cemerlang-navy text-xs shadow-sm"
            >
              <Copy className="w-3.5 h-3.5 text-[#FFBE2A]" />
              Salin Link Form Presensi
            </button>
          </div>
          {copied && (
            <p className="text-xs text-emerald-600 font-bold">
              Link {copied} berhasil disalin!
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
