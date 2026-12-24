import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function jsonError(message: string, status = 400, details?: unknown) {
  return NextResponse.json({ error: message, details }, { status });
}

export function handleApiError(error: unknown) {
  if (error instanceof ZodError) {
    return jsonError(
      error.issues[0]?.message ?? "Data input tidak valid.",
      400,
      error.issues
    );
  }
  if (error instanceof Error) {
    if (error.message === "UNAUTHORIZED") {
      return jsonError("Silakan login sebagai admin terlebih dahulu.", 401);
    }
    return jsonError(error.message, 400);
  }
  return jsonError("Terjadi kesalahan pada server.", 500);
}

export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") || "local";
}
