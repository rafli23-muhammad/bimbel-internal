import { z } from "zod";
import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { updatePayrollDraft } from "@/services/payroll.service";

const updatePayrollSchema = z.object({
  bonusAmount: z.number().int().min(0).optional(),
  deductionAmount: z.number().int().min(0).optional(),
  itemFeeUpdates: z
    .array(
      z.object({
        itemIds: z.array(z.string().min(1)),
        feePerSession: z.number().int().min(0),
      })
    )
    .optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const data = updatePayrollSchema.parse(await req.json());
    const payroll = await updatePayrollDraft(id, data);
    return jsonOk({ payroll });
  } catch (error) {
    return handleApiError(error);
  }
}
