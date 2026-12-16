# Enrollment requests, cash and promotions

The Next.js application uses the v1 contract from the supplied OpenAPI, admissions types and integration guide. No backend files, schemas, scheduled tasks or live records were changed. The previous static price cards and message-based checkout now use the public catalog and server quotes. Contact links remain available on the enrollment page.

## Routes and code

All paths below use the existing `/ar` and `/en` prefixes.

| Page | Frontend behavior |
| --- | --- |
| `/courses/[slug]`, `/packages`, `/enroll` | Public catalog, groups and plans, localized package contents, trial and student checkout |
| `/student/enrollment-requests`, `/[id]` under that route | Paginated requests, history, payment progress, quote comparison, cancellation, group and enrollment links |
| `/admin/enrollment-requests`, `/[id]` under that route | Statistics, date and student filters, review queue, FIFO positions, decisions, receipts and reconciliation |
| `/admin/promotions` | List, create, edit, status, soft delete, usage and reports |
| `/admin/catalog/pricing`, `/admin/catalog/cohorts` | Existing plan and cohort controls, extended calculator, trial toggle |
| `/admin/enrollments` | Direct admission, status changes, receipt refunds, selected enrollment and installment payments |
| `/student/notifications`, `/admin/notifications` | Shared inbox, existing read actions and type 6 links in the current portal |

The shared feature lives under `src/components/admissions`. Public selection lives in `src/components/public/enrollment-steps.tsx`. The typed transport in `src/lib/api/admissions.ts` reuses the existing authenticated client, locale, refresh handling and same-origin rewrite. The existing student and admin API services still handle active enrollments and notifications. The shared domain helpers live in `src/lib/admissions/domain.ts`. Query keys include the signed-in user for private results. The portal shell and individual pages use `src/lib/auth/rbac.ts` and refresh the current user's permissions on session refresh.

## Contracts and authorization

- `src/types/admissions.ts` contains the DTOs. `EnrollmentRequestStatus` runs from Pending 0 through Enrolled 6. Existing enrollment status remains Active 0, Suspended 1, Completed 2, Cancelled 3. Request kinds are Course 0, Package 1 and Trial 2.
- The previous scope 3 mapping targeted the wrong entity. All, Course, Plan, Package and Cohort are 1 through 5. Full and Monthly are 1 and 2. Percentage and FixedAmount are 1 and 2. Exclusive and Stackable are 1 and 2. Redeemed, Reserved, Released and Reversed are 0 through 3.
- Installment status values are Pending 0, Paid 1, Overdue 2 and Waived 3. Payment method 1 is Gateway. Suspend and Reactivate actions are 0 and 1. Admission notifications use 6.
- Students use their own authenticated endpoints. Review needs `admissions.read` plus the appropriate `admissions.approve`, `admissions.reject`, `admissions.cancel`, `admissions.waitlist`, `payments.write` or `payments.refund`. Statistics use `admissions.reports`. Private history, operator identities and internal notes stay in admin components.
- Promotion reads and calculations require `pricing.read`. Changes and status use `pricing.write`, removal uses `pricing.delete`, and usage reports use `pricing.reports`. Pickers respect the relevant users, courses, cohorts and pricing read permissions. Trial changes use `cohorts.write`. Direct enrollment requires `enrollments.write`. Existing SuperAdmin rules still apply. API authorization is authoritative.

## Behavior and recovery

