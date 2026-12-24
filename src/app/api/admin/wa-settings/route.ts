import { z } from "zod";
import { handleApiError, jsonOk } from "@/lib/api";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getWaConfig, setWaConfig } from "@/lib/settings";
import { sendWaMessage } from "@/services/wa.service";

const updateWaSettingsSchema = z.object({
  provider: z.enum(["mock", "fonnte", "custom"]),
  apiUrl: z.string().trim().optional(),
  apiToken: z.string().trim().optional(),
});

const testWaSchema = z.object({
  testPhone: z.string().trim().min(8, "Nomor WA tujuan tidak valid"),
});

export async function GET() {
  try {
    await requireAdminSession();
    const [config, recentLogs] = await Promise.all([
      getWaConfig(),
      prisma.waNotificationLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

    return jsonOk({ config, recentLogs });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: Request) {
  try {
    await requireAdminSession();
    const data = updateWaSettingsSchema.parse(await req.json());
    const config = await setWaConfig({
      provider: data.provider,
      apiUrl: data.apiUrl,
      apiToken: data.apiToken,
    });
    return jsonOk({ config });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminSession();
    const { testPhone } = testWaSchema.parse(await req.json());
    const log = await sendWaMessage({
      phone: testPhone,
      message:
        "*Tes Koneksi WhatsApp Bimbel Cemerlang*\n\nJika pesan ini masuk, integrasi WA Gateway sudah aktif dan siap mengirim tagihan serta notifikasi pendaftaran otomatis.",
      type: "LEARNING_REPORT",
    });
    return jsonOk({ log });
  } catch (error) {
    return handleApiError(error);
  }
}
