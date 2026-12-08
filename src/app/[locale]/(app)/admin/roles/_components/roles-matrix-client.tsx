"use client";

import { Lock, Search, ShieldCheck } from "lucide-react";
import { useActionState, useMemo, useState } from "react";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input } from "@/components/ui";
import { type Locale } from "@/i18n";
import { toggleRolePermissionAction, type AdminActionState } from "@/modules/admin";
import type {
  CatalogPermissionSummary,
  FunctionalRolePermissionEntry,
  FunctionalRoleSummary,
} from "@/modules/admin-server";
import type { PermissionScopeValue } from "@/modules/rbac";

export interface RolesMatrixClientProps {
  locale: Locale;
  functionalRoles: FunctionalRoleSummary[];
  studentBaselinePermissions: FunctionalRolePermissionEntry[];
  permissions: CatalogPermissionSummary[];
}

const initialState: AdminActionState = { status: "idle" };

function PermissionRowControls({
  locale,
  role,
  permission,
  assignedScope,
}: {
  locale: Locale;
  role: FunctionalRoleSummary;
  permission: CatalogPermissionSummary;
  assignedScope: PermissionScopeValue | null;
}) {
  const isAr = locale === "ar";
  const defaultScope: PermissionScopeValue =
    assignedScope ??
    (permission.allowedScopes.includes("COMMITTEE") && role.requiresCommittee
      ? "COMMITTEE"
      : (permission.allowedScopes[0] ?? "OWN"));

  const [selectedScope, setSelectedScope] = useState<PermissionScopeValue>(defaultScope);
  const [grantState, grantAction, grantPending] = useActionState(
    toggleRolePermissionAction,
    initialState,
  );
  const [revokeState, revokeAction, revokePending] = useActionState(
    toggleRolePermissionAction,
    initialState,
  );

  if (permission.isSuperAdminOnly) {
    return (
      <Badge variant="accent">
        <Lock className="me-1 h-3 w-3" aria-hidden="true" />
        SUPER_ADMIN
      </Badge>
    );
  }

  const isGranted = assignedScope !== null;
  const scopeChanged = isGranted && selectedScope !== assignedScope;
  const errorMessage =
    grantState.status === "error"
      ? grantState.message
      : revokeState.status === "error"
        ? revokeState.message
        : null;

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <form action={grantAction} className="inline-flex items-center gap-2">
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="functionalRoleId" value={role.id} />
          <input type="hidden" name="permissionId" value={permission.id} />
          <input type="hidden" name="granted" value="true" />
          <select
            name="scope"
            aria-label={`${permission.key} scope`}
            value={selectedScope}
            onChange={(e) => setSelectedScope(e.target.value as PermissionScopeValue)}
            className="border-input bg-background text-foreground focus:border-brand-accent h-8 w-32 rounded-md border px-2 text-xs focus:outline-none"
          >
            {permission.allowedScopes.map((sc) => (
              <option key={sc} value={sc}>
                {sc}
              </option>
            ))}
          </select>
          {!isGranted ? (
            <Button type="submit" size="sm" variant="primary" loading={grantPending}>
              {isAr ? "منح" : "Grant"}
            </Button>
          ) : scopeChanged ? (
            <Button type="submit" size="sm" variant="primary" loading={grantPending}>
              {isAr ? "حفظ النطاق" : "Update Scope"}
            </Button>
          ) : (
            <Badge variant="success">{isAr ? "ممنوحة" : "Granted"}</Badge>
          )}
        </form>

        {isGranted ? (
          <form action={revokeAction} className="inline-flex">
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="functionalRoleId" value={role.id} />
            <input type="hidden" name="permissionId" value={permission.id} />
            <input type="hidden" name="granted" value="false" />
            <Button type="submit" size="sm" variant="outline" loading={revokePending}>
              {isAr ? "إزالة" : "Revoke"}
            </Button>
          </form>
        ) : null}
      </div>
      {errorMessage ? <span className="text-danger text-xs">{errorMessage}</span> : null}
    </div>
  );
}

