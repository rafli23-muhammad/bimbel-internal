import { getClientIp, handleApiError, jsonError, jsonOk } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { getAttendancePin } from "@/lib/settings";
import { publicAttendanceSchema } from "@/lib/validators";
import { recordAttendanceSession } from "@/services/attendance.service";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`attendance:${ip}`, 30, 60 * 60 * 1000);
    if (!rate.allowed) {
      return jsonError("Terlalu banyak pengiriman presensi.", 429);
    }

    const body = await req.json();
    const data = publicAttendanceSchema.parse(body);

    const expectedPin = await getAttendancePin();
    let resolvedTutorId = data.tutorId;

    if (data.tutorToken) {
      const tutor = await prisma.tutor.findFirst({
        where: { accessToken: data.tutorToken, isActive: true },
        select: { id: true },
      });
      if (!tutor) {
        return jsonError("Token tentor tidak valid.", 403);
      }
      resolvedTutorId = tutor.id;
    } else {
      if (data.sharedPin !== expectedPin) {
        return jsonError("PIN presensi salah.", 401);
      }
      if (!resolvedTutorId) {
        return jsonError("Nama tentor wajib dipilih.", 400);
      }
    }

    const selectedStudentIds = Array.from(
      new Set([
        ...(data.studentIds ?? []),
        ...(data.studentId ? [data.studentId] : []),
      ])
    );

    if (
      selectedStudentIds.length === 0 &&
      !data.studyGroupId &&
      !data.manualTargetName
    ) {
      return jsonError(
        "Pilih minimal 1 Siswa/Kelompok atau isi Nama Siswa/Kelompok secara manual.",
        400
      );
    }

    const sessionDate = new Date(data.sessionDate);
    if (Number.isNaN(sessionDate.getTime())) {
      return jsonError("Tanggal presensi tidak valid.", 400);
    }

    // Cegah double-submit dalam 3 menit terakhir untuk sesi identik
    const threeMinutesAgo = new Date(Date.now() - 3 * 60 * 1000);
    const recentDuplicate = await prisma.attendance.findFirst({
      where: {
        tutorId: resolvedTutorId,
        sessionDate,
        program: data.program,
        durationMinutes: data.durationMinutes,
        studyGroupId: data.studyGroupId ?? null,
        manualTargetName: data.manualTargetName ?? null,
        createdAt: { gte: threeMinutesAgo },
        ...(selectedStudentIds.length > 0
          ? { participants: { some: { studentId: { in: selectedStudentIds } } } }
          : {}),
      },
      select: { id: true },
    });

    if (recentDuplicate) {
      return jsonError(
        "Presensi untuk sesi ini baru saja dikirim. Hindari kirim ganda.",
        409
      );
    }

    const attendance = await recordAttendanceSession({
      sessionDate,
      tutorId: resolvedTutorId,
      subjectId: data.subjectId ?? null,
      program: data.program,
      educationLevel: data.educationLevel,
      studentIds: selectedStudentIds,
      studyGroupId: data.studyGroupId ?? null,
      manualTargetName: data.manualTargetName ?? null,
      durationMinutes: data.durationMinutes,
      status: data.status,
      materialNotes: data.materialNotes ?? null,
      presentStudentIds: data.presentStudentIds,
    });

    return jsonOk({ attendance }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
