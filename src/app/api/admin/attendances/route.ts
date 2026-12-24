import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    await requireAdminSession();
    const { searchParams } = new URL(req.url);
    const tutorId = searchParams.get("tutorId") || undefined;

    const attendances = await prisma.attendance.findMany({
      where: tutorId ? { tutorId } : undefined,
      include: {
        tutor: { select: { id: true, name: true } },
        subject: { select: { id: true, name: true } },
        studyGroup: { select: { id: true, name: true } },
        participants: {
          include: {
            student: { select: { id: true, fullName: true } },
          },
        },
      },
      orderBy: [{ sessionDate: "desc" }, { createdAt: "desc" }],
      take: 200,
    });

    return jsonOk({ attendances });
  } catch (error) {
    return handleApiError(error);
  }
}
