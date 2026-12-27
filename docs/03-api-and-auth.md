# 03 — API Integration, Auth & RBAC Reference

All backend integrations target the deployed .NET 10 ASP.NET Core Web API (`OpenAPI 3.0.4`, prefix `/api/v1`).

---

## 1. API Client (`src/lib/api/client.ts`)

Use `apiClient` for all HTTP calls (works in both Server Components and Client Components):

```ts
import { apiClient } from "@/lib/api/client";

// JSON GET (automatically injects ?lang=ar|en and Accept-Language header)
const courses = await apiClient.get<PagedResult<CourseDto>>("/courses", {
  params: { q: "scratch", page: 1, pageSize: 10 },
  locale: "ar", // pass explicitly in Server Components
  skipAuth: true, // optional for public endpoints
});

// JSON POST
const created = await apiClient.post<AdminCourseDto>("/admin/courses", payload);

// Multipart upload (Content-Type omitted automatically for boundary)
const formData = new FormData();
formData.append("File", file);
await apiClient.upload("/admin/courses/123/thumbnail", formData);

// Authorized private file download
const blob = await apiClient.downloadBlob("/files/private/materials/abc.pdf");
```

### Pagination Contract (`src/types/api.ts`)
All paginated endpoints return `PagedResult<T>`:

```ts
interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}
```

### File URLs (`buildFileUrl`)
- Public files (`public/...`) are streamed anonymously via `GET /api/v1/files/{key}`.
- Private files (materials, assignment attachments, student submissions) require a valid `Authorization: Bearer <token>` header; fetch via `apiClient.downloadBlob(...)` and trigger a browser download via `URL.createObjectURL`.

---

## 2. Authentication & Token Refresh Flow

- **Access Token:** Short-lived JWT (15 min) stored **in memory** (`src/lib/auth/token-store.ts`).
- **Refresh Token:** Rotating token stored in `localStorage` + a lightweight `eleven_has_session=1` indicator cookie for Next.js `proxy.ts`.
- **Single-Flight Refresh Queue:** If multiple requests fail with `401` simultaneously, `refreshAccessToken()` coalesces them onto a single `POST /api/v1/Auth/refresh` call so rotating refresh tokens are never invalidated by parallel race conditions. Each queued request retries once with the fresh access token; if refresh fails, the session clears and the user is redirected to `/[locale]/login`.

### Auth Endpoints (Live Swagger)

| Method | Endpoint | Payload / Query | Notes |
|---|---|---|---|
| `POST` | `/api/v1/Auth/register` | `{ email, password, firstName, lastName, address, phone }` | Address (1–300 characters) and mobile number (7–15 digits) are required. Returns `{ requiresEmailConfirmation: true }` without a session. Duplicate email returns 409. Login returns 403 `Auth.EmailNotConfirmed` until verification. |
| `POST` | `/api/v1/Auth/login` | `{ email, password }` | Returns `AuthResponseDto` |
| `POST` | `/api/v1/Auth/refresh` | `{ refreshToken }` | Rotates refresh token, returns `AuthResponseDto` |
| `POST` | `/api/v1/Auth/logout` | `{ refreshToken }` | `204 No Content` |
| `GET` | `/api/v1/Auth/confirm-email` | `?userId=<uuid>&token=<string>` | **GET** endpoint |
| `POST` | `/api/v1/Auth/resend-confirmation` | `{ email }` | `200 OK` |
| `POST` | `/api/v1/Auth/forgot-password` | `{ email }` | `200 OK` |
| `POST` | `/api/v1/Auth/reset-password` | `{ email, token, newPassword, confirmPassword }` | `200 OK` |

---

## 3. RFC 7807 Error Handling (`src/lib/api/errors.ts`)

Non-2xx responses throw `ApiRequestError` parsed from `application/problem+json`:

- `error.status` (`400`, `401`, `403`, `404`, `409`)
- `error.problem` (`type`, `title`, `status`, `detail`, `instance`)
- `error.errors` (`Record<string, string[]>` for `ValidationProblemDetails`)

### Mapping Validation Errors to React Hook Form
```ts
try {
  await mutation.mutateAsync(values);
} catch (err) {
  const bannerMessage = applyValidationErrorsToForm(err, setError);
  if (bannerMessage) setServerError(bannerMessage);
}
```
`applyValidationErrorsToForm` automatically normalizes ASP.NET Core PascalCase field keys (e.g. `FirstName` → `firstName`) and attaches them to the matching React Hook Form field.

---

## 4. Dynamic RBAC (`src/lib/auth/rbac.ts` & `<PermissionGate />`)

Never hardcode admin UI checks to role names alone — always gate navigation and action buttons using permissions (with automatic `SuperAdmin` bypass):

```tsx
<PermissionGate permission={PERMISSIONS.COURSES_WRITE}>
  <Button onClick={openCreateModal}>New Course</Button>
</PermissionGate>
```

### Core Permission Keys
- **Users & Roles:** `users.read`, `users.write`, `users.delete`, `users.activate`, `roles.manage`
- **Catalog:** `courses.read/write/delete`, `instructors.read/write/delete`, `cohorts.read/write/delete`, `sessions.read/write/delete`
- **Pricing & Finance:** `pricing.read/write/delete`, `enrollments.read/write/delete`, `payments.read/write/refund`
- **CMS & Comms:** `site-settings.manage`, `gallery.manage`, `testimonials.manage`, `faq.manage`, `announcements.read/write`
- **Reporting & Security:** `reports.read`, `audit-logs.read`

---

## 5. Complete Live Swagger Endpoint Map

