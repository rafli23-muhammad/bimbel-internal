import { PaymentMethod } from "@prisma/client";
import { formatDateId, formatRupiah } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { sendWaMessage, sleep } from "@/services/wa.service";

function getMonthRange(month: number, year: number) {
  const start = new Date(year, month - 1, 1, 0, 0, 0, 0);
  const end = new Date(year, month, 0, 23, 59, 59, 999);
  return { start, end };
}

export async function generateMonthlyInvoices(
  month: number,
  year: number,
  dueDate: Date
) {
  const { start, end } = getMonthRange(month, year);

  const unbilledParticipants = await prisma.attendanceParticipant.findMany({
    where: {
      invoiceItem: null,
      status: "HADIR",
      student: { status: "ACTIVE" },
      attendance: {
        sessionDate: { gte: start, lte: end },
      },
    },
    include: {
      student: { select: { id: true, fullName: true } },
    },
  });

  const grouped = new Map<
    string,
    { studentName: string; items: { id: string; amount: number }[] }
  >();

  for (const row of unbilledParticipants) {
    const entry = grouped.get(row.studentId) ?? {
      studentName: row.student.fullName,
      items: [],
    };
    entry.items.push({ id: row.id, amount: row.studentFeeSnapshot });
    grouped.set(row.studentId, entry);
  }

  let createdCount = 0;
  let updatedCount = 0;

  for (const [studentId, group] of grouped.entries()) {
    const addedSessions = group.items.length;
    const addedAmount = group.items.reduce((acc, i) => acc + i.amount, 0);

    await prisma.$transaction(async (tx) => {
      const existing = await tx.studentInvoice.findUnique({
        where: {
          studentId_periodMonth_periodYear: {
            studentId,
            periodMonth: month,
            periodYear: year,
          },
        },
      });

      if (existing) {
        await tx.studentInvoiceItem.createMany({
          data: group.items.map((item) => ({
            invoiceId: existing.id,
            attendanceParticipantId: item.id,
            amount: item.amount,
          })),
        });
        const newTotal = existing.totalAmount + addedAmount;
        await tx.studentInvoice.update({
          where: { id: existing.id },
          data: {
            totalSessions: existing.totalSessions + addedSessions,
            totalAmount: newTotal,
            status:
              existing.paidAmount >= newTotal
                ? "PAID"
                : existing.paidAmount > 0
                  ? "PARTIAL"
                  : "UNPAID",
          },
        });
        updatedCount += 1;
      } else {
        const suffix = `${Date.now().toString().slice(-4)}${Math.floor(
          100 + Math.random() * 900
        )}`;
        const invoiceNumber = `INV-${year}${month
          .toString()
          .padStart(2, "0")}-${suffix}`;

        await tx.studentInvoice.create({
          data: {
            invoiceNumber,
            studentId,
            periodMonth: month,
            periodYear: year,
            totalSessions: addedSessions,
            totalAmount: addedAmount,
            dueDate,
            items: {
              create: group.items.map((item) => ({
                attendanceParticipantId: item.id,
                amount: item.amount,
              })),
            },
          },
        });
        createdCount += 1;
      }
    });
  }

  return { createdCount, updatedCount };
}

export async function recordInvoicePayment(
  invoiceId: string,
  input: { amount: number; method: PaymentMethod; proofUrl?: string | null }
) {
  return prisma.$transaction(async (tx) => {
    const invoice = await tx.studentInvoice.findUnique({
      where: { id: invoiceId },
      include: { student: { select: { fullName: true } } },
    });
    if (!invoice) throw new Error("Tagihan tidak ditemukan.");
    if (input.amount <= 0) throw new Error("Nominal bayar harus lebih dari 0.");

    const payment = await tx.studentPayment.create({
      data: {
        invoiceId,
        amount: input.amount,
        method: input.method,
        proofUrl: input.proofUrl ?? null,
      },
    });

    const newPaid = invoice.paidAmount + input.amount;
    const newStatus =
      newPaid >= invoice.totalAmount
        ? "PAID"
        : newPaid > 0
          ? "PARTIAL"
          : "UNPAID";

    const updatedInvoice = await tx.studentInvoice.update({
      where: { id: invoiceId },
      data: {
        paidAmount: newPaid,
        status: newStatus,
      },
    });

    await tx.cashFlowTransaction.create({
      data: {
        type: "INCOME",
        category: "TUITION",
        amount: input.amount,
        description: `Pembayaran les ${invoice.student.fullName} (${invoice.invoiceNumber})`,
        studentPaymentId: payment.id,
      },
    });

    return { invoice: updatedInvoice, payment };
  });
}

