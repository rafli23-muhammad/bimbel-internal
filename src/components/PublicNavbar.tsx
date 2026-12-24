"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardCheck, Home, ShieldCheck, UserPlus } from "lucide-react";

export function PublicNavbar() {
  const pathname = usePathname();

  return (
    <header className="bg-white text-slate-800 shadow-sm sticky top-0 z-50 border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          <Link href="/" className="flex items-center space-x-2.5 sm:space-x-3.5 group py-1 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo.png"
              alt="Logo Bimbel Cemerlang"
              className="h-10 sm:h-14 w-auto object-contain transition duration-200 group-hover:scale-105 drop-shadow-sm shrink-0"
            />
            <div className="min-w-0">
              <span className="block text-base sm:text-xl font-black tracking-tight text-[#1F366A] font-serif leading-none truncate">
                BIMBEL CEMERLANG
              </span>
              <span className="hidden sm:block text-[10px] font-bold text-slate-500 tracking-wider uppercase mt-1 truncate">
                Sistem Operasional &amp; Bimbingan Belajar
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center space-x-2 text-xs font-bold">
            <Link
              href="/"
              className={`px-4 py-2 rounded-full transition flex items-center gap-1.5 ${
                pathname === "/"
                  ? "bg-[#EEF5FF] text-[#1E75FF] font-extrabold"
                  : "text-slate-600 hover:text-[#1F366A] hover:bg-slate-100"
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              Beranda
            </Link>
            <Link
              href="/daftar"
              className={`px-4 py-2 rounded-full transition flex items-center gap-1.5 ${
                pathname.startsWith("/daftar")
                  ? "bg-[#EEF5FF] text-[#1E75FF] font-extrabold"
                  : "text-slate-600 hover:text-[#1F366A] hover:bg-slate-100"
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              Pendaftaran Siswa
            </Link>
            <Link
              href="/presensi"
              className={`px-4 py-2 rounded-full transition flex items-center gap-1.5 ${
                pathname.startsWith("/presensi")
                  ? "bg-[#EEF5FF] text-[#1E75FF] font-extrabold"
                  : "text-slate-600 hover:text-[#1F366A] hover:bg-slate-100"
              }`}
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              Presensi Tentor
            </Link>
          </nav>

          <div className="flex items-center space-x-2">
            <Link
              href="/admin"
              className="inline-flex items-center text-xs font-bold text-slate-700 hover:text-[#1F366A] hover:bg-slate-50 px-3.5 py-2 rounded-full border border-slate-300 transition shadow-sm"
            >
              <ShieldCheck className="w-3.5 h-3.5 mr-1.5 text-[#1F366A]" />
              Admin
            </Link>
            <Link
              href="/daftar"
              className="hidden sm:inline-flex items-center text-xs px-4 py-2 rounded-full btn-cemerlang-yellow shadow-sm"
            >
              Daftar Sekarang
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
