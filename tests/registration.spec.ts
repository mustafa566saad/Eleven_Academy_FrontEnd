import { expect, test } from "@playwright/test";

const email = "student@example.test";

test("duplicate email, pending registration, resend timer and email correction", async ({ page }) => {
  let attempts = 0;
  await page.route("**/api/session/register*", route => {
    expect(route.request().postDataJSON().address).toBe("شارع الاختبار، الإسكندرية");
    expect(route.request().postDataJSON().phone).toBe("01012345678");
    return route.fulfill(
      ++attempts === 1
        ? { status: 409, json: { title: "Auth.EmailAlreadyExists" } }
        : { json: { requiresEmailConfirmation: true } },
    );
  });
  await page.route("**/Auth/resend-confirmation*", route => route.fulfill({ body: "sent" }));
  await page.clock.install();
  await page.goto("/en/register");
  await page.locator("#firstName").fill("Test");
  await page.locator("#lastName").fill("Student");
  await page.locator("#email").fill("existing@example.test");
  await page.locator("#password").fill("Example123!");
  await page.locator("#address").fill("   ");
  await page.locator('button[type="submit"]').click();
  await expect(page.locator("#address-error")).toContainText("Enter your address");
  expect(attempts).toBe(0);
  await page.locator("#address").fill("  شارع الاختبار، الإسكندرية  ");
  await expect(page.locator('label[for="phone"]')).toHaveText("Mobile number *");
  await page.locator('button[type="submit"]').click();
  await expect(page.locator("#phone-error")).toContainText("Enter your mobile number");
  expect(attempts).toBe(0);
  await page.locator("#phone").fill("٠١٠١٢٣٤٥٦٧٨");
  await page.locator('button[type="submit"]').click();
  await expect(page.locator("#email-error")).toContainText("already registered");
  await page.locator("#email").fill(email);
  await page.locator('button[type="submit"]').click();
  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByRole("button", { name: /Try again in/ })).toBeDisabled();
  expect(await page.evaluate(() => document.cookie)).not.toContain("eleven_has_session");
  await page.clock.fastForward(61_000);
  await page.getByRole("button", { name: "Resend confirmation link" }).click();
  await expect(page.getByText(/a new confirmation link has been sent/)).toBeVisible();
  await page.getByRole("button", { name: /different email/ }).click();
  await expect(page.locator("#email")).toHaveValue(email);
  await expect(page.locator("#password")).toHaveValue("");
});

test("unconfirmed login can resend and the link can be verified during countdown", async ({ page }) => {
  await page.route("**/api/session/login*", route => route.fulfill({
    status: 403, json: { title: "Auth.EmailNotConfirmed" },
  }));
  await page.route("**/Auth/resend-confirmation*", route => route.fulfill({ body: "sent" }));
  await page.route("**/Auth/confirm-email*", route => route.fulfill({ body: "confirmed" }));
  await page.goto("/en/login");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill("Example123!");
  await page.locator('button[type="submit"]').click();
  await page.getByRole("button", { name: "Resend confirmation link" }).click();
  await expect(page.getByRole("button", { name: /Try again in/ })).toBeDisabled();
  await page.goto("/en/confirm-email?userId=test&token=valid");
  await expect(page.getByText(/Your email address is confirmed/)).toBeVisible();
  await page.getByRole("link", { name: "Back to sign in" }).click();
  await expect(page).toHaveURL(/\/en\/login/);
});
