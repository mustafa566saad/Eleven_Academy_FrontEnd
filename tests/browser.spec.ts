import { expect, test, type Page } from "@playwright/test";
import data from "./fixtures/admissions.json" with { type: "json" };
const enrollment = "/enroll?packageId=" + data.packages.items[0].id;
const me = "/student/enrollment-requests",
  staff = "/admin/enrollment-requests",
  offers = "/admin/promotions";
const click = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).click();
async function confirm(p: Page, name: string) {
  await click(p, name);
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "Confirm", exact: true })
    .click();
}
const paged = (items: unknown[]) => ({
  ...data.groups,
  items,
  totalCount: items.length,
});
const previewPng = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
  "base64",
);
async function setup(page: Page, path: string, locale = "en", variant = "") {
  const admin = path.startsWith("/admin"),
    logs: string[] = [];
  page.on("pageerror", (e) => logs.push(e.message));
  page.on("console", (m) => {
    if (
      m.type() === "error" &&
      /MISSING_MESSAGE|uncaught|hydration|TypeError/i.test(m.text())
    )
      logs.push(m.text());
  });
  const events: { url: string; body: Record<string, unknown> }[] = [];
  const user = {
    id: data.approved.studentId,
    firstName: "Test",
    lastName: "Learner",
    email: "test@example.test",
    roles: [admin ? "SuperAdmin" : "Student"],
    permissions: [],
  };
  let current: unknown =
    variant === "expired"
      ? data.expired
      : { ...data.approved, detail: data.pending, receipts: [], uses: [] };
  let student: unknown = variant === "changed" ? data.changed : data.pending;
  let offer = { ...data.offer };
  const gid = data.groups.items[0],
    plan = data.plans.items[0];
  const pkg = data.packages.items[0];
  const approved = {
    ...data.approved,
    detail: {
      ...data.approved.detail,
      request: {
        ...data.approved.detail.request,
        deadline: new Date(Date.now() + 86400000).toISOString(),
      },
    },
  };
  await page.route(/\/api\/(v1|session)\//, async (route) => {
    const req = route.request(),
      url = new URL(req.url()).pathname.replace("/api/v1", "").replace("/api/session", "/Auth");
    const body = req.postDataJSON() ?? {};
    const send = (json: unknown, status = 200) =>
      route.fulfill({ status, json });
    if (url.startsWith("/Auth/"))
      return send({
        user,
        accessToken: "fixture",
        expiresAt: new Date(Date.now() + 3600000).toISOString(),
      });
    if (req.method() !== "GET") events.push({ url, body });
    if (url === "/courses")
      return send(paged([{ id: gid.courseId, title: "Design course" }]));
    if (url === "/admin/enrollment-requests/statistics")
      return send({
        total: 1,
        pending: 1,
        approved: 0,
        waitlisted: 0,
        expired: 0,
        cancelled: 0,
        rejected: 0,
        enrolled: 0,
        conversionRate: 0,
      });
    if (url === "/admin/enrollment-requests")
      return send(
        paged([
          {
            studentId: user.id,
            studentName: "Test Learner",
            request: data.pending.request,
            email: user.email,
          },
        ]),
      );
    if (url === "/admin/enrollments/active")
      return send({
        id: "active",
        totalAmount: 800,
        outstanding: 400,
        status: 0,
      });
    if (url === "/admin/enrollments/active/installments")
      return send(
        paged([
          {
            sequence: 1,
            id: "test",
            amount: 400,
            paidAmount: 400,
            dueDate: "2026-12-15",
          },
        ]),
      );
    if (url === "/packages") return send(data.packages);
    if (url.startsWith("/courses/")) {
      const id = url.split("/")[2],
        i = pkg.courseIds.indexOf(id);
      if (url.endsWith("available-cohorts"))
        return send(
          paged([
            {
              ...gid,
              id: "group-" + i,
              courseId: id,
              code: "Session " + i,
              isTrial: variant === "trial",
              isFull: variant === "full",
              canWaitlist: true,
            },
          ]),
        );
      if (url.endsWith("pricing-plans"))
        return send(paged([{ ...plan, courseId: id, name: "Monthly plan" }]));
      return send({ id, title: "Course " + i });
    }
    if (url.endsWith("/preview")) {
      if (variant === "changed") return send(data.newQuote);
      if (body.couponCodes?.includes("SLOW")) {
        await new Promise((resolve) => setTimeout(resolve, 1200));
        return send(data.price);
      }
      if (body.couponCodes?.includes("BAD"))
        return send({ title: "Coupon.Ineligible", status: 400 }, 400);
      return send(body.couponCodes?.length ? data.discount : data.price);
    }
    if (
      variant === "timeout" &&
      url === "/me/enrollment-requests" &&
      events.filter((e) => e.url === url).length === 1
    )
      return send({ status: 503 }, 503);
    if (url === "/me/enrollment-requests")
      return send(
        req.method() === "POST" ? data.booked : paged([data.pending.request]),
      );
    if (url.startsWith("/me/enrollment-requests/")) {
      if (url.endsWith("/reconfirm")) student = data.reconfirmed;
      if (url.endsWith("/cancel")) student = data.cancelled;
      return send(student);
    }
    if (url.startsWith("/admin/enrollment-requests/")) {
      if (url.endsWith("/approve") && variant === "stale") {
        current = {
          ...approved,
          detail: { ...approved.detail, version: "v2" },
        };
        return send({ title: "Admission.Stale" }, 409);
      }
      if (url.endsWith("/approve")) current = approved;
      if (url.endsWith("/payments"))
        current =
          body.amount === 100
            ? {
                ...data.partial,
                detail: {
                  ...data.partial.detail,
                  request: approved.detail.request,
                },
              }
            : data.active;
      if (url.endsWith("/cash-return")) current = data.returned;
      if (url.endsWith("/reject") || url.endsWith("/waitlist"))
        current = {
          ...data.approved,
          detail: {
            ...data.pending,
            request: {
              ...data.pending.request,
              status: url.endsWith("/reject") ? 2 : 3,
            },
          },
        };
      return send(current);
    }
    if (url === "/me/notifications")
      return send({
        ...paged([
          {
            id: "notice",
            title: "Approval",
            type: 6,
            createdAt: data.pending.request.createdAt,
            relatedEntityId: data.pending.request.id,
            isRead: true,
          },
        ]),
        unreadCount: 0,
      });
    if (url === "/admin/users") return send(paged([user]));
    if (url === "/admin/courses")
      return send(paged([{ id: gid.courseId, slug: "Design course", thumbnailKey: "images/old%20cover.png" }]));
    if (url === "/admin/instructors")
      return send(paged([{ id: "mentor", photoUrl: "/api/v1/files/images/mentor.png" }]));
    if (url.startsWith("/files/images/"))
      return route.fulfill({ contentType: "image/png", body: previewPng });
    if (url === "/admin/cohorts")
      return send(paged([{ ...gid, code: "Studio" }]));
    if (url === "/admin/pricing/plans")
      return send(paged([{ ...plan, name: "Monthly plan" }]));
    if (url === "/admin/pricing/calculate")
      return send({ ...data.discount, rejected: [] });
    if (url.startsWith("/admin/pricing/discounts")) {
      if (url.endsWith("/statistics")) return send(data.stats);
      if (url.endsWith("/redemptions")) return send(data.history);
      if (req.method() !== "GET") {
        offer = { ...offer, ...body };
        return send(offer);
      }
      return send(url.endsWith("discounts") ? paged([offer]) : offer);
    }
    return send(paged([]));
  });
  await page.goto("/" + locale + "/login?redirect=" + encodeURIComponent(path));
  await page.locator("#email").fill(user.email);
  await page.locator("#password").fill("FixtureOnly!234");
  await page.locator('button[type="submit"]').click();
  await page.waitForURL("**" + path.split("?")[0] + "**");
  return { events, logs };
}

