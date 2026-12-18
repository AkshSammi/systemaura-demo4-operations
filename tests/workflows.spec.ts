import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const dialog = (p: Page) => p.getByRole("dialog");
async function role(p: Page, from: string, to: string, employee = "EMP-101") {
  await button(p, from + " View").click();
  await dialog(p)
    .getByRole("combobox", { name: "View", exact: true })
    .selectOption(to);
  await dialog(p).getByLabel("Fictional employee").selectOption(employee);
  await button(p, "Switch view").click();
}
async function nav(p: Page, name: string) {
  const dock = p.getByRole("navigation", { name: "Primary navigation" });
  const item = dock.getByRole("button", { name, exact: true });
  if (await item.isVisible()) await item.click();
  else {
    await dock.getByRole("button", { name: "More", exact: true }).click();
    await p
      .getByRole("complementary", { name: "More modules" })
      .getByRole("button", { name, exact: true })
      .click();
  }
}
async function warehouseBalance(p: Page, n: number) {
  await p.getByLabel("Search records").fill("BRK-100");
  const row = p
    .getByRole("row")
    .filter({ hasText: "Main Warehouse" })
    .filter({ hasText: "BRK-100" });
  await expect(
    row.getByRole("cell", { name: n + " units", exact: true }).first(),
  ).toBeVisible();
}
async function movement(p: Page, kind: string, qty: number) {
  await button(p, "Record movement").first().click();
  await dialog(p).getByLabel("Movement type").selectOption(kind);
  await dialog(p).getByLabel("Inventory item").selectOption("BRK-100");
  await dialog(p).getByLabel("Quantity (units)").fill(String(qty));
  await dialog(p)
    .getByRole("button", { name: "Record movement", exact: true })
    .click();
}
test("manager assignment, employee completion, mandatory checklist and refresh reset", async ({
  page: p,
}) => {
  await p.goto("/");
  await nav(p, "Tasks");
  await button(p, "Create task").click();
  await dialog(p).getByLabel("Task title").fill("Acceptance inspection");
  await dialog(p).getByLabel("Assigned employee").selectOption("EMP-101");
  await button(p, "Save changes").click();
  await role(p, "Manager", "Employee");
  await expect(button(p, "Create task")).toHaveCount(0);
  await p.getByRole("button", { name: /Acceptance inspection/ }).click();
  await button(p, "Complete task").click();
  await dialog(p).getByLabel("Completion note").fill("   ");
  await button(p, "Complete task").click();
  await expect(dialog(p).getByRole("alert")).toContainText("Completion note");
  await dialog(p)
    .getByLabel("Completion note")
    .fill("Checked all machine guards");
  await button(p, "Complete task").click();
  await expect(
    p
      .locator(".kanban section")
      .filter({ has: p.getByRole("heading", { name: /Done/ }) })
      .getByText("Acceptance inspection"),
  ).toBeVisible();
  await button(p, "Daily checklists").click();
  const run = p
    .getByRole("row")
    .filter({ hasText: "Production changeover" })
    .filter({ hasText: "Outstanding" });
  await run.getByRole("button").click();
  await button(p, "Submit checklist").click();
  await expect(dialog(p).getByRole("alert")).toContainText("mandatory");
  for (const checkbox of await dialog(p).getByRole("checkbox").all())
    await checkbox.check();
  await button(p, "Submit checklist").click();
  await expect(
    p
      .getByRole("row")
      .filter({ hasText: "Production changeover" })
      .filter({ hasText: "Outstanding" }),
  ).toHaveCount(0);
  await nav(p, "Team");
  await button(p, "Olivia Bennett").click();
  await expect(dialog(p).getByText("Acceptance inspection")).toBeVisible();
  await button(p, "Close dialog").click();
  await nav(p, "Reports");
  await button(p, "Audit").click();
  await p.getByLabel("Search records").fill("Checked all machine guards");
  await expect(p.getByRole("row")).toHaveCount(2);
  const download = p.waitForEvent("download");
  await button(p, "Export filtered CSV").click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("ironwood-demo-audit.csv");
  const stream = await file.createReadStream();
  let csv = "";
  for await (const part of stream!) csv += part.toString();
  expect(csv).toContain("Checked all machine guards");
  expect(csv).toContain("Fictional demonstration data");
  expect(csv.trim().split("\r\n")).toHaveLength(2);
  await p.reload();
  await expect(button(p, "Manager View")).toBeVisible();
  await nav(p, "Tasks");
  await p.getByLabel("Search records").fill("Acceptance inspection");
  await expect(p.getByText("Acceptance inspection")).toHaveCount(0);
  expect(
    await p.evaluate(() => [
      localStorage.length,
      sessionStorage.length,
      document.cookie,
    ]),
  ).toEqual([0, 0, ""]);
});
test("inventory alert, purchasing approval, staged receipt, rejected issue and transfer on mobile", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 844 });
  const external: string[] = [];
  p.on("request", (req) => {
    if (new URL(req.url()).origin !== "http://localhost:3101")
      external.push(req.url());
  });
  await p.goto("/inventory");
  await warehouseBalance(p, 15);
  await movement(p, "Stock issued", 7);
  await warehouseBalance(p, 8);
  await button(p, "Alerts").click();
  await expect(p.getByRole("row").filter({ hasText: "BRK-100" })).toHaveCount(
    1,
  );
  await role(p, "Manager", "Employee");
  await p
    .getByRole("row")
    .filter({ hasText: "BRK-100" })
    .getByRole("button", { name: "Create request" })
    .click();
  await dialog(p).getByLabel("Quantity", { exact: true }).fill("20");
  await button(p, "Save draft").click();
  const row = p.getByRole("row").filter({ hasText: "Draft" });
  await row.getByRole("button", { name: /PR-/ }).click();
  await button(p, "Submit request").click();
  await dialog(p)
    .getByRole("button", { name: "Submit request", exact: true })
    .click();
  await expect(dialog(p).getByText("Submitted", { exact: true })).toBeVisible();
  await expect(button(p, "Approve request")).toHaveCount(0);
  const id = await dialog(p).getByRole("heading", { level: 2 }).innerText();
  await button(p, "Close dialog").click();
  await role(p, "Employee", "Manager");
  await button(p, id).click();
  await button(p, "Approve request").click();
  await dialog(p)
    .getByRole("button", { name: "Approve request", exact: true })
    .click();
  await button(p, "Generate purchase order").click();
  await button(p, "Generate order").click();
  await button(p, "Receive stock").click();
  await dialog(p).getByLabel("Received quantity").fill("12");
  await button(p, "Record receipt").click();
  await expect(
    dialog(p).getByText("Part received", { exact: true }),
  ).toBeVisible();
  await button(p, "Receive stock").click();
  await dialog(p)
    .getByLabel("Receipt ID")
    .fill("RC-" + id + "-1");
  await dialog(p).getByLabel("Received quantity").fill("8");
  await button(p, "Record receipt").click();
  await expect(dialog(p).getByRole("alert")).toContainText("already been used");
  await dialog(p)
    .getByLabel("Receipt ID")
    .fill("RC-" + id + "-2");
  await button(p, "Record receipt").click();
  await expect(dialog(p).getByText("Received", { exact: true })).toBeVisible();
  await button(p, "Purchase order document").click();
  await expect(
    dialog(p).getByText("DEMO — Not sent.", { exact: true }),
  ).toBeVisible();
  await button(p, "Close dialog").click();
  await button(p, "Close dialog").click();
  await nav(p, "Inventory");
  await warehouseBalance(p, 28);
  await button(p, "Alerts").click();
  await expect(p.getByRole("row").filter({ hasText: "BRK-100" })).toHaveCount(
    0,
  );
  await button(p, "Stock").click();
  await movement(p, "Stock issued", 29);
  await expect(dialog(p).getByRole("alert")).toContainText("Insufficient");
  p.once("dialog", (d) => d.accept());
  await button(p, "Cancel").click();
  await warehouseBalance(p, 28);
  await movement(p, "Stock transferred", 5);
  await warehouseBalance(p, 23);
  await expect(
    p
      .getByRole("row")
      .filter({ hasText: "Production Store" })
      .filter({ hasText: "BRK-100" })
      .getByRole("cell", { name: "27 units", exact: true }),
  ).toBeVisible();
  expect(external).toEqual([]);
  await p.reload();
  await warehouseBalance(p, 15);
});
test("schedule conflict, dashboard editing, personalisation and reset", async ({
  page: p,
}) => {
  await p.goto("/");
  await button(p, "Customise").click();
  await button(p, "Move Total employees later").click();
  await button(p, "Resize Total employees").click();
  await button(p, "Remove Total employees").click();
  await expect(button(p, "Remove Total employees")).toHaveCount(0);
  await p.getByLabel("Add supported widget").selectOption("employees");
  await button(p, "Add widget").click();
  await expect(button(p, "Resize Total employees")).toBeVisible();
  await button(p, "Restore default").click();
  await expect(button(p, "Resize Total employees")).toBeVisible();
  await button(p, "Done editing").click();
  await nav(p, "Scheduling");
  await button(p, "Create shift").click();
  await dialog(p)
    .getByRole("combobox", { name: "Employee", exact: true })
    .selectOption("EMP-101");
  await dialog(p).getByLabel("Start (Melbourne)").fill("2030-08-20T22:00");
  await dialog(p).getByLabel("End (Melbourne)").fill("2030-08-21T06:00");
  await button(p, "Save changes").click();
  await expect(p.getByRole("status")).toContainText("Changes saved");
  await button(p, "Create shift").click();
  await dialog(p)
    .getByRole("combobox", { name: "Employee", exact: true })
    .selectOption("EMP-101");
  await dialog(p).getByLabel("Start (Melbourne)").fill("2030-08-21T05:00");
  await dialog(p).getByLabel("End (Melbourne)").fill("2030-08-21T08:00");
  await button(p, "Save changes").click();
  await expect(dialog(p).getByRole("alert")).toContainText("overlapping");
  p.once("dialog", (d) => d.accept());
  await button(p, "Cancel").click();
  await nav(p, "Settings");
  await p.getByLabel("Fictional business name").fill("Banksia Works");
  p.once("dialog", (d) => d.dismiss());
  await nav(p, "Overview");
  await expect(p).toHaveURL("/settings");
  await button(p, "Save profile").click();
  await nav(p, "Overview");
  await expect(p.locator(".hero").getByText("Banksia Works")).toBeVisible();
  await nav(p, "Settings");
  await button(p, "Reset demo").click();
  await dialog(p)
    .getByRole("button", { name: "Reset demo", exact: true })
    .click();
  await expect(
    p.locator(".hero").getByText("Ironwood Components"),
  ).toBeVisible();
});
test("guided tour steps, skip, exit, restart and accessible drawer", async ({
  page: p,
}) => {
  await p.goto("/");
  await button(p, "Guided tour").click();
  const tour = p.getByRole("complementary", { name: "Guided tour" });
  await expect(tour).toBeFocused();
  await button(p, "Next").click();
  await expect(p).toHaveURL("/tasks");
  await button(p, "Previous").click();
  await expect(p).toHaveURL("/");
  await button(p, "Skip step").click();
  await expect(tour).toContainText("2 of 16");
  await button(p, "Exit guided tour").click();
  await expect(tour).toHaveCount(0);
  await button(p, "Guided tour").click();
  for (let i = 0; i < 15; i++) await button(p, "Next").click();
  await expect(tour).toContainText("Review the audit trail");
  await button(p, "Finish tour").click();
  await expect(tour).toHaveCount(0);
});
test("responsive routes, keyboard, WCAG axe scan and screenshots", async ({
  page: p,
}) => {
  test.setTimeout(90000);
  await mkdir("docs/screenshots", { recursive: true });
  for (const width of [360, 390, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: width < 500 ? 844 : 1000 });
    for (const route of [
      "/",
      "/employees",
      "/schedule",
      "/tasks",
      "/checklists",
      "/inventory",
      "/purchasing",
      "/reports",
      "/settings",
    ]) {
      await p.goto(route);
      await expect(p.getByRole("heading", { level: 1 })).toBeVisible();
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
    await p.goto("/");
    if (width === 1440 || width === 390) {
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({
        path: `docs/screenshots/overview-${width}.png`,
        animations: "disabled",
      });
      await p.goto("/schedule");
      await expect(
        p.getByRole("heading", { name: "Team & Shift Hub" }),
      ).toBeVisible();
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({
        path: `docs/screenshots/team-shift-hub-${width}.png`,
        animations: "disabled",
      });
      await p.goto("/");
      await expect(
        p.getByRole("heading", { name: "Operations Dashboard" }),
      ).toBeVisible();
    }
    if (width === 1440 || width === 390) {
      const scan = await new AxeBuilder({ page: p })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(
        scan.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
      ).toEqual([]);
    }
  }
  await p.emulateMedia({ reducedMotion: "reduce" });
  await expect(p.locator(".page-content")).toHaveCSS("animation-name", "none");
  await p.keyboard.press("Tab");
  await expect(p.getByText("Skip to content")).toBeFocused();
  await expect(
    p.getByRole("link", { name: "Contact Systemaura" }),
  ).toHaveAttribute("href", "https://systemaura.com.au/");
});

