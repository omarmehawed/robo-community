"use client";

import {
  ArrowUpDown,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  UserX,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/shared";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
} from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  bulkUserActionAction,
  deleteAdminUserAction,
  type AdminUserActionState,
} from "@/modules/admin";
import { type UserDirectoryItem, type UserDirectorySortBy } from "@/modules/admin-server";
import { type FunctionalRoleValue } from "@/modules/rbac";
import { CreateUserDialog } from "./user-create-dialogs";

const INITIAL_ACTION_STATE: AdminUserActionState = { status: "idle" };

interface UsersDirectoryClientProps {
  locale: Locale;
  actorUserId: string;
  isActorSuperAdmin: boolean;
  items: UserDirectoryItem[];
  pagination: {
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  committees: Array<{ id: string; code: string; nameEn: string; nameAr: string }>;
  functionalRoles: Array<{
    id: string;
    key: FunctionalRoleValue;
    nameEn: string;
    nameAr: string;
    requiresCommittee: boolean;
  }>;
  filters: {
    q: string;
    status: string;
    systemRole: string;
    functionalRole: string;
    committeeId: string;
    createdFrom: string;
    createdTo: string;
    sortBy: UserDirectorySortBy;
    sortDir: "asc" | "desc";
    pageSize: number;
  };
}

function accountStatusVariant(status: string): "success" | "warning" | "danger" | "neutral" {
  switch (status) {
    case "ACTIVE":
      return "success";
    case "PENDING_ACTIVATION":
    case "CREATED":
      return "warning";
    case "SUSPENDED":
    case "FROZEN":
    case "DISABLED":
      return "danger";
    default:
      return "neutral";
  }
}

export function UsersDirectoryClient({
  locale,
  actorUserId,
  isActorSuperAdmin,
  items,
  pagination,
  committees,
  functionalRoles,
  filters,
}: UsersDirectoryClientProps) {
  const isAr = locale === "ar";
  const router = useRouter();

  const [searchText, setSearchText] = useState(filters.q);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkRole, setBulkRole] = useState("");
  const [bulkCommittee, setBulkCommittee] = useState("");
  const [exportingCsv, setExportingCsv] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<UserDirectoryItem | null>(null);

  const [bulkState, bulkFormAction, bulkPending] = useActionState(
    bulkUserActionAction,
    INITIAL_ACTION_STATE,
  );
  const [deleteState, deleteFormAction, deletePending] = useActionState(
    deleteAdminUserAction,
    INITIAL_ACTION_STATE,
  );

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function buildUrl(overrides: Record<string, string | number | undefined>) {
    const params = new URLSearchParams();
    const merged: Record<string, string | number | undefined> = {
      q: filters.q,
      status: filters.status,
      systemRole: filters.systemRole,
      functionalRole: filters.functionalRole,
      committeeId: filters.committeeId,
      createdFrom: filters.createdFrom,
      createdTo: filters.createdTo,
      sortBy: filters.sortBy,
      sortDir: filters.sortDir,
      pageSize: filters.pageSize,
      page: pagination.page,
      ...overrides,
    };

    for (const [k, v] of Object.entries(merged)) {
      if (v !== undefined && String(v).trim() !== "") {
        params.set(k, String(v));
      }
    }
    return `/${locale}/admin/users?${params.toString()}`;
  }

  useEffect(() => {
    if (searchText === filters.q) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      router.push(buildUrl({ q: searchText, page: 1 }));
    }, 350);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  const allOnPageSelected = items.length > 0 && items.every((u) => selectedIds.includes(u.id));

