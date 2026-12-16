# Eleven Academy backend implementation prompt

Act as the senior .NET backend engineer for the existing Eleven Academy project. Implement **enrollment requests, admissions, free trial bookings and advanced promo codes** end to end in the backend repository. Deliver working code, migrations, tests, an updated OpenAPI contract and a frontend integration guide. Keep the frontend repository unchanged.

## 1. Inspect the project and preserve compatibility

Read the repository instructions first. Trace the existing domain model, database mappings, migrations, API versioning, authentication, roles, permissions, localization, pricing, discounts, packages, enrollments, payments, refunds, notifications, audit logs, background jobs and tests. Summarize the relevant findings and then implement the feature. If work has already started, extend it in place.

Use the existing architecture and naming conventions. Build on the existing discount entity and pricing calculator. Keep one set of pricing rules for the student preview, admin preview, direct admin enrollment and enrollment requests. Reuse payment processing, installment generation and notification delivery. Keep all current clients working, including direct admin enrollment without a request and existing discounts without a code.

The current frontend uses these routes under `/api/v1`. Verify the actual backend contracts before editing them.

- `GET, POST /admin/pricing/plans`
- `GET, POST /admin/pricing/discounts`
- `POST /admin/pricing/calculate` with `planId` and optional `couponCodes`
- `GET, POST /admin/enrollments` with creation fields `studentId`, `cohortId`, `planId`, optional `couponCodes`, `firstDueDate` and `notes`
- `PATCH /admin/enrollments/{id}/status`
- `POST /admin/enrollments/{id}/payments` with `amount`, optional `notes` and `clientRequestId`
- `POST /admin/payments/{id}/refund`
- `GET /me/enrollments`, `GET /me/enrollments/{id}/installments`, `GET /me/payments` and `GET /me/notifications`

Preserve existing enum values and meanings. The frontend currently expects:

- `EnrollmentStatus` — Active 0, Suspended 1, Completed 2, Cancelled 3
- `PricingPlanType` — Full 1, Installment 2
- `DiscountType` — Percentage 1, FixedAmount 2
- `DiscountScope` — Global 1, Course 2, Cohort 3, Package 4
- `StackingPolicy` — Exclusive 1, Stackable 2

If the backend differs, preserve the deployed API contract and document the exact mapping. Do not silently renumber existing values.

## 2. Student and admissions workflow

1. A visitor selects a published course or package and sees eligible cohorts, schedules, instructors, locations, pricing plans, availability and waitlist eligibility.
2. An authenticated student selects a cohort and a compatible plan or package. The student may enter, replace or remove a promo code before submitting. Return an immediate server-calculated price preview on each preview request.
3. The student submits the selected option and accepted quote, tracks progress, reads the decision and can cancel an eligible request.
4. An authorized administrator reviews requests, approves, rejects with a reason, waitlists or cancels them. Approval reserves a place for a limited time.
5. Confirmed payment activates the enrollment according to the plan. An approved free program or valid zero-balance enrollment requires no payment.
6. Notify all relevant parties and record the history. Keep the existing admin-created enrollment flow available.

## 3. Enrollment request model

Add a distinct enrollment request aggregate and status history using existing conventions. Include the following data where applicable:

- ID, unique human-readable request number, student, course, cohort, plan, optional package, request type, status and linked enrollment ID or IDs.
- Student notes, private admin notes, student-visible rejection or cancellation reason.
- Applied coupon codes, discount references, subtotal, discount total, final total, currency, installment breakdown, amount required for activation and accepted pricing snapshot.
- Creation, update, review, approval, cancellation and payment deadline timestamps, reviewer, concurrency protection and idempotency reference.
- History with previous status, new status, actor, timestamp and reason. Separate private history from student-visible history.

Use a separate `EnrollmentRequestStatus` with the following transitions:

| Current status | Allowed next statuses |
| --- | --- |
| Pending | Approved, Rejected, Waitlisted, Cancelled |
| Waitlisted | Approved, Rejected, Cancelled |
| Approved | Enrolled, Cancelled when permitted, Expired |
| Rejected, Cancelled, Expired, Enrolled | Terminal for this request |

