"use client";

import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth/auth-context";
import type { PermissionCode } from "@/lib/auth/rbac";

interface PermissionGateProps {
  permission?: PermissionCode;
  anyOf?: PermissionCode[];
  allOf?: PermissionCode[];
  role?: string;
  fallback?: ReactNode;
  children: ReactNode;
}

export function PermissionGate({
  permission,
  anyOf,
  allOf,
  role,
  fallback = null,
  children,
}: PermissionGateProps) {
  const auth = useAuth();

  if (permission && !auth.hasPermission(permission)) return <>{fallback}</>;
  if (anyOf && !auth.hasAnyPermission(anyOf)) return <>{fallback}</>;
  if (allOf && !auth.hasAllPermissions(allOf)) return <>{fallback}</>;
  if (role && !auth.hasRole(role)) return <>{fallback}</>;

  return <>{children}</>;
}
