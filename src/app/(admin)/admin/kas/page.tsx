"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { formatDateId, formatRupiah } from "@/lib/format";

interface CashFlowRow {
  id: string;
  type: "INCOME" | "EXPENSE";
  category: string;
  amount: number;
  transactionDate: string;
  description: string;
}

export default function CashFlowAdminPage() {
  const now = new Date();
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [summary, setSummary] = useState({
    totalIncome: 0,
    totalExpense: 0,
    netProfit: 0,
  });
  const [transactions, setTransactions] = useState<CashFlowRow[]>([]);

  const [type, setType] = useState<"INCOME" | "EXPENSE">("EXPENSE");
  const [category, setCategory] = useState("OPERATIONAL");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  const loadData = useCallback(async () => {
    const res = await fetch(`/api/admin/cashflow?month=${month}&year=${year}`);
    const json = await res.json();
    setSummary({
      totalIncome: json.totalIncome || 0,
      totalExpense: json.totalExpense || 0,
      netProfit: json.netProfit || 0,
    });
    setTransactions(json.transactions || []);
  }, [month, year]);

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/cashflow?month=${month}&year=${year}`)
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        setSummary({
          totalIncome: json.totalIncome || 0,
          totalExpense: json.totalExpense || 0,
          netProfit: json.netProfit || 0,
        });
        setTransactions(json.transactions || []);
      });
    return () => {
      active = false;
    };
  }, [month, year]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/admin/cashflow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type,
        category,
        amount: Number(amount),
        description,
      }),
    });
    setAmount("");
    setDescription("");
    await loadData();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black font-serif text-[#1F366A]">
            Arus Kas &amp; Laporan Laba Rugi
          </h2>
          <p className="text-xs text-slate-500">
            Rekap omset, pengeluaran gaji/operasional, dan laba bersih bulanan.
          </p>
        </div>

        <div className="flex gap-2">
          <input
            type="number"
            min={1}
            max={12}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="w-20 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold bg-white"
          />
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="w-24 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold bg-white"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-emerald-50 rounded-2xl border-2 border-emerald-300 p-5 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-emerald-800">
            Total Omset (Pemasukan)
          </p>
          <p className="text-2xl font-black text-emerald-700 mt-1">
            {formatRupiah(summary.totalIncome)}
          </p>
        </div>
        <div className="bg-rose-50 rounded-2xl border-2 border-rose-200 p-5 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-rose-800">
            Total Pengeluaran
          </p>
          <p className="text-2xl font-black text-rose-600 mt-1">
            {formatRupiah(summary.totalExpense)}
          </p>
        </div>
        <div className="bg-[#FFF7E9] rounded-2xl border-2 border-amber-300 p-5 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-[#1F366A]">
            Laba Bersih
          </p>
          <p
            className={`text-2xl font-black mt-1 ${
              summary.netProfit >= 0 ? "text-[#1F366A]" : "text-rose-700"
            }`}
          >
            {formatRupiah(summary.netProfit)}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs shadow-sm"
      >
        <select
          value={type}
          onChange={(e) => {
            const val = e.target.value as "INCOME" | "EXPENSE";
            setType(val);
            setCategory(val === "INCOME" ? "OTHER" : "OPERATIONAL");
          }}
          className="rounded-xl border border-slate-300 px-3 py-2.5 bg-white font-semibold"
        >
          <option value="EXPENSE">Pengeluaran</option>
          <option value="INCOME">Pemasukan</option>
        </select>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2.5 bg-white font-semibold"
        >
          <option value="OPERATIONAL">Operasional</option>
          <option value="TUTOR_PAYROLL">Gaji Tentor</option>
          <option value="TUITION">SPP / Les</option>
          <option value="REGISTRATION">Pendaftaran</option>
          <option value="OTHER">Lainnya</option>
        </select>

        <input
          type="number"
          required
          min={1}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Nominal (Rp)"
          className="rounded-xl border border-slate-300 px-3 py-2.5"
        />

        <input
          type="text"
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Keterangan transaksi..."
          className="rounded-xl border border-slate-300 px-3 py-2.5"
        />

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl btn-cemerlang-navy px-4 py-2.5 shadow-sm"
        >
          <Plus className="w-4 h-4 text-[#FFBE2A]" /> Catat Kas
        </button>
      </form>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3.5">Tanggal</th>
              <th className="px-5 py-3.5">Jenis</th>
              <th className="px-5 py-3.5">Kategori</th>
              <th className="px-5 py-3.5">Keterangan</th>
              <th className="px-5 py-3.5 text-right">Nominal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {transactions.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                  Belum ada mutasi kas pada bulan ini.
                </td>
              </tr>
            )}
            {transactions.map((t) => (
              <tr key={t.id} className="hover:bg-slate-50/70">
                <td className="px-5 py-3.5 text-slate-500">
                  {formatDateId(t.transactionDate)}
                </td>
                <td className="px-5 py-3.5 font-bold">
                  {t.type === "INCOME" ? (
                    <span className="text-emerald-700">Masuk</span>
                  ) : (
                    <span className="text-rose-600">Keluar</span>
                  )}
                </td>
                <td className="px-5 py-3.5 font-semibold text-[#1F366A]">
                  {t.category}
                </td>
                <td className="px-5 py-3.5 text-slate-700">{t.description}</td>
                <td
                  className={`px-5 py-3.5 text-right font-black ${
                    t.type === "INCOME" ? "text-emerald-700" : "text-rose-600"
                  }`}
                >
                  {t.type === "INCOME" ? "+" : "-"}
                  {formatRupiah(t.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