Reject invalid transitions. Allow a fresh request after rejection, cancellation or expiration when eligible. Prevent multiple open requests for the same student and cohort and prevent enrollment of an already enrolled student. Keep the waitlist in FIFO order and make positions or priority available to the reviewer.

## 4. Capacity, payments and free trials

- Accept requests for open, eligible cohorts only. Respect unlimited capacity. Pending and waitlisted requests do not reserve seats. Approved requests hold seats. Enrolled students consume seats. Count each seat once across all flows, including direct admin enrollment.
- Make the payment deadline configurable. Use 48 hours after approval as the proposed default unless an existing business rule takes precedence. Release unpaid reservations on permitted cancellation or expiry. Notify administrators when seats become available to waitlisted students.
- Use a durable, retry-safe expiration process compatible with the project. Recover after restart. Exclude expired holds from availability calculations even if a worker runs late.
- Integrate the pending-payment stage with the existing enrollment and payment model. Provide a documented way for an administrator to record payment against an approved request before activation. If a provisional enrollment is needed, prevent early access to materials and avoid double-counting capacity. Preserve existing status semantics.
- For full payment, activate after confirmed payment of the required total. For installments, activate after the required first installment is confirmed under the existing rules. Generate the installment schedule exactly once. Link the request and enrollment, convert reservations into actual usage, transition to Enrolled, grant access and notify the student.
- Respect existing accounting and refund rules. If money was received before cancellation or expiry, reconcile the payment explicitly. Preserve payment history and prevent silent loss of a partial payment. Resolve races between payment confirmation, cancellation and expiration consistently.
- Free trials and bootcamps use a short booking flow for an eligible published session or cohort. Do not require a paid plan, coupon, payment or unnecessary installments. Enforce capacity and duplicate-booking rules. Grant access only to the relevant trial activities. Support the same review, tracking and notification flow.
- Keep existing payment methods. Do not introduce an external payment gateway.

## 5. Advanced promo codes — required scope

### 5.1 Admin creation and editing

Extend the existing discount model, DTOs, validation and services. Support all of the following:

1. A unique promo code, display name, percentage or fixed-amount discount and value. Keep the existing optional-code behavior for automatic discounts. Require a nonblank code for a code-based promotion.
2. Optional start and end timestamps, stored in UTC. Accept an explicit offset and document the conversion for the Cairo-based UI. The start is inclusive and the end is exclusive. Validate that the end follows the start.
3. Optional global usage limit and optional per-student usage limit. Allow a single use per student even if the global limit is larger. Null means unlimited for optional limits. Explicit limits must be positive integers.
4. Targeting by Global, Course, Cohort or Package using existing scope values. Validate the referenced target and reject inconsistent combinations. Support selecting eligible targets within a scope, using the existing relationship model where possible.
5. Independent student targeting. An admin can restrict a code to one student or an explicit set of students, in addition to the course, cohort or package restriction. An unrestricted audience means all otherwise eligible students. Do not interpret an accidentally empty restricted list as unrestricted. Resolve students by stable IDs.
6. An optional maximum monetary discount per application, especially for percentage codes. Calculate the percentage on the eligible amount and apply the cap. Never discount more than the eligible balance or produce a negative total.
7. Enable, disable and reactivate a code without deleting its audit history or resetting usage. Reactivation still respects dates and limits. Report effective availability separately from the manual active flag.
8. Exclusive or stackable behavior using the existing stacking policy. Document the order of discounts, interactions with plan discounts and packages, rounding and the eligible base. Never apply the same normalized code twice in one purchase.
9. Per-code statistics and a paginated redemption history for authorized admins.

Normalize codes consistently on creation, editing, lookup and redemption. Trim surrounding whitespace and make comparisons case-insensitive. Enforce uniqueness for nonempty normalized codes in the database. Inspect legacy collisions before migration and provide a safe resolution plan if any exist. Never silently merge or delete old codes.

Percentage values must be greater than 0 and no more than 100. Fixed amounts and monetary caps must be positive and currency-compatible. Use decimal arithmetic and existing currency precision. Treat a value of 20 as 20% in the API examples and document any existing representation differences.

Keep existing fields working, including `code`, `name`, `type`, `value`, `scope`, `globalLimit`, `usageCount`, `isActive` and `stacking`. Make new fields backward compatible. The current admin form sends Global scope and Exclusive stacking by default. Preserve both when supplied.