test("course thumbnail waits for confirmation and supports retry", async ({ page }) => {
  await setup(page, "/admin/catalog/courses");
  await expect(page.getByRole("banner").getByRole("link", { name: "Home" })).toHaveAttribute("href", "/en");
  await expect(page.getByRole("navigation").getByRole("link", { name: "Home", exact: true })).toHaveAttribute("href", "/en");
  const oldCover = page.getByRole("button", { name: "Enlarge old cover.png" });
  await oldCover.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("img", { name: "old cover.png" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  const input = page.locator('input[type="file"]');
  const file = { name: "new.png", mimeType: "image/png", buffer: previewPng };
  const endpoint = "**/admin/courses/*/thumbnail*";
  await page.route(endpoint, (route) => route.fulfill({ status: 400, json: { title: "Rejected" } }));
  await input.setInputFiles(file);
  await expect(page.getByRole("status").filter({ hasText: "Upload failed" })).toBeVisible();
  await expect(input).toBeEnabled();
  await expect(oldCover).toBeVisible();
  const pending = new Promise<import("@playwright/test").Route>((resolve) => {
    void page.route(endpoint, (route) => resolve(route));
  });
  await input.setInputFiles(file);
  const request = await pending;
  await expect(input).toBeDisabled();
  await expect(page.getByRole("progressbar", { name: "Change Thumbnail" })).toBeVisible();
  await expect(page.getByText("Uploaded successfully 100%")).toHaveCount(0);
  await request.fulfill({ json: { thumbnailKey: "images/new.png" } });
  await expect(page.getByText("Uploaded successfully 100%")).toBeVisible();
  await expect(page.getByText("new.png", { exact: true }).filter({ visible: true })).toBeVisible();
  await page.getByRole("button", { name: "Enlarge new.png" }).click();
  await expect(dialog.getByRole("img")).toHaveJSProperty("naturalWidth", 1);
  await dialog.getByRole("button", { name: "Close preview" }).click();
  await expect(dialog).toBeHidden();
});

test("mentor photo preview, upload and sidebar home in Arabic", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page, "/admin/catalog/instructors", "ar");
  await page.getByRole("button", { name: /تكبير صورة.*mentor.png/ }).click();
  await page.getByRole("button", { name: "إغلاق المعاينة" }).click();
  await page.route("**/admin/instructors/mentor/photo*", (route) =>
    route.fulfill({ json: { photoKey: "images/profile.png" } }),
  );
  await page.getByLabel("تغيير الصورة").setInputFiles({
    name: "profile.png", mimeType: "image/png", buffer: previewPng,
  });
  await expect(page.getByText(/تم الرفع بنجاح/)).toBeVisible();
  await page.getByRole("button", { name: /تكبير صورة.*profile.png/ }).click();
  await expect(page.getByRole("dialog").getByRole("img")).toHaveJSProperty("naturalWidth", 1);
  await page.keyboard.press("Escape");
  await page.locator('button[aria-controls="portal-navigation"]').click();
  const home = page.getByRole("navigation").getByRole("link", { name: "الرئيسية", exact: true });
  await expect(home).toHaveAttribute("href", "/ar");
  await home.click();
  await expect(page).toHaveURL(/\/ar\/?$/);
});

