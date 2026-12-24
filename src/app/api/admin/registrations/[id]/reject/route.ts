import { z } from "zod";
import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { rejectRegistration } from "@/services/registration.service";

const rejectSchema = z.object({
  reason: z.string().optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const { reason } = rejectSchema.parse(body);
    const registration = await rejectRegistration(id, reason);
    return jsonOk({ registration });
  } catch (error) {
    return handleApiError(error);
  }
}
