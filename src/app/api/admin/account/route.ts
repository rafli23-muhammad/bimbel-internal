import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { handleApiError, jsonError, jsonOk } from "@/lib/api";
import {
  SESSION_COOKIE_NAME,
  requireAdminSession,
  signAdminToken,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAttendancePin, setAttendancePin } from "@/lib/settings";
import {
  updateAdminAccountSchema,
  updateAttendancePinSchema,
} from "@/lib/validators";

export async function GET() {
  try {
    const session = await requireAdminSession();
    const [admin, attendancePin] = await Promise.all([
      prisma.adminUser.findUnique({
        where: { id: session.sub },
        select: { id: true, name: true, email: true, createdAt: true },
      }),
      getAttendancePin(),
    ]);
    if (!admin) {
      return jsonError("Akun admin tidak ditemukan.", 404);
    }
    return jsonOk({ admin, attendancePin });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireAdminSession();
    const data = updateAdminAccountSchema.parse(await req.json());

    const existing = await prisma.adminUser.findUnique({
      where: { id: session.sub },
    });
    if (!existing) {
      return jsonError("Akun admin tidak ditemukan.", 404);
    }

    let nextPasswordHash = existing.passwordHash;
    if (data.newPassword && data.newPassword.length > 0) {
      if (data.newPassword.length < 6) {
        return jsonError("Password baru minimal 6 karakter.", 400);
      }
      if (!data.currentPassword) {
        return jsonError(
          "Masukkan password saat ini untuk mengganti password.",
          400
        );
      }
      const valid = await bcrypt.compare(
        data.currentPassword,
        existing.passwordHash
      );
      if (!valid) {
        return jsonError("Password saat ini tidak sesuai.", 400);
      }
      nextPasswordHash = await bcrypt.hash(data.newPassword, 10);
    }

    const updated = await prisma.adminUser.update({
      where: { id: existing.id },
      data: {
        name: data.name,
        email: data.email.toLowerCase().trim(),
        passwordHash: nextPasswordHash,
      },
      select: { id: true, name: true, email: true },
    });

    const newToken = await signAdminToken({
      sub: updated.id,
      email: updated.email,
      name: updated.name,
    });

    const res = NextResponse.json({
      admin: updated,
      passwordChanged: Boolean(data.newPassword),
    });
    res.cookies.set(SESSION_COOKIE_NAME, newToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: Request) {
  try {
    await requireAdminSession();
    const { attendancePin } = updateAttendancePinSchema.parse(await req.json());
    const saved = await setAttendancePin(attendancePin);
    return jsonOk({ attendancePin: saved });
  } catch (error) {
    return handleApiError(error);
  }
}
