import { handleApiError, jsonError, jsonOk } from "@/lib/api";
import { sendOverdueInvoiceReminders } from "@/services/billing.service";

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("authorization");
    const expected = `Bearer ${process.env.CRON_SECRET || "bimbel-internal-cron-secret-2026"}`;
    if (authHeader !== expected) {
      return jsonError("Unauthorized cron call.", 401);
    }

    const result = await sendOverdueInvoiceReminders();
    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}