export function RolesMatrixClient({
  locale,
  functionalRoles,
  studentBaselinePermissions,
  permissions,
}: RolesMatrixClientProps) {
  const isAr = locale === "ar";
  const [selectedRoleKey, setSelectedRoleKey] = useState<string>(
    functionalRoles[0]?.key ?? "BOARD_HEAD",
  );
  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState<string>("ALL");

  const activeRole =
    functionalRoles.find((r) => r.key === selectedRoleKey) ?? functionalRoles[0] ?? null;

  const modules = useMemo(() => {
    const set = new Set<string>();
    for (const p of permissions) set.add(p.module);
    return Array.from(set).sort();
  }, [permissions]);

  const filteredPermissions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return permissions.filter((p) => {
      if (moduleFilter !== "ALL" && p.module !== moduleFilter) return false;
      if (!q) return true;
      return (
        p.key.toLowerCase().includes(q) ||
        p.module.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.nameAr.toLowerCase().includes(q) ||
        p.descriptionEn.toLowerCase().includes(q)
      );
    });
  }, [permissions, search, moduleFilter]);

  const groupedByModule = useMemo(() => {
    const map = new Map<string, CatalogPermissionSummary[]>();
    for (const p of filteredPermissions) {
      const list = map.get(p.module) ?? [];
      list.push(p);
      map.set(p.module, list);
    }
    return Array.from(map.entries());
  }, [filteredPermissions]);

  const assignedScopeMap = useMemo(() => {
    const map = new Map<string, PermissionScopeValue>();
    if (!activeRole) return map;
    for (const rp of activeRole.permissions) {
      map.set(rp.permissionId, rp.scope);
    }
    return map;
  }, [activeRole]);

  return (
    <div className="flex flex-col gap-6">
      {/* System Roles (Canonical, Read-Only Summary) */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="text-brand-accent h-4 w-4" aria-hidden="true" />
                SUPER_ADMIN
              </CardTitle>
              <Badge variant="accent">{isAr ? "دور نظام أساسي" : "System Role"}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <p className="type-body-sm text-muted-foreground">
              {isAr
                ? "الصلاحية المطلقة الوحيدة على مستوى المنصة. لا تعتمد على الأدوار الوظيفية ولا يمكن تقييدها بالاستثناءات أو حالة العضوية."
                : "The sole unrestricted platform superuser role. Independent of Functional Roles, immune to External DENY overrides and Membership Status restrictions."}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base">STUDENT</CardTitle>
              <Badge variant="neutral">
                {studentBaselinePermissions.length}{" "}
                {isAr ? "صلاحيات أساسية" : "Baseline Permissions"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <p className="type-body-sm text-muted-foreground">
              {isAr
                ? "الدور الأساسي لجميع المستخدمين القياسيين. يمنح صلاحيات الخدمة الذاتية (OWN) فقط حتى يتم إسناد دور وظيفي أو استثناء."
                : "Standard authenticated account role providing OWN-scoped self-service permissions. Operational access comes from Functional Roles and External Overrides."}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Functional Role Selector Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Functional Roles">
        {functionalRoles.map((role) => {
          const isSelected = role.key === activeRole?.key;
          return (
            <button
              key={role.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedRoleKey(role.key)}
              className={`border-border flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
                isSelected
                  ? "bg-brand-primary border-brand-primary text-white"
                  : "bg-surface text-foreground hover:bg-surface-secondary"
              }`}
            >
              <span>{isAr ? role.nameAr : role.nameEn}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-xs ${
                  isSelected
                    ? "bg-white/20 text-white"
                    : "bg-surface-secondary text-muted-foreground"
                }`}
              >
                {role.permissions.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Functional Role Editor */}
      {activeRole ? (
        <Card className="overflow-hidden">
          <div aria-hidden="true" className="bg-brand-primary h-1 w-full" />
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle>{isAr ? activeRole.nameAr : activeRole.nameEn}</CardTitle>
                <Badge variant="primary">{activeRole.key}</Badge>
                <Badge variant="neutral">
                  {activeRole.requiresCommittee
                    ? isAr
                      ? "مرتبط بلجنة"
                      : "Committee-Bound"
                    : isAr
                      ? "على مستوى المجتمع"
                      : "Community-Wide"}
                </Badge>
                {activeRole.isSingleOccupant ? (
                  <Badge variant="warning">{isAr ? "مقعد واحد" : "Single Occupant"}</Badge>
                ) : null}
              </div>
              <span className="type-caption text-muted-foreground">
                {activeRole.assignedUserCount} {isAr ? "عضو نشط" : "active assignments"}
              </span>
            </div>
            <p className="type-body-sm text-muted-foreground mt-1">
              {isAr ? activeRole.descriptionAr : activeRole.descriptionEn}
            </p>

            {/* Filter bar */}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div className="relative min-w-56 flex-1">
                <Search
                  className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    isAr ? "بحث في الصلاحيات أو الوحدات..." : "Search permissions or modules..."
                  }
                  className="ps-9"
                />
              </div>
              <select
                aria-label={isAr ? "تصفية حسب الوحدة" : "Filter by module"}
                value={moduleFilter}
                onChange={(e) => setModuleFilter(e.target.value)}
                className="border-input bg-background text-foreground focus:border-brand-accent h-10 w-48 rounded-md border px-3 text-sm focus:outline-none"
              >
                <option value="ALL">{isAr ? "جميع الوحدات" : "All Modules"}</option>
                {modules.map((mod) => (
                  <option key={mod} value={mod}>
                    {mod}
                  </option>
                ))}
              </select>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <div className="max-h-[520px] overflow-x-auto overflow-y-auto">
              <table className="w-full border-collapse text-start text-sm">
                <thead className="sticky top-0 z-10">
                  <tr className="border-border bg-surface-secondary border-y text-xs uppercase">
                    <th className="text-muted-foreground px-5 py-3 font-semibold">
                      {isAr ? "الصلاحية" : "Permission"}
                    </th>
                    <th className="text-muted-foreground px-4 py-3 font-semibold">
                      {isAr ? "النطاقات المسموحة" : "Allowed Scopes"}
                    </th>
                    <th className="text-muted-foreground px-5 py-3 text-end font-semibold">
                      {isAr ? "النطاق والتفعيل" : "Scope & Assignment"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {groupedByModule
                    .map(([mod, modPerms]) => (
                      <tr key={`group-${mod}`} className="bg-surface-secondary/40">
                        <td
                          colSpan={3}
                          className="text-brand-primary px-5 py-2 text-xs font-bold tracking-wider uppercase"
                        >
                          {mod} ({modPerms.length})
                        </td>
                      </tr>
                    ))
                    .flatMap((headerRow, idx) => {
                      const entry = groupedByModule[idx];
                      if (!entry) return [headerRow];
                      const [, modPerms] = entry;
                      return [
                        headerRow,
                        ...modPerms.map((perm) => {
                          const assignedScope = assignedScopeMap.get(perm.id) ?? null;
                          return (
                            <tr
                              key={`${activeRole.id}-${perm.id}`}
                              className="hover:bg-surface-secondary/50"
                            >
                              <td className="px-5 py-3">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="type-mono text-brand-primary text-xs font-semibold">
                                    {perm.key}
                                  </span>
                                  {!perm.isOperational ? (
                                    <Badge variant="neutral">
                                      {isAr ? "غير تشغيلي" : "Non-Operational"}
                                    </Badge>
                                  ) : null}
                                </div>
                                <p className="type-caption text-muted-foreground mt-0.5">
                                  {isAr ? perm.descriptionAr : perm.descriptionEn}
                                </p>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex flex-wrap gap-1">
                                  {perm.allowedScopes.map((sc) => (
                                    <Badge key={sc} variant="neutral">
                                      {sc}
                                    </Badge>
                                  ))}
                                </div>
                              </td>
                              <td className="px-5 py-3 text-end">
                                <PermissionRowControls
                                  key={`${activeRole.id}-${perm.id}-${assignedScope ?? "none"}`}
                                  locale={locale}
                                  role={activeRole}
                                  permission={perm}
                                  assignedScope={assignedScope}
                                />
                              </td>
                            </tr>
                          );
                        }),
                      ];
                    })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
