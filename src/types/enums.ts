/**
 * Numeric domain enums matching OpenAPI 3.0.4 Swagger schemas
 */

export enum CohortStatus {
  Draft = 0,
  Open = 1,
  InProgress = 2,
  Completed = 3,
  Cancelled = 4,
}

export enum SessionType {
  InPerson = 0,
  Online = 1,
  Hybrid = 2,
}

export enum MaterialType {
  Document = 1,
  Slides = 2,
  Code = 3,
  Other = 4,
}

export enum LatePolicy {
  Reject = 0,
  AllowWithPenalty = 1,
  AllowNoPenalty = 2,
}

export enum SubmissionStatus {
  Draft = 0,
  Submitted = 1,
  Graded = 2,
}

export enum AttendanceStatus {
  Present = 0,
  Absent = 1,
  Late = 2,
  Excused = 3,
}

export enum EnrollmentStatus {
  Active,
  Suspended,
  Completed,
  Cancelled,
}

export enum EnrollmentAction {
  Suspend = 0,
  Reactivate = 1,
  Complete = 2,
  Cancel = 3,
}

export enum InstallmentStatus {
  Pending,
  Paid,
  Overdue,
  Waived,
}

export enum PaymentMethod {
  Cash,
  Gateway,
}

export enum PaymentStatus {
  Completed,
  Refunded,
}

export enum PricingPlanType {
  Full = 1,
  Monthly = 2,
}

export enum DiscountType {
  Percentage = 1,
  FixedAmount = 2,
}

export enum DiscountScope {
  All = 1,
  Course = 2,
  Plan = 3,
  Package = 4,
  Cohort = 5,
}

export enum StackingPolicy {
  Exclusive = 1,
  Stackable = 2,
}

export enum AnnouncementAudienceType {
  All = 0,
  Cohort = 1,
  Role = 2,
}

export enum NotificationType {
  AnnouncementPublished = 0,
  EvaluationPublished = 1,
  AssignmentCreated = 2,
  SubmissionGraded = 3,
  InstallmentDueSoon = 4,
  InstallmentOverdue = 5,
  Admission = 6,
}

export enum AuditAction {
  Created = 0,
  Updated = 1,
  Deleted = 2,
}

export enum DiscountRejectionReason {
  Inactive = 1,
  CouponRequired = 2,
  CodeMismatch = 3,
  NotStarted = 4,
  Expired = 5,
  GlobalLimitReached = 6,
  UserLimitReached = 7,
  NotStackable = 8,
}

export enum EnrollmentRequestStatus {
  Pending,
  Approved,
  Rejected,
  Waitlisted,
  Cancelled,
  Expired,
  Enrolled,
}

export enum RequestKind {
  Course,
  Package,
  Trial,
}

export enum RedemptionStatus {
  Redeemed,
  Reserved,
  Released,
  Reversed,
}
