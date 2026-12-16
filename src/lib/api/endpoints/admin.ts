import type {
  EnrollmentDetailDto,
  RecordCashPaymentResult,
  RefundPaymentResult,
  CalculatePriceRequest,
} from "@/types/admissions";
import { apiClient } from "@/lib/api/client";
import type { PagedResult } from "@/types/api";
import type { AuditAction } from "@/types/enums";
import type { GalleryDto } from "@/types/public";
import type {
  AdminCohortDto,
  AdminCourseDto,
  AdminDashboardResponse,
  AdminDiscountDto,
  AdminEnrollmentSummaryDto,
  AdminFaqItemDto,
  AdminInstructorDto,
  AdminPricingPlanDto,
  AdminSessionDto,
  AdminTestimonialDto,
  AdminUserDto,
  AnnouncementResponse,
  AuditLogItemDto,
  ChangeEnrollmentStatusRequest,
  CreateAdminUserRequest,
  CreateAnnouncementRequest,
  CreateCohortRequest,
  CreateCourseRequest,
  CreateCriterionRequest,
  CreateDiscountRequest,
  CreateEnrollmentRequest,
  CreateInstructorRequest,
  CreatePricingPlanRequest,
  CreateRubricRequest,
  CreateSessionRequest,
  CriterionResponse,
  FaqItemTranslationDto,
  OverdueReportResponse,
  PermissionDto,
  PriceBreakdown,
  PublishAnnouncementResponse,
  RecordPaymentRequest,
  RevenueReportResponse,
  RoleDto,
  RubricResponse,
  SiteSettingDto,
  SiteSettingTranslationDto,
  TestimonialTranslationDto,
  UpdateCriterionRequest,
  UpdateRubricRequest,
} from "@/types/admin";

/* ---------------- Dashboard & Reports ---------------- */

export function getAdminDashboard() {
  return apiClient.get<AdminDashboardResponse>("/admin/dashboard");
}

export function getRevenueReport(params?: {
  from?: string;
  to?: string;
  groupBy?: string;
}) {
  return apiClient.get<RevenueReportResponse>("/admin/reports/revenue", {
    params,
  });
}

export function getOverdueReport(page = 1, pageSize = 20) {
  return apiClient.get<OverdueReportResponse>("/admin/reports/overdue", {
    params: { page, pageSize },
  });
}

/* ---------------- Users & Roles ---------------- */

export function listAdminUsers(params?: {
  page?: number;
  pageSize?: number;
  search?: string;
  role?: string;
  isActive?: boolean;
}) {
  return apiClient.get<PagedResult<AdminUserDto>>("/admin/users", { params });
}

export function createAdminUser(payload: CreateAdminUserRequest) {
  return apiClient.post<AdminUserDto>("/admin/users", payload);
}

export function toggleAdminUserStatus(id: string, isActive: boolean) {
  return apiClient.post<void>(`/admin/users/${id}/status`, { isActive });
}

export function updateAdminUserRoles(id: string, roles: string[]) {
  return apiClient.post<void>(`/admin/users/${id}/roles`, { roles });
}

export function listAdminRoles() {
  return apiClient.get<RoleDto[]>("/admin/roles");
}

export function listAdminPermissions() {
  return apiClient.get<PermissionDto[]>("/admin/permissions");
}

export function createAdminRole(payload: {
  name: string;
  description?: string;
  permissions: string[];
}) {
  return apiClient.post<RoleDto>("/admin/roles", payload);
}

export function updateAdminRole(
  id: string,
  payload: { description?: string | null; permissions: string[] },
) {
  return apiClient.put<RoleDto>(`/admin/roles/${id}`, payload);
}

export function deleteAdminRole(id: string) {
  return apiClient.delete(`/admin/roles/${id}`);
}

/* ---------------- Courses ---------------- */

export function listAdminCourses(page = 1, pageSize = 30) {
  return apiClient.get<PagedResult<AdminCourseDto>>("/admin/courses", {
    params: { page, pageSize },
  });
}

export function createAdminCourse(payload: CreateCourseRequest) {
  return apiClient.post<AdminCourseDto>("/admin/courses", payload);
}

export function updateAdminCourse(
  id: string,
  payload: CreateCourseRequest & { displayOrder: number },
) {
  return apiClient.put<AdminCourseDto>(`/admin/courses/${id}`, payload);
}

export function deleteAdminCourse(id: string) {
  return apiClient.delete(`/admin/courses/${id}`);
}

/* ---------------- Course Rubrics & Criteria ---------------- */

export function listCourseRubrics(courseId: string) {
  return apiClient.get<RubricResponse[]>(`/admin/courses/${courseId}/rubrics`);
}

