import { prisma } from "@/lib/prisma";
import { PROGRAM_LABELS, formatRupiah } from "@/lib/format";
import { sendWaMessage } from "@/services/wa.service";

export async function approveRegistration(registrationId: string) {
  const result = await prisma.$transaction(async (tx) => {
    const reg = await tx.registration.findUnique({
      where: { id: registrationId },
      include: { studyGroup: { select: { name: true } } },
    });

    if (!reg) {
      throw new Error("Data pendaftar tidak ditemukan.");
    }
    if (reg.status !== "PENDING") {
      throw new Error("Pendaftar ini sudah diverifikasi sebelumnya.");
    }

    const student = await tx.student.create({
      data: {
        fullName: reg.studentName,
        address: reg.address,
        studentWa: reg.studentWa,
        parentWa: reg.parentWa,
        schoolName: reg.schoolName,
        educationLevel: reg.educationLevel,
        gradeNumber: reg.gradeNumber,
        program: reg.program,
        distanceTierId: reg.distanceTierId,
        status: "ACTIVE",
      },
    });

    if (reg.studyGroupId) {
      await tx.studyGroupMember.create({
        data: {
          studyGroupId: reg.studyGroupId,
          studentId: student.id,
        },
      });
    }

    if (reg.registrationFee > 0) {
      await tx.cashFlowTransaction.create({
        data: {
          type: "INCOME",
          category: "REGISTRATION",
          amount: reg.registrationFee,
          description: `Biaya pendaftaran siswa: ${reg.studentName} (${reg.paymentMethod})`,
          registrationId: reg.id,
        },
      });
    }

    const updatedReg = await tx.registration.update({
      where: { id: reg.id },
      data: {
        status: "APPROVED",
        verifiedAt: new Date(),
        approvedStudentId: student.id,
      },
    });

    return { reg: updatedReg, student, groupName: reg.studyGroup?.name ?? null };
  });

  // Kirim notifikasi WA di luar transaksi DB agar gangguan WA tidak membatalkan verifikasi
  const programText = PROGRAM_LABELS[result.student.program] ?? result.student.program;
  const groupLine = result.groupName ? `\nKelompok: ${result.groupName}` : "";
  const feeLine =
    result.reg.registrationFee > 0
      ? `\nPembayaran pendaftaran: ${formatRupiah(result.reg.registrationFee)} (Diterima)`
      : "";

  const message =
    `*Pendaftaran Bimbel Diterima*\n\n` +
    `Halo, pendaftaran atas nama *${result.student.fullName}* telah diverifikasi dan aktif di sistem kami.\n` +
    `Program: ${programText}${groupLine}${feeLine}\n\n` +
    `Terima kasih telah bergabung bersama kami.`;

  const phones = Array.from(
    new Set([result.student.parentWa, result.student.studentWa].filter(Boolean))
  );

  for (const phone of phones) {
    await sendWaMessage({
      phone,
      message,
      type: "REGISTRATION_APPROVED",
      studentId: result.student.id,
    });
  }

  return result;
}

export async function rejectRegistration(
  registrationId: string,
  reason?: string
) {
  const reg = await prisma.registration.findUnique({
    where: { id: registrationId },
  });
  if (!reg) {
    throw new Error("Data pendaftar tidak ditemukan.");
  }
  if (reg.status !== "PENDING") {
    throw new Error("Pendaftar ini sudah diproses sebelumnya.");
  }

  return prisma.registration.update({
    where: { id: registrationId },
    data: {
      status: "REJECTED",
      rejectionReason: reason?.trim() || "Bukti pembayaran belum sesuai",
      verifiedAt: new Date(),
    },
  });
}
