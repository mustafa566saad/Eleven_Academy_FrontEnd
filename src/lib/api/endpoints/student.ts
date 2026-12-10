import { apiClient } from "@/lib/api/client";
import type { PagedResult } from "@/types/api";
import type {
  EvaluationProgressResponse,
  StudentAnnouncementItemDto,
  StudentAssignmentDto,
  StudentCohortAttendanceDto,
  StudentCohortSessionDto,
  StudentEnrollmentDto,
  StudentEnrollmentInstallmentsDto,
  StudentEvaluationDetailDto,
  StudentEvaluationListItemDto,
  StudentMaterialDto,
  StudentNotificationsResponse,
  StudentPaymentDto,
  StudentSubmissionDetailDto,
} from "@/types/student";

/* ---------------- Enrollments & Payments ---------------- */

export function getMyEnrollments() {
  return apiClient.get<StudentEnrollmentDto[]>("/me/enrollments");
}

export function getMyEnrollmentInstallments(enrollmentId: string) {
  return apiClient.get<StudentEnrollmentInstallmentsDto>(
    `/me/enrollments/${enrollmentId}/installments`
  );
}

export function getMyPayments(page = 1, pageSize = 15) {
  return apiClient.get<PagedResult<StudentPaymentDto>>("/me/payments", {
    params: { page, pageSize },
  });
}

/* ---------------- Cohort Workspace ---------------- */

export function getMyCohortSessions(cohortId: string) {
  return apiClient.get<StudentCohortSessionDto[]>(
    `/me/cohorts/${cohortId}/sessions`
  );
}

export function getMyCohortMaterials(
  cohortId: string,
  page = 1,
  pageSize = 20
) {
  return apiClient.get<PagedResult<StudentMaterialDto>>(
    `/me/cohorts/${cohortId}/materials`,
    { params: { page, pageSize } }
  );
}

export function getMyCohortAssignments(
  cohortId: string,
  page = 1,
  pageSize = 20
) {
  return apiClient.get<PagedResult<StudentAssignmentDto>>(
    `/me/cohorts/${cohortId}/assignments`,
    { params: { page, pageSize } }
  );
}

export function getMyAssignmentSubmissions(assignmentId: string) {
  return apiClient.get<StudentSubmissionDetailDto[]>(
    `/me/assignments/${assignmentId}/submissions`
  );
}

export function submitMyAssignment(
  assignmentId: string,
  payload: { responseText?: string; files: File[] }
) {
  const formData = new FormData();
  if (payload.responseText?.trim()) {
    formData.append("ResponseText", payload.responseText.trim());
  }
  for (const file of payload.files) {
    formData.append("Files", file);
  }
  return apiClient.upload<StudentSubmissionDetailDto>(
    `/me/assignments/${assignmentId}/submissions`,
    formData
  );
}

/* ---------------- Attendance ---------------- */

export function getMyCohortAttendance(
  cohortId: string,
  params?: { from?: string; to?: string }
) {
  return apiClient.get<StudentCohortAttendanceDto>(
    `/me/cohorts/${cohortId}/attendance`,
    { params }
  );
}

/* ---------------- Evaluations & Progress ---------------- */

export function getMyEvaluations(params?: {
  cohortId?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}) {
  return apiClient.get<PagedResult<StudentEvaluationListItemDto>>(
    "/me/evaluations",
    {
      params: {
        cohortId: params?.cohortId,
        from: params?.from,
        to: params?.to,
        page: params?.page ?? 1,
        pageSize: params?.pageSize ?? 20,
      },
    }
  );
}

export function getMyEvaluationDetail(id: string) {
  return apiClient.get<StudentEvaluationDetailDto>(`/me/evaluations/${id}`);
}

export function getMyEvaluationProgress(params?: {
  cohortId?: string;
  from?: string;
  to?: string;
}) {
  return apiClient.get<EvaluationProgressResponse>(
    "/me/evaluations/progress",
    { params }
  );
}

/* ---------------- Announcements & Notifications ---------------- */

export function getMyAnnouncements(params?: {
  cohortId?: string;
  page?: number;
  pageSize?: number;
}) {
  return apiClient.get<PagedResult<StudentAnnouncementItemDto>>(
    "/me/announcements",
    {
      params: {
        cohortId: params?.cohortId,
        page: params?.page ?? 1,
        pageSize: params?.pageSize ?? 20,
      },
    }
  );
}

export function getMyNotifications(params?: {
  isRead?: boolean;
  page?: number;
  pageSize?: number;
}) {
  return apiClient.get<StudentNotificationsResponse>("/me/notifications", {
    params: {
      isRead: params?.isRead,
      page: params?.page ?? 1,
      pageSize: params?.pageSize ?? 20,
    },
  });
}

export function markNotificationRead(id: string) {
  return apiClient.patch<void>(`/me/notifications/${id}/read`, undefined, {
    responseType: "void",
  });
}

export function markAllNotificationsRead() {
  return apiClient.post<void>("/me/notifications/read-all", undefined, {
    responseType: "void",
  });
}
