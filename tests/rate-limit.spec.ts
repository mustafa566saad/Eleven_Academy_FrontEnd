import { expect, test, type Page } from "@playwright/test";
import { authPolicy, formatCountdown, retryExpiration } from "../src/lib/auth/rate-limit";
import { parseProblemDetails } from "../src/lib/api/errors";

test("Retry-After supports seconds, HTTP dates and safe fallbacks", async () => {
  const now = Date.UTC(2026, 2, 1);
  for (const value of [null, "", "-2", "1.5", "not a date", "Infinity", "9".repeat(100)]) {
    expect(retryExpiration(value, now)).toBe(now + 60_000);
  }
  expect(retryExpiration(" 15 ", now)).toBe(now + 15_000);
  expect(retryExpiration("0", now)).toBe(now);
  expect(retryExpiration(new Date(now + 19_000).toUTCString(), now)).toBe(now + 19_000);
  expect(retryExpiration(new Date(now - 1_000).toUTCString(), now)).toBe(now);
  expect(formatCountdown(60)).toBe("01:00");
  for (const value of [0, -1, NaN, Infinity]) expect(formatCountdown(value)).toBe("00:00");
  const problem = { status: 429, title: "Too many", instance: "/api/v1/auth/login" };
  const error = await parseProblemDetails(Response.json(problem, {
    status: 429, headers: { "rEtRy-AfTeR": "15", "Content-Type": "application/problem+json" },
  }), "login");
  expect(error.problem).toEqual(problem);
  expect(error.retryAt! - Date.now()).toBeGreaterThan(14_000);
});

test("normalized API and session paths map to the backend policies", () => {
  for (const action of ["login", "forgot-password", "refresh"]) {
    expect(authPolicy("https://example.test/api/v1/Auth/" + action + "/?lang=en")).toBe(action);
  }
  for (const action of ["register", "google", "logout", "reset-password"]) {
    expect(authPolicy("Auth/" + action)).toBe("auth-general");
  }
  for (const action of ["confirm-email", "resend-confirmation"]) {
    expect(authPolicy("/auth/" + action + "/?token=sample")).toBe("email-confirmation");
  }
  expect(authPolicy("/api/session/login?lang=ar")).toBe("login");
  expect(authPolicy("/admin/login")).toBeUndefined();
});

const submit = (page: Page) => page.locator('button[type="submit"]');
const login = "**/api/session/login*";
const limited = (seconds: string) => ({
  status: 429,
  headers: { "Retry-After": seconds, "Content-Type": "application/problem+json" },
  json: { status: 429, title: "Raw backend title", detail: "Raw backend detail" },
});
async function enterLogin(page: Page) {
  await page.locator("#email").fill("test@example.test");
  await page.locator("#password").fill("Example123!");
  await submit(page).click();
}

test("login counts down without duplicate requests, losing fields or announcing ticks", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", msg => {
    if (msg.type() === "error" && !msg.text().includes("Failed to load resource")) errors.push(msg.text());
  });
  let calls = 0;
  await page.route(login, route => {
    calls++;
    return route.fulfill(limited("60"));
  });
  await page.clock.install();
  await page.goto("/en/login");
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 2000)));
  await enterLogin(page);
  await expect(submit(page)).toBeDisabled();
  await expect(submit(page)).toHaveText("Try again in 01:00");
  await expect(page.getByRole("status").filter({ hasText: "Too many login attempts." })).toContainText("01:00");
  await expect(page.locator("#password")).toHaveValue("Example123!");
  await expect(page.getByText("Raw backend detail")).toHaveCount(0);
  await page.locator("#password").press("Enter");
  await page.locator("form").evaluate(form => (form as HTMLFormElement).requestSubmit());
  await page.clock.fastForward(59_000);
  await expect(submit(page)).toHaveText("Try again in 00:01");
  await expect(page.getByRole("status").filter({ hasText: "Too many login attempts." })).toContainText("01:00");
  await page.clock.fastForward(1000);
  await expect(submit(page)).toBeEnabled();
  await expect(page.getByText("You can try again now.")).toHaveCount(1);
  expect(await page.evaluate(() => localStorage.getItem("eleven:rate-limit:login"))).toBeNull();
  expect(calls).toBe(1);
  expect(errors).toEqual([]);
});

