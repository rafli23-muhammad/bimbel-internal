import { EducationLevel, PrismaClient, ProgramType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const existingAdmins = await prisma.adminUser.count();
  if (existingAdmins > 0) {
    console.log("Database sudah memiliki admin & data awal (skip seed).");
    return;
  }

  const passwordHash = await bcrypt.hash("admin123", 10);
  await prisma.adminUser.upsert({
    where: { email: "admin@bimbel.local" },
    update: {},
    create: {
      name: "Admin Utama",
      email: "admin@bimbel.local",
      passwordHash,
    },
  });

  const subjects = ["Matematika", "Bahasa Inggris", "IPA", "Fisika", "Kimia", "Calistung"];
  for (const name of subjects) {
    await prisma.subject.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  const rooms = [
    { name: "Ruang A", capacity: 6 },
    { name: "Ruang B", capacity: 10 },
    { name: "Ruang C", capacity: 4 },
  ];
  for (const room of rooms) {
    await prisma.room.upsert({
      where: { name: room.name },
      update: {},
      create: room,
    });
  }

  const distanceTiers = [
    { label: "0 - 3 km", minKm: 0, maxKm: 3, tutorBonusFee: 10000, studentExtra: 10000 },
    { label: "3 - 7 km", minKm: 3, maxKm: 7, tutorBonusFee: 20000, studentExtra: 20000 },
    { label: "> 7 km", minKm: 7, maxKm: null, tutorBonusFee: 35000, studentExtra: 35000 },
  ];
  for (const tier of distanceTiers) {
    await prisma.distanceTier.upsert({
      where: { label: tier.label },
      update: {},
      create: tier,
    });
  }

  const tutors = [
    { name: "Kak Budi Santoso", phoneWa: "081234567801", accessToken: "tentor-budi-01" },
    { name: "Kak Sari Dewi", phoneWa: "081234567802", accessToken: "tentor-sari-02" },
    { name: "Kak Dimas Pratama", phoneWa: "081234567803", accessToken: "tentor-dimas-03" },
  ];
  for (const t of tutors) {
    await prisma.tutor.upsert({
      where: { accessToken: t.accessToken },
      update: {},
      create: t,
    });
  }

  const baseTutorFeeByLevel: Record<EducationLevel, number> = {
    TK: 35000,
    SD: 40000,
    SMP: 50000,
    SMA: 60000,
    UTBK: 75000,
    ALUMNI: 75000,
  };

  const baseStudentFeeByLevel: Record<EducationLevel, number> = {
    TK: 55000,
    SD: 65000,
    SMP: 80000,
    SMA: 95000,
    UTBK: 120000,
    ALUMNI: 120000,
  };

  const levels: EducationLevel[] = ["TK", "SD", "SMP", "SMA", "UTBK"];
  const programs: ProgramType[] = ["PRIVAT", "HOME_PRIVAT", "KELOMPOK", "CLASSICAL"];

  for (const level of levels) {
    for (const program of programs) {
      const tutorMultiplier =
        program === "KELOMPOK" || program === "CLASSICAL"
          ? 1.35
          : program === "HOME_PRIVAT"
            ? 1.15
            : 1;
      const studentMultiplier =
        program === "KELOMPOK" || program === "CLASSICAL"
          ? 0.55
          : program === "HOME_PRIVAT"
            ? 1.25
            : 1;

      const tutorHadir = Math.round((baseTutorFeeByLevel[level] * tutorMultiplier) / 1000) * 1000;
      const studentFee = Math.round((baseStudentFeeByLevel[level] * studentMultiplier) / 1000) * 1000;

      // HADIR rule (flat per sesi)
      const existingHadir = await prisma.tutorRateRule.findFirst({
        where: {
          educationLevel: level,
          program,
          attendanceStatus: "HADIR",
          durationMinutes: null,
        },
      });
      if (!existingHadir) {
        await prisma.tutorRateRule.create({
          data: {
            educationLevel: level,
            program,
            attendanceStatus: "HADIR",
            durationMinutes: null,
            amount: tutorHadir,
          },
        });
      }

      // ALFA rule
      const existingAlfa = await prisma.tutorRateRule.findFirst({
        where: {
          educationLevel: level,
          program,
          attendanceStatus: "ALFA",
          durationMinutes: null,
        },
      });
      if (!existingAlfa) {
        await prisma.tutorRateRule.create({
          data: {
            educationLevel: level,
            program,
            attendanceStatus: "ALFA",
            durationMinutes: null,
            amount: 0,
          },
        });
      }

      // Student rate rule
      const existingStudentRule = await prisma.studentRateRule.findFirst({
        where: {
          educationLevel: level,
          program,
          durationMinutes: null,
        },
      });
      if (!existingStudentRule) {
        await prisma.studentRateRule.create({
          data: {
            educationLevel: level,
            program,
            durationMinutes: null,
            amount: studentFee,
          },
        });
      }
    }
  }

  const groupSd = await prisma.studyGroup.upsert({
    where: { name: "6A SD Reguler" },
    update: {},
    create: { name: "6A SD Reguler", program: "KELOMPOK", educationLevel: "SD" },
  });
  const groupSmp = await prisma.studyGroup.upsert({
    where: { name: "9A SMP Matematika" },
    update: {},
    create: { name: "9A SMP Matematika", program: "KELOMPOK", educationLevel: "SMP" },
  });
  await prisma.studyGroup.upsert({
    where: { name: "12 SMA UTBK Intensif" },
    update: {},
    create: { name: "12 SMA UTBK Intensif", program: "CLASSICAL", educationLevel: "UTBK" },
  });

  const existingStudentsCount = await prisma.student.count();
  if (existingStudentsCount === 0) {
    const tier1 = await prisma.distanceTier.findFirst({ where: { minKm: 0 } });

    const s1 = await prisma.student.create({
      data: {
        fullName: "Nadia Putri",
        address: "Jl. Melati No. 12",
        studentWa: "081211112222",
        parentWa: "081211112223",
        schoolName: "SDN 01 Pagi",
        educationLevel: "SD",
        gradeNumber: 6,
        program: "KELOMPOK",
        status: "ACTIVE",
      },
    });
    const s2 = await prisma.student.create({
      data: {
        fullName: "Rafi Ramadhan",
        address: "Jl. Kenanga No. 8",
        studentWa: "081233334444",
        parentWa: "081233334445",
        schoolName: "SMPN 2",
        educationLevel: "SMP",
        gradeNumber: 9,
        program: "KELOMPOK",
        status: "ACTIVE",
      },
    });
    await prisma.student.create({
      data: {
        fullName: "Alya Zahra",
        address: "Jl. Anggrek No. 25",
        studentWa: "081255556666",
        parentWa: "081255556667",
        schoolName: "SMAN 1",
        educationLevel: "SMA",
        gradeNumber: 12,
        program: "HOME_PRIVAT",
        distanceTierId: tier1?.id ?? null,
        status: "ACTIVE",
      },
    });

    await prisma.studyGroupMember.createMany({
      data: [
        { studyGroupId: groupSd.id, studentId: s1.id },
        { studyGroupId: groupSmp.id, studentId: s2.id },
      ],
    });

    await prisma.registration.create({
      data: {
        studentName: "Bagas Mahendra",
        address: "Jl. Mawar No. 4",
        studentWa: "081277778888",
        parentWa: "081277778889",
        schoolName: "SMPN 5",
        educationLevel: "SMP",
        gradeNumber: 8,
        program: "PRIVAT",
        paymentMethod: "CASH",
        registrationFee: 100000,
        status: "PENDING",
      },
    });
  }

  const existingChannelsCount = await prisma.paymentChannel.count();
  if (existingChannelsCount === 0) {
    await prisma.paymentChannel.createMany({
      data: [
        {
          name: "Transfer Bank BCA",
          type: "TRANSFER",
          accountName: "Bimbel Cemerlang",
          accountNumber: "1234567890",
          instructions: "Transfer sesuai nominal pendaftaran lalu unggah bukti transfer.",
          isActive: true,
          sortOrder: 1,
        },
        {
          name: "Transfer Bank BRI",
          type: "TRANSFER",
          accountName: "Bimbel Cemerlang",
          accountNumber: "0987654321",
          instructions: "Sertakan nama siswa pada berita transfer jika tersedia.",
          isActive: true,
          sortOrder: 2,
        },
        {
          name: "Cash / Tunai di Meja Admin",
          type: "CASH",
          instructions: "Pembayaran tunai langsung ke staf administrasi bimbel.",
          isActive: true,
          sortOrder: 3,
        },
      ],
    });
  }

  console.log("Seed selesai! Login admin: admin@bimbel.local / admin123");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
