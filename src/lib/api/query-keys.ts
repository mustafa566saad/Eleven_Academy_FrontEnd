export const queryKeys = {
  public: {
    siteSettings: (locale: string) => ["public", "site-settings", locale] as const,
    gallery: () => ["public", "gallery"] as const,
    testimonials: (locale: string) => ["public", "testimonials", locale] as const,
    faq: (locale: string) => ["public", "faq", locale] as const,
    courses: (locale: string, filters?: Record<string, unknown>) =>
      ["public", "courses", locale, filters] as const,
    courseDetail: (locale: string, id: string) =>
      ["public", "course", locale, id] as const,
    instructors: (locale: string, page?: number) =>
      ["public", "instructors", locale, page] as const,
  },
  student: {
    enrollments: () => ["me", "enrollments"] as const,
    installments: (enrollmentId: string) =>
      ["me", "enrollments", enrollmentId, "installments"] as const,
    payments: (page?: number) => ["me", "payments", page] as const,
    cohortSessions: (cohortId: string) =>
      ["me", "cohorts", cohortId, "sessions"] as const,
    cohortMaterials: (cohortId: string, page?: number) =>
      ["me", "cohorts", cohortId, "materials", page] as const,
    cohortAssignments: (cohortId: string, page?: number) =>
      ["me", "cohorts", cohortId, "assignments", page] as const,
    cohortAttendance: (cohortId: string) =>
      ["me", "cohorts", cohortId, "attendance"] as const,
    evaluations: (filters?: Record<string, unknown>) =>
      ["me", "evaluations", filters] as const,
    evaluationProgress: (filters?: Record<string, unknown>) =>
      ["me", "evaluations", "progress", filters] as const,
    announcements: (page?: number) => ["me", "announcements", page] as const,
    notifications: (filters?: Record<string, unknown>) =>
      ["me", "notifications", filters] as const,
  },
  instructor: {
    materials: (cohortId: string, page?: number) =>
      ["instructor", "cohorts", cohortId, "materials", page] as const,
    assignments: (cohortId: string, page?: number) =>
      ["instructor", "cohorts", cohortId, "assignments", page] as const,
    submissions: (assignmentId: string, filters?: Record<string, unknown>) =>
      ["instructor", "assignments", assignmentId, "submissions", filters] as const,
    sessionAttendance: (sessionId: string) =>
      ["instructor", "sessions", sessionId, "attendance"] as const,
    evaluations: (cohortId: string, filters?: Record<string, unknown>) =>
      ["instructor", "cohorts", cohortId, "evaluations", filters] as const,
  },
  admin: {
    dashboard: () => ["admin", "dashboard"] as const,
    users: (filters?: Record<string, unknown>) =>
      ["admin", "users", filters] as const,
    roles: () => ["admin", "roles"] as const,
    permissions: () => ["admin", "permissions"] as const,
    courses: (filters?: Record<string, unknown>) =>
      ["admin", "courses", filters] as const,
    instructors: (filters?: Record<string, unknown>) =>
      ["admin", "instructors", filters] as const,
    cohorts: (filters?: Record<string, unknown>) =>
      ["admin", "cohorts", filters] as const,
    enrollments: (filters?: Record<string, unknown>) =>
      ["admin", "enrollments", filters] as const,
    auditLogs: (filters?: Record<string, unknown>) =>
      ["admin", "audit-logs", filters] as const,
  },
};
