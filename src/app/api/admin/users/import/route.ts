import ExcelJS from "exceljs";
import { type NextRequest, NextResponse } from "next/server";
import { bulkImportUsersFromRows, type ExcelUserImportRow } from "@/modules/admin-server";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";

export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function cellToString(cell: ExcelJS.CellValue): string {
  if (cell === null || cell === undefined) return "";
  if (typeof cell === "string") return cell.trim();
  if (typeof cell === "number" || typeof cell === "boolean") return String(cell).trim();
  if (cell instanceof Date) return cell.toISOString();
  if (typeof cell === "object") {
    if ("text" in cell && typeof cell.text === "string") return cell.text.trim();
    if ("result" in cell && cell.result !== undefined && cell.result !== null) {
      return String(cell.result).trim();
    }
    if ("richText" in cell && Array.isArray(cell.richText)) {
      return cell.richText
        .map((part) => part.text)
        .join("")
        .trim();
    }
  }
  return "";
}

function normalizeHeader(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

const HEADER_MAP: Record<string, keyof ExcelUserImportRow> = {
  firstname: "firstName",
  lastname: "lastName",
  username: "username",
  email: "email",
  phone: "phone",
  phonenumber: "phone",
  systemrole: "systemRole",
  role: "systemRole",
  academicid: "academicId",
  studentid: "academicId",
  academicyear: "academicYear",
  year: "academicYear",
  faculty: "faculty",
  department: "department",
  committeecode: "committeeCode",
  committee: "committeeCode",
};

export async function POST(request: NextRequest) {
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!hasPermission(authCtx, PERMISSIONS.SYSTEM_USERS_MANAGE)) {
    return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Please attach an .xlsx file." }, { status: 400 });
  }
  if (file.size === 0) {
    return NextResponse.json({ error: "The uploaded file is empty." }, { status: 400 });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: "File exceeds the 5 MB limit." }, { status: 400 });
  }
  if (!file.name.toLowerCase().endsWith(".xlsx")) {
    return NextResponse.json(
      { error: "Only .xlsx Excel workbooks are supported." },
      { status: 400 },
    );
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(arrayBuffer);

    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      return NextResponse.json(
        { error: "The Excel file does not contain any worksheets." },
        { status: 400 },
      );
    }

    const headerRow = worksheet.getRow(1);
    const colIndexToField = new Map<number, keyof ExcelUserImportRow>();
    headerRow.eachCell((cell, colNumber) => {
      const normalized = normalizeHeader(cellToString(cell.value));
      const mapped = HEADER_MAP[normalized];
      if (mapped) {
        colIndexToField.set(colNumber, mapped);
      }
    });

    if (
      !Array.from(colIndexToField.values()).includes("firstName") ||
      !Array.from(colIndexToField.values()).includes("lastName") ||
      !Array.from(colIndexToField.values()).includes("username")
    ) {
      return NextResponse.json(
        {
          error:
            "Missing required columns (firstName, lastName, username). Download the official template and try again.",
        },
        { status: 400 },
      );
    }

    const rows: ExcelUserImportRow[] = [];
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;

      const record: ExcelUserImportRow = {
        rowNumber,
        firstName: "",
        lastName: "",
        username: "",
      };

      let hasAnyValue = false;
      colIndexToField.forEach((field, colNumber) => {
        const val = cellToString(row.getCell(colNumber).value);
        if (val) {
          hasAnyValue = true;
        }
        if (field !== "rowNumber") {
          (record[field] as string | null | undefined) = val || null;
        }
      });

      if (hasAnyValue) {
        record.firstName = record.firstName || "";
        record.lastName = record.lastName || "";
        record.username = record.username || "";
        rows.push(record);
      }
    });

    const result = await bulkImportUsersFromRows(authCtx, rows, {
      ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      userAgent: request.headers.get("user-agent") ?? null,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to import users from Excel.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
