"use client";

import { useCallback, useEffect, useState } from "react";
import { Banknote, Copy, RefreshCw, X } from "lucide-react";
import { PROGRAM_LABELS, formatDateId, formatRupiah } from "@/lib/format";

interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  periodMonth: number;
  periodYear: number;
  totalSessions: number;
  totalAmount: number;
  paidAmount: number;
  status: "UNPAID" | "PARTIAL" | "PAID";
  dueDate: string;
  student: {
    id: string;
    fullName: string;
    educationLevel: string;
    program: string;
    parentWa: string;
  };
}

export default function InvoicesAdminPage() {
  const now = new Date();
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date(now.getFullYear(), now.getMonth() + 1, 10);
    return d.toISOString().slice(0, 10);
  });

  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [payModalInv, setPayModalInv] = useState<InvoiceRow | null>(null);
  const [payMethod, setPayMethod] = useState<"TRANSFER" | "CASH">("TRANSFER");
  const [payAmount, setPayAmount] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState("");

  const loadInvoices = useCallback(async () => {
    const res = await fetch(`/api/admin/invoices?month=${month}&year=${year}`);
    const json = await res.json();
    setInvoices(json.invoices || []);
  }, [month, year]);

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/invoices?month=${month}&year=${year}`)
      .then((r) => r.json())
      .then((json) => {
        if (active) setInvoices(json.invoices || []);
      });
    return () => {
      active = false;
    };
  }, [month, year]);

  async function handleGenerate() {
    setMessage("");
    const res = await fetch("/api/admin/invoices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        month: Number(month),
        year: Number(year),
        dueDate,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setMessage(
        `Tagihan diproses: ${json.createdCount} dibuat, ${json.updatedCount} diperbarui.`
      );
      await loadInvoices();
    }
  }

  function openPayModal(inv: InvoiceRow) {
    const remaining = Math.max(0, inv.totalAmount - inv.paidAmount);
    if (remaining === 0) return;
    setPayModalInv(inv);
    setPayMethod("TRANSFER");
    setPayAmount(String(remaining));
  }

  async function submitPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payModalInv) return;
    const nominal = Number(payAmount || 0);
    if (nominal <= 0) return;

    setBusyId(payModalInv.id);
    try {
      await fetch(`/api/admin/invoices/${payModalInv.id}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: nominal, method: payMethod }),
      });
      setMessage(`Pembayaran ${payModalInv.invoiceNumber} tercatat & masuk Arus Kas.`);
      setPayModalInv(null);
      await loadInvoices();
    } finally {
      setBusyId("");
    }
  }

  function handleCopyInvoiceText(inv: InvoiceRow) {
    const remaining = Math.max(0, inv.totalAmount - inv.paidAmount);
    const period = `${inv.periodMonth.toString().padStart(2, "0")}/${inv.periodYear}`;
    const text =
      `*TAGIHAN BIMBEL CEMERLANG*\n` +
      `Nama: *${inv.student.fullName}*\n` +
      `No. Tagihan: ${inv.invoiceNumber} (Periode ${period})\n` +
      `Jumlah Pertemuan: ${inv.totalSessions} sesi\n` +
      `Total Tagihan: *${formatRupiah(inv.totalAmount)}*\n` +
      `Sisa Tagihan: *${formatRupiah(remaining)}*\n` +
      `Jatuh Tempo: ${formatDateId(inv.dueDate)}`;

    navigator.clipboard.writeText(text);
    setMessage(`Teks tagihan ${inv.student.fullName} disalin ke clipboard.`);
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-black font-serif text-[#1F366A]">
          Tagihan &amp; Pembayaran Siswa
        </h2>
        <p className="text-xs text-slate-500">
          Nominal tagihan terhitung otomatis berdasarkan rekap jumlah pertemuan dari presensi.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-end gap-3 shadow-sm text-xs">
        <div>
          <label className="block font-bold text-[#1F366A] mb-1">Bulan</label>
          <input
            type="number"
            min={1}
            max={12}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="w-20 rounded-xl border border-slate-300 px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-bold text-[#1F366A] mb-1">Tahun</label>
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="w-24 rounded-xl border border-slate-300 px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-bold text-[#1F366A] mb-1">
            Jatuh Tempo
          </label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2"
          />
        </div>
        <button
          onClick={handleGenerate}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl btn-cemerlang-navy shadow-sm"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#FFBE2A]" />
          Generate Tagihan dari Presensi
        </button>
      </div>

      {message && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
          {message}
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3.5">No. Tagihan</th>
              <th className="px-5 py-3.5">Siswa</th>
              <th className="px-5 py-3.5">Pertemuan</th>
              <th className="px-5 py-3.5">Total / Terbayar</th>
              <th className="px-5 py-3.5">Jatuh Tempo</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {invoices.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                  Belum ada tagihan pada periode ini. Klik &ldquo;Generate Tagihan&rdquo; setelah ada presensi.
                </td>
              </tr>
            )}
            {invoices.map((inv) => {
              const isOverdue =
                inv.status !== "PAID" && new Date(inv.dueDate) < new Date();
              return (
                <tr key={inv.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-mono font-semibold text-[#1F366A]">
                    {inv.invoiceNumber}
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-bold text-[#1F366A] text-sm">
                      {inv.student.fullName}
                    </p>
                    <p className="text-slate-500">
                      {inv.student.educationLevel} •{" "}
                      {PROGRAM_LABELS[inv.student.program] ?? inv.student.program}
                    </p>
                  </td>
                  <td className="px-5 py-3.5">{inv.totalSessions} sesi</td>
                  <td className="px-5 py-3.5">
                    <p className="font-bold text-[#1F366A]">
                      {formatRupiah(inv.totalAmount)}
                    </p>
                    <p className="text-slate-500">
                      Bayar: {formatRupiah(inv.paidAmount)}
                    </p>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={isOverdue ? "text-rose-600 font-bold" : ""}>
                      {formatDateId(inv.dueDate)}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        inv.status === "PAID"
                          ? "bg-emerald-100 text-emerald-800"
                          : inv.status === "PARTIAL"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {inv.status === "PAID"
                        ? "Lunas"
                        : inv.status === "PARTIAL"
                          ? "Cicil"
                          : "Belum Lunas"}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex gap-1.5">
                      {inv.status !== "PAID" && (
                        <button
                          disabled={busyId === inv.id}
                          onClick={() => openPayModal(inv)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-sm"
                        >
                          <Banknote className="w-3.5 h-3.5" /> Bayar
                        </button>
                      )}
                      <button
                        onClick={() => handleCopyInvoiceText(inv)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl btn-cemerlang-yellow shadow-sm"
                      >
                        <Copy className="w-3.5 h-3.5" /> Salin Tagihan
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {payModalInv && (
        <div
          onClick={() => setPayModalInv(null)}
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
        >
          <form
            onSubmit={submitPayment}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border-4 border-[#1F366A] p-6 max-w-md w-full space-y-4 shadow-2xl"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-black text-base text-[#1F366A] font-serif">
                Catat Pembayaran Tagihan
              </h3>
              <button
                type="button"
                onClick={() => setPayModalInv(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-[#FFF7E9] border border-amber-200 p-3 text-xs space-y-0.5">
              <p className="font-black text-[#1F366A]">{payModalInv.student.fullName}</p>
              <p className="text-slate-600">
                {payModalInv.invoiceNumber} &bull; Sisa:{" "}
                <strong>
                  {formatRupiah(
                    Math.max(0, payModalInv.totalAmount - payModalInv.paidAmount)
                  )}
                </strong>
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1F366A] mb-1.5">
                Metode Pembayaran
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(["TRANSFER", "CASH"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPayMethod(m)}
                    className={`py-2.5 rounded-xl border-2 text-xs font-bold transition ${
                      payMethod === m
                        ? "bg-[#1F366A] text-[#FFBE2A] border-[#1F366A]"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    {m === "TRANSFER" ? "Transfer Bank" : "Cash / Tunai"}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1F366A] mb-1">
                Nominal Dibayar (Rp)
              </label>
              <input
                type="number"
                required
                min={1}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold text-[#1F366A]"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPayModalInv(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busyId === payModalInv.id}
                className="px-4 py-2 rounded-xl btn-cemerlang-yellow text-xs shadow-sm"
              >
                Simpan Pembayaran
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