export async function sendInvoiceAndRecapToWa(invoiceId: string) {
  const invoice = await prisma.studentInvoice.findUnique({
    where: { id: invoiceId },
    include: {
      student: true,
      items: {
        include: {
          attendanceParticipant: {
            include: {
              attendance: {
                include: {
                  subject: { select: { name: true } },
                  tutor: { select: { name: true } },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!invoice) throw new Error("Tagihan tidak ditemukan.");

  const remaining = Math.max(0, invoice.totalAmount - invoice.paidAmount);
  const recapLines = invoice.items
    .map((item, idx) => {
      const att = item.attendanceParticipant.attendance;
      const subject = att.subject?.name ?? att.program;
      const notes = att.materialNotes ? ` - "${att.materialNotes}"` : "";
      return `${idx + 1}. ${formatDateId(att.sessionDate)} | ${subject} (${
        att.durationMinutes
      } mnt)${notes}`;
    })
    .slice(0, 15);

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const periodLabel = `${invoice.periodMonth
    .toString()
    .padStart(2, "0")}/${invoice.periodYear}`;

  const message =
    `*TAGIHAN & REKAP BELAJAR BIMBEL*\n\n` +
    `Nama Siswa: *${invoice.student.fullName}*\n` +
    `No. Tagihan: ${invoice.invoiceNumber} (Periode ${periodLabel})\n` +
    `Jumlah Pertemuan: ${invoice.totalSessions} sesi\n` +
    `Total Tagihan: *${formatRupiah(invoice.totalAmount)}*\n` +
    `Sisa Tagihan: *${formatRupiah(remaining)}*\n` +
    `Jatuh Tempo: ${formatDateId(invoice.dueDate)}\n\n` +
    `*Ringkasan Rekap Belajar:*\n` +
    (recapLines.length > 0 ? recapLines.join("\n") : "- Belum ada catatan sesi -") +
    `\n\n(Lampiran PDF rekap tersedia di sistem admin: ${appUrl}/admin/rekap?studentId=${invoice.studentId})`;

  const phones = Array.from(
    new Set([invoice.student.parentWa, invoice.student.studentWa].filter(Boolean))
  );

  const logs = [];
  for (const phone of phones) {
    const log = await sendWaMessage({
      phone,
      message,
      type: "INVOICE",
      studentId: invoice.studentId,
      invoiceId: invoice.id,
    });
    logs.push(log);
  }

  return logs;
}

export async function sendOverdueInvoiceReminders() {
  const now = new Date();
  const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);

  const overdueInvoices = await prisma.studentInvoice.findMany({
    where: {
      status: { in: ["UNPAID", "PARTIAL"] },
      dueDate: { lt: now },
      reminderCount: { lt: 3 },
      OR: [
        { lastRemindedAt: null },
        { lastRemindedAt: { lt: threeDaysAgo } },
      ],
    },
    include: {
      student: true,
    },
  });

  let sentCount = 0;
  for (const inv of overdueInvoices) {
    const remaining = Math.max(0, inv.totalAmount - inv.paidAmount);
    const message =
      `*Pengingat Pembayaran Bimbel*\n\n` +
      `Yth. Bapak/Ibu Orang Tua dari *${inv.student.fullName}*,\n` +
      `Tagihan nomor *${inv.invoiceNumber}* sebesar *${formatRupiah(
        remaining
      )}* telah melewati jatuh tempo (${formatDateId(inv.dueDate)}).\n\n` +
      `Mohon konfirmasi jika sudah melakukan pembayaran. Terima kasih.`;

    const phones = Array.from(
      new Set([inv.student.parentWa, inv.student.studentWa].filter(Boolean))
    );

    for (const phone of phones) {
      await sendWaMessage({
        phone,
        message,
        type: "REMINDER",
        studentId: inv.studentId,
        invoiceId: inv.id,
      });
    }

    await prisma.studentInvoice.update({
      where: { id: inv.id },
      data: {
        lastRemindedAt: new Date(),
        reminderCount: { increment: 1 },
      },
    });

    sentCount += 1;
    if (overdueInvoices.length > 1) {
      await sleep(1500);
    }
  }

  return { checked: overdueInvoices.length, reminded: sentCount };
}
