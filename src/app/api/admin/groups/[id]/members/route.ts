import { z } from "zod";
import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const memberSchema = z.object({
  studentId: z.string().min(1),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id: studyGroupId } = await context.params;
    const { studentId } = memberSchema.parse(await req.json());

    const member = await prisma.studyGroupMember.upsert({
      where: {
        studyGroupId_studentId: { studyGroupId, studentId },
      },
      update: {},
      create: { studyGroupId, studentId },
    });

    return jsonOk({ member }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id: studyGroupId } = await context.params;
    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get("studentId");
    if (!studentId) {
      throw new Error("Parameter studentId wajib diisi.");
    }

    await prisma.studyGroupMember.delete({
      where: {
        studyGroupId_studentId: { studyGroupId, studentId },
      },
    });

    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
