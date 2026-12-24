import { ScheduleMode } from "@prisma/client";
import { DAY_NAMES, minutesToTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export interface ScheduleConflictCandidate {
  id: string;
  mode: ScheduleMode;
  dayOfWeek: number;
  specificDate: Date | null;
  startMinute: number;
  endMinute: number;
  tutorId: string;
  roomId: string | null;
  tutorName: string;
  roomName: string | null;
  subjectName: string;
  targetName: string;
}

export interface ScheduleCheckInput {
  mode: ScheduleMode;
  dayOfWeek: number;
  specificDate?: Date | null;
  startMinute: number;
  endMinute: number;
  tutorId: string;
  roomId?: string | null;
  excludeId?: string;
}

export interface ScheduleConflictResult {
  schedule: ScheduleConflictCandidate;
  reasons: ("TENTOR" | "RUANGAN")[];
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Fungsi murni untuk mendeteksi bentrok jadwal berdasarkan mode, hari/tanggal,
 * overlap rentang waktu, serta tentor atau ruangan yang sama.
 */
export function findScheduleConflicts(
  existingSchedules: ScheduleConflictCandidate[],
  input: ScheduleCheckInput
): ScheduleConflictResult[] {
  const conflicts: ScheduleConflictResult[] = [];

  for (const item of existingSchedules) {
    if (input.excludeId && item.id === input.excludeId) continue;
    if (item.mode !== input.mode) continue;

    // Cek kecocokan hari / tanggal ujian
    if (input.mode === "EXAM" && input.specificDate && item.specificDate) {
      if (!isSameCalendarDay(input.specificDate, item.specificDate)) continue;
    } else if (item.dayOfWeek !== input.dayOfWeek) {
      continue;
    }

    // Overlap waktu: startA < endB && endA > startB
    const hasOverlap =
      item.startMinute < input.endMinute && item.endMinute > input.startMinute;
    if (!hasOverlap) continue;

    const reasons: ("TENTOR" | "RUANGAN")[] = [];
    if (item.tutorId === input.tutorId) {
      reasons.push("TENTOR");
    }
    if (input.roomId && item.roomId && item.roomId === input.roomId) {
      reasons.push("RUANGAN");
    }

    if (reasons.length > 0) {
      conflicts.push({ schedule: item, reasons });
    }
  }

  return conflicts;
}

export async function checkScheduleConflictInDb(input: ScheduleCheckInput) {
  const rows = await prisma.schedule.findMany({
    where: {
      isActive: true,
      mode: input.mode,
      ...(input.excludeId ? { id: { not: input.excludeId } } : {}),
    },
    include: {
      tutor: { select: { name: true } },
      room: { select: { name: true } },
      subject: { select: { name: true } },
      student: { select: { fullName: true } },
      studyGroup: { select: { name: true } },
    },
  });

  const candidates: ScheduleConflictCandidate[] = rows.map((row) => ({
    id: row.id,
    mode: row.mode,
    dayOfWeek: row.dayOfWeek,
    specificDate: row.specificDate,
    startMinute: row.startMinute,
    endMinute: row.endMinute,
    tutorId: row.tutorId,
    roomId: row.roomId,
    tutorName: row.tutor.name,
    roomName: row.room?.name ?? null,
    subjectName: row.subject.name,
    targetName: row.studyGroup?.name ?? row.student?.fullName ?? "-",
  }));

  return findScheduleConflicts(candidates, input);
}

export interface PrintableScheduleRow {
  dayOfWeek: number;
  specificDate: Date | string | null;
  startMinute: number;
  endMinute: number;
  subjectName: string;
  tutorName: string;
  targetName: string;
  roomName: string | null;
}

export function formatSchedulesToWaText(
  title: string,
  rows: PrintableScheduleRow[]
): string {
  if (rows.length === 0) {
    return `*${title}*\nBelum ada jadwal aktif.`;
  }

  const sorted = [...rows].sort((a, b) =>
    a.dayOfWeek !== b.dayOfWeek
      ? a.dayOfWeek - b.dayOfWeek
      : a.startMinute - b.startMinute
  );

  const lines: string[] = [`*${title}*`, ""];
  let currentDay = -1;

  for (const row of sorted) {
    if (row.dayOfWeek !== currentDay) {
      currentDay = row.dayOfWeek;
      lines.push(`*${DAY_NAMES[currentDay] ?? `Hari ${currentDay}`}*`);
    }
    const timeRange = `${minutesToTime(row.startMinute)} - ${minutesToTime(
      row.endMinute
    )}`;
    const roomText = row.roomName ? ` | Ruang: ${row.roomName}` : "";
    lines.push(
      `• ${timeRange} | ${row.subjectName} (${row.targetName}) - Tentor: ${row.tutorName}${roomText}`
    );
  }

  return lines.join("\n");
}
