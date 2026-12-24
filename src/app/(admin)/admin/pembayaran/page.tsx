"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2, Upload, Wallet } from "lucide-react";

interface PaymentChannelRow {
  id: string;
  name: string;
  type: "CASH" | "TRANSFER";
  accountName: string | null;
  accountNumber: string | null;
  qrisImageUrl: string | null;
  instructions: string | null;
  isActive: boolean;
  sortOrder: number;
}

export default function PaymentMethodsAdminPage() {
  const [channels, setChannels] = useState<PaymentChannelRow[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [type, setType] = useState<"TRANSFER" | "CASH">("TRANSFER");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [qrisImageUrl, setQrisImageUrl] = useState("");
  const [instructions, setInstructions] = useState("");
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadChannels = useCallback(async () => {
    const res = await fetch("/api/admin/payment-channels");
    const json = await res.json();
    setChannels(json.channels || []);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/payment-channels")
      .then((r) => r.json())
      .then((json) => {
        if (active) setChannels(json.channels || []);
      });
    return () => {
      active = false;
    };
  }, []);

  function resetForm() {
    setEditingId(null);
    setName("");
    setType("TRANSFER");
    setAccountName("");
    setAccountNumber("");
    setQrisImageUrl("");
    setInstructions("");
  }

  function startEdit(ch: PaymentChannelRow) {
    setEditingId(ch.id);
    setName(ch.name);
    setType(ch.type);
    setAccountName(ch.accountName || "");
    setAccountNumber(ch.accountNumber || "");
    setQrisImageUrl(ch.qrisImageUrl || "");
    setInstructions(ch.instructions || "");
    setMessage("");
    setError("");
  }

  async function handleUploadQris(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload-qris", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal unggah gambar QRIS.");
        return;
      }
      setQrisImageUrl(json.url);
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setError("");

    const payload = {
      name,
      type,
      accountName: accountName || null,
      accountNumber: accountNumber || null,
      qrisImageUrl: qrisImageUrl || null,
      instructions: instructions || null,
      isActive: true,
    };

    const url = editingId
      ? `/api/admin/payment-channels/${editingId}`
      : "/api/admin/payment-channels";
    const method = editingId ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Gagal menyimpan metode pembayaran.");
      return;
    }

    setMessage(
      editingId
        ? "Metode pembayaran berhasil diperbarui."
        : "Metode pembayaran baru ditambahkan."
    );
    resetForm();
    await loadChannels();
  }

  async function toggleActive(ch: PaymentChannelRow) {
    await fetch(`/api/admin/payment-channels/${ch.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !ch.isActive }),
    });
    await loadChannels();
  }

  async function handleDelete(id: string) {
    if (!confirm("Hapus metode pembayaran ini?")) return;
    await fetch(`/api/admin/payment-channels/${id}`, { method: "DELETE" });
    await loadChannels();
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-black font-serif text-[#1F366A]">
          Pengaturan Metode Pembayaran (Rekening, QRIS &amp; Cash)
        </h2>
        <p className="text-xs text-slate-500">
          Metode pembayaran yang aktif akan langsung tampil pada Form Pendaftaran Siswa.
        </p>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Tambah / Edit */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm h-fit"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-black text-sm text-[#1F366A] font-serif">
              {editingId ? "Edit Metode Pembayaran" : "Tambah Metode Pembayaran"}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-slate-500 hover:underline font-semibold"
              >
                Batal
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#1F366A] mb-1">
              Nama Metode / Bank *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Transfer Bank BCA / QRIS"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#1F366A] mb-1">
              Tipe *
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(["TRANSFER", "CASH"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`py-2 rounded-xl border-2 text-xs font-bold transition ${
                    type === t
                      ? "bg-[#1F366A] text-[#FFBE2A] border-[#1F366A]"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  {t === "TRANSFER" ? "Transfer / QRIS" : "Cash / Tunai"}
                </button>
              ))}
            </div>
          </div>

          {type === "TRANSFER" && (
            <>
              <div>
                <label className="block text-xs font-bold text-[#1F366A] mb-1">
                  Atas Nama Rekening
                </label>
                <input
                  type="text"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Contoh: Bimbel Cemerlang"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1F366A] mb-1">
                  No. Rekening / E-Wallet
                </label>
                <input
                  type="text"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="Contoh: 1234567890"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1F366A] mb-1">
                  Gambar QRIS (Opsional)
                </label>
                <label className="flex items-center justify-center gap-2 border-2 border-dashed border-amber-300 rounded-xl p-3 cursor-pointer bg-[#FFF7E9] hover:border-[#FFBE2A]">
                  <Upload className="w-4 h-4 text-[#1F366A]" />
                  <span className="text-xs font-bold text-[#1F366A]">
                    {uploading
                      ? "Mengunggah..."
                      : qrisImageUrl
                        ? "Ganti Gambar QRIS"
                        : "Upload Gambar QRIS"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleUploadQris}
                  />
                </label>
                {qrisImageUrl && (
                  <div className="mt-2 flex items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrisImageUrl}
                      alt="Preview QRIS"
                      className="h-20 w-20 object-contain rounded-lg border border-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => setQrisImageUrl("")}
                      className="text-xs text-rose-600 hover:underline"
                    >
                      Hapus QRIS
                    </button>
                  </div>
                )}
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold text-[#1F366A] mb-1">
              Catatan / Instruksi Pembayaran
            </label>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Contoh: Transfer sesuai nominal lalu upload bukti..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl btn-cemerlang-yellow text-xs shadow"
          >
            <Plus className="w-4 h-4" />
            {editingId ? "Simpan Perubahan" : "Tambah Metode Pembayaran"}
          </button>
        </form>

        {/* Daftar Metode Pembayaran */}
        <div className="lg:col-span-2 space-y-3">
          {channels.length === 0 && (
            <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              Belum ada metode pembayaran terdaftar.
            </div>
          )}

          {channels.map((ch) => (
            <div
              key={ch.id}
              className={`bg-white rounded-3xl border p-5 shadow-sm flex flex-wrap items-start justify-between gap-4 ${
                ch.isActive ? "border-slate-200" : "border-slate-200 opacity-60"
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-[#FFF7E9] border border-amber-200 text-[#1F366A] flex items-center justify-center shrink-0">
                  <Wallet className="w-5 h-5" />
                </div>
                <div className="space-y-1 text-xs min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-black text-sm text-[#1F366A]">{ch.name}</h4>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EEF5FF] text-[#1F366A]">
                      {ch.type}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        ch.isActive
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {ch.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>

                  {(ch.accountNumber || ch.accountName) && (
                    <p className="font-semibold text-slate-800">
                      {ch.accountNumber ? (
                        <span className="font-mono text-[#1F366A]">{ch.accountNumber}</span>
                      ) : null}
                      {ch.accountName ? ` a.n. ${ch.accountName}` : ""}
                    </p>
                  )}

                  {ch.instructions && (
                    <p className="text-slate-500">{ch.instructions}</p>
                  )}

                  {ch.qrisImageUrl && (
                    <div className="pt-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={ch.qrisImageUrl}
                        alt={`QRIS ${ch.name}`}
                        className="h-24 rounded-xl border border-slate-200 object-contain"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-xs">
                <button
                  onClick={() => toggleActive(ch)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 font-bold text-slate-700 hover:bg-slate-50"
                >
                  {ch.isActive ? "Nonaktifkan" : "Aktifkan"}
                </button>
                <button
                  onClick={() => startEdit(ch)}
                  className="p-2 rounded-xl border border-slate-200 text-[#1F366A] hover:bg-slate-50"
                  title="Edit"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(ch.id)}
                  className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50"
                  title="Hapus"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