test("package checkout, coupon replacement and submission", async ({
  page,
}) => {
  const { events, logs } = await setup(page, enrollment);
  await page.getByLabel(/Session 0/).check();
  await page.getByLabel(/Session 1/).check();
  await page.getByLabel(/Monthly plan/).check();
  const promo = page.getByLabel("Promo code", { exact: true });
  await promo.fill("bad");
  await click(page, "Apply");
  await expect(
    page.getByRole("alert").filter({ hasText: "available for this account" }),
  ).toBeVisible();
  await click(page, "Remove");
  await promo.fill(" eleven20 ");
  await click(page, "Apply");
  await expect(page.getByText("Applied", { exact: true })).toBeVisible();
  await promo.fill("ELEVEN20");
  await click(page, "Apply");
  await expect(page.getByText(/already been added/)).toBeVisible();
  await promo.fill("second");
  await click(page, "Apply");
  await expect
    .poll(() => events.at(-1)?.body.couponCodes)
    .toEqual(["ELEVEN20", "SECOND"]);
  await page
    .getByRole("button", { name: "Remove", exact: true })
    .last()
    .click();
  await click(page, "Replace");
  await promo.fill("eleven20");
  await promo.press("Enter");
  await page.getByLabel(/I accept/).check();
  await click(page, "Request enrollment");
  await expect(page.getByText(/Request saved/)).toBeVisible();
  expect(
    events.filter((e) => e.url === "/me/enrollment-requests"),
  ).toHaveLength(1);
  expect(
    events.find((e) => e.url === "/me/enrollment-requests")?.body,
  ).toMatchObject({
    couponCodes: ["ELEVEN20"],
    quoteReference: data.discount.quoteReference,
    additionalCohortIds: ["group-1"],
    cohortId: "group-0",
    packageId: data.packages.items[0].id,
  });
  expect(logs).toEqual([]);
});
test("approval, partial receipt and activation", async ({ page }) => {
  const { events, logs } = await setup(
    page,
    staff + "/" + data.pending.request.id,
  );
  await confirm(page, "Approve");
  await expect(page.getByText(/Payment deadline/)).toBeVisible();
  expect(events.at(-1)?.body.version).toBe(data.pending.version);
  for (const n of ["100", "300"]) {
    await page.getByLabel(/Cash amount/).fill(n);
    await confirm(page, "Record cash");
    if (n === "100")
      await expect(page.getByLabel(/Cash amount/)).toHaveValue("");
  }
  await expect(
    page.getByText("Enrollment active.", { exact: false }),
  ).toBeVisible();
  expect(events[1].body.clientRequestId).not.toEqual(
    events[2].body.clientRequestId,
  );
  expect(logs).toEqual([]);
});
test("physical cash return", async ({ page }) => {
  const { events } = await setup(
    page,
    staff + "/" + data.expired.detail.request.id,
    "en",
    "expired",
  );
  await confirm(page, "Confirm physical cash return");
  await expect(page.getByText(/Returned ·/).first()).toBeVisible();
  expect(events.at(-1)?.url).toContain("/cash-return");
});
test("student price change and cancellation", async ({ page }) => {
  const { events } = await setup(
    page,
    me + "/" + data.changed.request.id,
    "en",
    "changed",
  );
  await click(page, "Review updated price");
  await page.getByLabel(/I accept/).check();
  await click(page, "Confirm new price");
  await expect(page.getByText("Changes saved.")).toBeVisible();
  expect(
    events.find((e) => e.url.endsWith("/reconfirm"))?.body.quoteReference,
  ).toBe(data.newQuote.quoteReference);
  await confirm(page, "Cancel request");
  await expect(page.getByText(/This request was cancelled/)).toBeVisible();
});
test("promotion targeting, edit, reports and toggles", async ({ page }) => {
  const { events, logs } = await setup(page, offers);
  await click(page, "Create promotion");
  await page.getByLabel("Name", { exact: true }).fill("Studio offer");
  await page.getByLabel("Code", { exact: true }).fill(" eleven20 ");
  await page.getByLabel("Value (%)").fill("20");
  await page.getByLabel(/Maximum discount/).fill("300");
  await page
    .getByRole("combobox", { name: "Scope", exact: true })
    .selectOption("2");
  for (const name of [/Global limit ·/, /Per student ·/, /Start ·/, /End ·/])
    await page.getByRole("checkbox", { name }).uncheck();
  await page.getByRole("spinbutton", { name: "Global limit" }).fill("100");
  await page.getByRole("spinbutton", { name: "Per student" }).fill("1");
  await page.locator('input[name="startsAt"]').fill("2026-12-15T10:00");
  await page.locator('input[name="endsAt"]').fill("2027-01-15T10:00");
  await click(page, "Design course");
  await page.getByLabel("Specific students only").check();
  await click(page, "Save");
  await expect(page.getByText(/at least one eligible student/)).toBeVisible();
  await page.getByRole("button", { name: /Test Learner/ }).click();
  await click(page, "Save");
  await expect(page.getByText("Net sales")).toBeVisible();
  expect(events[0].body).toMatchObject({
    code: "ELEVEN20",
    value: 20,
    globalLimit: 100,
    perStudentLimit: 1,
    scope: 2,
    courseIds: data.offer.courseIds,
    eligibleStudentIds: [data.approved.studentId],
  });
  await click(page, "Edit promotion");
  await page.getByLabel("Name", { exact: true }).fill("New name");
  await click(page, "Save");
  await confirm(page, "Disable");
  await confirm(page, "Enable");
  await expect(page.getByRole("button", { name: "Disable" })).toBeVisible();
  expect(events.at(-1)?.body.isActive).toBe(true);
  expect(logs).toEqual([]);
});
for (const lang of ["ar", "en"])
  test("responsive request list " + lang, async ({ page }) => {
    const { logs } = await setup(page, me, lang);
    await expect(
      page.getByText(data.pending.request.requestNumber, { exact: true }),
    ).toBeVisible();
    for (const width of [360, 390, 768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 840 });
      expect(
        await page
          .locator("html")
          .evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true);
    }
    expect(logs).toEqual([]);
  });