1. A guest can browse groups, locations, times, instructors, capacity and pricing. Sign-in redirects carry public IDs only. Select one non-trial cohort per package course. The first course is the billing group. Its plan sets the schedule and remaining group IDs are sorted. The server returns one purchase total with per-discount allocations. Dedicated trial groups skip paid fields and grant access to trial activities only.
2. The preview query includes the entire selection and coupon list. Changing the selection invalidates acceptance. TanStack Query supplies the abort signal and separates late responses by key. Codes are trimmed, uppercased and checked for duplicates. A failed preview blocks submission. The student explicitly accepts the returned reference and opts in to a waiting list when full.
3. Pending can become Approved, Rejected, Waitlisted or Cancelled. Waitlisted can become Approved, Rejected or Cancelled. Pending and waiting requests hold no seats. Reviewers use the current version, with separate public reasons and private notes. A changed price requires comparing a fresh quote with the snapshot and reconfirming the original groups. Cancellation uses the server action flag.
4. Approval reserves seats and promo uses until the supplied deadline. Free programs may activate immediately. Paid approvals can become Enrolled, Expired or Cancelled. The deadline is displayed in Cairo time and expiry triggers a refresh. Only the backend changes status. Before activation, amountDue is the remaining activation threshold. Afterwards it reports the outstanding balance. Full plans require the full amount and monthly plans require the first positive installment.
5. Partial receipts remain in admissions until activation. Staff may record up to the unpaid purchase balance. After activation, use the primary enrollment for later payments. Refunds use the original payment ID and a reason. No client-side quota restoration occurs. After cancellation or expiry, confirm the entire outstanding physical return only after handing back the cash. The cash-return endpoint records the event.
6. Idempotent writes use a UUID per logical operation in the mounted form. An unchanged retry reuses its key. Reloading or leaving the form discards that key. After an ambiguous outcome, verify receipts before entering money again. Writes have no automatic mutation retry. Related query families are invalidated after changes.
7. Promotion settings separate manual status from availability and student eligibility. Target lists follow the selected scope and legacy single-target IDs are accepted. Sibling eligibility is an explicit verified account list. Unlimited restrictions use null. The versioned PATCH includes clear flags. Mode conversions and asymmetric limit or date clears use replacement PUT. Reporting separates current quota from period sales, discounts and refunds.
8. Arabic and English copy lives in `src/messages/{ar,en}.json`. Dates without times keep their calendar day. Instants use Africa/Cairo and date inputs reject ambiguous or nonexistent daylight-saving times. Currency comes from API responses where provided. Problem codes use localized recovery messages, including generic ineligibility. Native controls, dialogs, status text and focus indicators support keyboard use.

## API coverage

Paths below are relative to `/api/v1`. Browser fixture means Chrome exercised the interface with intercepted test responses. Transport means an isolated request serializer test checked the HTTP method, path and body. Live refers to read-only observations against the configured service.

| Method | Endpoint | UI and service | Verification |
| --- | --- | --- | --- |
| GET | `/courses/{courseId}/available-cohorts` | enrollment-steps / cohorts | Live HTTP 500, fixture success |
| GET | `/courses/{courseId}/pricing-plans` | enrollment-steps / plans | Live HTTP 200 and fixture |
| GET | `/packages` | Packages / packages | Live HTTP 200 and fixture |
| POST | `/me/enrollment-requests/preview` | checkout / preview | Browser fixture |
| POST | `/me/enrollment-requests` | checkout / submit | Browser fixture |
| GET | `/me/enrollment-requests` | requests / list | Browser fixture |
| GET | `/me/enrollment-requests/{id}` | detail / detail | Browser fixture |
| PATCH | `/me/enrollment-requests/{id}/cancel` | detail / cancel | Browser fixture |
| PATCH | `/me/enrollment-requests/{id}/reconfirm` | checkout / submit | Browser fixture |
| GET | `/me/enrollments` | student enrollments | Transport |
| GET | `/me/enrollments/{id}/installments` | student enrollments | Transport |
| GET | `/me/payments` | student payments | Transport |
| GET | `/me/notifications` | student and admin notifications | Browser fixture |
| PATCH | `/me/notifications/{id}/read` | notifications / markNotificationRead | Transport |
| POST | `/me/notifications/read-all` | notifications / markAllNotificationsRead | Transport |
| GET | `/admin/enrollment-requests` | requests / queue | Browser fixture |
| GET | `/admin/enrollment-requests/{id}` | detail / review | Browser fixture |
| GET | `/admin/enrollment-requests/statistics` | requests / stats | Browser fixture |
| PATCH | `/admin/enrollment-requests/{id}/approve` | review / decide | Browser fixture |
| PATCH | `/admin/enrollment-requests/{id}/reject` | review / decide | Browser fixture |
| PATCH | `/admin/enrollment-requests/{id}/waitlist` | review / decide | Browser fixture |
| PATCH | `/admin/enrollment-requests/{id}/cancel` | review / decide | Transport |
| POST | `/admin/enrollment-requests/{id}/payments` | review / payment | Browser fixture |
| POST | `/admin/enrollment-requests/{id}/cash-return` | review / cash | Browser fixture |
| PATCH | `/admin/cohorts/{cohortId}/trial` | trial / trial | Transport |
| GET | `/admin/pricing/discounts` | promotions / discounts | Browser fixture |
| POST | `/admin/pricing/discounts` | promo-form / create | Browser fixture |
| GET | `/admin/pricing/discounts/{id}` | promotions / discount | Browser fixture |
| PUT | `/admin/pricing/discounts/{id}` | promo-form / update | Transport |
| PATCH | `/admin/pricing/discounts/{id}` | promo-form / update | Browser fixture |
| PATCH | `/admin/pricing/discounts/{id}/status` | promotions / status | Browser fixture |
| GET | `/admin/pricing/discounts/{id}/statistics` | promotions / statistics | Browser fixture |
| GET | `/admin/pricing/discounts/{id}/redemptions` | promotions / redemptions | Browser fixture |
| DELETE | `/admin/pricing/discounts/{id}` | promotions / remove | Transport |
| POST | `/admin/pricing/calculate` | calculator / calculate | Browser fixture |
| POST | `/admin/enrollments` | calculator / createAdminEnrollment | Browser fixture |
| PATCH | `/admin/enrollments/{id}/status` | enrollments / changeEnrollmentStatus | Transport |
| GET | `/admin/enrollments/{id}` | enrollments / enrollment | Browser fixture |
| GET | `/admin/enrollments/{id}/installments` | enrollments / installments | Browser fixture |
| POST | `/admin/enrollments/{id}/payments` | enrollments / recordCashPayment | Browser fixture |
| POST | `/admin/payments/{id}/refund` | enrollments / refundPayment | Browser fixture |

