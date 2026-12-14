import type {
  AnnouncementAudienceType,
  AuditAction,
  CohortStatus,
  DiscountScope,
  DiscountType,
  EnrollmentAction,
  EnrollmentStatus,
  PricingPlanType,
  SessionType,
  StackingPolicy,
} from "./enums";
import type { CourseTranslationDto, InstructorTranslationDto } from "./admin-translations";

/* ---------------- Dashboard & Reports ---------------- */

export interface CohortFillRateDto {
  cohortId: string;
  cohortCode: string | null;
  courseTitle: string | null;
  enrolledCount: number;
  capacity: number | null;
  fillRatePercentage: number | null;
}

export interface AdminDashboardResponse {
  activeStudentCount: number;
  activeEnrollmentCount: number;
  totalRevenueCollected: number;
  outstandingBalance: number;
  overdueInstallmentCount: number;
  currency: string | null;
  cohortFillRates: CohortFillRateDto[] | null;
}

export interface RevenuePeriodDto {
  periodKey: string | null;
  periodStart: string;
  periodEnd: string;
  revenue: number;
  paymentCount: number;
}

export interface RevenueReportResponse {
  totalRevenue: number;
  paymentCount: number;
  currency: string | null;
  from: string;
  to: string;
  groupBy: string | null;
  periods: RevenuePeriodDto[] | null;
}

export interface OverdueInstallmentItemDto {
  installmentId: string;
  enrollmentId: string;
  sequenceNumber: number;
  studentId: string;
  studentName: string | null;
  studentEmail: string | null;
  studentPhone: string | null;
  cohortId: string;
  cohortCode: string | null;
  dueDate: string;
  amount: number;
  paidAmount: number;
  remainingAmount: number;
  daysOverdue: number;
}

export interface OverdueReportResponse {
  totalOverdueAmount: number;
  totalCount: number;
  page: number;
  pageSize: number;
  items: OverdueInstallmentItemDto[] | null;
}

/* ---------------- Users & Roles ---------------- */

export interface AdminUserDto {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  isActive: boolean;
  roles: string[] | null;
  createdAt: string;
}

export interface CreateAdminUserRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  roles: string[];
}

export interface RoleDto {
  id: string;
  name: string | null;
  description: string | null;
  isSystem: boolean;
  userCount: number;
  permissions: string[] | null;
}

export interface PermissionDto {
  id: string;
  code: string | null;
  description: string | null;
  module: string | null;
}

/* ---------------- Catalog: Courses, Instructors, Cohorts, Sessions ---------------- */

export interface AdminCourseDto {
  id: string;
  slug: string | null;
  thumbnailKey: string | null;
  thumbnailUrl: string | null;
  displayOrder: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string | null;
  translations: CourseTranslationDto[] | null;
}

export interface CreateCourseRequest {
  slug: string;
  isPublished: boolean;
  displayOrder?: number | null;
  translations: CourseTranslationDto[];
}

export interface AdminInstructorDto {
  id: string;
  userId: string | null;
  photoKey: string | null;
  photoUrl: string | null;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string | null;
  translations: InstructorTranslationDto[] | null;
}

export interface CreateInstructorRequest {
  userId?: string | null;
  displayOrder?: number | null;
  isActive: boolean;
  translations: InstructorTranslationDto[];
}

export interface AdminCohortDto {
  id: string;
  courseId: string;
  code: string | null;
  startDate: string;
  endDate: string;
  capacity: number | null;
  enrolledCount: number;
  availableSeats: number | null;
  status: CohortStatus;
  location: string | null;
  notes: string | null;
  createdAt: string;
}

export interface CreateCohortRequest {
  courseId: string;
  code: string;
  startDate: string;
  endDate: string;
  capacity?: number | null;
  status: CohortStatus;
  location?: string | null;
  notes?: string | null;
}

export interface AdminSessionDto {
  id: string;
  cohortId: string;
  title: string | null;
  description: string | null;
  type: SessionType;
  startsAt: string;
  endsAt: string;
  meetingLink: string | null;
  room: string | null;
  displayOrder: number;
}

export interface CreateSessionRequest {
  title: string;
  description?: string | null;
  type: SessionType;
  startsAt: string;
  endsAt: string;
  meetingLink?: string | null;
  room?: string | null;
  displayOrder?: number | null;
}

/* ---------------- Pricing: Plans, Packages, Discounts ---------------- */

export interface AdminPricingPlanDto {
  id: string;
  courseId: string;
  name: string | null;
  type: PricingPlanType;
  price: number;
  discountedPrice: number | null;
  installmentsCount: number;
  installmentAmount: number | null;
  dueDayOfMonth: number | null;
  isActive: boolean;
}

