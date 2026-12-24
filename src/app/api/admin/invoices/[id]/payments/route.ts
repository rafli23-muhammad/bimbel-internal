import { z } from "zod";
import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { PaymentMethodEnum } from "@/lib/validators";
import { recordInvoicePayment } from "@/services/billing.service";

const paymentSchema = z.object({
  amount: z.number().int().positive(),
  method: PaymentMethodEnum,
  proofUrl: z.string().nullable().optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const data = paymentSchema.parse(await req.json());
    const result = await recordInvoicePayment(id, data);
    return jsonOk(result, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
