import { getClientIp, handleApiError, jsonError, jsonOk } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { publicRegistrationSchema } from "@/lib/validators";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`register:${ip}`, 10, 60 * 60 * 1000);
    if (!rate.allowed) {
      return jsonError(
        "Terlalu banyak percobaan pendaftaran. Silakan tunggu beberapa saat.",
        429
      );
    }

    const body = await req.json();
    const data = publicRegistrationSchema.parse(body);

    if (data.paymentMethod === "TRANSFER" && !data.paymentProofUrl) {
      return jsonError(
        "Bukti transfer wajib diunggah untuk metode pembayaran Transfer.",
        400
      );
    }

    const registration = await prisma.registration.create({
      data: {
        studentName: data.studentName,
        address: data.address,
        studentWa: data.studentWa,
        parentWa: data.parentWa,
        schoolName: data.schoolName,
        educationLevel: data.educationLevel,
        gradeNumber: data.gradeNumber ?? null,
        program: data.program,
        studyGroupId: data.studyGroupId ?? null,
        distanceTierId: data.distanceTierId ?? null,
        paymentMethod: data.paymentMethod,
        paymentChannelId: data.paymentChannelId ?? null,
        registrationFee: data.registrationFee,
        paymentProofUrl: data.paymentProofUrl ?? null,
        status: "PENDING",
      },
      select: {
        id: true,
        studentName: true,
        status: true,
        createdAt: true,
      },
    });

    return jsonOk({ registration }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
