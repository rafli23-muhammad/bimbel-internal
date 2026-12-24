import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { markPayrollAsPaid } from "@/services/payroll.service";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const payroll = await markPayrollAsPaid(id);
    return jsonOk({ payroll });
  } catch (error) {
    return handleApiError(error);
  }
}
