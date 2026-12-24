import { WaMessageType } from "@prisma/client";
import { normalizeWaPhone } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getWaConfig } from "@/lib/settings";

export interface SendWaParams {
  phone: string;
  message: string;
  type: WaMessageType;
  studentId?: string | null;
  invoiceId?: string | null;
  attachmentUrl?: string | null;
}

/**
 * Mengirim pesan WhatsApp melalui WA Gateway (Fonnte / Custom HTTP)
 * berdasarkan konfigurasi di database/env, atau mode simulasi ("mock"),
 * serta mencatat status pengiriman ke tabel WaNotificationLog.
 */
export async function sendWaMessage(params: SendWaParams) {
  const targetPhone = normalizeWaPhone(params.phone);
  const log = await prisma.waNotificationLog.create({
    data: {
      recipientPhone: targetPhone,
      type: params.type,
      studentId: params.studentId ?? null,
      invoiceId: params.invoiceId ?? null,
      status: "PENDING",
      payloadPreview: params.message.slice(0, 300),
    },
  });

  const { provider, apiUrl, apiToken } = await getWaConfig();

  if (!apiUrl || provider === "mock") {
    console.info(`[WA MOCK -> ${targetPhone}] (${params.type})\n${params.message}`);
    return prisma.waNotificationLog.update({
      where: { id: log.id },
      data: {
        status: "SENT",
        sentAt: new Date(),
      },
    });
  }

  try {
    const body =
      provider === "fonnte"
        ? new URLSearchParams({
            target: targetPhone,
            message: params.message,
            ...(params.attachmentUrl ? { url: params.attachmentUrl } : {}),
          })
        : JSON.stringify({
            phone: targetPhone,
            message: params.message,
            documentUrl: params.attachmentUrl ?? undefined,
          });

    const headers: Record<string, string> =
      provider === "fonnte"
        ? {
            Authorization: apiToken,
            "Content-Type": "application/x-www-form-urlencoded",
          }
        : {
            Authorization: apiToken ? `Bearer ${apiToken}` : "",
            "Content-Type": "application/json",
          };

    const res = await fetch(apiUrl, {
      method: "POST",
      headers,
      body,
    });

    const responseText = await res.text();
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${responseText.slice(0, 200)}`);
    }

    // Fonnte kadang mengembalikan HTTP 200 dengan { status: false, reason: "..." }
    if (provider === "fonnte") {
      try {
        const parsed = JSON.parse(responseText) as {
          status?: boolean;
          reason?: string;
        };
        if (parsed.status === false) {
          throw new Error(parsed.reason || "Fonnte menolak pengiriman pesan.");
        }
      } catch (parseErr) {
        if (parseErr instanceof Error && !(parseErr instanceof SyntaxError)) {
          throw parseErr;
        }
      }
    }

    return prisma.waNotificationLog.update({
      where: { id: log.id },
      data: {
        status: "SENT",
        sentAt: new Date(),
      },
    });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : "Unknown WA error";
    return prisma.waNotificationLog.update({
      where: { id: log.id },
      data: {
        status: "FAILED",
        errorMessage: errMsg,
      },
    });
  }
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