Example of a proposed extended creation payload. Use the actual project naming and publish the final payload in Swagger:

```json
{
  "code": "ELEVEN20",
  "name": "20% off the selected course",
  "type": 1,
  "value": 20,
  "scope": 2,
  "courseIds": ["11111111-1111-4111-8111-111111111111"],
  "eligibleStudentIds": ["22222222-2222-4222-8222-222222222222"],
  "startsAt": "2027-01-01T00:00:00Z",
  "endsAt": "2027-02-01T00:00:00Z",
  "globalLimit": 100,
  "perStudentLimit": 1,
  "maxDiscountAmount": 300,
  "isActive": true,
  "stacking": 1
}
```

These values are examples for tests and documentation only. For a 1,000 EGP eligible price this code saves 200 EGP and the student pays 800 EGP. For 2,000 EGP it saves 300 EGP because of the cap, leaving 1,700 EGP.

### 5.2 Promo code reservation and redemption

Use one source of truth for usage across enrollment requests and direct admin enrollments. Keep an auditable record per discount application, linked to the student, request or direct enrollment, purchase and financial snapshot. Distinguish reserved, redeemed, released and reversed usage where needed. Preserve historical usage and avoid counting it twice during migration.

Apply these proposed rules unless established accounting rules require a different documented behavior:

- Previewing, submitting a pending request and joining a waitlist do not consume quota. The preview must state that final availability is checked at approval.
- At approval, revalidate the selected plan, seat, coupon dates, student eligibility and remaining global and per-student limits. Atomically reserve the seat and all coupon uses. Count active reservations toward both limits. If one check fails, roll back the entire approval.
- When a paid enrollment activates, convert the hold to a redemption exactly once. For free or fully discounted enrollments, complete the conversion during approval. A direct admin enrollment consumes the same quota under the same rules without needing an enrollment request.
- Retrying submission, approval, payment or a background job must never consume another use. Later installment payments must never redeem the code again. A multi-course purchase counts as one application per code per purchase. Allocate the savings across its eligible lines without applying the cap multiple times.
- Release unused promo reservations when the associated seat reservation expires or is cancelled. Rejected requests must leave no holds. Keep existing approved pricing and valid holds through their deadline even if an admin later edits, disables or expires a code. Such changes affect new approvals only.
- Do not silently increase the accepted amount when a code becomes invalid, quota runs out or the plan changes before approval. Return a clear conflict, keep the request reviewable and provide a documented quote refresh and student reconfirmation path before approval at a changed price.
- Preserve the original redemption for audit after refunds. Follow existing reversal policies. If there is no policy, do not automatically restore redeemed quota on partial or full refunds. Document this default. Report refunds separately.
- Prevent an administrator from lowering a usage limit below committed uses and live reservations without an explicit supported resolution. Make operations safe under simultaneous requests for the final seat and final code use. Use database-backed constraints and transactions appropriate to the existing provider.

### 5.3 Admin promo code API

Extend existing endpoints or implement their equivalents following project conventions:

| Method and path under /api/v1 | Purpose |
| --- | --- |
| GET /admin/pricing/discounts | Paginated search by code or name, filter by scope, type, effective status and dates |
| POST /admin/pricing/discounts | Create a promotion or compatible existing discount |
| GET /admin/pricing/discounts/{id} | Retrieve details, restrictions, availability and usage |
| PATCH /admin/pricing/discounts/{id} | Edit eligible fields with concurrency protection |
| PATCH /admin/pricing/discounts/{id}/status | Enable or disable using an explicit isActive value |
| GET /admin/pricing/discounts/{id}/statistics | Per-code statistics with date filters |
| GET /admin/pricing/discounts/{id}/redemptions | Paginated authorized history with status and date filters |
| POST /admin/pricing/calculate | Existing calculator with optional student, cohort and package context for restricted codes |

Statistics should return lifetime redeemed uses, current live reservations, remaining global quota or null for unlimited, unique students, total discount granted, associated net sales and refunds. Separate date-filtered activity from lifetime quota. Define the formulas and avoid duplicating revenue when codes stack or payments are split into installments. Group monetary totals by currency if applicable.

