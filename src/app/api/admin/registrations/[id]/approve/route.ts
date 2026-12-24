import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { approveRegistration } from "@/services/registration.service";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const result = await approveRegistration(id);
    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}