### Public Endpoints (No Auth)
- `GET /api/v1/site-settings` → `Record<string, string>`
- `GET /api/v1/gallery` → `GalleryDto[]`
- `GET /api/v1/testimonials` → `TestimonialDto[]`
- `GET /api/v1/faq` → `FaqItemDto[]`
- `GET /api/v1/courses` (`q`, `instructorId`, `slug`, `page`, `pageSize`) → `PagedResult<CourseDto>`
- `GET /api/v1/courses/{id}` → `CourseDetailDto`
- `GET /api/v1/instructors` (`page`, `pageSize`) → `PagedResult<InstructorDto>`
- `GET /api/v1/files/{key}` → binary stream
- `GET /api/v1/Status` → health check

### Student Portal (`/api/v1/me/...`)
- `GET /me/enrollments` & `GET /me/enrollments/{id}/installments`
- `GET /me/payments` (`page`, `pageSize`)
- `GET /me/cohorts/{cohortId}/sessions`
- `GET /me/cohorts/{cohortId}/materials` *(handle `403` overdue-payment lock banner)*
- `GET /me/cohorts/{cohortId}/assignments`
- `POST /me/assignments/{id}/submissions` (`multipart/form-data`: `ResponseText`, `Files[]`) & `GET /me/assignments/{id}/submissions`
- `GET /me/submissions/{id}`
- `GET /me/cohorts/{cohortId}/attendance` (`from`, `to`)
- `GET /me/evaluations`, `GET /me/evaluations/{id}`, `GET /me/evaluations/progress`
- `GET /me/announcements`
- `GET /me/notifications`, `PATCH /me/notifications/{id}/read`, `POST /me/notifications/read-all`

### Instructor Portal (`/api/v1/instructor/...`)
- `GET /instructor/sessions/{sessionId}/attendance` & `PUT /instructor/sessions/{sessionId}/attendance` (bulk) & `PATCH /instructor/attendance/{id}` (single)
- `GET/POST /instructor/cohorts/{cohortId}/materials`, `PUT/DELETE /instructor/materials/{id}`
- `GET/POST /instructor/cohorts/{cohortId}/assignments`, `GET/PUT/DELETE /instructor/assignments/{id}`
- `POST /instructor/assignments/{id}/attachments` & `DELETE /instructor/assignments/{id}/attachments/{attachmentId}`
- `GET /instructor/assignments/{id}/submissions`, `GET /instructor/submissions/{id}`, `PATCH /instructor/submissions/{id}/grade`
- `GET /instructor/cohorts/{cohortId}/rubrics`, `GET /instructor/cohorts/{cohortId}/students`
- `GET /instructor/cohorts/{cohortId}/evaluations`, `POST /instructor/evaluations`, `GET/PUT /instructor/evaluations/{id}`

### Admin Dashboard (`/api/v1/admin/...`)
- **Reports & Dashboard:** `GET /admin/dashboard`, `GET /admin/reports/revenue`, `GET /admin/reports/enrollments`, `GET /admin/reports/attendance`, `GET /admin/reports/overdue`
- **Users & Roles:** `CRUD /admin/users`, `POST /admin/users/{id}/status`, `POST /admin/users/{id}/roles`, `CRUD /admin/roles`, `GET /admin/permissions`
- **Courses & Instructors:** `CRUD /admin/courses`, `PUT /admin/courses/reorder`, `POST/DELETE /admin/courses/{id}/thumbnail`, `GET/PUT /admin/courses/{id}/instructors`, `CRUD /admin/instructors`, `PUT /admin/instructors/reorder`, `POST/DELETE /admin/instructors/{id}/photo`, `PUT/DELETE /admin/instructors/{id}/user`
- **Cohorts, Sessions & Recordings:** `CRUD /admin/cohorts`, `GET/POST /admin/cohorts/{cohortId}/sessions`, `GET/PUT/DELETE /admin/sessions/{id}`, `PUT /admin/cohorts/{cohortId}/sessions/reorder`, `GET/POST /admin/sessions/{sessionId}/recordings`, `GET/PUT/DELETE /admin/recordings/{id}`, `GET /admin/cohorts/{cohortId}/attendance`, `GET /admin/cohorts/{cohortId}/attendance/summary`, `PATCH /admin/attendance/{id}`
- **Pricing:** `CRUD /admin/pricing/plans`, `CRUD /admin/pricing/packages`, `GET/PUT /admin/pricing/packages/{id}/courses`, `CRUD /admin/pricing/discounts`, `POST /admin/pricing/calculate`
- **Enrollments & Payments:** `GET/POST /admin/enrollments`, `GET /admin/enrollments/{id}`, `GET /admin/enrollments/{id}/installments`, `PATCH /admin/enrollments/{id}/status`, `GET /admin/enrollments/overdue`, `POST /admin/enrollments/{id}/payments`, `POST /admin/payments/{id}/refund`
- **Rubrics & Criteria:** `GET/POST /admin/courses/{courseId}/rubrics`, `GET/PUT/DELETE /admin/rubrics/{id}`, `GET/POST /admin/rubrics/{rubricId}/criteria`, `GET/PUT/DELETE /admin/criteria/{id}`, `PUT /admin/rubrics/{rubricId}/criteria/reorder`
- **CMS:** `CRUD /admin/site-settings`, `CRUD /admin/faq`, `CRUD /admin/testimonials`, `GET/POST /admin/gallery`, `PUT /admin/gallery/reorder`, `DELETE /admin/gallery/{id}`
- **Announcements & Auditing:** `CRUD /admin/announcements`, `POST /admin/announcements/{id}/publish`, `GET /admin/audit-logs`
