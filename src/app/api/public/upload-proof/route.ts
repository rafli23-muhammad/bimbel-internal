import { getClientIp, handleApiError, jsonError, jsonOk } from "@/lib/api";
import { checkRateLimit } from "@/lib/rate-limit";
import { savePaymentProof } from "@/lib/storage";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`upload:${ip}`, 15, 60 * 60 * 1000);
    if (!rate.allowed) {
      return jsonError("Terlalu banyak upload. Coba lagi nanti.", 429);
    }

    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return jsonError("File bukti pembayaran wajib dipilih.", 400);
    }

    const url = await savePaymentProof(file);
    return jsonOk({ url }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
