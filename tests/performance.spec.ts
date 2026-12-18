import { expect, test, devices } from "@playwright/test";
import { writeFile } from "node:fs/promises";
test.use({ ...devices["Pixel 7"], defaultBrowserType: "chromium" });
test("mobile cold-load LCP and local interaction latency", async ({
  page,
  context,
}) => {
  const observer = await context.newCDPSession(page);
  await observer.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await observer.send("Network.enable");
  await observer.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 40,
    downloadThroughput: 200000,
    uploadThroughput: 93750,
  });
  await page.addInitScript(() => {
    const metrics = { lcp: 0 };
    Object.assign(window, { demoPerformance: metrics });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) metrics.lcp = entry.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
  });
  await page.goto("/");
  await page.getByRole("heading", { name: "Operations Dashboard" }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await expect(
    page.getByRole("button", { name: "Customise", exact: true }),
  ).toBeVisible();
  await page.waitForFunction(
    () => Reflect.get(window, "demoPerformance").lcp > 0,
  );
  await page.waitForTimeout(500);
  const lcp = await page.evaluate(
    () => Reflect.get(window, "demoPerformance").lcp as number,
  );
  const interaction = await page.evaluate(async () => {
    const button = [...document.querySelectorAll("button")].find(
      (el) => el.textContent?.trim() === "Customise",
    )!;
    const started = performance.now();
    button.click();
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
    return performance.now() - started;
  });
  await expect(page.getByLabel("Add supported widget")).toBeVisible();
  const result = {
    browser: "Chromium",
    viewport: "Pixel 7 emulation, 393 × 727 CSS px",
    server: "Local production Next.js",
    cpuThrottle: 4,
    rttMs: 40,
    downloadKbps: 1600,
    uploadKbps: 750,
    lcpMs: Math.round(lcp),
    interactionMs: Math.round(interaction),
  };
  await writeFile(
    "docs/performance.json",
    JSON.stringify(result, null, 2) + "\n",
  );
  console.log(result);
  expect(lcp).toBeLessThanOrEqual(2500);
  expect(interaction).toBeLessThanOrEqual(300);
});
