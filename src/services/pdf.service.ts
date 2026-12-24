import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { PROGRAM_LABELS, formatDateId } from "@/lib/format";

export interface RecapPdfRow {
  sessionDate: Date | string;
  subjectName: string;
  tutorName: string;
  program: string;
  durationMinutes: number;
  status: string;
  materialNotes: string | null;
}

export function generateLearningRecapPdfBuffer(params: {
  title: string;
  subtitle: string;
  rows: RecapPdfRow[];
}): ArrayBuffer {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  doc.setFontSize(15);
  doc.text("REKAP BELAJAR SISWA", 14, 18);
  doc.setFontSize(11);
  doc.text(params.title, 14, 25);
  doc.setFontSize(9);
  doc.setTextColor(100);
  doc.text(params.subtitle, 14, 31);
  doc.setTextColor(0);

  const tableBody = params.rows.map((r, idx) => [
    String(idx + 1),
    formatDateId(r.sessionDate),
    r.subjectName,
    r.tutorName,
    PROGRAM_LABELS[r.program] ?? r.program,
    `${r.durationMinutes} mnt`,
    r.status,
    r.materialNotes || "-",
  ]);

  autoTable(doc, {
    startY: 36,
    head: [
      ["No", "Tanggal", "Mapel", "Tentor", "Program", "Durasi", "Status", "Materi"],
    ],
    body: tableBody,
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [30, 64, 175] },
    columnStyles: {
      0: { cellWidth: 8 },
      7: { cellWidth: 45 },
    },
  });

  return doc.output("arraybuffer");
}
