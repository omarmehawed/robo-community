"use client";

import { Lock } from "lucide-react";
import { useActionState } from "react";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { type AdminCopy } from "@/content/admin/copy";
import { type Locale } from "@/i18n";
import { toggleRolePermissionAction, type AdminActionState } from "@/modules/admin";

interface RoleSummary {
  id: string;
  key: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  isSystem: boolean;
  assignedUserCount: number;
  permissionKeys: string[];
}

interface PermissionSummary {
  id: string;
  key: string;
  module: string;
  scope: string;
  descriptionEn: string;
  descriptionAr: string;
}

export interface RolesMatrixClientProps {
  locale: Locale;
  copy: AdminCopy["roles"];
  roles: RoleSummary[];
  permissions: PermissionSummary[];
  canManage: boolean;
  protectedSystemAdminKeys: string[];
}

const initialState: AdminActionState = { status: "idle" };

function PermissionToggleButton({
  locale,
  roleId,
  permissionId,
  granted,
  locked,
  canManage,
  grantLabel,
  revokeLabel,
  protectedLabel,
  onResult,
}: {
  locale: Locale;
  roleId: string;
  permissionId: string;
  granted: boolean;
  locked: boolean;
  canManage: boolean;
  grantLabel: string;
  revokeLabel: string;
  protectedLabel: string;
  onResult?: () => void;
}) {
  const [state, formAction, pending] = useActionState(toggleRolePermissionAction, initialState);
  void onResult;

  if (locked) {
    return (
      <Badge variant="accent">
        <Lock className="me-1 h-3 w-3" aria-hidden="true" />
        {protectedLabel}
      </Badge>
    );
  }

  if (!canManage) {
    return <Badge variant={granted ? "success" : "neutral"}>{granted ? "✓" : "—"}</Badge>;
  }

  return (
    <form action={formAction} className="inline-flex items-center gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="roleId" value={roleId} />
      <input type="hidden" name="permissionId" value={permissionId} />
      <input type="hidden" name="granted" value={granted ? "false" : "true"} />
      <Button type="submit" size="sm" variant={granted ? "outline" : "primary"} loading={pending}>
        {granted ? revokeLabel : grantLabel}
      </Button>
      {state.status === "error" && state.message ? (
        <span className="text-danger text-xs">{state.message}</span>
      ) : null}
    </form>
  );
}

export function RolesMatrixClient({
  locale,
  copy,
  roles,
  permissions,
  canManage,
  protectedSystemAdminKeys,
}: RolesMatrixClientProps) {
  const protectedSet = new Set(protectedSystemAdminKeys);

  return (
    <div className="flex flex-col gap-6">
      {!canManage ? <Alert variant="info">{copy.readOnlyNotice}</Alert> : null}

      {roles.map((role) => {
        const grantedSet = new Set(role.permissionKeys);
        return (
          <Card key={role.id} className="overflow-hidden">
            <div
              aria-hidden="true"
              className={
                role.key === "SYSTEM_ADMIN"
                  ? "bg-brand-accent h-1 w-full"
                  : "bg-brand-primary h-1 w-full"
              }
            />
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle>{locale === "ar" ? role.nameAr : role.nameEn}</CardTitle>
                  <Badge variant="primary">{role.key}</Badge>
                  {role.isSystem ? <Badge variant="neutral">{copy.systemRoleBadge}</Badge> : null}
                </div>
                <span className="type-caption text-muted-foreground">
                  {role.assignedUserCount} {copy.assignedUsers}
                </span>
              </div>
              <p className="type-body-sm text-muted-foreground mt-1">
                {locale === "ar" ? role.descriptionAr : role.descriptionEn}
              </p>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-start text-sm">
                  <thead>
                    <tr className="border-border bg-surface-secondary border-y text-xs uppercase">
                      <th className="text-muted-foreground px-5 py-3 font-semibold">
                        {copy.permissionColumn}
                      </th>
                      <th className="text-muted-foreground px-4 py-3 font-semibold">
                        {copy.scopeColumn}
                      </th>
                      <th className="text-muted-foreground px-5 py-3 text-end font-semibold">
                        {copy.statusColumn}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-border divide-y">
                    {permissions.map((perm) => {
                      const granted = grantedSet.has(perm.key);
                      const locked = role.key === "SYSTEM_ADMIN" && protectedSet.has(perm.key);
                      return (
                        <tr key={perm.id} className="hover:bg-surface-secondary/50">
                          <td className="px-5 py-3">
                            <p className="type-mono text-brand-primary text-xs font-semibold">
                              {perm.key}
                            </p>
                            <p className="type-caption text-muted-foreground">
                              {locale === "ar" ? perm.descriptionAr : perm.descriptionEn}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant="neutral">{perm.scope}</Badge>
                          </td>
                          <td className="px-5 py-3 text-end">
                            <PermissionToggleButton
                              locale={locale}
                              roleId={role.id}
                              permissionId={perm.id}
                              granted={granted}
                              locked={locked}
                              canManage={canManage}
                              grantLabel={copy.grant}
                              revokeLabel={copy.revoke}
                              protectedLabel={copy.protectedBadge}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
