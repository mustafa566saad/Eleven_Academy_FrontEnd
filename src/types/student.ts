import type {
  AnnouncementAudienceType,
  AttendanceStatus,
  EnrollmentStatus,
  InstallmentStatus,
  LatePolicy,
  MaterialType,
  NotificationType,
  PaymentMethod,
  PaymentStatus,
  SessionType,
  SubmissionStatus,
} from "./enums";
import type { AssignmentAttachmentDto } from "./instructor";

/**
 * Student Portal (/api/v1/me/...) DTOs matching OpenAPI 3.0.4 Swagger schemas
 */

export interface StudentEnrollmentDto {
  id: string;
  cohortId: string;
  cohortCode: string | null;
  courseId: string;
  planId: string | null;
  planName: string | null;
  status: EnrollmentStatus;
  totalAmount: number;
  paidAmount: number;
  outstanding: number;
  enrolledAt: string;
}

export interface EnrollmentBalance {
  totalAmount: number;
  paidAmount: number;
  outstanding: number;
  overdueAmount: number;
  overdueCount: number;
}

export interface StudentInstallmentDto {
  id: string;
  sequence: number;
  dueDate: string;
  amount: number;
  paidAmount: number;
  remaining: number;
  status: InstallmentStatus;
  effectiveStatus: InstallmentStatus;
}

export interface StudentEnrollmentInstallmentsDto {
  enrollmentId: string;
  balance: EnrollmentBalance;
  installments: StudentInstallmentDto[] | null;
}

export interface StudentPaymentAllocationDto {
  installmentId: string;
  amount: number;
}

export interface StudentPaymentDto {
  id: string;
  enrollmentId: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  receivedAt: string;
  refundedAt: string | null;
  allocations: StudentPaymentAllocationDto[] | null;
}

export interface StudentCohortSessionDto {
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

export interface StudentMaterialDto {
  id: string;
  title: string | null;
  description: string | null;
  type: MaterialType;
  fileName: string | null;
  sizeBytes: number;
  url: string | null;
  createdAt: string;
}

export interface StudentAssignmentLatePolicyDto {
  policy: LatePolicy;
  penaltyPercentPerDay: number;
  maxPenaltyPercent: number;
}

export interface StudentLatestSubmissionDto {
  id: string;
  attemptNumber: number;
  submittedAt: string | null;
  isLate: boolean;
  status: SubmissionStatus;
  finalScore: number | null;
  attemptsUsed: number;
  maxAttempts: number | null;
  canResubmit: boolean;
}

export interface StudentAssignmentDto {
  id: string;
  cohortId: string;
  title: string | null;
  description: string | null;
  dueDate: string;
  maxScore: number;
  maxAttempts: number | null;
  latePolicy: StudentAssignmentLatePolicyDto | null;
  attachments: AssignmentAttachmentDto[] | null;
  mySubmission: StudentLatestSubmissionDto | null;
}

export interface StudentSubmissionAttachmentDto {
  id: string;
  originalFileName: string | null;
  sizeBytes: number;
  fileUrl: string | null;
  createdAt: string;
}

export interface StudentSubmissionDetailDto {
  id: string;
  assignmentId: string;
  cohortId: string;
  attemptNumber: number;
  status: SubmissionStatus;
  responseText: string | null;
  submittedAt: string | null;
  isLate: boolean;
  score: number | null;
  penaltyPercent: number | null;
  finalScore: number | null;
  feedback: string | null;
  gradedAt: string | null;
  attachments: StudentSubmissionAttachmentDto[] | null;
}

export interface StudentAttendanceItemDto {
  sessionId: string;
  sessionTitle: string | null;
  startsAt: string;
  status: AttendanceStatus;
}

export interface StudentAttendanceSummaryBlockDto {
  present: number;
  absent: number;
  late: number;
  excused: number;
  percentage: number | null;
}

export interface StudentCohortAttendanceDto {
  cohortId: string;
  items: StudentAttendanceItemDto[] | null;
  summary: StudentAttendanceSummaryBlockDto;
}

export interface StudentEvaluationListItemDto {
  id: string;
  cohortId: string;
  cohortCode: string | null;
  courseTitle: string | null;
  rubricName: string | null;
  evaluationDate: string;
  publishedAt: string | null;
  overallPercentage: number | null;
  comments: string | null;
}

export interface StudentEvaluationScoreDto {
  criterionId: string;
  criterionName: string | null;
  maxScore: number;
  score: number;
  comment: string | null;
}

export interface StudentEvaluationDetailDto {
  id: string;
  cohortId: string;
  cohortCode: string | null;
  courseTitle: string | null;
  rubricName: string | null;
  evaluatorName: string | null;
  evaluationDate: string;
  comments: string | null;
  publishedAt: string | null;
  overallPercentage: number | null;
  scores: StudentEvaluationScoreDto[] | null;
}

export interface ProgressPointDto {
  date: string;
  score: number;
}

export interface CriterionProgressDto {
  criterionId: string;
  criterionName: string | null;
  maxScore: number;
  dataPoints: ProgressPointDto[] | null;
}

export interface EvaluationProgressResponse {
  series: CriterionProgressDto[] | null;
}

export interface StudentAnnouncementItemDto {
  id: string;
  title: string | null;
  body: string | null;
  audienceType: AnnouncementAudienceType;
  audienceCohortId: string | null;
  audienceRoleName: string | null;
  publishedAt: string | null;
}

export interface NotificationItemDto {
  id: string;
  title: string | null;
  message: string | null;
  type: NotificationType;
  relatedEntityId: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface StudentNotificationsResponse {
  items: NotificationItemDto[] | null;
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  unreadCount: number;
}