export function createCourseRubric(
  courseId: string,
  payload: CreateRubricRequest,
) {
  return apiClient.post<RubricResponse>(
    `/admin/courses/${courseId}/rubrics`,
    payload,
  );
}

export function updateAdminRubric(id: string, payload: UpdateRubricRequest) {
  return apiClient.put<RubricResponse>(`/admin/rubrics/${id}`, payload);
}

export function deleteAdminRubric(id: string) {
  return apiClient.delete(`/admin/rubrics/${id}`);
}

export function listRubricCriteria(rubricId: string) {
  return apiClient.get<CriterionResponse[]>(
    `/admin/rubrics/${rubricId}/criteria`,
  );
}

export function createRubricCriterion(
  rubricId: string,
  payload: CreateCriterionRequest,
) {
  return apiClient.post<CriterionResponse>(
    `/admin/rubrics/${rubricId}/criteria`,
    payload,
  );
}

export function updateAdminCriterion(
  id: string,
  payload: UpdateCriterionRequest,
) {
  return apiClient.put<CriterionResponse>(`/admin/criteria/${id}`, payload);
}

export function deleteAdminCriterion(id: string) {
  return apiClient.delete(`/admin/criteria/${id}`);
}

export function uploadCourseThumbnail(
  courseId: string,
  file: File,
  onUploadProgress?: (percent: number) => void,
) {
  const formData = new FormData();
  formData.append("File", file);
  return apiClient.upload<AdminCourseDto>(
    `/admin/courses/${courseId}/thumbnail`,
    formData,
    { onUploadProgress },
  );
}

export function deleteCourseThumbnail(courseId: string) {
  return apiClient.delete(`/admin/courses/${courseId}/thumbnail`);
}

export function reorderAdminCourses(ids: string[]) {
  return apiClient.put<AdminCourseDto[]>("/admin/courses/reorder", { ids });
}

/* ---------------- Instructors ---------------- */

export function listAdminInstructors(page = 1, pageSize = 30) {
  return apiClient.get<PagedResult<AdminInstructorDto>>("/admin/instructors", {
    params: { page, pageSize },
  });
}

export function createAdminInstructor(payload: CreateInstructorRequest) {
  return apiClient.post<AdminInstructorDto>("/admin/instructors", payload);
}

export function updateAdminInstructor(
  id: string,
  payload: CreateInstructorRequest,
) {
  return apiClient.put<AdminInstructorDto>(`/admin/instructors/${id}`, payload);
}

export function deleteAdminInstructor(id: string) {
  return apiClient.delete(`/admin/instructors/${id}`);
}

export function uploadInstructorPhoto(
  id: string,
  file: File,
  onUploadProgress?: (percent: number) => void,
) {
  const formData = new FormData();
  formData.append("File", file);
  return apiClient.upload<AdminInstructorDto>(
    `/admin/instructors/${id}/photo`,
    formData,
    { onUploadProgress },
  );
}

export function deleteInstructorPhoto(id: string) {
  return apiClient.delete(`/admin/instructors/${id}/photo`);
}

/* ---------------- Cohorts & Sessions ---------------- */

export function listAdminCohorts(page = 1, pageSize = 30) {
  return apiClient.get<PagedResult<AdminCohortDto>>("/admin/cohorts", {
    params: { page, pageSize },
  });
}

export function createAdminCohort(payload: CreateCohortRequest) {
  return apiClient.post<AdminCohortDto>("/admin/cohorts", payload);
}

export function deleteAdminCohort(id: string) {
  return apiClient.delete(`/admin/cohorts/${id}`);
}

export function listCohortSessions(cohortId: string) {
  return apiClient.get<AdminSessionDto[]>(
    `/admin/cohorts/${cohortId}/sessions`,
  );
}

export function createCohortSession(
  cohortId: string,
  payload: CreateSessionRequest,
) {
  return apiClient.post<AdminSessionDto>(
    `/admin/cohorts/${cohortId}/sessions`,
    payload,
  );
}

export function deleteAdminSession(id: string) {
  return apiClient.delete(`/admin/sessions/${id}`);
}

/* ---------------- Pricing & Calculator ---------------- */

export function listAdminPricingPlans(page = 1, pageSize = 30) {
  return apiClient.get<PagedResult<AdminPricingPlanDto>>(
    "/admin/pricing/plans",
    { params: { page, pageSize } },
  );
}

export function createAdminPricingPlan(payload: CreatePricingPlanRequest) {
  return apiClient.post<AdminPricingPlanDto>("/admin/pricing/plans", payload);
}

