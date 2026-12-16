import type { UserDto } from "@/types/auth";

export const ROLES = {
  SUPER_ADMIN: "SuperAdmin",
  ADMIN: "Admin",
  INSTRUCTOR: "Instructor",
  STUDENT: "Student",
} as const;

export const PERMISSIONS = {
  ADMISSIONS_READ: "admissions.read",
  ADMISSIONS_APPROVE: "admissions.approve",
  ADMISSIONS_REJECT: "admissions.reject",
  ADMISSIONS_WAITLIST: "admissions.waitlist",
  ADMISSIONS_CANCEL: "admissions.cancel",
  ADMISSIONS_REPORTS: "admissions.reports",
  PRICING_REPORTS: "pricing.reports",
  USERS_READ: "users.read",
  USERS_WRITE: "users.write",
  USERS_DELETE: "users.delete",
  USERS_ACTIVATE: "users.activate",
  ROLES_MANAGE: "roles.manage",

  INSTRUCTORS_READ: "instructors.read",
  INSTRUCTORS_WRITE: "instructors.write",
  INSTRUCTORS_DELETE: "instructors.delete",

  COURSES_READ: "courses.read",
  COURSES_WRITE: "courses.write",
  COURSES_DELETE: "courses.delete",

  COHORTS_READ: "cohorts.read",
  COHORTS_WRITE: "cohorts.write",
  COHORTS_DELETE: "cohorts.delete",

  SESSIONS_READ: "sessions.read",
  SESSIONS_WRITE: "sessions.write",
  SESSIONS_DELETE: "sessions.delete",

  PRICING_READ: "pricing.read",
  PRICING_WRITE: "pricing.write",
  PRICING_DELETE: "pricing.delete",

  ENROLLMENTS_READ: "enrollments.read",
  ENROLLMENTS_WRITE: "enrollments.write",
  ENROLLMENTS_DELETE: "enrollments.delete",

  PAYMENTS_READ: "payments.read",
  PAYMENTS_WRITE: "payments.write",
  PAYMENTS_REFUND: "payments.refund",

  CONTENT_READ: "content.read",
  CONTENT_WRITE: "content.write",
  CONTENT_DELETE: "content.delete",
  SETTINGS_READ: "settings.read",
  SETTINGS_WRITE: "settings.write",
  SITE_SETTINGS_MANAGE: "site-settings.manage",
  GALLERY_MANAGE: "gallery.manage",
  TESTIMONIALS_MANAGE: "testimonials.manage",
  FAQ_MANAGE: "faq.manage",

  ANNOUNCEMENTS_READ: "announcements.read",
  ANNOUNCEMENTS_WRITE: "announcements.write",

  REPORTS_READ: "reports.read",
  AUDIT_LOGS_READ: "audit-logs.read",
} as const;

export type PermissionCode =
  (typeof PERMISSIONS)[keyof typeof PERMISSIONS] | (string & {});

export function isSuperAdmin(user: UserDto | null | undefined): boolean {
  return Boolean(user?.roles?.includes(ROLES.SUPER_ADMIN));
}

export function hasRole(
  user: UserDto | null | undefined,
  role: string,
): boolean {
  if (!user) return false;
  return user.roles.includes(role);
}

export function hasPermission(
  user: UserDto | null | undefined,
  permission: PermissionCode,
): boolean {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;
  return user.permissions.includes(permission);
}

export function hasAnyPermission(
  user: UserDto | null | undefined,
  permissions: PermissionCode[],
): boolean {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;
  return permissions.some((p) => user.permissions.includes(p));
}

export function hasAllPermissions(
  user: UserDto | null | undefined,
  permissions: PermissionCode[],
): boolean {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;
  return permissions.every((p) => user.permissions.includes(p));
}

export function canAccessAdmin(user: UserDto | null | undefined): boolean {
  if (!user) return false;
  if (isSuperAdmin(user) || hasRole(user, ROLES.ADMIN)) return true;
  return user.permissions.length > 0 && !hasRole(user, ROLES.STUDENT);
}

export function getDefaultPortalPath(user: UserDto | null | undefined): string {
  if (!user) return "/login";
  if (isSuperAdmin(user) || hasRole(user, ROLES.ADMIN)) return "/admin";
  if (hasRole(user, ROLES.INSTRUCTOR)) return "/instructor";
  return "/student";
}
