"use client";

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { type Locale } from "@/i18n";
import { type BulkImportUsersResult } from "@/modules/admin-server";

interface ImportUsersClientProps {
  locale: Locale;
}

export function ImportUsersClient({ locale }: ImportUsersClientProps) {
  const isAr = locale === "ar";
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<BulkImportUsersResult | null>(null);

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMessage(
        isAr ? "يرجى اختيار ملف إكسل (.xlsx) أولاً." : "Please select an .xlsx Excel file first.",
      );
      return;
    }

    setUploading(true);
    setErrorMessage(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch("/api/admin/users/import", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as BulkImportUsersResult & { error?: string };
      if (!response.ok) {
        setErrorMessage(payload.error ?? (isAr ? "فشل الاستيراد." : "Import failed."));
      } else {
        setResult(payload);
      }
    } catch {
      setErrorMessage(
        isAr ? "حدث خطأ أثناء الاتصال بالخادم." : "Network error while uploading the Excel file.",
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href={`/${locale}/admin/users`}
            className="text-brand-secondary hover:text-brand-primary mb-2 inline-flex items-center gap-1.5 text-sm font-medium"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {isAr ? "العودة إلى إدارة المستخدمين" : "Back to User Management"}
          </Link>
          <h1 className="type-h2 text-brand-primary">
            {isAr ? "استيراد المستخدمين (Excel)" : "Import Users from Excel"}
          </h1>
          <p className="text-text-secondary mt-1 text-sm">
            {isAr
              ? "قم بتنزيل قالب الإكسل الرسمي ثم ارفع ملفك لإضافة مئات المستخدمين دفعة واحدة بكلمة مرور أولية (1 إلى 3)."
              : "Download the official Excel template, fill in up to 500 users, and upload it to create accounts in bulk with an initial password from 1 to 3."}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Download className="text-brand-accent h-5 w-5" aria-hidden="true" />
              {isAr ? "الخطوة 1: تنزيل قالب الإكسل" : "Step 1: Download Excel Template"}
            </CardTitle>
            <CardDescription>
              {isAr
                ? "يحتوي القالب على الأعمدة المطلوبة، صفوف أمثلة، وورقة مرجعية للكليات والأقسام واللجان."
                : "Includes required columns, example rows, and a Reference sheet with valid Faculties, Departments, Academic Years, and Committee codes."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border-border bg-bg-subtle/60 text-text-secondary rounded-lg border p-3 text-xs leading-relaxed">
              <p className="text-brand-primary font-semibold">
                {isAr ? "قواعد الاستيراد:" : "Import Rules:"}
              </p>
              <ul className="mt-1.5 list-disc space-y-1 ps-4">
                <li>
                  {isAr
                    ? "الأعمدة الإلزامية: firstName, lastName, username"
                    : "Required columns: firstName, lastName, username"}
                </li>
                <li>
                  {isAr
                    ? "يتلقى كل مستخدم كلمة مرور أولية من 1 إلى 3 ويُطلب منه تغييرها وربط تيليجرام عند أول تسجيل دخول."
                    : "Every imported user receives an initial password from 1 to 3 and is required to change it and connect Telegram on first login."}
                </li>
                <li>
                  {isAr
                    ? "الحد الأقصى 500 مستخدم في الملف الواحد (.xlsx)."
                    : "Up to 500 user rows per .xlsx upload."}
                </li>
              </ul>
            </div>

            <a href="/api/admin/users/import-template" download="robo-users-import-template.xlsx">
              <Button type="button" variant="outline" className="w-full gap-2 sm:w-auto">
                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                {isAr ? "تنزيل القالب (.xlsx)" : "Download Template (.xlsx)"}
              </Button>
            </a>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Upload className="text-brand-accent h-5 w-5" aria-hidden="true" />
              {isAr ? "الخطوة 2: رفع ملف المستخدمين" : "Step 2: Upload Completed Excel"}
            </CardTitle>
            <CardDescription>
              {isAr
                ? "اختر ملف .xlsx المكتمل لبدء الإنشاء الجماعي للحسابات."
                : "Select your completed .xlsx workbook to create accounts in bulk."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpload} className="space-y-4">
              <label className="border-border hover:border-brand-accent bg-bg-subtle/40 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors">
                <FileSpreadsheet className="text-brand-secondary mb-2 h-8 w-8" aria-hidden="true" />
                <span className="text-brand-primary text-sm font-medium">
                  {selectedFile
                    ? selectedFile.name
                    : isAr
                      ? "انقر لاختيار ملف .xlsx"
                      : "Click to choose an .xlsx file"}
                </span>
                <span className="text-text-muted mt-1 text-xs">
                  {selectedFile
                    ? `${(selectedFile.size / 1024).toFixed(1)} KB`
                    : isAr
                      ? "الحد الأقصى 5 ميجابايت"
                      : "Max 5 MB (.xlsx)"}
                </span>
                <input
                  type="file"
                  accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  className="sr-only"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                />
              </label>

              {errorMessage && (
                <Alert variant="danger" title={isAr ? "تعذر الاستيراد" : "Import Error"}>
                  {errorMessage}
                </Alert>
              )}

              <Button type="submit" disabled={uploading || !selectedFile} className="w-full gap-2">
                <Upload className="h-4 w-4" aria-hidden="true" />
                {uploading
                  ? isAr
                    ? "جاري استيراد المستخدمين..."
                    : "Importing Users..."
                  : isAr
                    ? "بدء الاستيراد"
                    : "Start Bulk Import"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-2 text-base">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
              {isAr ? "نتيجة الاستيراد" : "Import Summary"}
              <Badge variant="success">
                {isAr ? `${result.createdCount} تم إنشاؤه` : `${result.createdCount} Created`}
              </Badge>
              {result.skippedCount > 0 && (
                <Badge variant="danger">
                  {isAr ? `${result.skippedCount} فشل` : `${result.skippedCount} Failed`}
                </Badge>
              )}
            </CardTitle>
            <CardDescription>
              {isAr
                ? `إجمالي الصفوف المعالجة: ${result.totalRows}`
                : `Total rows processed: ${result.totalRows}`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {result.createdUsers.length > 0 && (
              <div>
                <h3 className="text-brand-primary mb-2 text-sm font-semibold">
                  {isAr
                    ? "الحسابات المنشأة وكلمات المرور الأولية"
                    : "Created Accounts & Initial Passwords"}
                </h3>
                <div className="border-border max-h-80 overflow-auto rounded-lg border">
                  <table className="w-full text-start text-sm">
                    <thead className="bg-bg-subtle text-text-secondary sticky top-0 text-xs uppercase">
                      <tr>
                        <th className="px-3 py-2 text-start">{isAr ? "الاسم" : "Display Name"}</th>
                        <th className="px-3 py-2 text-start">
                          {isAr ? "اسم المستخدم" : "Username"}
                        </th>
                        <th className="px-3 py-2 text-start">
                          {isAr ? "كلمة المرور الأولية" : "Initial Password"}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-border divide-y">
                      {result.createdUsers.map((u) => (
                        <tr key={u.username}>
                          <td className="px-3 py-2 font-medium">{u.displayName}</td>
                          <td className="px-3 py-2 font-mono text-xs">@{u.username}</td>
                          <td className="px-3 py-2">
                            <Badge variant="info" className="font-mono">
                              {u.initialPassword}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {result.errors.length > 0 && (
              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-red-700">
                  <AlertCircle className="h-4 w-4" aria-hidden="true" />
                  {isAr ? "الصفوف التي فشلت" : "Failed Rows"}
                </h3>
                <div className="border-border max-h-64 overflow-auto rounded-lg border">
                  <table className="w-full text-start text-sm">
                    <thead className="bg-bg-subtle text-text-secondary sticky top-0 text-xs uppercase">
                      <tr>
                        <th className="px-3 py-2 text-start">{isAr ? "الصف" : "Row"}</th>
                        <th className="px-3 py-2 text-start">
                          {isAr ? "اسم المستخدم" : "Username"}
                        </th>
                        <th className="px-3 py-2 text-start">{isAr ? "السبب" : "Reason"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-border divide-y">
                      {result.errors.map((err, idx) => (
                        <tr key={`${err.rowNumber}-${idx}`}>
                          <td className="px-3 py-2 font-mono text-xs">#{err.rowNumber}</td>
                          <td className="px-3 py-2 font-mono text-xs">{err.username}</td>
                          <td className="px-3 py-2 text-xs text-red-700">{err.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
