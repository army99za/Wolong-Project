import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync(".tools", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const origin = "http://127.0.0.1:4181";
const button = (name) => page.getByRole("button", { name, exact: true });
const hit = (name) => button(name).click();
const see = (value) => page.getByText(value, { exact: true }).first().waitFor();
const role = async (v) => {
  await page.getByLabel("Demo role").selectOption(v);
  await page.waitForFunction(
    (r) =>
      document.querySelector('[aria-label="Demo role"]')?.value === r &&
      !document.querySelector('[aria-label="Demo role"]').disabled,
    v,
  );
};
const nav = async (name) =>
  page.locator("aside").getByRole("button", { name, exact: true }).click();
const done = async () =>
  page.waitForFunction(
    () => !document.querySelector('[aria-label="Demo role"]').disabled,
  );
page.setDefaultTimeout(5500);
page.on("pageerror", (e) => console.log(e.message));
try {
  await page.goto(origin + "/erp");
  await hit("Language");
  await hit("Continue");
  await hit("Simulate OTP");
  await see("฿29,200.00");
  await page.screenshot({ path: ".tools/erp.png" });
  await nav("Employees");
  await page.getByLabel("Select E01").check();
  await page.getByRole("searchbox").fill("E02");
  await see("Selected 1 · Hidden 1");
  const downloading = page.waitForEvent("download");
  await hit("CSV (1)");
  const download = await downloading;
  assert.equal(download.suggestedFilename(), "roster-A.csv");
  await hit("E02");
  await page.getByRole("dialog").locator("select").selectOption("Remote");
  await hit("Save profile");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await role("Owner");
  await nav("Custom fields");
  await page.getByLabel("Field label").fill("Area");
  await hit("Add field");
  await see("Area");
  await nav("Organization");
  await page.getByLabel("HR edit").uncheck();
  await hit("Save grants");
  await done();
  await role("HR");
  await nav("Employees");
  await hit("E02");
  await page.getByLabel("Area").waitFor();
  assert(await button("Save profile").isDisabled());
  await hit("Close");
  await role("Owner");
  await nav("Organization");
  await page.getByLabel("HR edit").check();
  await hit("Save grants");
  await done();
  await role("HR");
  await nav("Approvals");
  await hit("Submit correction");
  await done();
  assert(await button("Approve request").isDisabled());
  await role("Reviewer");
  await hit("Approve request");
  await hit("Open payroll");
  await see("฿29,400.00");
  await role("HR");
  await hit("Calculate as HR");
  await done();
  assert(await button("Authorize payroll").isDisabled());
  await role("Reviewer");
  await hit("Authorize payroll");
  await hit("Close run");
  await hit("Cancel");
  await hit("Close run");
  await hit("Confirm close");
  await hit("Open payslip");
  await see("฿8,500.00");
  await role("Employee");
  await see("฿8,500.00");
  await page.getByLabel("Company").selectOption("B");
  await done();
  await nav("Payslip");
  await see("Close the run first. E02 access required.");
  await page.setViewportSize({ width: 360, height: 800 });
  for (const label of [
    "My workspace",
    "Employees",
    "Custom fields",
    "Organization",
    "Approvals",
    "Payroll",
    "Payslip",
  ]) {
    await hit("Menu");
    await nav(label);
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= 360),
      label,
    );
  }
  console.log("ERP OK");
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(origin + "/widgetbook/#/?path=wolong-hr%2Fhr-api");
  await page
    .locator("flutter-view")
    .waitFor({ state: "attached", timeout: 30000 });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: ".tools/flutter-api.png" });
  async function flutterClick(y, route) {
    const response = page.waitForResponse(
      (r) => r.url().endsWith("/" + route),
      { timeout: 7000 },
    );
    await page.mouse.click(620, y);
    const r = await response;
    assert.equal(r.status(), 200);
    const state = await r.json();
    await page.waitForTimeout(550);
    return state;
  }
  assert.equal((await flutterClick(150, "workspace")).pay.total, 29200);
  await page.screenshot({ path: ".tools/loaded.png" });
  assert.equal((await flutterClick(294, "commands")).request.status, "pending");
  await flutterClick(194, "workspace");
  assert.equal((await flutterClick(294, "commands")).pay.total, 29400);
  await flutterClick(194, "workspace");
  assert.equal((await flutterClick(294, "commands")).pay.status, "review");
  await flutterClick(194, "workspace");
  assert.equal((await flutterClick(294, "commands")).pay.status, "approved");
  assert.equal((await flutterClick(294, "commands")).slip.net, 8500);
  console.log("Flutter HR API OK");
} catch (e) {
  await page.screenshot({ path: ".tools/failure.png" });
  throw e;
} finally {
  await browser.close();
}