for (const [action, status] of [
  ["Move to waiting list", "Waitlisted"],
  ["Reject", "Rejected"],
])
  test("review " + action, async ({ page }) => {
    const { events } = await setup(page, staff + "/" + data.pending.request.id);
    await page.getByLabel(/Student-visible reason/).fill("Reason");
    await page.getByLabel("Internal notes").fill("Private");
    await confirm(page, action);
    await expect(page.getByText(status, { exact: true }).first()).toBeVisible();
    expect(events[0].body).toMatchObject({
      reason: "Reason",
      adminNotes: "Private",
      version: data.pending.version,
    });
  });
test("stale approval refreshes without replay", async ({ page }) => {
  const { events } = await setup(
    page,
    staff + "/" + data.pending.request.id,
    "en",
    "stale",
  );
  await confirm(page, "Approve");
  await expect(page.getByText(/Payment deadline/)).toBeVisible();
  expect(events.filter((x) => x.url.endsWith("/approve"))).toHaveLength(1);
});
test("full groups require explicit opt-in", async ({ page }) => {
  const { events } = await setup(page, enrollment, "en", "full");
  await page.getByLabel(/Session 0/).check();
  await page.getByLabel(/Session 1/).check();
  await page.getByLabel(/Monthly plan/).check();
  await page.getByLabel(/I accept/).check();
  await expect(
    page.getByRole("button", { name: "Join waiting list" }),
  ).toBeDisabled();
  await page.getByLabel(/If full/).check();
  await click(page, "Join waiting list");
  await expect(page.getByText(/Request saved/)).toBeVisible();
  expect(
    events.find((e) => e.url === "/me/enrollment-requests")?.body
      .joinWaitlistIfFull,
  ).toBe(true);
});
test("student notification opens own request", async ({ page }) => {
  await setup(page, "/student/notifications");
  await page.getByRole("link", { name: "View details" }).click();
  await expect(
    page.getByText(data.pending.request.requestNumber, { exact: true }),
  ).toBeVisible();
});
test("direct enrollment keeps independent submission", async ({ page }) => {
  const { events } = await setup(page, "/admin/enrollments");
  await click(page, "Create Enrollment");
  await page.getByRole("button", { name: /Test Learner/ }).click();
  await page.getByRole("button", { name: /Studio ·/ }).click();
  await page.getByRole("button", { name: /Monthly plan/ }).click();
  await page.getByLabel(/Promo codes,/).fill("eleven20");
  await click(page, "Calculate price");
  await confirm(page, "Enroll directly");
  await expect(page.getByText("Enrollment created.")).toBeVisible();
  expect(
    events.find((e) => e.url === "/admin/enrollments")?.body.couponCodes,
  ).toEqual(["ELEVEN20"]);
});
test("dedicated trial has no paid fields", async ({ page }) => {
  const { events } = await setup(
    page,
    "/enroll?course=" + data.groups.items[0].courseId,
    "en",
    "trial",
  );
  await page.getByLabel(/Free trial/).check();
  await expect(page.getByLabel("Promo code")).toHaveCount(0);
  await click(page, "Book free trial");
  await expect(page.getByText(/Request saved/)).toBeVisible();
  expect(
    Object.keys(
      events.find((e) => e.url === "/me/enrollment-requests")!.body,
    ).sort(),
  ).toEqual(["clientRequestId", "cohortId"]);
});

