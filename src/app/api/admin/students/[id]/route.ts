import { z } from "zod";
import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EducationLevelEnum, ProgramTypeEnum } from "@/lib/validators";

const updateStudentSchema = z.object({
  fullName: z.string().trim().min(2).optional(),
  address: z.string().trim().min(3).optional(),
  studentWa: z.string().trim().min(9).optional(),
  parentWa: z.string().trim().min(9).optional(),
  schoolName: z.string().trim().min(2).optional(),
  educationLevel: EducationLevelEnum.optional(),
  gradeNumber: z.number().int().min(1).max(12).nullable().optional(),
  program: ProgramTypeEnum.optional(),
  distanceTierId: z.string().nullable().optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const body = await req.json();
    const data = updateStudentSchema.parse(body);

    const student = await prisma.student.update({
      where: { id },
      data,
    });

    return jsonOk({ student });
  } catch (error) {
    return handleApiError(error);
  }
}