Keep existing admin preview calls working. If a restricted code needs missing context, return an actionable validation result. The student must never receive a list of private codes, eligible student IDs, internal notes or other students' redemption details.

## 6. Pricing and student preview

Reuse the existing pricing calculator. Validate cohort, course, active plan, package, discount scope, coupon eligibility and any multi-course or sibling relationships on the server. Do not infer sibling eligibility from a name or an unverified claim. If the current domain lacks a required relationship, implement the smallest compatible extension and document eligibility verification.

Support a preview with zero or more `couponCodes`. Return the original amount, eligible subtotal, individual applied discounts and savings, total discount, final amount, currency, plan type, installment amounts and due dates, activation amount and a quote reference or version. Preserve the existing fields `subtotal`, `discountTotal`, `total`, `planType`, `installments` and `currency` for existing clients.

Removing a code and previewing again must return recalculated amounts. The installment sum must equal the final price. Invalid codes must produce an explicit localized result that the frontend can associate with the coupon input. Do not silently ignore a rejected code. Recompute and validate all amounts on the server at submission and approval. Never use a client-supplied price as the source of truth.

## 7. Public and student APIs

Use existing endpoints where available. All paths below are relative to `/api/v1`.

### Public

- `GET /courses/{courseId}/available-cohorts` — ID, course ID, code, dates, session schedule, location, instructors, capacity, available seats, full status and waitlist eligibility.
- `GET /courses/{courseId}/pricing-plans` — active compatible plans, pricing and installment options.
- `GET /packages` — published packages, eligible courses, prices and public offer details. Exclude private promo codes.

### Authenticated student

- `POST /me/enrollment-requests/preview` — preview base pricing, apply, change or remove promo codes without consuming usage.
- `POST /me/enrollment-requests` — submit the selected option with the accepted quote and a client request ID.
- `GET /me/enrollment-requests` — paginate and filter by status.
- `GET /me/enrollment-requests/{id}` — return request number, selected program, cohort, instructor, pricing, applied savings, installments, public status history, decision reason, payment deadline, linked enrollment, amount due and permitted actions including `canCancel`.
- `PATCH /me/enrollment-requests/{id}/cancel` — cancel an eligible request.
- Provide the quote refresh and reconfirmation operations needed for changed terms. Document request and response examples.

Example preview body:

```json
{
  "cohortId": "33333333-3333-4333-8333-333333333333",
  "planId": "44444444-4444-4444-8444-444444444444",
  "packageId": null,
  "couponCodes": ["ELEVEN20"]
}
```

For submission include the same selection plus the accepted quote reference, optional `studentNotes`, `joinWaitlistIfFull` and `clientRequestId`. Document the full payload for single courses, packages and free trials. Derive the student from the authenticated account and the course from the cohort. Ensure students can only view or change their own requests.

## 8. Admissions administration APIs

- `GET /admin/enrollment-requests` — pagination, sorting, student name, email, request number, status, course, cohort, promo code and date filters.
- `GET /admin/enrollment-requests/{id}` — details, internal notes, pricing snapshot, savings, coupon reservations, payment information and history.
- `PATCH /admin/enrollment-requests/{id}/approve`
- `PATCH /admin/enrollment-requests/{id}/reject` — require a student-visible reason.
- `PATCH /admin/enrollment-requests/{id}/waitlist`
- `PATCH /admin/enrollment-requests/{id}/cancel`
- `GET /admin/enrollment-requests/statistics` — total, pending, approved awaiting payment, rejected, waitlisted, cancelled, expired, enrolled and conversion rate with date filters. Document the denominator.

Provide any additional operations required for payment confirmation or reservation management and document their exact contracts.

## 9. Notifications, permissions and audit

- Use existing notification infrastructure and support Arabic and English. Notify the student on submission, approval, rejection with reason, waitlisting, changed quote requiring action, approaching payment deadline, expiry, cancellation and activation. Include related entity IDs for navigation.
- Notify authorized administrators on submission, student cancellation and newly available waitlist seats. Deliver notifications reliably after transaction commit and avoid duplicates on retries. Use existing email infrastructure where appropriate.
- Use existing role and permission conventions for request viewing, approval, rejection, cancellation, waitlist management and statistics. Reuse or register separate permissions for viewing, creating, editing, enabling or disabling discounts and accessing redemption reports. Preserve current role assignments and do not grant new management privileges to students.
- Audit decisions, status changes, discount creation, edits, activation changes, reservations, releases, redemptions and reversals. Keep private admin information out of student DTOs.