test("business identity follows personalisation and resets on refresh", async ({
  page: p,
}) => {
  await p.goto("/");
  const header = p.getByRole("banner");
  await expect(header.getByText("Ironwood Components")).toBeVisible();
  await expect(
    header.getByText("Powered by Systemaura Solutions"),
  ).toBeVisible();
  await expect(header.locator("svg.company-logo")).toBeVisible();
  await expect(p.locator(".hero-symbol .company-logo")).toBeVisible();

  await nav(p, "Settings");
  await expect(p.getByLabel("Fictional business name")).toHaveValue(
    "Ironwood Components",
  );
  const preview = p.getByRole("img", { name: "Fictional logo preview" });
  await expect(preview.locator("svg.company-logo")).toBeVisible();
  await p.getByLabel("Fictional business name").fill("Banksia Works");
  await p.getByLabel("Local logo", { exact: false }).setInputFiles({
    name: "banksia.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGOIVrUEAAGYALpGN2NdAAAAAElFTkSuQmCC",
      "base64",
    ),
  });
  await expect(preview.locator("img.company-logo")).toBeVisible();
  await button(p, "Save profile").click();
  await expect(header.getByText("Banksia Works")).toBeVisible();
  await expect(header.locator("img.company-logo")).toHaveAttribute(
    "src",
    /^data:image\/png/,
  );

  await nav(p, "Overview");
  await expect(p.locator(".hero").getByText("Banksia Works")).toBeVisible();
  await expect(p.locator(".hero-symbol img.company-logo")).toBeVisible();

  await nav(p, "Reports");
  const reportBrand = p.locator(".page-title .company-identity");
  await expect(reportBrand).toContainText("Banksia Works");
  await expect(reportBrand.locator("img.company-logo")).toBeVisible();

  await nav(p, "Purchasing");
  await button(p, "Orders").click();
  await button(p, "PO-103").click();
  await button(p, "Purchase order document").click();
  const orderBrand = dialog(p).locator("#print-order .company-identity");
  await expect(orderBrand).toContainText("Banksia Works");
  await expect(orderBrand.locator("img.company-logo")).toBeVisible();

  await p.reload();
  await expect(header.getByText("Ironwood Components")).toBeVisible();
  await expect(header.locator("svg.company-logo")).toBeVisible();
  await nav(p, "Reports");
  await expect(reportBrand).toContainText("Ironwood Components");
  await expect(reportBrand.locator("svg.company-logo")).toBeVisible();
});
