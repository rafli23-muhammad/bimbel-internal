"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Banknote,
  CalendarDays,
  ClipboardList,
  Clock,
  FileSpreadsheet,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  Settings,
  Shield,
  UserCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useState } from "react";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard Utama", icon: LayoutDashboard },
  { href: "/admin/pendaftar", label: "Verifikasi Pendaftar", icon: UserCheck },
  { href: "/admin/siswa", label: "Siswa & Kelompok", icon: Users },
  { href: "/admin/jadwal", label: "Penjadwalan", icon: CalendarDays },
  { href: "/admin/rekap", label: "Presensi & Rekap", icon: ClipboardList },
  { href: "/admin/tagihan", label: "Tagihan Siswa", icon: Receipt },
  { href: "/admin/gaji", label: "Gaji Tentor", icon: Banknote },
  { href: "/admin/kas", label: "Arus Kas & Laba Rugi", icon: FileSpreadsheet },
  { href: "/admin/pembayaran", label: "Metode Pembayaran", icon: Wallet },
  { href: "/admin/pengaturan", label: "Master & Tarif", icon: Settings },
  { href: "/admin/akun", label: "Akun & Password", icon: KeyRound },
];

const HEADER_TITLES: Record<string, string> = {
  "/admin": "Ringkasan & Analitik Bimbel",
  "/admin/pendaftar": "Verifikasi Pendaftar Baru",
  "/admin/siswa": "Database Siswa & Kelompok",
  "/admin/jadwal": "Penjadwalan Anti-Bentrok",
  "/admin/rekap": "Presensi & Rekap Belajar",
  "/admin/tagihan": "Tagihan & Pembayaran Siswa",
  "/admin/gaji": "Penggajian Tentor Otomatis",
  "/admin/kas": "Arus Kas & Laba Rugi",
  "/admin/pembayaran": "Rekening, QRIS & Metode Bayar",
  "/admin/pengaturan": "Data Master & Tarif Dinamis",
  "/admin/akun": "Kelola Akun & Password Admin",
};

export function AdminShell({
  adminName,
  children,
}: {
  adminName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const headerTitle = HEADER_TITLES[pathname] ?? "Admin Dashboard";
  const todayLabel = new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date());

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 text-slate-900 overflow-x-hidden">
      {/* Admin Sidebar (Navy #1F366A + Border Kuning #FFBE2A) */}
      <aside className="w-full md:w-64 md:fixed md:inset-y-0 bg-[#1F366A] text-white shrink-0 flex flex-col justify-between border-b-4 md:border-b-0 md:border-r-4 border-[#FFBE2A] z-40">
        <div className="flex flex-col min-h-0 flex-1">
          {/* Sidebar Brand Header */}
          <div className="p-3 sm:px-4 sm:py-3.5 border-b border-blue-900/60 flex items-center justify-between">
            <Link href="/admin" className="flex items-center space-x-3 min-w-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo.png"
                alt="Logo Bimbel Cemerlang"
                className="w-9 h-9 sm:w-11 sm:h-11 bg-white rounded-xl p-1 shadow-md object-contain shrink-0"
              />
              <div className="min-w-0">
                <h2 className="text-xs sm:text-sm font-black font-serif text-white tracking-wide leading-tight truncate">
                  BIMBEL CEMERLANG
                </h2>
                <span className="text-[9px] sm:text-[10px] font-bold text-[#FFBE2A] uppercase tracking-wider block mt-0.5 truncate">
                  Admin Control Center
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>

          {/* Navigation Links */}
          <nav
            className={`${
              mobileOpen ? "block" : "hidden"
            } md:block p-2.5 sm:p-3 space-y-1 text-xs font-bold overflow-y-auto sidebar-scroll flex-1`}
          >
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center space-x-3 px-3.5 py-2 rounded-xl transition-all duration-200 ${
                    active
                      ? "bg-[#FFBE2A] text-[#1F366A] font-extrabold shadow"
                      : "text-slate-200 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <div className="pt-2 border-t border-blue-900/50 my-1.5" />

            <Link
              href="/"
              target="_blank"
              className="flex items-center space-x-3 px-3.5 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition"
            >
              <ArrowUpRight className="w-4 h-4 shrink-0" />
              <span>Lihat Portal Publik</span>
            </Link>
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div
          className={`${
            mobileOpen ? "block" : "hidden"
          } md:block p-3 sm:px-4 sm:py-3 border-t border-blue-900/60 bg-[#132347]`}
        >
          <div className="flex items-center justify-between">
            <Link
              href="/admin/akun"
              title="Kelola Akun & Password Admin"
              className="flex items-center space-x-2.5 min-w-0 group"
            >
              <div className="w-8 h-8 rounded-full bg-emerald-400 text-[#1F366A] flex items-center justify-center font-bold text-xs shrink-0 group-hover:scale-105 transition">
                <Shield className="w-4 h-4" />
              </div>
              <div className="text-xs min-w-0">
                <span className="block font-bold text-white truncate max-w-[130px]">
                  {adminName}
                </span>
                <span className="text-[10px] text-emerald-300 group-hover:underline">
                  Kelola Akun &amp; Password
                </span>
              </div>
            </Link>
            <button
              onClick={handleLogout}
              title="Keluar"
              className="text-red-300 hover:text-red-100 p-2 rounded-lg hover:bg-white/5 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between sticky top-0 z-30 shadow-sm">
          <div>
            <h1 className="text-base sm:text-lg font-black font-serif text-[#1F366A]">
              {headerTitle}
            </h1>
            <span className="text-[10px] sm:text-xs text-slate-500">
              Panel Pengelolaan Internal Bimbel Cemerlang
            </span>
          </div>
          <div className="flex items-center space-x-3">
            <span className="inline-flex items-center text-[10px] sm:text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-full">
              <Clock className="w-3.5 h-3.5 mr-1.5 text-[#FFBE2A]" />
              {todayLabel}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
