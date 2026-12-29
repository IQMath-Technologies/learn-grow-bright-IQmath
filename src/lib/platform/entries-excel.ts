import { outcomeLabels, type OrganiserEntryView } from "@/lib/platform/types";

/** One row per person, with the team repeated so the sheet can be sorted and filtered. */
export async function downloadEntries(title: string, entries: OrganiserEntryView[], formatTime: (iso: string) => string) {
  // Loaded on demand because the library is large and few visitors ever export.
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Registrations");
  sheet.addRow(["Team", "Confirmed", "Latest result", "Name", "Role", "Email", "Student or professional", "College or employer", "Course", "Graduation year", "Registered"]);
  for (const entry of entries) {
    for (const member of entry.members) {
      sheet.addRow([
        entry.teamName ?? "",
        entry.confirmed ? "Yes" : "No",
        entry.latestResult ? `${entry.latestResult.round}: ${outcomeLabels[entry.latestResult.outcome]}` : "",
        member.name,
        member.isLeader ? "Leader" : "Member",
        member.email,
        member.occupation,
        member.institution,
        member.course,
        member.graduationYear ?? "",
        formatTime(entry.registeredAt),
      ]);
    }
  }
  sheet.getRow(1).font = { bold: true };
  for (const column of sheet.columns) column.width = 24;
  const buffer = await workbook.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "competition"}-registrations.xlsx`;
  link.click();
  URL.revokeObjectURL(url);
}
