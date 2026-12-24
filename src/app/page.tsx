import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Receipt,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F4F8FD]">
      <PublicNavbar />

      {/* Hero Section ala Bimbel Cemerlang */}
      <section className="relative bg-gradient-to-r from-[#173F8A] via-[#1A4FA8] to-[#1462D6] text-white py-14 md:py-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-white/5 blur-3xl pointer-events-none" />
        <div className="absolute right-1/3 bottom-0 w-80 h-80 rounded-full bg-blue-400/10 blur-2xl pointer-events-none" />

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative z-10">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center space-x-2.5 bg-white/15 backdrop-blur-md px-4 py-2 rounded-full border border-white/20 text-xs font-semibold text-white shadow-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FFBE2A]" />
              <span>Sistem Internal Bimbel Cemerlang &bull; Terintegrasi Otomatis</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.16] text-white">
              Kelola Operasional <span className="text-[#FFBE2A]">Cemerlang</span>
              <br />
              Lebih Cepat &amp; Presisi
            </h1>

            <p className="text-sm sm:text-base text-blue-100/90 leading-relaxed max-w-xl">
              Satu portal terpadu untuk pendaftaran siswa baru tanpa login, presensi
              harian tentor, penjadwalan anti-bentrok, rekap PDF orang tua,
              tagihan WA, hingga penggajian otomatis.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 pt-2">
              <Link
                href="/daftar"
                className="bg-[#FFBE2A] hover:bg-[#E5A817] text-[#1F366A] font-extrabold px-6 py-3.5 rounded-2xl text-xs sm:text-sm flex items-center justify-center shadow-lg transition transform hover:-translate-y-0.5"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                <span>Daftar Siswa Baru</span>
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>

              <Link
                href="/presensi"
                className="bg-[#122A5C]/80 hover:bg-[#122A5C] text-white border border-white/20 px-6 py-3.5 rounded-2xl font-bold text-xs sm:text-sm transition flex items-center justify-center"
              >
                <ClipboardCheck className="w-4 h-4 mr-2 text-[#FFBE2A]" />
                <span>Form Presensi Tentor</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-6 sm:gap-8 pt-3 text-xs font-medium text-white/90">
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4 text-[#FFBE2A]" />
                <span>Deteksi Jadwal Bentrok</span>
              </div>
              <div className="flex items-center space-x-2">
                <Receipt className="w-4 h-4 text-[#FFBE2A]" />
                <span>Tagihan &amp; Gaji Otomatis</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-[#FFBE2A]" />
                <span>Rekap PDF &amp; WA Gateway</span>
              </div>
            </div>
          </div>

          {/* Right Column Preview Card */}
          <div className="lg:col-span-5 flex justify-center relative">
            <div className="w-full max-w-[420px] relative z-10 p-2.5 rounded-[2.2rem] bg-gradient-to-b from-[#13306B]/80 to-[#0A1D44]/90 border border-blue-400/30 shadow-2xl">
              <div className="absolute -top-3.5 right-5 z-20 bg-[#FFBE2A] text-[#1F366A] px-3.5 py-1 rounded-xl text-[11px] font-black shadow-lg border border-amber-300">
                ✓ Tanpa Login untuk Siswa &amp; Tentor
              </div>

              <div className="bg-white rounded-[1.75rem] p-5 sm:p-6 text-slate-800 shadow-xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-sm font-black text-[#1F366A]">
                      Akses Cepat Portal
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Pilih layanan sesuai peran Anda
                    </p>
                  </div>
                  <span className="bg-[#1F366A] text-[#FFBE2A] text-[10px] font-extrabold px-2.5 py-1 rounded-full">
                    LIVE
                  </span>
                </div>

                <div className="space-y-2.5">
                  <Link
                    href="/daftar"
                    className="flex items-center justify-between p-3 rounded-2xl border-2 border-amber-200 bg-[#FFF7E9] hover:border-[#FFBE2A] transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#FFBE2A] text-[#1F366A] flex items-center justify-center">
                        <UserPlus className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-[#1F366A]">
                          Pendaftaran Siswa Baru
                        </p>
                        <p className="text-[10px] text-slate-600">
                          Isi biodata &amp; unggah bukti transfer
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#1F366A]" />
                  </Link>

                  <Link
                    href="/presensi"
                    className="flex items-center justify-between p-3 rounded-2xl border border-slate-200 bg-white hover:border-[#1F366A] transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#EEF5FF] text-[#1F366A] flex items-center justify-center">
                        <ClipboardCheck className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-[#1F366A]">
                          Presensi Harian Tentor
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Catat hadir, durasi &amp; materi ajar
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </Link>

                  <Link
                    href="/admin"
                    className="flex items-center justify-between p-3 rounded-2xl border border-slate-200 bg-white hover:border-[#1F366A] transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#1F366A] text-[#FFBE2A] flex items-center justify-center">
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-[#1F366A]">
                          Admin Control Center
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Verifikasi, jadwal PNG, tagihan &amp; gaji
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-2">
          <div className="w-11 h-11 rounded-2xl bg-[#FFF7E9] border border-amber-200 text-[#1F366A] flex items-center justify-center">
            <CalendarCheck2 className="w-5 h-5 text-[#E5A817]" />
          </div>
          <h3 className="font-extrabold text-[#1F366A]">
            Jadwal Tetap &amp; Ujian Anti-Bentrok
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Peringatan otomatis saat tentor atau ruangan terjadwal ganda, lengkap
            dengan tombol salin teks WA dan unduh tabel PNG.
          </p>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-2">
          <div className="w-11 h-11 rounded-2xl bg-[#EEF5FF] border border-blue-200 text-[#1F366A] flex items-center justify-center">
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <h3 className="font-extrabold text-[#1F366A]">
            Rekap Belajar PDF Orang Tua
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Setiap presensi tentor otomatis terkelompokkan per siswa atau
            kelompok belajar, siap di-screenshot maupun diunduh sebagai PDF.
          </p>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-2">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
            <Receipt className="w-5 h-5" />
          </div>
          <h3 className="font-extrabold text-[#1F366A]">
            Tagihan WA &amp; Gaji Otomatis
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Perhitungan honor dinamis berdasarkan jenjang, program, jarak Home
            Privat, status Alfa, dan sistem kelompok per sesi.
          </p>
        </div>
      </section>
    </div>
  );
}
