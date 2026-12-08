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
  Active = 0,
  Suspended = 1,
  Completed = 2,
  Cancelled = 3,
}

export enum EnrollmentAction {
  Activate = 0,
  Suspend = 1,
  Complete = 2,
  Cancel = 3,
}

export enum InstallmentStatus {
  Pending = 0,
  PartiallyPaid = 1,
  Paid = 2,
  Overdue = 3,
}

export enum PaymentMethod {
  Cash = 0,
  Transfer = 1,
}

export enum PaymentStatus {
  Completed = 0,
  Refunded = 1,
}

export enum PricingPlanType {
  Full = 1,
  Installment = 2,
}

export enum DiscountType {
  Percentage = 1,
  FixedAmount = 2,
}

export enum DiscountScope {
  Global = 1,
  Course = 2,
  Cohort = 3,
  Package = 4,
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
  Announcement = 0,
  Payment = 1,
  Assignment = 2,
  Attendance = 3,
  Evaluation = 4,
  System = 5,
}

export enum AuditAction {
  Created = 0,
  Updated = 1,
  Deleted = 2,
}