## Reproduction

Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. Playwright uses Chrome by default. Set `PW_CHANNEL` for another installed Chromium channel. It reuses or launches the local Next dev server on 127.0.0.1 port 3001. Browser API calls are intercepted. Server-rendered settings reads still use the configured service. Test data under `tests/fixtures` is derived from the supplied guide.

## Manual verification checklist for an isolated backend

1. Create ELEVEN20 for a course with a 20% discount, 300 EGP cap, date window, 100 global uses, one use per student and an explicit student list. Edit, disable, enable and inspect reports.
2. Apply, replace and remove codes. Confirm 1,000 EGP becomes 800 EGP with a 200 EGP saving and that submission creates no hold.
3. Try a different student account and verify generic ineligibility.
4. Approve, check the reservation, collect partial cash, reach activation, and verify notification, access, balances and schedule.
5. Fill the last seat, opt into FIFO, expire the hold, verify seat and coupon release, and reconcile any physical cash.
6. Change pricing before approval, compare snapshots and reconfirm with a fresh key.
7. Mark a dedicated trial group, book it and verify that only trial content opens after approval.
8. Book one group per package course and verify a single monetary cap and primary billing enrollment.
9. Create direct enrollment and exercise later payments, status changes and refund history.
10. Race two reviews, replay unchanged keys and confirm no duplicate seats, receipts or quota uses.

## Recorded verification

| Check | Outcome |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed with no warnings |
| `npm run build` | Passed with Next.js 16.5.1 and Turbopack |
| `npm test -- --reporter=list --workers=2 --fully-parallel` | 32 passed in 3.7 minutes. 14 unit, 17 Chrome browser and 1 API transport test |
| `git diff --check` | No whitespace errors |
| Manual browser review | Inspected Arabic package cards at 390 pixels, the enrollment page, the English public catalog and the service failure state |
| Responsive regression | Student request lists in both languages at 360, 390, 768, 1024, 1280 and 1440 pixels had no document overflow |
| Isolated live backend acceptance | No complete live journey. The ten checks above remain the staging checklist |

The Chrome tests cover targeted promotion creation and editing, enable and disable, reports, package checkout, invalid and duplicate coupons, race handling, retry keys, trial booking, waitlist opt-in and ordering, approval, rejection, stale review, price reconfirmation, student cancellation, notification navigation, direct enrollment, partial cash, activation, physical return and post-activation payment and refund requests. They validate the frontend against controlled responses. They cannot establish that the deployed service persists the expected changes.

## Verification limits

Initially the deployed public packages and pricing-plan reads returned HTTP 200. The available-cohorts endpoint returned HTTP 500 on sampled Arabic package and English course requests. Later, both courses and packages returned a 200 HTML redirection page instead of JSON. The frontend treats unexpected HTML as an unavailable service. This prevents live checkout. No isolated backend was identified. Approval, payment, expiration jobs, actual authorization enforcement, notification delivery, seat allocation and quota persistence still require isolated service verification. The configured upstream uses HTTP. No administrator password was sent. The frontend contains no test bypass or synthetic production response.
