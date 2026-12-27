import { expect, test } from "@playwright/test";

for (const [locale, width] of [["ar", 375], ["en", 1280]] as const) {
  test(`social links on ${locale} public pages`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/${locale}/courses`, { waitUntil: "domcontentloaded" });
    const header = page.locator("header").first();
    if (width < 1024) await header.locator("button[aria-expanded]").last().click();
    const footer = page.locator("footer");
    for (const name of ["WhatsApp", "Facebook", "Instagram", "LinkedIn", "TikTok"]) {
      await expect(header.locator(`a[aria-label="${name}"]`)).toHaveCount(0);
      const link = footer.getByRole("link", { name, exact: true });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("target", "_blank");
      if (name === "WhatsApp") await expect(link).toHaveAttribute("href", "https://wa.me/201011024763");
    }
    await header.locator("nav").getByRole("link", { name: locale === "ar" ? "تواصل معنا" : "Contact Us" }).click();
    await expect(page).toHaveURL(/#contact$/);
    await expect(page.locator("#contact")).toBeInViewport({ ratio: 0.95 });
    if (width < 1024) await expect(header.locator("button[aria-expanded]").last()).toHaveAttribute("aria-expanded", "false");
  });
}