export function listAdminDiscounts(page = 1, pageSize = 30) {
  return apiClient.get<PagedResult<AdminDiscountDto>>(
    "/admin/pricing/discounts",
    { params: { page, pageSize } },
  );
}

export function createAdminDiscount(payload: CreateDiscountRequest) {
  return apiClient.post<AdminDiscountDto>("/admin/pricing/discounts", payload);
}

export function calculatePricePreview(payload: CalculatePriceRequest) {
  return apiClient.post<PriceBreakdown>("/admin/pricing/calculate", payload);
}

/* ---------------- Enrollments & Payments ---------------- */

export function listAdminEnrollments(page = 1, pageSize = 20) {
  return apiClient.get<PagedResult<AdminEnrollmentSummaryDto>>(
    "/admin/enrollments",
    { params: { page, pageSize } },
  );
}

export function createAdminEnrollment(payload: CreateEnrollmentRequest) {
  return apiClient.post<EnrollmentDetailDto>("/admin/enrollments", payload);
}

export function changeEnrollmentStatus(
  id: string,
  payload: ChangeEnrollmentStatusRequest,
) {
  return apiClient.patch(`/admin/enrollments/${id}/status`, payload);
}

export function recordCashPayment(
  enrollmentId: string,
  payload: RecordPaymentRequest,
) {
  return apiClient.post<RecordCashPaymentResult>(
    `/admin/enrollments/${enrollmentId}/payments`,
    payload,
  );
}

export function refundPayment(paymentId: string, reason: string) {
  return apiClient.post<RefundPaymentResult>(
    `/admin/payments/${paymentId}/refund`,
    { reason },
  );
}

/* ---------------- CMS ---------------- */

export function listAdminSiteSettings() {
  return apiClient.get<SiteSettingDto[]>("/admin/site-settings");
}

export function createAdminSiteSetting(payload: {
  key: string;
  isPublic: boolean;
  translations: SiteSettingTranslationDto[];
}) {
  return apiClient.post<SiteSettingDto>("/admin/site-settings", payload);
}

export function updateAdminSiteSetting(
  key: string,
  payload: {
    isPublic: boolean;
    valueType?: string | null;
    value?: string | null;
    description?: string | null;
    translations: SiteSettingTranslationDto[];
  },
) {
  return apiClient.put<SiteSettingDto>(
    `/admin/site-settings/${encodeURIComponent(key)}`,
    payload,
  );
}

export function listAdminFaq() {
  return apiClient.get<AdminFaqItemDto[]>("/admin/faq");
}

export function createAdminFaq(payload: {
  isPublished: boolean;
  translations: FaqItemTranslationDto[];
}) {
  return apiClient.post<AdminFaqItemDto>("/admin/faq", payload);
}

export function deleteAdminFaq(id: string) {
  return apiClient.delete(`/admin/faq/${id}`);
}

export function listAdminTestimonials() {
  return apiClient.get<AdminTestimonialDto[]>("/admin/testimonials");
}

export function createAdminTestimonial(payload: {
  authorName: string;
  isPublished: boolean;
  translations: TestimonialTranslationDto[];
}) {
  return apiClient.post<AdminTestimonialDto>("/admin/testimonials", payload);
}

export function deleteAdminTestimonial(id: string) {
  return apiClient.delete(`/admin/testimonials/${id}`);
}

export function listAdminGallery() {
  return apiClient.get<GalleryDto[]>("/admin/gallery");
}

export function uploadAdminGalleryImage(file: File) {
  const formData = new FormData();
  formData.append("File", file);
  return apiClient.upload<GalleryDto>("/admin/gallery", formData);
}

export function deleteAdminGalleryImage(id: string) {
  return apiClient.delete(`/admin/gallery/${id}`);
}

/* ---------------- Announcements & Audit Logs ---------------- */

export function listAdminAnnouncements(page = 1, pageSize = 20) {
  return apiClient.get<PagedResult<AnnouncementResponse>>(
    "/admin/announcements",
    { params: { page, pageSize } },
  );
}

export function createAdminAnnouncement(payload: CreateAnnouncementRequest) {
  return apiClient.post<AnnouncementResponse>("/admin/announcements", payload);
}

export function publishAdminAnnouncement(id: string) {
  return apiClient.post<PublishAnnouncementResponse>(
    `/admin/announcements/${id}/publish`,
  );
}

export function deleteAdminAnnouncement(id: string) {
  return apiClient.delete(`/admin/announcements/${id}`);
}

export function listAdminAuditLogs(params?: {
  entityName?: string;
  action?: AuditAction;
  changedBy?: string;
  page?: number;
  pageSize?: number;
}) {
  return apiClient.get<PagedResult<AuditLogItemDto>>("/admin/audit-logs", {
    params,
  });
}
