import { handleApiError, jsonError, jsonOk } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { getAttendancePin } from "@/lib/settings";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const tutorToken = searchParams.get("t")?.trim();
    const sharedPin = searchParams.get("pin")?.trim();
    const expectedPin = await getAttendancePin();

    let lockedTutor: { id: string; name: string } | null = null;

    if (tutorToken) {
      const tutor = await prisma.tutor.findFirst({
        where: { accessToken: tutorToken, isActive: true },
        select: { id: true, name: true },
      });
      if (!tutor) {
        return jsonError("Link token tentor tidak valid atau nonaktif.", 403);
      }
      lockedTutor = tutor;
    } else if (sharedPin !== expectedPin) {
      return jsonError("Masukkan PIN tentor atau gunakan link presensi resmi.", 401);
    }

    // Hari ini dalam format 1 (Senin) .. 7 (Minggu)
    const now = new Date();
    const todayDayOfWeek = ((now.getDay() + 6) % 7) + 1;

    const [tutors, students, studyGroups, subjects, todaySchedulesRaw] =
      await Promise.all([
        lockedTutor
          ? Promise.resolve([lockedTutor])
          : prisma.tutor.findMany({
              where: { isActive: true },
              select: { id: true, name: true },
              orderBy: { name: "asc" },
            }),
        prisma.student.findMany({
          where: { status: "ACTIVE" },
          select: {
            id: true,
            fullName: true,
            educationLevel: true,
            gradeNumber: true,
            program: true,
          },
          orderBy: { fullName: "asc" },
        }),
        prisma.studyGroup.findMany({
          where: { isActive: true },
          select: {
            id: true,
            name: true,
            educationLevel: true,
            program: true,
            members: {
              where: { student: { status: "ACTIVE" } },
              select: {
                student: {
                  select: { id: true, fullName: true },
                },
              },
            },
          },
          orderBy: { name: "asc" },
        }),
        prisma.subject.findMany({
          where: { isActive: true },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        }),
        prisma.schedule.findMany({
          where: {
            isActive: true,
            mode: "REGULAR",
            dayOfWeek: todayDayOfWeek,
            ...(lockedTutor ? { tutorId: lockedTutor.id } : {}),
          },
          select: {
            id: true,
            tutorId: true,
            subjectId: true,
            studentId: true,
            studyGroupId: true,
            startMinute: true,
            endMinute: true,
            tutor: { select: { name: true } },
            subject: { select: { name: true } },
            student: {
              select: { fullName: true, program: true, educationLevel: true },
            },
            studyGroup: {
              select: { name: true, program: true, educationLevel: true },
            },
          },
          orderBy: { startMinute: "asc" },
        }),
      ]);

    const todaySchedules = todaySchedulesRaw.map((s) => ({
      id: s.id,
      tutorId: s.tutorId,
      tutorName: s.tutor.name,
      subjectId: s.subjectId,
      subjectName: s.subject.name,
      studentId: s.studentId,
      studyGroupId: s.studyGroupId,
      targetName: s.studyGroup?.name ?? s.student?.fullName ?? "-",
      program: s.studyGroup?.program ?? s.student?.program ?? "PRIVAT",
      educationLevel:
        s.studyGroup?.educationLevel ?? s.student?.educationLevel ?? "SD",
      startMinute: s.startMinute,
      endMinute: s.endMinute,
    }));

    return jsonOk({
      lockedTutor,
      tutors,
      students,
      studyGroups: studyGroups.map((g) => ({
        id: g.id,
        name: g.name,
        educationLevel: g.educationLevel,
        program: g.program,
        members: g.members.map((m) => m.student),
      })),
      subjects,
      todaySchedules,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