  function toggleAll() {
    if (allOnPageSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((u) => u.id));
    }
  }

  function toggleOne(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function toggleSort(column: UserDirectorySortBy) {
    const nextDir = filters.sortBy === column && filters.sortDir === "desc" ? "asc" : "desc";
    router.push(buildUrl({ sortBy: column, sortDir: nextDir, page: 1 }));
  }

  async function handleExportCsv() {
    setExportingCsv(true);
    try {
      const res = await fetch("/api/admin/users/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userIds: selectedIds }),
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `robo-users-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExportingCsv(false);
    }
  }

  return (
    <div className="flex flex-col gap-5 font-sans tracking-normal">
      {/* Classic Header with Create User + Export CSV side-by-side */}
      <PageHeader
        title={isAr ? "إدارة المستخدمين" : "User Management"}
        description={
          isAr
            ? "دليل الحسابات، إنشاء المستخدمين، الإجراءات الجماعية، وتصدير CSV الآمن."
            : "Platform user directory, direct account creation, bulk actions, and safe CSV export."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <CreateUserDialog
              locale={locale}
              isActorSuperAdmin={isActorSuperAdmin}
              committees={committees}
              functionalRoles={functionalRoles}
            />
            <Link href={`/${locale}/admin/users/import`}>
              <Button type="button" size="sm" variant="outline" className="gap-1.5">
                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                {isAr ? "استيراد مستخدمين" : "Import Users"}
              </Button>
            </Link>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleExportCsv}
              disabled={exportingCsv}
            >
              <Download className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
              {selectedIds.length > 0
                ? isAr
                  ? `تصدير المحدد (${selectedIds.length}) CSV`
                  : `Export CSV (${selectedIds.length})`
                : isAr
                  ? "تصدير CSV"
                  : "Export CSV"}
            </Button>
            {isActorSuperAdmin ? (
              <Button asChild variant="outline" size="sm">
                <Link href={`/${locale}/admin/roles`}>
                  <SlidersHorizontal className="me-1.5 h-4 w-4" aria-hidden="true" />
                  {isAr ? "الأدوار والصلاحيات" : "Roles & Permissions"}
                </Link>
              </Button>
            ) : null}
          </div>
        }
      />

      {deleteState.status !== "idle" && deleteState.message ? (
        <Alert variant={deleteState.status === "success" ? "success" : "danger"}>
          {deleteState.message}
        </Alert>
      ) : null}

      {/* Filter & Search Bar */}
      <Card>
        <CardContent className="grid gap-3.5 p-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[240px] flex-1">
              <Search
                className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder={
                  isAr
                    ? "بحث بالاسم، اسم المستخدم، البريد، أو كود العضو..."
                    : "Search name, username, email, or member code..."
                }
                className="ps-9 text-sm"
              />
            </div>

            <select
              aria-label="Filter by account status"
              value={filters.status}
              onChange={(e) => router.push(buildUrl({ status: e.target.value, page: 1 }))}
              className="border-border bg-surface text-text-primary h-10 rounded-md border px-3 text-sm"
            >
              <option value="">{isAr ? "كل الحالات" : "All Statuses"}</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="PENDING_ACTIVATION">PENDING_ACTIVATION</option>
              <option value="SUSPENDED">SUSPENDED</option>
              <option value="FROZEN">FROZEN</option>
            </select>

            <select
              aria-label="Filter by system role"
              value={filters.systemRole}
              onChange={(e) => router.push(buildUrl({ systemRole: e.target.value, page: 1 }))}
              className="border-border bg-surface text-text-primary h-10 rounded-md border px-3 text-sm"
            >
              <option value="">{isAr ? "كل أدوار النظام" : "All System Roles"}</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
              <option value="STUDENT">STUDENT</option>
            </select>

            <select
              aria-label="Filter by functional role"
              value={filters.functionalRole}
              onChange={(e) => router.push(buildUrl({ functionalRole: e.target.value, page: 1 }))}
              className="border-border bg-surface text-text-primary h-10 rounded-md border px-3 text-sm"
            >
              <option value="">{isAr ? "كل الأدوار الوظيفية" : "All Functional Roles"}</option>
              {functionalRoles.map((r) => (
                <option key={r.id} value={r.key}>
                  {isAr ? r.nameAr : r.nameEn}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by committee"
              value={filters.committeeId}
              onChange={(e) => router.push(buildUrl({ committeeId: e.target.value, page: 1 }))}
              className="border-border bg-surface text-text-primary h-10 rounded-md border px-3 text-sm"
            >
              <option value="">{isAr ? "كل اللجان" : "All Committees"}</option>
              {committees.map((c) => (
                <option key={c.id} value={c.id}>
                  {isAr ? c.nameAr : c.nameEn}
                </option>
              ))}
            </select>
          </div>

          {/* Side-by-side Date Range + Reset + Page Size (default 15) */}
          <div className="border-border-subtle flex flex-wrap items-center justify-between gap-3 border-t pt-3">
            <div className="text-text-secondary flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium">{isAr ? "تاريخ التسجيل:" : "Created Date:"}</span>
              <div className="flex items-center gap-2">
                <Input
                  type="date"
                  aria-label="Created from"
                  value={filters.createdFrom}
                  onChange={(e) => router.push(buildUrl({ createdFrom: e.target.value, page: 1 }))}
                  className="h-8 w-36 text-xs"
                />
                <span className="text-muted-foreground">{isAr ? "إلى" : "to"}</span>
                <Input
                  type="date"
                  aria-label="Created to"
                  value={filters.createdTo}
                  onChange={(e) => router.push(buildUrl({ createdTo: e.target.value, page: 1 }))}
                  className="h-8 w-36 text-xs"
                />
              </div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setSearchText("");
                  router.push(`/${locale}/admin/users`);
                }}
              >
                <RotateCcw className="me-1 h-3.5 w-3.5" aria-hidden="true" />
                {isAr ? "إعادة ضبط" : "Reset"}
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-xs">{isAr ? "عرض:" : "Rows:"}</span>
              <select
                aria-label="Rows per page"
                value={filters.pageSize}
                onChange={(e) =>
                  router.push(buildUrl({ pageSize: Number(e.target.value), page: 1 }))
                }
                className="border-border bg-surface text-text-primary h-8 rounded-md border px-2 text-xs"
              >
                {[15, 25, 50, 100].map((size) => (
                  <option key={size} value={size}>
                    {size} / {isAr ? "صفحة" : "page"}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bulk Actions Bar */}
      {selectedIds.length > 0 ? (
        <Card className="border-brand-accent/40 bg-brand-accent/5">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-3">
            <span className="text-text-primary text-sm font-medium">
              {isAr
                ? `تم تحديد ${selectedIds.length} مستخدم`
                : `${selectedIds.length} user(s) selected`}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <form action={bulkFormAction} className="inline-flex">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="bulkAction" value="ACTIVATE" />
                <input type="hidden" name="userIds" value={selectedIds.join(",")} />
                <Button type="submit" size="sm" variant="outline" disabled={bulkPending}>
                  <UserCheck className="me-1 h-3.5 w-3.5" aria-hidden="true" />
                  {isAr ? "تفعيل" : "Activate"}
                </Button>
              </form>

              <form action={bulkFormAction} className="inline-flex">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="bulkAction" value="SUSPEND" />
                <input type="hidden" name="userIds" value={selectedIds.join(",")} />
                <Button type="submit" size="sm" variant="outline" disabled={bulkPending}>
                  <UserX className="me-1 h-3.5 w-3.5" aria-hidden="true" />
                  {isAr ? "تعليق" : "Suspend"}
                </Button>
              </form>

              <form action={bulkFormAction} className="flex flex-wrap items-center gap-1.5">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="bulkAction" value="ASSIGN_FUNCTIONAL_ROLE" />
                <input type="hidden" name="userIds" value={selectedIds.join(",")} />
                <select
                  name="functionalRole"
                  value={bulkRole}
                  onChange={(e) => setBulkRole(e.target.value)}
                  className="border-border bg-surface text-text-primary h-8 rounded-md border px-2 text-xs"
                >
                  <option value="">{isAr ? "تعيين دور وظيفي..." : "Assign Role..."}</option>
                  {functionalRoles.map((r) => (
                    <option key={r.id} value={r.key}>
                      {isAr ? r.nameAr : r.nameEn}
                    </option>
                  ))}
                </select>
                <select
                  name="committeeId"
                  value={bulkCommittee}
                  onChange={(e) => setBulkCommittee(e.target.value)}
                  className="border-border bg-surface text-text-primary h-8 rounded-md border px-2 text-xs"
                >
                  <option value="">{isAr ? "اللجنة..." : "Committee..."}</option>
                  {committees.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isAr ? c.nameAr : c.nameEn}
                    </option>
                  ))}
                </select>
                <Button type="submit" size="sm" disabled={bulkPending || !bulkRole}>
                  {isAr ? "تطبيق" : "Apply"}
                </Button>
              </form>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {bulkState.status !== "idle" && bulkState.message ? (
        <Alert variant={bulkState.status === "success" ? "success" : "danger"}>
          <p>{bulkState.message}</p>
          {bulkState.bulkSummary && bulkState.bulkSummary.failures.length > 0 ? (
            <ul className="mt-1 list-disc ps-5 text-xs">
              {bulkState.bulkSummary.failures.map((f) => (
                <li key={f.userId}>
                  {f.userId}: {f.reason}
                </li>
              ))}
            </ul>
          ) : null}
        </Alert>
      ) : null}

      {/* Users Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between py-3.5">
          <CardTitle className="text-base font-semibold tracking-tight">
            {isAr
              ? `دليل المستخدمين (${pagination.totalCount})`
              : `Users Directory (${pagination.totalCount})`}
          </CardTitle>
          <span className="text-muted-foreground text-xs">
            {isAr
              ? `صفحة ${pagination.page} من ${pagination.totalPages}`
              : `Page ${pagination.page} of ${pagination.totalPages}`}
          </span>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-border-subtle bg-surface-secondary text-text-secondary border-y text-start text-xs font-semibold tracking-wide uppercase">
                  <th className="w-10 px-3.5 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select all users on page"
                      checked={allOnPageSelected}
                      onChange={toggleAll}
                      className="border-border h-4 w-4 rounded"
                    />
                  </th>
                  <th className="px-3.5 py-3 text-start">
                    <button
                      type="button"
                      onClick={() => toggleSort("displayName")}
                      className="hover:text-text-primary inline-flex items-center gap-1 font-semibold uppercase"
                    >
                      {isAr ? "المستخدم" : "User"}
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-3.5 py-3 text-start">{isAr ? "البريد الإلكتروني" : "Email"}</th>
                  <th className="px-3.5 py-3 text-start">
                    {isAr ? "الأدوار واللجنة" : "Roles & Committee"}
                  </th>
                  <th className="px-3.5 py-3 text-start">
                    <button
                      type="button"
                      onClick={() => toggleSort("status")}
                      className="hover:text-text-primary inline-flex items-center gap-1 font-semibold uppercase"
                    >
                      {isAr ? "الحالة" : "Status"}
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-3.5 py-3 text-start">{isAr ? "آخر نشاط" : "Last Active"}</th>
                  <th className="px-3.5 py-3 text-start">
                    <button
                      type="button"
                      onClick={() => toggleSort("createdAt")}
                      className="hover:text-text-primary inline-flex items-center gap-1 font-semibold uppercase"
                    >
                      {isAr ? "تاريخ الإنشاء" : "Created"}
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-3.5 py-3 text-end">{isAr ? "إجراءات" : "Actions"}</th>
                </tr>
              </thead>
              <tbody className="divide-border-subtle divide-y">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-text-secondary px-4 py-10 text-center">
                      {isAr
                        ? "لا توجد حسابات مطابقة لمعايير البحث."
                        : "No user accounts match the current filters."}
                    </td>
                  </tr>
                ) : (
                  items.map((u) => {
                    const isSelf = u.id === actorUserId;
                    return (
                      <tr key={u.id} className="hover:bg-surface-secondary/50 transition-colors">
                        <td className="px-3.5 py-3">
                          <input
                            type="checkbox"
                            aria-label={`Select ${u.displayName}`}
                            checked={selectedIds.includes(u.id)}
                            onChange={() => toggleOne(u.id)}
                            className="border-border h-4 w-4 rounded"
                          />
                        </td>
                        <td className="px-3.5 py-3">
                          <div className="flex items-center gap-2.5">
                            <Avatar
                              {...(u.avatarFileId ? { src: `/api/files/${u.avatarFileId}` } : {})}
                              alt={u.displayName}
                              fallback={u.displayName.slice(0, 2).toUpperCase()}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="text-text-primary truncate font-semibold">
                                {u.displayName}
                              </p>
                              <p className="text-muted-foreground truncate text-xs">
                                @{u.username}
                                {u.memberCode ? ` · ${u.memberCode}` : ""}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="text-text-secondary px-3.5 py-3 text-xs">
                          {u.email ?? <span className="text-muted-foreground">—</span>}
                        </td>
                        <td className="px-3.5 py-3">
                          <div className="flex flex-wrap items-center gap-1">
                            <Badge variant={u.systemRole === "SUPER_ADMIN" ? "accent" : "neutral"}>
                              {u.systemRole === "SUPER_ADMIN" ? (
                                <ShieldCheck className="me-1 h-3 w-3" aria-hidden="true" />
                              ) : null}
                              {u.systemRole === "SUPER_ADMIN" ? "Super Admin" : "Student"}
                            </Badge>
                            {u.systemRole !== "SUPER_ADMIN" && u.functionalRole ? (
                              <Badge variant="info">{u.functionalRole}</Badge>
                            ) : null}
                            {u.systemRole !== "SUPER_ADMIN" && u.committeeNameEn ? (
                              <span className="text-muted-foreground text-xs">
                                {isAr ? u.committeeNameAr : u.committeeNameEn}
                              </span>
                            ) : null}
                            {u.activeOverrideCount > 0 ? (
                              <Badge variant="warning">
                                +{u.activeOverrideCount} {isAr ? "استثناء" : "override"}
                              </Badge>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-3.5 py-3">
                          <div className="flex flex-col gap-1">
                            <Badge variant={accountStatusVariant(u.status)}>{u.status}</Badge>
                            {u.membershipStatus ? (
                              <span className="text-muted-foreground text-[11px]">
                                {isAr ? "العضوية:" : "Member:"} {u.membershipStatus}
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="text-text-secondary px-3.5 py-3 text-xs">
                          {u.lastActiveAt
                            ? new Date(u.lastActiveAt).toLocaleString(isAr ? "ar-EG" : "en-US")
                            : isAr
                              ? "لا توجد جلسة"
                              : "Never active"}
                        </td>
                        <td className="text-text-secondary px-3.5 py-3 text-xs">
                          {new Date(u.createdAt).toLocaleDateString(isAr ? "ar-EG" : "en-US")}
                        </td>
                        <td className="px-3.5 py-3 text-end">
                          <div className="inline-flex items-center gap-1.5">
                            <Button asChild size="sm" variant="outline">
                              <Link href={`/${locale}/admin/users/${u.id}`}>
                                {isAr ? "إدارة" : "Manage"}
                              </Link>
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={isSelf}
                              aria-label={isAr ? "حذف المستخدم" : "Delete user"}
                              onClick={() => setDeleteTarget(u)}
                              className="text-danger hover:bg-danger-subtle"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {pagination.totalPages > 1 ? (
            <div className="border-border-subtle flex items-center justify-between border-t px-4 py-3 text-xs">
              <span className="text-muted-foreground">
                {isAr
                  ? `عرض ${items.length} من ${pagination.totalCount}`
                  : `Showing ${items.length} of ${pagination.totalCount} accounts`}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => router.push(buildUrl({ page: pagination.page - 1 }))}
                >
                  {isAr ? "السابق" : "Previous"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!pagination.hasNextPage}
                  onClick={() => router.push(buildUrl({ page: pagination.page + 1 }))}
                >
                  {isAr ? "التالي" : "Next"}
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Delete User Confirmation Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>{isAr ? "تأكيد حذف الحساب" : "Confirm Account Deletion"}</DialogTitle>
            <DialogDescription>
              {deleteTarget
                ? isAr
                  ? `هل أنت متأكد من حذف حساب ${deleteTarget.displayName} (@${deleteTarget.username})؟ سيتم إنهاء جميع جلساته فورًا.`
                  : `Are you sure you want to delete ${deleteTarget.displayName} (@${deleteTarget.username})? All active sessions will be revoked immediately.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
              {isAr ? "إلغاء" : "Cancel"}
            </Button>
            {deleteTarget ? (
              <form
                action={(fd) => {
                  setDeleteTarget(null);
                  deleteFormAction(fd);
                }}
              >
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="userId" value={deleteTarget.id} />
                <Button type="submit" variant="destructive" disabled={deletePending}>
                  {isAr ? "حذف الحساب" : "Delete Account"}
                </Button>
              </form>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