## 10. API quality and migration

Preserve current response conventions including `PagedResult<T>`, `ProblemDetails` and field-level `ValidationProblemDetails`. Return stable machine-readable codes and suitable HTTP statuses for validation, conflict, ownership, availability, price changes and invalid transitions.

Cover coupon errors such as invalid, inactive, not started, expired, scope mismatch, student ineligible, global limit reached, per-student limit reached, stacking conflict and duplicate code. Use a generic student-facing message for private-code eligibility when appropriate. Document which codes reach each client.

Implement idempotency with the existing mechanism or `clientRequestId`. The same retry should return the original result. Conflicting payloads using the same ID must be rejected. Keep approval, activation, payment and reservation updates consistent across retries.

Create EF Core migrations with appropriate foreign keys, unique constraints, indexes, decimal precision, safe delete behavior and concurrency controls. Preserve existing data and historical discount counts. Provide migration and rollback commands. Never drop or recreate an existing database or apply migrations to production automatically. Run migration checks on an isolated test database.

## 11. Required tests

Implement and run relevant unit and integration tests. Use a relational test provider capable of exercising the actual constraints and concurrency behavior.

- Successful submission, duplicate prevention, ownership, permissions, invalid or closed cohorts, inactive or mismatched plans and invalid transitions.
- Full workflow through approval, confirmed payment, linked enrollment and course access. Include installments, partial payments, free trials and a valid 100% discount with a zero balance.
- Waitlist FIFO, reservation expiry after restart, cancellation, last-seat concurrency, payment versus expiry, rollback and existing direct enrollment compatibility.
- Create, edit, disable and reactivate a code. Test duplicate codes with case and whitespace variations, legacy automatic discounts without codes and old payloads.
- Percentage, fixed amount, maximum savings cap, rounding, no negative totals, installment reconciliation and the numerical ELEVEN20 examples.
- Start and end boundaries, expired codes, global and per-student limits, a student-specific code accepted for the selected student and refused for another, course, cohort and package targeting, stacking and duplicate submissions.
- Preview repeatedly, change and remove a code, then confirm quota stays unchanged. Test a changed price requiring reconfirmation.
- Two concurrent approvals competing for the final coupon use, including a direct enrollment racing an approval. Only one may consume it. Verify the losing operation leaves no orphan seat or coupon hold.
- Coupon release on cancellation and expiry, no double redemption on retries or installments, refund behavior, statistics accuracy, audit records and notification deduplication.
- Confirm existing APIs still work and migrations preserve prior data. Use isolated fixtures and prevent test data from appearing in the live public catalog.

Run the existing build and test suites. Fix regressions introduced by the implementation. Report actual commands, pass/fail counts and any unverified scenarios.

## 12. Mandatory frontend handoff

Create `docs/ENROLLMENT_REQUESTS_FRONTEND_GUIDE.md` and export the actual updated OpenAPI specification to `docs/openapi-updated.json`. Keep the files consistent with the implemented code.

Include all new and modified routes, methods, permissions, exact DTOs, TypeScript-compatible interfaces, enum names and numeric values, pagination, filters, UTC date handling, error codes, localized examples, state transitions, payment and activation rules, free trial flow, migration notes and limitations.

Include complete request and response examples for the following UI journeys:

1. Admin creates ELEVEN20 for one student, selects the course, sets dates, limits and a maximum discount, then views, edits, disables, reactivates and checks its statistics.
2. Student selects a cohort, previews without a code, applies a valid code, removes it, encounters an ineligible code, reapplies an eligible code and submits.
3. Admin approves, reserves the final seat and promo use, then records payment. The student sees the final enrollment, installment amounts and notification.
4. Unpaid approval expires and releases both reservations. A waitlisted student becomes eligible for review.
5. Pricing changes before approval and the student reviews and confirms the updated terms.
6. Free trial booking is approved without payment.

Finish with a concise implementation summary, files changed, migration names and commands, endpoints, permissions, proposed business defaults used, test results, compatibility notes and any remaining blockers. Do not stop after planning or leave core functionality mocked.