export interface CreatePricingPlanRequest {
  courseId: string;
  name: string;
  type: PricingPlanType;
  price: number;
  discountedPrice?: number | null;
  installmentsCount?: number | null;
  installmentAmount?: number | null;
  dueDayOfMonth?: number | null;
  isActive: boolean;
}

export interface AdminDiscountDto {
  id: string;
  code: string | null;
  name: string | null;
  type: DiscountType;
  value: number;
  scope: DiscountScope;
  globalLimit: number | null;
  usageCount: number;
  isActive: boolean;
  stacking: StackingPolicy;
}

export interface CreateDiscountRequest {
  code?: string | null;
  name: string;
  type: DiscountType;
  value: number;
  scope: DiscountScope;
  globalLimit?: number | null;
  isActive: boolean;
  stacking: StackingPolicy;
}

export interface PriceBreakdown {
  subtotal: number;
  discountTotal: number;
  total: number;
  planType: PricingPlanType;
  installments: number[] | null;
  currency: string | null;
}

/* ---------------- Enrollments & Payments ---------------- */

export interface AdminEnrollmentSummaryDto {
  id: string;
  studentId: string;
  studentName: string | null;
  studentEmail: string | null;
  cohortId: string;
  cohortCode: string | null;
  planId: string;
  planName: string | null;
  status: EnrollmentStatus;
  totalAmount: number;
  paidAmount: number;
  outstanding: number;
  enrolledAt: string;
}

export interface CreateEnrollmentRequest {
  studentId: string;
  cohortId: string;
  planId: string;
  couponCodes?: string[] | null;
  firstDueDate?: string | null;
  notes?: string | null;
}

export interface ChangeEnrollmentStatusRequest {
  action: EnrollmentAction;
  reason?: string | null;
}

export interface RecordPaymentRequest {
  amount: number;
  notes?: string | null;
  clientRequestId?: string | null;
}

/* ---------------- CMS: Site Settings, FAQ, Testimonials, Gallery ---------------- */

export interface SiteSettingTranslationDto {
  languageCode: string;
  value: string;
}

export interface SiteSettingDto {
  id: string;
  key: string | null;
  valueType: string | null;
  value: string | null;
  isPublic: boolean;
  description: string | null;
  translations: SiteSettingTranslationDto[] | null;
}

export interface FaqItemTranslationDto {
  languageCode: string;
  question: string;
  answer: string;
}

export interface AdminFaqItemDto {
  id: string;
  question: string | null;
  answer: string | null;
  displayOrder: number;
  isPublished: boolean;
  translations: FaqItemTranslationDto[] | null;
}

export interface TestimonialTranslationDto {
  languageCode: string;
  content: string;
  authorTitle?: string | null;
}

export interface AdminTestimonialDto {
  id: string;
  authorName: string | null;
  authorTitle: string | null;
  content: string | null;
  displayOrder: number;
  isPublished: boolean;
  translations: TestimonialTranslationDto[] | null;
}

/* ---------------- Announcements & Audit Logs ---------------- */

export interface AnnouncementResponse {
  id: string;
  title: string | null;
  body: string | null;
  audienceType: AnnouncementAudienceType;
  audienceCohortId: string | null;
  audienceRoleName: string | null;
  isPublished: boolean;
  publishedAt: string | null;
  createdAt: string;
}

export interface CreateAnnouncementRequest {
  title: string;
  body: string;
  audienceType: AnnouncementAudienceType;
  audienceCohortId?: string | null;
  audienceRoleName?: string | null;
}

export interface PublishAnnouncementResponse {
  announcement: AnnouncementResponse;
  recipientsCount: number;
}

export interface AuditLogItemDto {
  id: number;
  entityName: string | null;
  entityId: string | null;
  action: AuditAction;
  oldValues: string | null;
  newValues: string | null;
  changedBy: string | null;
  occurredAt: string;
  ipAddress: string | null;
}

/* ---------------- Rubrics & Criteria ---------------- */

export interface RubricResponse {
  id: string;
  courseId: string;
  name: string | null;
  description: string | null;
  isActive: boolean;
  criteriaCount: number;
  createdAt: string;
  updatedAt: string | null;
}

export interface CreateRubricRequest {
  name: string;
  description?: string | null;
  isActive: boolean;
}

export type UpdateRubricRequest = CreateRubricRequest;

export interface CriterionTranslationDto {
  languageCode: string;
  name: string;
  description?: string | null;
}

export interface CriterionResponse {
  id: string;
  rubricId: string;
  maxScore: number;
  isActive: boolean;
  displayOrder: number;
  hasScores: boolean;
  translations: CriterionTranslationDto[] | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface CreateCriterionRequest {
  maxScore: number;
  isActive: boolean;
  translations: CriterionTranslationDto[];
}

export type UpdateCriterionRequest = CreateCriterionRequest;
