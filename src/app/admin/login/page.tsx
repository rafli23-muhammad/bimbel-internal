"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, KeyRound, Mail, ShieldCheck } from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal login.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F8FD]">
      <PublicNavbar />

      <main className="flex-1 flex items-center justify-center p-4 py-12">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border-4 border-[#1F366A] p-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-[#1F366A] text-[#FFBE2A] text-[10px] font-extrabold px-3.5 py-1 rounded-bl-xl uppercase tracking-wider">
            Portal Admin
          </div>

          <div className="text-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-[#1F366A] text-[#FFBE2A] mx-auto flex items-center justify-center mb-3 shadow">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-black font-serif text-[#1F366A]">
              Administrator Panel
            </h1>
            <p className="text-xs text-slate-500 font-semibold mt-1">
              Akses khusus pengelola Bimbel Cemerlang
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1.5">
                Email Admin
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Masukkan email admin"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#1F366A] text-sm font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1F366A] uppercase tracking-wider mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                  <KeyRound className="w-4 h-4" />
                </span>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#1F366A] text-sm font-medium"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-cemerlang-navy w-full py-3.5 rounded-xl text-sm shadow-md hover:shadow-lg disabled:opacity-60 flex items-center justify-center"
            >
              <span>{loading ? "Memproses..." : "Masuk ke Dashboard Admin"}</span>
              <ArrowRight className="w-4 h-4 ml-2 text-[#FFBE2A]" />
            </button>
          </form>

          <div className="text-center mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500">
            <Link href="/" className="font-bold text-[#1F366A] hover:underline">
              &larr; Kembali ke Beranda Portal
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
