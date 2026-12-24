"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  RefreshCw,
  Save,
} from "lucide-react";
import { formatDateId, formatRupiah } from "@/lib/format";

interface GroupedPayrollRow {
  groupKey: string;
  label: string;
  program: string;
  educationLevel: string;
  durationMinutes: number;
  status: string;
  itemIds: string[];
  sessionsCount: number;
  feePerSession: number;
  subtotal: number;
  dates: { sessionDate: string; subjectName: string }[];
}

interface PayrollRow {
  id: string;
  periodMonth: number;
  periodYear: number;
  totalSessions: number;
  baseAmount: number;
  bonusAmount: number;
  deductionAmount: number;
  totalAmount: number;
  status: "DRAFT" | "PAID";
  tutor: { id: string; name: string; phoneWa: string };
  groupedRows: GroupedPayrollRow[];
}

export default function PayrollAdminPage() {
  const now = new Date();
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [payrolls, setPayrolls] = useState<PayrollRow[]>([]);
  const [feeEdits, setFeeEdits] = useState<Record<string, Record<string, string>>>({});
  const [bonusEdits, setBonusEdits] = useState<Record<string, string>>({});
  const [deductionEdits, setDeductionEdits] = useState<Record<string, string>>({});
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const slipRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const syncEditsFromPayrolls = useCallback((list: PayrollRow[]) => {
    const nextFees: Record<string, Record<string, string>> = {};
    const nextBonus: Record<string, string> = {};
    const nextDed: Record<string, string> = {};
    for (const p of list) {
      nextFees[p.id] = {};
      for (const row of p.groupedRows) {
        nextFees[p.id][row.groupKey] = String(row.feePerSession);
      }
      nextBonus[p.id] = String(p.bonusAmount);
      nextDed[p.id] = String(p.deductionAmount);
    }
    setFeeEdits(nextFees);
    setBonusEdits(nextBonus);
    setDeductionEdits(nextDed);
  }, []);

  const loadPayrolls = useCallback(async () => {
    const res = await fetch(`/api/admin/payrolls?month=${month}&year=${year}`);
    const json = await res.json();
    const list: PayrollRow[] = json.payrolls || [];
    setPayrolls(list);
    syncEditsFromPayrolls(list);
  }, [month, year, syncEditsFromPayrolls]);

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/payrolls?month=${month}&year=${year}`)
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        const list: PayrollRow[] = json.payrolls || [];
        setPayrolls(list);
        syncEditsFromPayrolls(list);
      });
    return () => {
      active = false;
    };
  }, [month, year, syncEditsFromPayrolls]);

  async function handleGenerate() {
    setMessage("");
    setError("");
    const res = await fetch("/api/admin/payrolls", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ month: Number(month), year: Number(year) }),
    });
    const json = await res.json();
    if (res.ok) {
      setMessage(
        `Rekap gaji diperbarui dari presensi: ${json.createdCount} tentor baru, ${json.updatedCount} diperbarui.`
      );
      await loadPayrolls();
    } else {
      setError(json.error || "Gagal menghitung gaji.");
    }
  }

  function updateGroupFee(payrollId: string, groupKey: string, val: string) {
    setFeeEdits((prev) => ({
      ...prev,
      [payrollId]: {
        ...(prev[payrollId] || {}),
        [groupKey]: val,
      },
    }));
  }

  async function handleSaveFees(p: PayrollRow) {
    setBusyId(p.id);
    setMessage("");
    setError("");
    try {
      const pFees = feeEdits[p.id] || {};
      const itemFeeUpdates = p.groupedRows.map((row) => ({
        itemIds: row.itemIds,
        feePerSession: Math.max(0, Number(pFees[row.groupKey] ?? row.feePerSession) || 0),
      }));

      const res = await fetch(`/api/admin/payrolls/${p.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemFeeUpdates,
          bonusAmount: Math.max(0, Number(bonusEdits[p.id] ?? p.bonusAmount) || 0),
          deductionAmount: Math.max(
            0,
            Number(deductionEdits[p.id] ?? p.deductionAmount) || 0
          ),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan nominal fee.");
        return;
      }
      setMessage(`Nominal Fee Mengajar untuk ${p.tutor.name} berhasil disimpan.`);
      await loadPayrolls();
    } finally {
      setBusyId("");
    }
  }

  async function handleMarkPaid(p: PayrollRow) {
    setBusyId(p.id);
    setMessage("");
    setError("");
    try {
      // Simpan perubahan fee terakhir terlebih dahulu sebelum tandai lunas
      const pFees = feeEdits[p.id] || {};
      await fetch(`/api/admin/payrolls/${p.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemFeeUpdates: p.groupedRows.map((row) => ({
            itemIds: row.itemIds,
            feePerSession: Math.max(
              0,
              Number(pFees[row.groupKey] ?? row.feePerSession) || 0
            ),
          })),
          bonusAmount: Math.max(0, Number(bonusEdits[p.id] ?? p.bonusAmount) || 0),
          deductionAmount: Math.max(
            0,
            Number(deductionEdits[p.id] ?? p.deductionAmount) || 0
          ),
        }),
      });

      const res = await fetch(`/api/admin/payrolls/${p.id}/mark-paid`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menandai lunas.");
        return;
      }
      setMessage(
        `Gaji ${p.tutor.name} ditandai Dibayar & otomatis tercatat ke Pengeluaran Arus Kas.`
      );
      await loadPayrolls();
    } finally {
      setBusyId("");
    }
  }

  async function handleDownloadSlipPng(p: PayrollRow) {
    const node = slipRefs.current[p.id];
    if (!node) return;
    const dataUrl = await toPng(node, {
      backgroundColor: "#ffffff",
      pixelRatio: 2,
    });
    const link = document.createElement("a");
    link.download = `slip-gaji-${p.tutor.name.toLowerCase().replace(/\s+/g, "-")}-${p.periodMonth}-${p.periodYear}.png`;
    link.href = dataUrl;
    link.click();
  }

  function handleCopySlipText(
    p: PayrollRow,
    rows: { label: string; liveFee: number; sessionsCount: number; liveTotal: number }[],
    grandTotal: number
  ) {
    const lines = [
      `*SLIP GAJI TENTOR - ${p.tutor.name}*`,
      `Periode: ${p.periodMonth.toString().padStart(2, "0")}/${p.periodYear}`,
      "",
      ...rows.map(
        (r) =>
          `• ${r.label}: ${formatRupiah(r.liveFee)} x ${r.sessionsCount} = *${formatRupiah(
            r.liveTotal
          )}*`
      ),
      "",
      `*TOTAL DITERIMA: ${formatRupiah(grandTotal)}*`,
    ];
    navigator.clipboard.writeText(lines.join("\n"));
    setMessage(`Rincian gaji ${p.tutor.name} disalin ke clipboard.`);
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-black font-serif text-[#1F366A]">
          Penggajian Tentor (Rekap Pertemuan &amp; Fee Mengajar)
        </h2>
        <p className="text-xs text-slate-500">
          Jumlah pertemuan terhitung otomatis dari presensi tentor. Kolom{" "}
          <strong>Fee Mengajar</strong> terisi dari tarif dasar dan dapat{" "}
          <strong>diubah manual per siswa/kelompok/durasi</strong>, lalu sistem
          otomatis mengalikan dan menjumlahkan totalnya.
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
        <button
          onClick={handleGenerate}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl btn-cemerlang-navy shadow-sm"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#FFBE2A]" />
          Tarik &amp; Hitung dari Presensi
        </button>
      </div>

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

      <div className="space-y-6">
        {payrolls.length === 0 && (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center text-xs text-slate-500">
            Belum ada data penggajian pada periode ini. Klik{" "}
            <strong>Tarik &amp; Hitung dari Presensi</strong> setelah ada presensi masuk.
          </div>
        )}

        {payrolls.map((p) => {
          const pFees = feeEdits[p.id] || {};
          const computedRows = p.groupedRows.map((row) => {
            const rawFee = pFees[row.groupKey];
            const fee =
              rawFee !== undefined
                ? Math.max(0, Number(rawFee) || 0)
                : row.feePerSession;
            return {
              ...row,
              liveFee: fee,
              liveTotal: fee * row.sessionsCount,
            };
          });

          const totalSessions = computedRows.reduce(
            (acc, r) => acc + r.sessionsCount,
            0
          );
          const subtotalBase = computedRows.reduce(
            (acc, r) => acc + r.liveTotal,
            0
          );
          const liveBonus = Math.max(
            0,
            Number(bonusEdits[p.id] ?? p.bonusAmount) || 0
          );
          const liveDeduction = Math.max(
            0,
            Number(deductionEdits[p.id] ?? p.deductionAmount) || 0
          );
          const grandTotal = subtotalBase + liveBonus - liveDeduction;

          const hasUnsavedChanges =
            computedRows.some((r) => r.liveFee !== r.feePerSession) ||
            liveBonus !== p.bonusAmount ||
            liveDeduction !== p.deductionAmount;

          return (
            <div
              key={p.id}
              ref={(el) => {
                slipRefs.current[p.id] = el;
              }}
              className="bg-white rounded-3xl border-2 border-[#1F366A]/20 shadow-sm overflow-hidden"
            >
              {/* Header Tentor ala sel kuning di Excel */}
              <div className="px-5 py-4 bg-[#FFF7E9] border-b border-amber-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="px-3.5 py-1.5 rounded-xl bg-[#FFBE2A] text-[#1F366A] font-black text-sm shadow-sm">
                    {p.tutor.name}
                  </span>
                  <span className="text-xs font-bold text-slate-600">
                    {totalSessions} Pertemuan &bull; Take Home Pay:{" "}
                    <strong className="text-[#1F366A] text-sm">
                      {formatRupiah(grandTotal)}
                    </strong>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopySlipText(p, computedRows, grandTotal)
                    }
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-[#1F366A] hover:bg-slate-50 text-xs font-bold"
                  >
                    <Copy className="w-3.5 h-3.5" /> Salin
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadSlipPng(p)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl btn-cemerlang-yellow text-xs shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5" /> Slip PNG
                  </button>
                  {p.status === "DRAFT" && (
                    <button
                      disabled={busyId === p.id}
                      onClick={() => handleSaveFees(p)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                        hasUnsavedChanges
                          ? "bg-blue-600 hover:bg-blue-700 text-white shadow"
                          : "border border-slate-300 bg-white text-[#1F366A] hover:bg-slate-50"
                      }`}
                    >
                      <Save className="w-3.5 h-3.5" />
                      {hasUnsavedChanges ? "Simpan Perubahan Fee *" : "Simpan Fee"}
                    </button>
                  )}

                  {p.status === "PAID" ? (
                    <span className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Sudah Dibayar
                    </span>
                  ) : (
                    <button
                      disabled={busyId === p.id}
                      onClick={() => handleMarkPaid(p)}
                      className="px-4 py-2 rounded-xl btn-cemerlang-navy text-xs shadow-sm"
                    >
                      Tandai Dibayar
                    </button>
                  )}
                </div>
              </div>

              {/* Tabel Persis Pola Excel: Nama | Fee Mengajar | Pertemuan | Total */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#1F366A] text-white font-bold uppercase text-[10px]">
                    <tr>
                      <th className="px-5 py-3">Nama (Siswa / Kelompok / Durasi)</th>
                      <th className="px-5 py-3 w-48">Fee Mengajar (Rp)</th>
                      <th className="px-5 py-3 text-center w-32">Pertemuan</th>
                      <th className="px-5 py-3 text-right w-40">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-100 bg-[#FFFDF7]">
                    {computedRows.map((row) => {
                      const rowExpandKey = `${p.id}:${row.groupKey}`;
                      const isExpanded = Boolean(expandedRows[rowExpandKey]);
                      return (
                        <tr key={row.groupKey} className="hover:bg-[#FFF7E9]/70">
                          <td className="px-5 py-2.5 align-top">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedRows((prev) => ({
                                  ...prev,
                                  [rowExpandKey]: !prev[rowExpandKey],
                                }))
                              }
                              className="inline-flex items-center gap-1.5 font-bold text-[#1F366A] text-left hover:underline"
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>{row.label}</span>
                            </button>

                            {isExpanded && (
                              <div className="mt-1.5 ml-5 text-[11px] text-slate-600 space-y-0.5">
                                {row.dates.map((d, idx) => (
                                  <div key={idx}>
                                    • {formatDateId(d.sessionDate)} — {d.subjectName}
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>

                          <td className="px-5 py-2 align-top">
                            {p.status === "DRAFT" ? (
                              <input
                                type="number"
                                min={0}
                                step={1000}
                                value={pFees[row.groupKey] ?? String(row.feePerSession)}
                                onChange={(e) =>
                                  updateGroupFee(p.id, row.groupKey, e.target.value)
                                }
                                className="w-36 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-bold text-[#1F366A] focus:outline-none focus:ring-2 focus:ring-[#1F366A]"
                              />
                            ) : (
                              <span className="font-bold text-slate-700">
                                {formatRupiah(row.liveFee)}
                              </span>
                            )}
                          </td>

                          <td className="px-5 py-2.5 text-center font-bold text-slate-800 align-top">
                            {row.sessionsCount}
                          </td>

                          <td className="px-5 py-2.5 text-right font-black text-[#1F366A] align-top">
                            {formatRupiah(row.liveTotal)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#FFBE2A]/35 border-t-2 border-[#1F366A]/20 font-black text-[#1F366A]">
                      <td className="px-5 py-3 text-center tracking-wider">TOTAL</td>
                      <td className="px-5 py-3 text-[11px] font-semibold text-slate-600">
                        Subtotal Fee Mengajar
                      </td>
                      <td className="px-5 py-3 text-center text-sm">
                        {totalSessions}
                      </td>
                      <td className="px-5 py-3 text-right text-sm">
                        {formatRupiah(subtotalBase)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Bonus / Potongan Opsional */}
              <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-2">
                    <span className="font-bold text-slate-600">Bonus (Rp):</span>
                    <input
                      type="number"
                      min={0}
                      disabled={p.status === "PAID"}
                      value={bonusEdits[p.id] ?? String(p.bonusAmount)}
                      onChange={(e) =>
                        setBonusEdits((prev) => ({
                          ...prev,
                          [p.id]: e.target.value,
                        }))
                      }
                      className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold disabled:bg-slate-100"
                    />
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <span className="font-bold text-slate-600">Potongan (Rp):</span>
                    <input
                      type="number"
                      min={0}
                      disabled={p.status === "PAID"}
                      value={deductionEdits[p.id] ?? String(p.deductionAmount)}
                      onChange={(e) =>
                        setDeductionEdits((prev) => ({
                          ...prev,
                          [p.id]: e.target.value,
                        }))
                      }
                      className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold disabled:bg-slate-100"
                    />
                  </label>
                </div>

                <div className="font-black text-sm text-[#1F366A]">
                  Total Akhir Dibayar: {formatRupiah(grandTotal)}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
