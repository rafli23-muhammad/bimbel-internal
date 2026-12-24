import { handleApiError, jsonOk } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [studyGroups, distanceTiers, paymentChannels] = await Promise.all([
      prisma.studyGroup.findMany({
        where: { isActive: true },
        select: { id: true, name: true, educationLevel: true, program: true },
        orderBy: { name: "asc" },
      }),
      prisma.distanceTier.findMany({
        where: { isActive: true },
        select: { id: true, label: true, studentExtra: true },
        orderBy: { minKm: "asc" },
      }),
      prisma.paymentChannel.findMany({
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          type: true,
          accountName: true,
          accountNumber: true,
          qrisImageUrl: true,
          instructions: true,
        },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      }),
    ]);

    return jsonOk({ studyGroups, distanceTiers, paymentChannels });
  } catch (error) {
    return handleApiError(error);
  }
}
