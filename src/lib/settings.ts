import { prisma } from "@/lib/prisma";

const ATTENDANCE_PIN_KEY = "ATTENDANCE_PIN";
const WA_PROVIDER_KEY = "WA_PROVIDER";
const WA_API_URL_KEY = "WA_API_URL";
const WA_API_TOKEN_KEY = "WA_API_TOKEN";

export const DEFAULT_FONNTE_URL = "https://api.fonnte.com/send";

export type WaProvider = "mock" | "fonnte" | "custom";

export interface WaGatewayConfig {
  provider: WaProvider;
  apiUrl: string;
  apiToken: string;
}

export async function getAttendancePin(): Promise<string> {
  const row = await prisma.appSetting.findUnique({
    where: { key: ATTENDANCE_PIN_KEY },
    select: { value: true },
  });
  return row?.value?.trim() || process.env.ATTENDANCE_SHARED_PIN?.trim() || "1234";
}

export async function setAttendancePin(pin: string): Promise<string> {
  const normalized = pin.trim();
  const saved = await prisma.appSetting.upsert({
    where: { key: ATTENDANCE_PIN_KEY },
    update: { value: normalized },
    create: { key: ATTENDANCE_PIN_KEY, value: normalized },
  });
  return saved.value;
}

export async function getWaConfig(): Promise<WaGatewayConfig> {
  const rows = await prisma.appSetting.findMany({
    where: {
      key: { in: [WA_PROVIDER_KEY, WA_API_URL_KEY, WA_API_TOKEN_KEY] },
    },
  });
  const byKey = new Map(rows.map((r) => [r.key, r.value]));

  const rawProvider = (
    byKey.get(WA_PROVIDER_KEY) ??
    process.env.WA_PROVIDER ??
    "mock"
  )
    .trim()
    .toLowerCase();

  const provider: WaProvider =
    rawProvider === "fonnte" || rawProvider === "custom" ? rawProvider : "mock";

  const rawUrl = (byKey.get(WA_API_URL_KEY) ?? process.env.WA_API_URL ?? "").trim();
  const apiUrl =
    rawUrl || (provider === "fonnte" ? DEFAULT_FONNTE_URL : "");

  const apiToken = (
    byKey.get(WA_API_TOKEN_KEY) ??
    process.env.WA_API_TOKEN ??
    ""
  ).trim();

  return { provider, apiUrl, apiToken };
}

export async function setWaConfig(
  input: Partial<WaGatewayConfig>
): Promise<WaGatewayConfig> {
  const current = await getWaConfig();
  const provider: WaProvider = input.provider ?? current.provider;
  const apiToken =
    input.apiToken !== undefined ? input.apiToken.trim() : current.apiToken;
  const rawUrl =
    input.apiUrl !== undefined ? input.apiUrl.trim() : current.apiUrl;
  const apiUrl =
    provider === "fonnte" && !rawUrl ? DEFAULT_FONNTE_URL : rawUrl;

  await prisma.$transaction([
    prisma.appSetting.upsert({
      where: { key: WA_PROVIDER_KEY },
      update: { value: provider },
      create: { key: WA_PROVIDER_KEY, value: provider },
    }),
    prisma.appSetting.upsert({
      where: { key: WA_API_URL_KEY },
      update: { value: apiUrl },
      create: { key: WA_API_URL_KEY, value: apiUrl },
    }),
    prisma.appSetting.upsert({
      where: { key: WA_API_TOKEN_KEY },
      update: { value: apiToken },
      create: { key: WA_API_TOKEN_KEY, value: apiToken },
    }),
  ]);

  return { provider, apiUrl, apiToken };
}
