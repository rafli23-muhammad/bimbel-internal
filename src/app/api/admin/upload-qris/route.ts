import { handleApiError, jsonError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { saveUploadedImage } from "@/lib/storage";

export async function POST(req: Request) {
  try {
    await requireAdminSession();
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return jsonError("File gambar QRIS wajib dipilih.", 400);
    }

    const url = await saveUploadedImage(file, "qris");
    return jsonOk({ url }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
