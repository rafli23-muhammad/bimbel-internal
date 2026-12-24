import { z } from "zod";
import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EducationLevelEnum, ProgramTypeEnum } from "@/lib/validators";

const createGroupSchema = z.object({
  name: z.string().trim().min(2),
  program: ProgramTypeEnum.default("KELOMPOK"),
  educationLevel: EducationLevelEnum,
});

export async function GET() {
  try {
    await requireAdminSession();
    const groups = await prisma.studyGroup.findMany({
      include: {
        members: {
          include: {
            student: {
              select: {
                id: true,
                fullName: true,
                educationLevel: true,
                gradeNumber: true,
                status: true,
              },
            },
          },
        },
      },
      orderBy: { name: "asc" },
    });
    return jsonOk({ groups });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminSession();
    const body = await req.json();
    const data = createGroupSchema.parse(body);

    const group = await prisma.studyGroup.create({
      data: {
        name: data.name,
        program: data.program,
        educationLevel: data.educationLevel,
      },
    });
    return jsonOk({ group }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
