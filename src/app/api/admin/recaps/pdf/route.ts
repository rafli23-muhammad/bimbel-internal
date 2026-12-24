import { NextResponse } from "next/server";
import { handleApiError, jsonError } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateLearningRecapPdfBuffer } from "@/services/pdf.service";

export async function GET(req: Request) {
  try {
    await requireAdminSession();
    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get("studentId") || undefined;
    const studyGroupId = searchParams.get("studyGroupId") || undefined;
    const fromStr = searchParams.get("from");
    const toStr = searchParams.get("to");

    if (!studentId && !studyGroupId) {
      return jsonError("Pilih Siswa atau Kelompok untuk mengunduh PDF.", 400);
    }

    const dateFilter =
      fromStr || toStr
        ? {
            ...(fromStr ? { gte: new Date(`${fromStr}T00:00:00`) } : {}),
            ...(toStr ? { lte: new Date(`${toStr}T23:59:59`) } : {}),
          }
        : undefined;

    let title = "Rekap Belajar";
    let rows = [];

    if (studentId) {
      const student = await prisma.student.findUniqueOrThrow({
        where: { id: studentId },
      });
      title = `Siswa: ${student.fullName} (${student.educationLevel}${
        student.gradeNumber ? ` Kelas ${student.gradeNumber}` : ""
      })`;

      const records = await prisma.attendanceParticipant.findMany({
        where: {
          studentId,
          ...(dateFilter ? { attendance: { sessionDate: dateFilter } } : {}),
        },
        include: {
          attendance: {
            include: {
              tutor: { select: { name: true } },
              subject: { select: { name: true } },
            },
          },
        },
        orderBy: { attendance: { sessionDate: "asc" } },
      });

      rows = records.map((r) => ({
        sessionDate: r.attendance.sessionDate,
        subjectName: r.attendance.subject?.name ?? "-",
        tutorName: r.attendance.tutor.name,
        program: r.attendance.program,
        durationMinutes: r.attendance.durationMinutes,
        status: r.status,
        materialNotes: r.attendance.materialNotes,
      }));
    } else {
      const group = await prisma.studyGroup.findUniqueOrThrow({
        where: { id: studyGroupId },
      });
      title = `Kelompok: ${group.name} (${group.educationLevel})`;

      const attendances = await prisma.attendance.findMany({
        where: {
          studyGroupId,
          ...(dateFilter ? { sessionDate: dateFilter } : {}),
        },
        include: {
          tutor: { select: { name: true } },
          subject: { select: { name: true } },
        },
        orderBy: { sessionDate: "asc" },
      });

      rows = attendances.map((a) => ({
        sessionDate: a.sessionDate,
        subjectName: a.subject?.name ?? "-",
        tutorName: a.tutor.name,
        program: a.program,
        durationMinutes: a.durationMinutes,
        status: a.status,
        materialNotes: a.materialNotes,
      }));
    }

    const subtitle = `Periode: ${fromStr || "Awal"} s/d ${toStr || "Sekarang"} • Total ${
      rows.length
    } pertemuan`;
    const pdfArrayBuffer = generateLearningRecapPdfBuffer({ title, subtitle, rows });

    return new NextResponse(Buffer.from(pdfArrayBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="rekap-belajar.pdf"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
