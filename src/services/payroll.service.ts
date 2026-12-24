import { prisma } from "@/lib/prisma";
import { PROGRAM_LABELS } from "@/lib/format";

function getMonthRange(month: number, year: number) {
  const start = new Date(year, month - 1, 1, 0, 0, 0, 0);
  const end = new Date(year, month, 0, 23, 59, 59, 999);
  return { start, end };
}

export interface PayrollItemLike {
  id: string;
  amount: number;
  attendance: {
    id: string;
    sessionDate: Date | string;
    program: string;
    educationLevel: string;
    durationMinutes: number;
    status: string;
    studyGroupId: string | null;
    manualTargetName: string | null;
    subject: { name: string } | null;
    studyGroup: { name: string } | null;
    participants: { studentId: string; student: { fullName: string } }[];
  };
}

export interface GroupedPayrollRow {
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
  dates: { sessionDate: Date | string; subjectName: string }[];
}

function formatDurationBadge(minutes: number): string {
  if (minutes === 60) return "1 jam";
  if (minutes === 90) return "1,5 jam";
  if (minutes === 120) return "2 jam";
  return `${minutes} mnt`;
}

/**
 * Mengelompokkan item gaji tentor per (Target Siswa/Kelompok + Program + Durasi + Status)
 * seperti format rekap Excel: Nama | Fee Mengajar | Pertemuan | Total.
 */
