import { RegistrationStatus } from "@prisma/client";
import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    await requireAdminSession();
    const { searchParams } = new URL(req.url);
    const statusParam = searchParams.get("status") as RegistrationStatus | null;

    const registrations = await prisma.registration.findMany({
      where: statusParam ? { status: statusParam } : undefined,
      include: {
        studyGroup: { select: { id: true, name: true } },
        distanceTier: { select: { id: true, label: true } },
        paymentChannel: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return jsonOk({ registrations });
  } catch (error) {
    return handleApiError(error);
  }
}
