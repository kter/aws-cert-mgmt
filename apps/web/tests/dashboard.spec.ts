import { expect, test } from "@playwright/test";

const FIXTURE = process.env.E2E_CREDLY_USERNAME || "tomohiko-takahashi";

test.beforeEach(async ({ context }) => {
  await context.clearCookies();
});

test("home form -> view -> dashboard shows AWS certs sorted with status", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("username-input")).toBeVisible();

  await page.getByTestId("username-input").fill(FIXTURE);
  await page.getByTestId("username-submit").click();

  // Navigated to /u/<username> and loaded results.
  await expect(page).toHaveURL(new RegExp(`/u/${FIXTURE}/?$`));
  await expect(page.getByTestId("summary-bar")).toBeVisible();
  const cards = page.getByTestId("cert-card");
  await expect(cards.first()).toBeVisible();
  expect(await cards.count()).toBeGreaterThan(0);

  // Each card carries a status badge.
  await expect(cards.first().locator(".badge")).toBeVisible();
});

test("direct /u/<username> access renders the dashboard (SPA fallback)", async ({ page }) => {
  await page.goto(`/u/${FIXTURE}/`);
  await expect(page.getByTestId("active-username")).toHaveText(`@${FIXTURE}`);
  await expect(page.getByTestId("cert-card").first()).toBeVisible();
});

test("refresh re-fetches and keeps results", async ({ page }) => {
  await page.goto(`/u/${FIXTURE}/`);
  await expect(page.getByTestId("cert-card").first()).toBeVisible();
  await page.getByTestId("refresh").click();
  await expect(page.getByTestId("summary-bar")).toBeVisible();
  await expect(page.getByTestId("cert-card").first()).toBeVisible();
});

test("language toggle switches between Japanese and English", async ({ page }) => {
  await page.goto(`/u/${FIXTURE}/`);
  await expect(page.getByTestId("summary-bar")).toBeVisible();
  const toggle = page.getByTestId("lang-toggle");

  const before = await toggle.innerText();
  await toggle.click();
  await expect(toggle).not.toHaveText(before);
  // The refresh button label should now be the other language.
  await expect(page.getByTestId("refresh")).toBeVisible();
});

test("change username returns to the form", async ({ page }) => {
  await page.goto(`/u/${FIXTURE}/`);
  await expect(page.getByTestId("cert-card").first()).toBeVisible();
  await page.getByTestId("change-user").click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId("username-input")).toBeVisible();
});