test("login syncs to an open tab, survives navigation and reload, and leaves recovery available", async ({ page, context }) => {
  const other = await context.newPage();
  const now = new Date();
  for (const tab of [page, other]) {
    await tab.clock.setFixedTime(now);
    await tab.goto("/en/login");
    await expect(submit(tab)).toBeEnabled();
  }
  await page.route(login, route => route.fulfill(limited("15")));
  await enterLogin(page);
  await expect(submit(other)).toHaveText("Try again in 00:15");
  await page.reload();
  await expect(submit(page)).toHaveText("Try again in 00:15");
  await page.locator('a[href="/en/forgot-password"]').click();
  await expect(page.locator("#forgot-email")).toBeVisible();
  await expect(submit(page)).toBeEnabled();
  await page.locator('a[href="/en/login"]').click();
  await expect(submit(page)).toHaveText("Try again in 00:15");
  await page.locator('a[href="/en/register"]').first().click();
  await expect(page.locator("#firstName")).toBeVisible();
  await expect(submit(page)).toBeEnabled();
});

test("Arabic recovery keeps email and LTR digits on mobile without blocking login", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await page.clock.setFixedTime(new Date());
  await page.route("**/Auth/forgot-password*", route => route.fulfill(limited("15")));
  await page.goto("/ar/forgot-password");
  await page.locator("#forgot-email").fill("test@example.test");
  await submit(page).click();
  await expect(submit(page)).toBeDisabled();
  await expect(submit(page)).toHaveText("إعادة المحاولة بعد 00:15");
  await expect(submit(page).locator("bdi")).toHaveCSS("direction", "ltr");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("#forgot-email")).toHaveValue("test@example.test");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('a[href="/ar/login"]').click();
  await expect(page.locator("#password")).toBeVisible();
  await expect(submit(page)).toBeEnabled();
});

test("confirmation waits for an explicit retry after a rate-limited resend", async ({ page }) => {
  let verifies = 0;
  const now = new Date();
  await page.clock.setFixedTime(now);
  await page.route("**/Auth/resend-confirmation*", route => route.fulfill(limited("15")));
  await page.route("**/Auth/confirm-email*", route => {
    verifies++;
    return route.fulfill({ body: "ok" });
  });
  await page.goto("/en/confirm-email");
  await page.locator("#resend-email").fill("test@example.test");
  await submit(page).click();
  await expect(submit(page)).toBeDisabled();
  await page.goto("/en/confirm-email?userId=test&token=example");
  await expect(submit(page)).toBeDisabled();
  await page.clock.setFixedTime(new Date(now.getTime() + 16_000));
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  const verify = page.getByRole("button", { name: "Confirm email", exact: true });
  await expect(verify).toBeEnabled();
  expect(verifies).toBe(0);
  await verify.click();
  await expect(page.locator("#resend-email")).toHaveCount(0);
  await expect.poll(() => verifies).toBe(1);
});

test("invalid storage is cleaned and a shared cooldown disables registration and reset", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("eleven:rate-limit:login", "corrupt");
    localStorage.setItem("eleven:rate-limit:forgot-password", String(Date.now() - 1000));
    localStorage.setItem("eleven:rate-limit:auth-general", String(Date.now() + 60_000));
  });
  await page.goto("/en/register");
  await expect(submit(page)).toBeDisabled();
  expect(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith("eleven:rate-limit:"))))
    .toEqual(["eleven:rate-limit:auth-general"]);
  await page.goto("/en/reset-password");
  await expect(submit(page)).toBeDisabled();
});

test("a limited session stays on the portal until manual refresh, an invalid session logs out", async ({ page, context, baseURL }) => {
  let calls = 0;
  await context.addCookies([{ url: baseURL!, name: "eleven_has_session", value: "2" }]);
  await page.route("**/api/session/refresh*", route =>
    route.fulfill(++calls === 1 ? limited("15") : { status: 401, json: { status: 401 } }));
  const now = new Date();
  await page.clock.setFixedTime(now);
  await page.goto("/en/student");
  await expect(page.getByRole("button", { name: "Try again in 00:15" })).toBeDisabled();
  await page.reload();
  await expect(page.getByRole("button", { name: "Try again in 00:15" })).toBeDisabled();
  await expect(page).toHaveURL(/\/en\/student$/);
  expect((await context.cookies()).some(c => c.name === "eleven_has_session")).toBe(true);
  await page.clock.setFixedTime(new Date(now.getTime() + 16_000));
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  const retry = page.getByRole("button", { name: "Refresh session" });
  await expect(retry).toBeEnabled();
  expect(calls).toBe(1);
  await retry.click();
  await expect(page).toHaveURL(/\/en\/login$/);
  expect(calls).toBe(2);
});
