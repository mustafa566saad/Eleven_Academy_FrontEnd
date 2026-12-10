import type {
  AttendanceStatus,
  CohortStatus,
  EnrollmentStatus,
  LatePolicy,
  MaterialType,
  SubmissionStatus,
} from "./enums";

/**
 * Instructor Portal DTOs matching OpenAPI 3.0.4 Swagger schemas
 */

export interface CohortSummaryDto {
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
}

/* ---------------- Materials ---------------- */

export interface MaterialDto {
  id: string;
  cohortId: string;
  title: string | null;
  description: string | null;
  type: MaterialType;
  originalFileName: string | null;
  sizeBytes: number;
  displayOrder: number;
  fileUrl: string | null;
  uploadedBy: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface UpdateMaterialRequest {
  title: string;
  description?: string | null;
  type: MaterialType;
  displayOrder: number;
}

/* ---------------- Assignments & Submissions ---------------- */

export interface AssignmentAttachmentDto {
  id: string;
  originalFileName: string | null;
  sizeBytes: number;
  fileUrl: string | null;
  createdAt: string;
}

export interface AssignmentSummaryDto {
  id: string;
  cohortId: string;
  title: string | null;
  description: string | null;
  dueDate: string;
  maxScore: number;
  latePolicy: LatePolicy;
  penaltyPercentPerDay: number;
  maxPenaltyPercent: number;
  maxAttempts: number | null;
  attachmentsCount: number;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface AssignmentDetailDto extends Omit<AssignmentSummaryDto, "attachmentsCount"> {
  attachments: AssignmentAttachmentDto[] | null;
}

export interface CreateAssignmentRequest {
  title: string;
  description?: string | null;
  dueDate: string;
  maxScore?: number | null;
  latePolicy: LatePolicy;
  penaltyPercentPerDay?: number | null;
  maxPenaltyPercent?: number | null;
  maxAttempts?: number | null;
}

export type UpdateAssignmentRequest = CreateAssignmentRequest;

export interface InstructorSubmissionSummaryDto {
  id: string;
  assignmentId: string;
  studentId: string;
  studentDisplayName: string | null;
  attemptNumber: number;
  submittedAt: string | null;
  isLate: boolean;
  status: SubmissionStatus;
  score: number | null;
  penaltyPercent: number | null;
  finalScore: number | null;
  gradedAt: string | null;
}

export interface InstructorEarlierAttemptDto {
  id: string;
  attemptNumber: number;
  submittedAt: string | null;
  isLate: boolean;
  status: SubmissionStatus;
  score: number | null;
  penaltyPercent: number | null;
  finalScore: number | null;
  gradedAt: string | null;
}

export interface SubmissionAttachmentDto {
  id: string;
  originalFileName: string | null;
  sizeBytes: number;
  fileUrl: string | null;
  createdAt: string;
}

export interface InstructorSubmissionDetailDto {
  id: string;
  assignmentId: string;
  cohortId: string;
  studentId: string;
  studentDisplayName: string | null;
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
  gradedBy: string | null;
  attachments: SubmissionAttachmentDto[] | null;
  earlierAttempts: InstructorEarlierAttemptDto[] | null;
}

export interface GradeSubmissionRequest {
  score: number;
  feedback?: string | null;
}

/* ---------------- Attendance ---------------- */

export interface SessionRosterItemDto {
  studentId: string;
  studentName: string | null;
  recordId: string | null;
  status: AttendanceStatus;
  notes: string | null;
}

export interface SessionRosterDto {
  sessionId: string;
  cohortId: string;
  isTaken: boolean;
  canMark: boolean;
  windowClosesAt: string | null;
  items: SessionRosterItemDto[] | null;
}

export interface BulkAttendanceEntryRequest {
  studentId: string;
  status: AttendanceStatus;
  notes?: string | null;
}

export interface BulkMarkAttendanceRequest {
  entries: BulkAttendanceEntryRequest[];
}

export interface AttendanceCounts {
  present: number;
  absent: number;
  late: number;
  excused: number;
  total: number;
}

export interface BulkMarkAttendanceResultDto {
  sessionId: string;
  counts: AttendanceCounts;
  created: number;
  updated: number;
  unchanged: number;
}

export interface UpdateAttendanceRequest {
  status: AttendanceStatus;
  notes?: string | null;
}

export interface AttendanceRecordDto {
  id: string;
  sessionId: string;
  studentId: string;
  status: AttendanceStatus;
  notes: string | null;
  markedBy: string | null;
  markedAt: string;
  updatedBy: string | null;
  updatedAt: string | null;
}

/* ---------------- Evaluations ---------------- */

export interface CohortCriterionLookupDto {
  id: string;
  name: string | null;
  description: string | null;
  maxScore: number;
  displayOrder: number;
}

export interface CohortRubricLookupDto {
  id: string;
  name: string | null;
  description: string | null;
  criteria: CohortCriterionLookupDto[] | null;
}

export interface CohortEvaluableStudentDto {
  studentId: string;
  fullName: string | null;
  enrollmentStatus: EnrollmentStatus;
}

export interface ScoreInputDto {
  criterionId: string;
  score: number;
  comment?: string | null;
}

export interface CreateEvaluationRequest {
  cohortId: string;
  studentId: string;
  rubricId: string;
  evaluationDate: string;
  comments?: string | null;
  isVisible: boolean;
  scores: ScoreInputDto[];
}

export interface UpdateEvaluationRequest {
  evaluationDate: string;
  comments?: string | null;
  isVisible: boolean;
  rowVersion?: string | null;
  scores: ScoreInputDto[];
}

export interface EvaluationScoreResponse {
  criterionId: string;
  criterionName: string | null;
  maxScore: number;
  score: number;
  comment: string | null;
}

export interface EvaluationDetailResponse {
  id: string;
  cohortId: string;
  studentId: string;
  studentName: string | null;
  rubricId: string;
  rubricName: string | null;
  evaluatorUserId: string | null;
  evaluationDate: string;
  comments: string | null;
  isVisible: boolean;
  publishedAt: string | null;
  overallPercentage: number | null;
  scores: EvaluationScoreResponse[] | null;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string | null;
}

export interface InstructorEvaluationListItemDto {
  id: string;
  studentId: string;
  studentName: string | null;
  rubricId: string;
  rubricName: string | null;
  evaluationDate: string;
  isVisible: boolean;
  publishedAt: string | null;
  overallPercentage: number | null;
  createdAt: string;
}
