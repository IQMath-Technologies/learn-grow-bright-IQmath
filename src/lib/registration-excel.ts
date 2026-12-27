import ExcelJS from "exceljs";

import type { EventRegistration } from "@/lib/event-registration";
import type { InboxItem } from "@/lib/inbox";

function fileSafe(value: string) {
  const slug = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || "registrations";
}

export async function downloadRegistrationExcel(eventTitle: string, rows: InboxItem[]) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Registrations");
  sheet.addRow(["Name", "Email", "College or company", "Year or role", "Team", "Phone", "Note", "Status", "Registered at"]);
  for (const row of rows) {
    sheet.addRow([
      row.name,
      row.email,
      row.college ?? "",
      row.year ?? "",
      row.team ?? "",
      row.phone ?? "",
      row.note ?? row.body,
      row.status,
      row.at,
    ]);
  }
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileSafe(eventTitle)}-registrations.xlsx`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function downloadEventRegistrationExcel(eventTitle: string, rows: EventRegistration[]) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Registrations");
  sheet.addRow(["Registration ID", "Name", "Email", "College", "Status", "Team", "Phone", "Registered at"]);
  for (const row of rows) {
    sheet.addRow([
      row.id,
      row.name,
      row.email,
      row.answers["college"] ?? "",
      row.status,
      row.answers["teamName"] ?? "",
      row.answers["mobile"] ?? "",
      row.createdAt,
    ]);
  }
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileSafe(eventTitle)}-registrations.xlsx`;
  link.click();
  URL.revokeObjectURL(url);
}