test("admissions drilldown uses server FIFO filters", async ({ page }) => {
  const { logs } = await setup(page, staff);
  await expect(
    page.getByText("Test Learner", { exact: false }).first(),
  ).toBeVisible();
  const pending = page.waitForRequest(
    (req) => req.url().includes("sort=fifo") && req.url().includes("status=3"),
  );
  await click(page, "Waiting list · oldest first");
  await pending;
  await expect(page.getByText("Conversion rate")).toBeVisible();
  expect(logs).toEqual([]);
});
test("late preview and retry keep the latest selection and operation ID", async ({
  page,
}) => {
  const { events } = await setup(page, enrollment, "en", "timeout");
  await page.getByLabel(/Session 0/).check();
  await page.getByLabel(/Session 1/).check();
  await page.getByLabel(/Monthly plan/).check();
  const promo = page.getByLabel("Promo code", { exact: true });
  await promo.fill("slow");
  await click(page, "Apply");
  await expect.poll(() => events.at(-1)?.body.couponCodes).toEqual(["SLOW"]);
  await click(page, "Remove");
  await promo.fill("ELEVEN20");
  await click(page, "Apply");
  await expect(page.getByText("Applied", { exact: true })).toBeVisible();
  await page.getByLabel(/I accept/).check();
  await click(page, "Request enrollment");
  await expect(page.getByText(/Could not complete/)).toBeVisible();
  await click(page, "Request enrollment");
  await expect(page.getByText(/Request saved/)).toBeVisible();
  const sent = events.filter((e) => e.url === "/me/enrollment-requests");
  expect(sent).toHaveLength(2);
  expect(sent[0].body.quoteReference).toBe(data.discount.quoteReference);
  expect(sent[0].body.clientRequestId).toBeTruthy();
  expect(sent[0].body.clientRequestId).toBe(sent[1].body.clientRequestId);
});
test("activated enrollment uses existing cash and refund routes", async ({
  page,
}) => {
  const { events, logs } = await setup(
    page,
    "/admin/enrollments?enrollmentId=active",
  );
  page.on("dialog", (dialog) => dialog.accept());
  await click(page, "Record Cash Payment");
  await page.getByLabel("Amount (EGP)").fill("100");
  await page.locator("form button[type=submit]").click();
  await expect
    .poll(() => events.at(-1)?.url)
    .toBe("/admin/enrollments/active/payments");
  await click(page, "Refund");
  await page.getByLabel("Payment ID").fill("receipt");
  await page.getByLabel("Refund reason").fill("Wrong receipt");
  await page.locator("form button[type=submit]").click();
  await expect
    .poll(() => events.at(-1)?.url)
    .toBe("/admin/payments/receipt/refund");
  expect(logs).toEqual([]);
});