export function groupPayrollItems(items: PayrollItemLike[]): GroupedPayrollRow[] {
  const map = new Map<string, GroupedPayrollRow>();

  for (const item of items) {
    const att = item.attendance;
    const sortedParticipantIds = att.participants
      .map((p) => p.studentId)
      .sort()
      .join(",");
    const targetKey = att.studyGroupId
      ? `group:${att.studyGroupId}`
      : sortedParticipantIds
        ? `students:${sortedParticipantIds}`
        : `manual:${(att.manualTargetName || "Tanpa Nama").toLowerCase()}`;

    const targetName =
      att.studyGroup?.name ??
      (att.participants.map((p) => p.student.fullName).join(", ") ||
        att.manualTargetName ||
        "Tanpa Nama");

    const groupKey = `${targetKey}|${att.program}|${att.durationMinutes}|${att.status}`;
    const programShort = PROGRAM_LABELS[att.program] ?? att.program;
    const durationText = formatDurationBadge(att.durationMinutes);
    const statusTag = att.status === "ALFA" ? " [ALFA]" : "";
    const label = `${targetName} (${programShort} · ${durationText})${statusTag}`;

    const existing = map.get(groupKey);
    if (existing) {
      existing.itemIds.push(item.id);
      existing.sessionsCount += 1;
      existing.subtotal += item.amount;
      existing.dates.push({
        sessionDate: att.sessionDate,
        subjectName: att.subject?.name ?? "-",
      });
    } else {
      map.set(groupKey, {
        groupKey,
        label,
        program: att.program,
        educationLevel: att.educationLevel,
        durationMinutes: att.durationMinutes,
        status: att.status,
        itemIds: [item.id],
        sessionsCount: 1,
        feePerSession: item.amount,
        subtotal: item.amount,
        dates: [
          {
            sessionDate: att.sessionDate,
            subjectName: att.subject?.name ?? "-",
          },
        ],
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
}

export async function generateMonthlyPayrolls(month: number, year: number) {
  const { start, end } = getMonthRange(month, year);

  const unbilledAttendances = await prisma.attendance.findMany({
    where: {
      payrollItem: null,
      sessionDate: { gte: start, lte: end },
    },
    select: {
      id: true,
      tutorId: true,
      tutorFeeSnapshot: true,
    },
  });

  const grouped = new Map<string, { id: string; amount: number }[]>();
  for (const att of unbilledAttendances) {
    const list = grouped.get(att.tutorId) ?? [];
    list.push({ id: att.id, amount: att.tutorFeeSnapshot });
    grouped.set(att.tutorId, list);
  }

  let createdCount = 0;
  let updatedCount = 0;

  for (const [tutorId, items] of grouped.entries()) {
    const addedSessions = items.length;
    const addedBase = items.reduce((acc, i) => acc + i.amount, 0);

    await prisma.$transaction(async (tx) => {
      const existing = await tx.tutorPayroll.findUnique({
        where: {
          tutorId_periodMonth_periodYear: {
            tutorId,
            periodMonth: month,
            periodYear: year,
          },
        },
      });

      if (existing) {
        if (existing.status === "PAID") {
          return;
        }
        await tx.tutorPayrollItem.createMany({
          data: items.map((item) => ({
            payrollId: existing.id,
            attendanceId: item.id,
            amount: item.amount,
          })),
        });
        const newBase = existing.baseAmount + addedBase;
        await tx.tutorPayroll.update({
          where: { id: existing.id },
          data: {
            totalSessions: existing.totalSessions + addedSessions,
            baseAmount: newBase,
            totalAmount: newBase + existing.bonusAmount - existing.deductionAmount,
          },
        });
        updatedCount += 1;
      } else {
        await tx.tutorPayroll.create({
          data: {
            tutorId,
            periodMonth: month,
            periodYear: year,
            totalSessions: addedSessions,
            baseAmount: addedBase,
            totalAmount: addedBase,
            items: {
              create: items.map((item) => ({
                attendanceId: item.id,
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

export async function updatePayrollDraft(
  payrollId: string,
  input: {
    bonusAmount?: number;
    deductionAmount?: number;
    itemFeeUpdates?: { itemIds: string[]; feePerSession: number }[];
  }
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.tutorPayroll.findUniqueOrThrow({
      where: { id: payrollId },
    });
    if (existing.status === "PAID") {
      throw new Error("Gaji yang sudah dibayar tidak bisa diubah.");
    }

    if (input.itemFeeUpdates && input.itemFeeUpdates.length > 0) {
      for (const groupUpdate of input.itemFeeUpdates) {
        if (groupUpdate.itemIds.length === 0) continue;
        await tx.tutorPayrollItem.updateMany({
          where: {
            payrollId,
            id: { in: groupUpdate.itemIds },
          },
          data: { amount: groupUpdate.feePerSession },
        });
      }
    }

    const allItems = await tx.tutorPayrollItem.findMany({
      where: { payrollId },
      select: { amount: true },
    });

    const baseAmount = allItems.reduce((sum, row) => sum + row.amount, 0);
    const bonusAmount = input.bonusAmount ?? existing.bonusAmount;
    const deductionAmount = input.deductionAmount ?? existing.deductionAmount;
    const totalAmount = baseAmount + bonusAmount - deductionAmount;

    return tx.tutorPayroll.update({
      where: { id: payrollId },
      data: {
        baseAmount,
        bonusAmount,
        deductionAmount,
        totalAmount,
      },
    });
  });
}

export async function markPayrollAsPaid(payrollId: string) {
  return prisma.$transaction(async (tx) => {
    const payroll = await tx.tutorPayroll.findUnique({
      where: { id: payrollId },
      include: { tutor: { select: { name: true } } },
    });

    if (!payroll) throw new Error("Data gaji tidak ditemukan.");
    if (payroll.status === "PAID") {
      throw new Error("Gaji tentor ini sudah ditandai lunas.");
    }

    const updated = await tx.tutorPayroll.update({
      where: { id: payrollId },
      data: {
        status: "PAID",
        paidAt: new Date(),
      },
    });

    const period = `${payroll.periodMonth.toString().padStart(2, "0")}/${
      payroll.periodYear
    }`;

    await tx.cashFlowTransaction.create({
      data: {
        type: "EXPENSE",
        category: "TUTOR_PAYROLL",
        amount: payroll.totalAmount,
        description: `Gaji tentor ${payroll.tutor.name} periode ${period}`,
        tutorPayrollId: payroll.id,
      },
    });

    return updated;
  });
}
