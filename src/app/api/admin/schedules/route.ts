import { ScheduleMode } from "@prisma/client";
import { handleApiError, jsonError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { minutesToTime, timeToMinutes } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { scheduleInputSchema } from "@/lib/validators";
import { checkScheduleConflictInDb } from "@/services/schedule.service";

export async function GET(req: Request) {
  try {
    await requireAdminSession();
    const { searchParams } = new URL(req.url);
    const mode = (searchParams.get("mode") as ScheduleMode | null) || "REGULAR";
    const tutorId = searchParams.get("tutorId") || undefined;
    const studentId = searchParams.get("studentId") || undefined;

    const schedules = await prisma.schedule.findMany({
      where: {
        isActive: true,
        mode,
        ...(tutorId ? { tutorId } : {}),
        ...(studentId
          ? {
              OR: [
                { studentId },
                {
                  studyGroup: {
                    members: { some: { studentId } },
                  },
                },
              ],
            }
          : {}),
      },
      include: {
        tutor: { select: { id: true, name: true } },
        subject: { select: { id: true, name: true } },
        room: { select: { id: true, name: true } },
        student: { select: { id: true, fullName: true } },
        studyGroup: { select: { id: true, name: true } },
      },
      orderBy: [{ dayOfWeek: "asc" }, { startMinute: "asc" }],
    });

    return jsonOk({ schedules });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminSession();
    const body = await req.json();
    const data = scheduleInputSchema.parse(body);

    const startMinute = timeToMinutes(data.startTime);
    const endMinute = timeToMinutes(data.endTime);
    if (endMinute <= startMinute) {
      return jsonError("Jam selesai harus lebih besar dari jam mulai.", 400);
    }

    const specificDate = data.specificDate ? new Date(data.specificDate) : null;
    const dayOfWeek =
      specificDate && !Number.isNaN(specificDate.getTime())
        ? ((specificDate.getDay() + 6) % 7) + 1
        : data.dayOfWeek;

    const conflicts = await checkScheduleConflictInDb({
      mode: data.mode,
      dayOfWeek,
      specificDate,
      startMinute,
      endMinute,
      tutorId: data.tutorId,
      roomId: data.roomId ?? null,
    });

    if (conflicts.length > 0) {
      const first = conflicts[0];
      const reasonText = first.reasons.join(" & ");
      const timeRange = `${minutesToTime(first.schedule.startMinute)}-${minutesToTime(
        first.schedule.endMinute
      )}`;
      return jsonError(
        `Bentrok ${reasonText} dengan jadwal ${first.schedule.subjectName} (${first.schedule.targetName}) pukul ${timeRange}.`,
        409,
        { conflicts }
      );
    }

    const schedule = await prisma.schedule.create({
      data: {
        mode: data.mode,
        tutorId: data.tutorId,
        subjectId: data.subjectId,
        roomId: data.roomId || null,
        studentId: data.studentId || null,
        studyGroupId: data.studyGroupId || null,
        dayOfWeek,
        specificDate,
        startMinute,
        endMinute,
        notes: data.notes ?? null,
      },
      include: {
        tutor: { select: { id: true, name: true } },
        subject: { select: { id: true, name: true } },
        room: { select: { id: true, name: true } },
        student: { select: { id: true, fullName: true } },
        studyGroup: { select: { id: true, name: true } },
      },
    });

    return jsonOk({ schedule }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
