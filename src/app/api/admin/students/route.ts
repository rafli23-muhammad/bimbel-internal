import { StudentStatus } from "@prisma/client";
import { z } from "zod";
import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EducationLevelEnum, ProgramTypeEnum } from "@/lib/validators";

const createStudentSchema = z.object({
  fullName: z.string().trim().min(2),
  address: z.string().trim().min(3),
  studentWa: z.string().trim().min(9),
  parentWa: z.string().trim().min(9),
  schoolName: z.string().trim().min(2),
  educationLevel: EducationLevelEnum,
  gradeNumber: z.number().int().min(1).max(12).nullable().optional(),
  program: ProgramTypeEnum,
  distanceTierId: z.string().nullable().optional(),
});

export async function GET(req: Request) {
  try {
    await requireAdminSession();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") as StudentStatus | null;
    const q = searchParams.get("q")?.trim();

    const students = await prisma.student.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(q
          ? {
              OR: [
                { fullName: { contains: q, mode: "insensitive" } },
                { schoolName: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        distanceTier: { select: { id: true, label: true } },
        groupMemberships: {
          include: {
            studyGroup: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: [{ status: "asc" }, { fullName: "asc" }],
    });

    return jsonOk({ students });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminSession();
    const body = await req.json();
    const data = createStudentSchema.parse(body);

    const student = await prisma.student.create({
      data: {
        fullName: data.fullName,
        address: data.address,
        studentWa: data.studentWa,
        parentWa: data.parentWa,
        schoolName: data.schoolName,
        educationLevel: data.educationLevel,
        gradeNumber: data.gradeNumber ?? null,
        program: data.program,
        distanceTierId: data.distanceTierId ?? null,
        status: "ACTIVE",
      },
    });

    return jsonOk({ student }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
