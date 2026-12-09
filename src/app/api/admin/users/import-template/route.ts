import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { ACADEMIC_YEAR_OPTIONS, FACULTIES_AND_DEPARTMENTS } from "@/modules/admin";
import { listActiveCommitteesForImport } from "@/modules/admin-server";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";

export const dynamic = "force-dynamic";

export async function GET() {
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!hasPermission(authCtx, PERMISSIONS.SYSTEM_USERS_MANAGE)) {
    return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
  }

  const committees = await listActiveCommitteesForImport();

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "ROBO Ecosystem";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Users");
  sheet.columns = [
    { header: "firstName", key: "firstName", width: 18 },
    { header: "lastName", key: "lastName", width: 18 },
    { header: "username", key: "username", width: 20 },
    { header: "email", key: "email", width: 28 },
    { header: "phone", key: "phone", width: 18 },
    { header: "systemRole", key: "systemRole", width: 16 },
    { header: "academicId", key: "academicId", width: 18 },
    { header: "academicYear", key: "academicYear", width: 18 },
    { header: "faculty", key: "faculty", width: 24 },
    { header: "department", key: "department", width: 32 },
    { header: "committeeCode", key: "committeeCode", width: 18 },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF09264A" },
  };
  headerRow.alignment = { vertical: "middle", horizontal: "left" };
  headerRow.height = 24;

  sheet.addRow({
    firstName: "Ahmed",
    lastName: "Hassan",
    username: "ahmed_hassan",
    email: "ahmed.hassan@example.com",
    phone: "+201001234567",
    systemRole: "STUDENT",
    academicId: "202400101",
    academicYear: "FIRST_YEAR",
    faculty: "Faculty of Industry and Energy Technology",
    department: "Information Technology",
    committeeCode: committees[0]?.code ?? "IT",
  });

  sheet.addRow({
    firstName: "Sara",
    lastName: "Mahmoud",
    username: "sara_mahmoud",
    email: "sara.mahmoud@example.com",
    phone: "+201007654321",
    systemRole: "STUDENT",
    academicId: "202300205",
    academicYear: "SECOND_YEAR",
    faculty: "Faculty of Health Sciences Technology",
    department: "Pharmaceutical Industries Technology",
    committeeCode: committees[1]?.code ?? "HR",
  });

  const refSheet = workbook.addWorksheet("Reference");
  refSheet.columns = [
    { header: "Category", key: "category", width: 24 },
    { header: "Accepted Value", key: "value", width: 32 },
    { header: "Label (EN)", key: "labelEn", width: 42 },
    { header: "Notes", key: "notes", width: 40 },
  ];
  const refHeader = refSheet.getRow(1);
  refHeader.font = { bold: true, color: { argb: "FFFFFFFF" } };
  refHeader.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF173B5D" },
  };

  for (const yr of ACADEMIC_YEAR_OPTIONS) {
    refSheet.addRow({
      category: "academicYear",
      value: yr.value,
      labelEn: yr.labelEn,
      notes: yr.labelAr,
    });
  }

  for (const fac of FACULTIES_AND_DEPARTMENTS) {
    refSheet.addRow({
      category: "faculty",
      value: fac.value,
      labelEn: fac.labelEn,
      notes: fac.labelAr,
    });
    for (const dept of fac.departments) {
      refSheet.addRow({
        category: `department (${fac.value})`,
        value: dept.value,
        labelEn: dept.labelEn,
        notes: dept.labelAr,
      });
    }
  }

  for (const c of committees) {
    refSheet.addRow({
      category: "committeeCode",
      value: c.code,
      labelEn: c.nameEn,
      notes: c.nameAr,
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="robo-users-import-template.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
