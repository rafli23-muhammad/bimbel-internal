import { handleApiError, jsonError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { minutesToTime, timeToMinutes } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { scheduleInputSchema } from "@/lib/validators";
import { checkScheduleConflictInDb } from "@/services/schedule.service";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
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
      excludeId: id,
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

    const schedule = await prisma.schedule.update({
      where: { id },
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
    });

    return jsonOk({ schedule });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    await prisma.schedule.delete({ where: { id } });
    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
