import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { sendInvoiceAndRecapToWa } from "@/services/billing.service";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const logs = await sendInvoiceAndRecapToWa(id);
    return jsonOk({ logs });
  } catch (error) {
    return handleApiError(error);
  }
}
