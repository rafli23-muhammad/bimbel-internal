import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    await requireAdminSession();
    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get("studentId") || undefined;
    const studyGroupId = searchParams.get("studyGroupId") || undefined;
    const fromStr = searchParams.get("from");
    const toStr = searchParams.get("to");

    const dateFilter =
      fromStr || toStr
        ? {
            ...(fromStr ? { gte: new Date(`${fromStr}T00:00:00`) } : {}),
            ...(toStr ? { lte: new Date(`${toStr}T23:59:59`) } : {}),
          }
        : undefined;

    if (studentId) {
      const records = await prisma.attendanceParticipant.findMany({
        where: {
          studentId,
          ...(dateFilter ? { attendance: { sessionDate: dateFilter } } : {}),
        },
        include: {
          student: {
            select: { id: true, fullName: true, educationLevel: true, gradeNumber: true },
          },
          attendance: {
            include: {
              tutor: { select: { name: true } },
              subject: { select: { name: true } },
              studyGroup: { select: { name: true } },
            },
          },
        },
        orderBy: { attendance: { sessionDate: "desc" } },
      });

      return jsonOk({
        mode: "student",
        rows: records.map((r) => ({
          id: r.id,
          sessionDate: r.attendance.sessionDate,
          subjectName: r.attendance.subject?.name ?? "-",
          tutorName: r.attendance.tutor.name,
          program: r.attendance.program,
          groupName: r.attendance.studyGroup?.name ?? null,
          durationMinutes: r.attendance.durationMinutes,
          status: r.status,
          materialNotes: r.attendance.materialNotes,
        })),
      });
    }

    const attendances = await prisma.attendance.findMany({
      where: {
        ...(studyGroupId ? { studyGroupId } : {}),
        ...(dateFilter ? { sessionDate: dateFilter } : {}),
      },
      include: {
        tutor: { select: { name: true } },
        subject: { select: { name: true } },
        studyGroup: { select: { name: true } },
        participants: {
          include: {
            student: { select: { fullName: true } },
          },
        },
      },
      orderBy: { sessionDate: "desc" },
      take: 200,
    });

    return jsonOk({
      mode: studyGroupId ? "group" : "all",
      rows: attendances.map((a) => ({
        id: a.id,
        sessionDate: a.sessionDate,
        subjectName: a.subject?.name ?? "-",
        tutorName: a.tutor.name,
        program: a.program,
        groupName:
          a.studyGroup?.name ??
          a.participants.map((p) => p.student.fullName).join(", ") ??
          a.manualTargetName ??
          "-",
        durationMinutes: a.durationMinutes,
        status: a.status,
        materialNotes: a.materialNotes,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
