"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Plus, Shield, Trash2, Users, X } from "lucide-react";
import { queryKeys } from "@/lib/api/query-keys";
import {
  createAdminRole,
  createAdminUser,
  deleteAdminRole,
  listAdminPermissions,
  listAdminRoles,
  listAdminUsers,
  toggleAdminUserStatus,
  updateAdminUserRoles,
} from "@/lib/api/endpoints/admin";
import { formatApiError } from "@/lib/api/errors";
import { useAuth } from "@/lib/auth/auth-context";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { PERMISSIONS } from "@/lib/auth/rbac";
import { PermissionGate } from "@/components/shared/permission-gate";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { Button } from "@/components/ui/button";

export default function AdminUsersAndRolesPage() {
  const t = useTranslations("admin.users");
  const tCommon = useTranslations("common");
  const tTable = useTranslations("common.table");
  const queryClient = useQueryClient();
  const { user: currentUser, hasPermission, hasAnyPermission } = useAuth();
  const canReadUsers = hasPermission(PERMISSIONS.USERS_READ);
  const canReadRoles = hasAnyPermission([
    PERMISSIONS.ROLES_MANAGE,
    PERMISSIONS.USERS_WRITE,
  ]);
  const canManageRoles = hasPermission(PERMISSIONS.ROLES_MANAGE);

  const [tab, setTab] = useState<"users" | "roles">("users");
  const [search, setSearch] = useState("");
  const [usersPage, setUsersPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search, 300);
  const [showUserForm, setShowUserForm] = useState(false);
  const [showRoleForm, setShowRoleForm] = useState(false);
  const [editingRolesUserId, setEditingRolesUserId] = useState<string | null>(
    null
  );
  const [editingRolesList, setEditingRolesList] = useState<string[]>([]);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // User form
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [selectedRole, setSelectedRole] = useState("Student");

  // Role form
  const [roleName, setRoleName] = useState("");
  const [roleDesc, setRoleDesc] = useState("");
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);

  const usersQuery = useQuery({
    queryKey: queryKeys.admin.users({ search: debouncedSearch, page: usersPage }),
    queryFn: () =>
      listAdminUsers({
        page: usersPage,
        pageSize: 25,
        search: debouncedSearch.trim() || undefined,
      }),
    enabled: tab === "users" && canReadUsers,
  });

  const rolesQuery = useQuery({
    queryKey: queryKeys.admin.roles(),
    queryFn: listAdminRoles,
    enabled: canReadRoles,
  });

  const permsQuery = useQuery({
    queryKey: queryKeys.admin.permissions(),
    queryFn: listAdminPermissions,
    enabled: tab === "roles" && canManageRoles,
  });

  const createUserMutation = useMutation({
    mutationFn: () =>
      createAdminUser({
        email: email.trim(),
        password,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        roles: [selectedRole],
      }),
    onSuccess: () => {
      setShowUserForm(false);
      setEmail("");
      setPassword("");
      setFirstName("");
      setLastName("");
      setErrorBanner(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const updateUserRolesMutation = useMutation({
    mutationFn: ({ id, roles }: { id: string; roles: string[] }) =>
      updateAdminUserRoles(id, roles),
    onSuccess: () => {
      setEditingRolesUserId(null);
      setEditingRolesList([]);
      setErrorBanner(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      toggleAdminUserStatus(id, isActive),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const createRoleMutation = useMutation({
    mutationFn: () =>
      createAdminRole({
        name: roleName.trim(),
        description: roleDesc.trim() || undefined,
        permissions: selectedPerms,
      }),
    onSuccess: () => {
      setShowRoleForm(false);
      setRoleName("");
      setRoleDesc("");
      setSelectedPerms([]);
      setErrorBanner(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.roles() });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const deleteRoleMutation = useMutation({
    mutationFn: (id: string) => deleteAdminRole(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.roles() });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  function handleCreateUser(e: FormEvent) {
    e.preventDefault();
    createUserMutation.mutate();
  }

  function handleCreateRole(e: FormEvent) {
    e.preventDefault();
    createRoleMutation.mutate();
  }

  return (
    <div className="space-y-5 text-start">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-foreground">{t("title")}</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab("users")}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold cursor-pointer ${
              tab === "users"
                ? "bg-eleven-emerald text-white"
                : "border border-border bg-card text-foreground"
            }`}
          >
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("usersTab")}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("roles")}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold cursor-pointer ${
              tab === "roles"
                ? "bg-eleven-emerald text-white"
                : "border border-border bg-card text-foreground"
            }`}
          >
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("rolesTab")}</span>
          </button>
        </div>
      </div>

      {errorBanner && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {errorBanner}
        </div>
      )}

      {/* USERS TAB */}
      {tab === "users" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tCommon("search")}
              className="h-10 w-full max-w-xs rounded-lg border border-input bg-card px-3 text-sm"
            />
            <PermissionGate permission={PERMISSIONS.USERS_WRITE}>
              <Button
                type="button"
                variant="primary"
                onClick={() => setShowUserForm((s) => !s)}
              >
                {showUserForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                <span>{showUserForm ? tCommon("cancel") : t("createUser")}</span>
              </Button>
            </PermissionGate>
          </div>

          {showUserForm && (
            <form
              onSubmit={handleCreateUser}
              className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-5 sm:grid-cols-2 lg:grid-cols-5"
            >
              <input
                type="text"
                required
                placeholder="First name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Last name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
              />
              <input
                type="email"
                required
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
              />
              <input
                type="password"
                required
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
              />
              <div className="flex gap-2">
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="h-10 flex-1 rounded-lg border border-input bg-background px-2 text-sm"
                >
                  {(rolesQuery.data ?? []).map((r) => (
                    <option key={r.id} value={r.name ?? ""}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={createUserMutation.isPending}
                >
                  {tCommon("save")}
                </Button>
              </div>
            </form>
          )}

          {editingRolesUserId && (
            <div className="space-y-3 rounded-xl border border-eleven-emerald/50 bg-card p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-foreground">
                  {t("rolesTab")}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingRolesUserId(null)}
                  className="rounded p-1 text-muted-foreground hover:bg-muted cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {(rolesQuery.data ?? []).map((r) => {
                  const roleName = r.name ?? "";
                  const checked = editingRolesList.includes(roleName);
                  return (
                    <label
                      key={r.id}
                      className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setEditingRolesList((prev) =>
                            checked
                              ? prev.filter((item) => item !== roleName)
                              : [...prev, roleName]
                          )
                        }
                      />
                      <span>{roleName}</span>
                    </label>
                  );
                })}
              </div>
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={
                    updateUserRolesMutation.isPending ||
                    editingRolesList.length === 0
                  }
                  onClick={() =>
                    updateUserRolesMutation.mutate({
                      id: editingRolesUserId,
                      roles: editingRolesList,
                    })
                  }
                >
                  {tCommon("save")}
                </Button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-start">{tTable("user")}</th>
                  <th className="px-4 py-3 text-start">{tTable("roles")}</th>
                  <th className="px-4 py-3 text-start">{tTable("status")}</th>
                  <th className="px-4 py-3 text-end">{tTable("actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(usersQuery.data?.items ?? []).map((u) => (
                  <tr key={u.id} className="hover:bg-muted/20">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-foreground">
                        {u.firstName} {u.lastName}
                      </p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {(u.roles ?? []).map((role) => (
                          <span
                            key={role}
                            className="rounded bg-muted px-2 py-0.5 text-xs font-medium"
                          >
                            {role}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-semibold ${
                          u.isActive
                            ? "bg-eleven-emerald/15 text-eleven-emerald"
                            : "bg-destructive/15 text-destructive"
                        }`}
                      >
                        {u.isActive ? t("activeBadge") : t("inactiveBadge")}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-end">
                      <div className="flex items-center justify-end gap-2">
                        <PermissionGate permission={PERMISSIONS.ROLES_MANAGE}>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingRolesUserId(u.id);
                              setEditingRolesList(u.roles ?? []);
                            }}
                          >
                            <Shield className="h-3.5 w-3.5" />
                            <span>{t("rolesTab")}</span>
                          </Button>
                        </PermissionGate>
                        <PermissionGate permission={PERMISSIONS.USERS_ACTIVATE}>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={
                              toggleStatusMutation.isPending ||
                              (u.id === currentUser?.id && u.isActive)
                            }
                            onClick={() =>
                              toggleStatusMutation.mutate({
                                id: u.id,
                                isActive: !u.isActive,
                              })
                            }
                          >
                            {u.isActive ? t("deactivate") : t("activate")}
                          </Button>
                        </PermissionGate>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {usersQuery.data && (
            <PaginationBar
              page={usersQuery.data.page}
              totalPages={usersQuery.data.totalPages}
              hasPreviousPage={usersQuery.data.hasPreviousPage}
              hasNextPage={usersQuery.data.hasNextPage}
              onPageChange={setUsersPage}
            />
          )}
        </div>
      )}

      {/* ROLES & PERMISSIONS TAB */}
      {tab === "roles" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <PermissionGate permission={PERMISSIONS.ROLES_MANAGE}>
              <Button
                type="button"
                variant="primary"
                onClick={() => setShowRoleForm((s) => !s)}
              >
                {showRoleForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                <span>{showRoleForm ? tCommon("cancel") : t("createRole")}</span>
              </Button>
            </PermissionGate>
          </div>

          {showRoleForm && (
            <form
              onSubmit={handleCreateRole}
              className="space-y-4 rounded-xl border border-border bg-card p-5"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Role name"
                  value={roleName}
                  onChange={(e) => setRoleName(e.target.value)}
                  className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                />
                <input
                  type="text"
                  placeholder="Description"
                  value={roleDesc}
                  onChange={(e) => setRoleDesc(e.target.value)}
                  className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>

              <div className="grid max-h-56 grid-cols-1 gap-2 overflow-y-auto rounded-lg border border-border p-3 sm:grid-cols-2 lg:grid-cols-3">
                {(permsQuery.data ?? []).map((perm) => {
                  const code = perm.code ?? "";
                  const checked = selectedPerms.includes(code);
                  return (
                    <label
                      key={perm.id}
                      className="flex items-center gap-2 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedPerms((prev) =>
                            checked
                              ? prev.filter((p) => p !== code)
                              : [...prev, code]
                          )
                        }
                      />
                      <span className="font-mono">{code}</span>
                    </label>
                  );
                })}
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  disabled={createRoleMutation.isPending}
                >
                  {tCommon("save")}
                </Button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {(rolesQuery.data ?? []).map((role) => (
              <div
                key={role.id}
                className="rounded-xl border border-border bg-card p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-bold text-foreground">{role.name}</h2>
                    {role.description && (
                      <p className="text-xs text-muted-foreground">
                        {role.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {role.isSystem ? (
                      <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-medium">
                        {t("systemRole")}
                      </span>
                    ) : (
                      <PermissionGate permission={PERMISSIONS.ROLES_MANAGE}>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteRoleMutation.mutate(role.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </PermissionGate>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(role.permissions ?? []).slice(0, 12).map((code) => (
                    <span
                      key={code}
                      className="rounded bg-eleven-emerald/10 px-2 py-0.5 font-mono text-[10px] text-eleven-emerald"
                    >
                      {code}
                    </span>
                  ))}
                  {(role.permissions?.length ?? 0) > 12 && (
                    <span className="text-[11px] text-muted-foreground">
                      +{(role.permissions?.length ?? 0) - 12}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
