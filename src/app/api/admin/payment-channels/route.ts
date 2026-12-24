import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { paymentChannelSchema } from "@/lib/validators";

export async function GET() {
  try {
    await requireAdminSession();
    const channels = await prisma.paymentChannel.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
    return jsonOk({ channels });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminSession();
    const data = paymentChannelSchema.parse(await req.json());
    const channel = await prisma.paymentChannel.create({
      data: {
        name: data.name,
        type: data.type,
        accountName: data.accountName || null,
        accountNumber: data.accountNumber || null,
        qrisImageUrl: data.qrisImageUrl || null,
        instructions: data.instructions || null,
        isActive: data.isActive,
        sortOrder: data.sortOrder,
      },
    });
    return jsonOk({ channel }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
