# Eleven Academy | From course discovery to enrollment

## The problem

A student chooses a course, applies a discount and pays the first installment. **When should the student get a seat?**

A price card and a message to admissions left too many questions open. The group could fill up while the student was deciding. A discount could change before approval. Staff could record a partial payment while the student was still waiting for access.

## What I built

I built the bilingual frontend for **Eleven Academy**, a software engineering and robotics academy in Alexandria, Egypt. I replaced static pricing and message-based checkout with a workflow that connects course selection, a server-issued quote, admissions review, payment tracking and enrollment.

The key design decision was to keep **request, approval and activation** separate. Students can see what happens next. Staff can see the amount required for activation. The ASP.NET Core API decides when a seat is reserved and when enrollment becomes active.

[Explore the English site](https://eleven-academy-front-end.elevenacademy11m.workers.dev/en) · [تصفح الموقع بالعربية](https://eleven-academy-front-end.elevenacademy11m.workers.dev/ar) · [Browse courses](https://eleven-academy-front-end.elevenacademy11m.workers.dev/en/courses)

![Eleven Academy English homepage with course discovery and student portal navigation](images/homepage.png)

*Live public homepage. The two main actions serve first-time visitors and returning students.*

## One enrollment, three different numbers

In this example, the course costs **EGP 1,000**. A 20% promotion brings the total to **EGP 800**. The monthly plan requires **EGP 400** to activate enrollment.

![Admissions review showing the original price, discount, final total and activation amount](images/review.png)

*The admissions interface running against synthetic test data. No real student records or payments are shown.*

| Step | What the interface does |
| --- | --- |
| Apply | The student selects a group and accepts the current quote. A pending request holds no seat. |
| Review | Staff can approve, waitlist or reject the request according to their permissions. Approval can reserve a seat until the deadline. |
| Receive EGP 100 | Staff record a partial receipt. The student still needs EGP 300 to reach the activation threshold. |
| Receive another EGP 300 | The API confirms activation. The remaining EGP 400 belongs to the installment schedule. |

I turned this example into a [browser test](https://github.com/mustafa566saad/Eleven_Academy_FrontEnd/blob/a879193c305a635af1316973cc7662e4dfe07d0a/tests/browser.spec.ts#L354-L375). It checks the deadline, records both receipts, confirms activation and verifies that the two payments have different request IDs.

## Who uses it

| Workspace | Responsibilities |
| --- | --- |
| Public catalog | Search courses, compare packages, explore mentors and select a cohort or trial. |
| Student portal | Track applications, compare revised quotes, check installments, view assignments, attendance and progress. |
| Instructor portal | Manage cohort sessions, attendance, materials, assignments and evaluations. |
| Administration | Review admissions, manage promotions, record receipts and refunds, maintain the catalog, and inspect audit logs. |

The App Router contains **6 public, 5 authentication and 30 portal page files** under the locale segment. The UI recognizes four roles and 46 named permissions. The API enforces authorization for each operation.

![Right-to-left course catalog with AI Studio, Python Adventures and Scratch Coding](images/catalog-ar.png)

*Live Arabic catalog with course search and instructor filtering.*

## Architecture

I split the frontend into route groups, feature components and a shared API client. I kept a small server-side session layer for operations that need the refresh cookie.

```mermaid
flowchart TD
  Visitor["Public catalog · English and Arabic"] --> UI["Next.js App Router"]
  Portal["Student · Instructor · Admin"] --> UI
  UI --> Forms["React Hook Form + Zod"]
  UI --> Query["TanStack Query"]
  Forms --> Client["Typed API client"]
  Query --> Client
  Client --> Session["/api/session/* · Next.js route handler"]
  Client --> Rewrite["/api/v1/* · Same-origin rewrite"]
  Session --> API["ASP.NET Core REST API"]
  Rewrite --> API
  Session <--> Cookie["HttpOnly refresh cookie"]
```

**Request flow.** A browser request for a quote goes through the same-origin API rewrite. Login and refresh use the session route. That route keeps the refresh token in an HttpOnly cookie and returns the access token, expiration and user profile to the browser. The access token stays in memory.

**State ownership.** React Hook Form owns unsubmitted inputs. TanStack Query owns remote data and request cancellation. React Context exposes session state and permission checks. The backend owns prices, available seats, payment balances and status transitions.

## Engineering decisions

### 1. Tie acceptance to the exact quote

A slow response for an old coupon could arrive after a student selects a new one. I included the student, locale and full selection in the query key and passed the cancellation signal to the API.

```ts
const preview = useQuery({
  queryKey: ["admissions", user?.id, "quote", locale, body],
  queryFn: ({ signal }) => api.preview(body, signal),
  enabled: !trial,
  retry: false,
  gcTime: 0,
});
```

[Checkout source](https://github.com/mustafa566saad/Eleven_Academy_FrontEnd/blob/a879193c305a635af1316973cc7662e4dfe07d0a/src/components/admissions/checkout.tsx#L85-L121) · The submit action checks that the accepted reference still matches the current quote. Trial requests skip paid checkout.

### 2. Separate a retry from a second payment

If a connection drops after a write, the browser may never see the result. I disabled automatic mutation retries and used a stable `clientRequestId` for an unchanged operation while its form remains mounted. A different payment gets a new ID.

The backend must honor that ID. After a reload, staff should verify the receipt history before recording an uncertain payment again.

[Operation key](https://github.com/mustafa566saad/Eleven_Academy_FrontEnd/blob/a879193c305a635af1316973cc7662e4dfe07d0a/src/lib/admissions/domain.ts#L114) · [Admissions review](https://github.com/mustafa566saad/Eleven_Academy_FrontEnd/blob/a879193c305a635af1316973cc7662e4dfe07d0a/src/components/admissions/review.tsx)

### 3. Let concurrent requests share one session refresh

When several requests receive HTTP 401 together, they await one refresh promise. Web Locks coordinate refresh attempts across supported browser tabs. After a successful refresh, the client automatically replays only GET, HEAD and OPTIONS requests.

If refresh returns HTTP 429, the app preserves the session and waits for the cooldown. Expired access tokens are excluded from outgoing requests. An explicit invalid-session response still signs the user out.

[API client](https://github.com/mustafa566saad/Eleven_Academy_FrontEnd/blob/a879193c305a635af1316973cc7662e4dfe07d0a/src/lib/api/client.ts#L78-L136) · [Session route](https://github.com/mustafa566saad/Eleven_Academy_FrontEnd/blob/a879193c305a635af1316973cc7662e4dfe07d0a/src/app/api/session/%5Baction%5D/route.ts) · [Transport tests](https://github.com/mustafa566saad/Eleven_Academy_FrontEnd/blob/a879193c305a635af1316973cc7662e4dfe07d0a/tests/transport.spec.ts)

### 4. Keep password recovery available during a login cooldown

I mapped authentication endpoints to five independent or shared policies. The browser reads `Retry-After` as seconds or an HTTP date and falls back to 60 seconds if the value is missing or invalid.

Only expiration timestamps go into cooldown storage. Tabs synchronize through storage events. Returning to a backgrounded tab recalculates the remaining time. Screen readers receive the initial warning and completion message without hearing every tick.

![Arabic sign-in page showing a temporary warning and a left-to-right countdown on the disabled button](images/login-ar.png)

*The deployed Arabic interface with an intercepted HTTP 429 response in Playwright. The email field keeps its value and the password recovery link stays available.*

[Cooldown store](https://github.com/mustafa566saad/Eleven_Academy_FrontEnd/blob/a879193c305a635af1316973cc7662e4dfe07d0a/src/lib/auth/rate-limit.ts) · [Accessible countdown](https://github.com/mustafa566saad/Eleven_Academy_FrontEnd/blob/a879193c305a635af1316973cc7662e4dfe07d0a/src/components/auth/cooldown.tsx) · [Browser tests](https://github.com/mustafa566saad/Eleven_Academy_FrontEnd/blob/a879193c305a635af1316973cc7662e4dfe07d0a/tests/rate-limit.spec.ts)

### 5. Design for Arabic and English from the route down

Locale-prefixed URLs set the document language and direction. Logical spacing supports mirrored layouts. Timers keep their digits left-to-right. The admissions flow distinguishes calendar dates from instants and displays deadlines in Cairo time.

## Production incident | Login worked locally but returned HTTP 502 on Cloudflare

I sent the same empty login request through the deployed session route and directly to the API. The API returned a validation response. The deployed route failed before it could return that response.

I reproduced the problem in the Workers runtime using the deployment’s compatibility date. The runtime rejected `redirect: "error"` when constructing a request. I switched to `redirect: "manual"` and explicitly rejected upstream 3xx responses so credentials could never follow a redirect.

| Verification | Result |
| --- | --- |
| Empty login request before the fix | HTTP 502 from the session route |
| Same request after deployment | HTTP 400 with the expected email and password validation errors |
| Regression test | A simulated 307 is rejected without forwarding the destination |
| Release check | The new Worker version received 100% of production traffic |

The live check verified that the request reached validation. It used no personal credentials. [Review the fix and regression test](https://github.com/mustafa566saad/Eleven_Academy_FrontEnd/commit/a879193c305a635af1316973cc7662e4dfe07d0a)

## Technology stack

| Area | Tools and responsibilities |
| --- | --- |
| Application | Next.js 16 App Router, React 19, React Server Components, TypeScript in strict mode |
| Data and forms | TanStack Query v5, React Context, React Hook Form, Zod, Hook Form Resolvers |
| UI | Tailwind CSS v4, PostCSS, Framer Motion, Lucide React, Class Variance Authority, clsx, tailwind-merge |
| Localization | next-intl, Intl, IBM Plex Sans Arabic, Plus Jakarta Sans, JetBrains Mono |
| Integration | ASP.NET Core REST API, typed DTOs, Fetch, XMLHttpRequest upload progress, AbortSignal, Problem Details |
| Browser and session APIs | HttpOnly cookies, Web Locks, localStorage, storage events, Page Visibility API |
| Quality | Playwright, Chrome, Node.js test runner, ESLint, TypeScript compiler, Miniflare for runtime reproduction |
| Production | Git, GitHub, Cloudflare Workers Builds, OpenNext for Cloudflare, Wrangler, R2 incremental cache |
| Alternative build path | Vite, Vinext, Cloudflare Vite plugin, Workers Response Store, Cloudflare Images, cf CLI |

The verified production deployment used the OpenNext adapter. The repository also includes a separate Vinext configuration and a [health monitor](https://github.com/mustafa566saad/Eleven_Academy_FrontEnd/blob/a879193c305a635af1316973cc7662e4dfe07d0a/monitoring/health.ts) for the homepage, catalog and backend database health.

## Verification

- **44 Playwright tests passed** against the production build during the rate-limit integration. The suite included domain, transport and browser checks with controlled API responses.
- **5 Node.js session tests passed** after the subsequent Workers fix. Type checking and targeted ESLint checks passed on that revision.
- A push to `main` triggered Cloudflare Workers Builds. I matched the resulting version ID to the active deployment before repeating the live validation check.

The screenshots demonstrate the interface. The automated tests exercise controlled scenarios. Neither measures production conversion, revenue or uptime.

## Run locally

Use Node.js 24 and npm to reproduce the development environment. Configure an ASP.NET Core API that implements the academy’s v1 contract. Source links require repository access.

```bash
git clone https://github.com/mustafa566saad/Eleven_Academy_FrontEnd.git
cd Eleven_Academy_FrontEnd
npm ci
```

Copy `.env.example` to `.env.local`. Set `NEXT_PUBLIC_API_BASE_URL` to your API origin without `/api/v1`. The optional server-side `BACKEND_API_URL` takes precedence. Use a development API for write operations.

```bash
npm run dev
```

Open [English](http://localhost:3000/en) or [Arabic](http://localhost:3000/ar).

```bash
npm run typecheck
npm run lint -- src tests
node --test tests/session.test.mjs
npm test
npm run build
npm start
```

Playwright uses Chrome by default and starts a local server on port 3001. The production build needs access to Google Fonts.

## What I would measure next

I would track where students leave the quote flow, how often they need to reconfirm a changed price, and how many approved requests expire before the first installment. Those measurements would help distinguish a confusing checkout from a payment or scheduling constraint.

