import { mkdirSync } from "node:fs";
mkdirSync(".tools", { recursive: true });
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(10000);
  const base = "http://127.0.0.1:4181/";
  p.on("pageerror", (e) => console.error(e.message));
  p.on("console", (m) => {
    if (/font|error|Exception/i.test(m.text()))
      console.log(m.text().slice(0, 200));
  });
  await p.goto(base);
  await p.screenshot({ path: ".tools/home.png" });
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const background = (selector) =>
    p.locator(selector).evaluate((el) => getComputedStyle(el).backgroundColor);
  assert.equal(await background("aside"), "rgb(17, 24, 39)");
  assert.equal(await background(".primary:visible"), "rgb(255, 182, 29)");
  assert.equal(await background(".wl"), "rgb(255, 255, 255)");
  await btn("Theme").click();
  assert.equal(await background("aside"), "rgb(24, 24, 24)");
  assert.equal(await background(".wl"), "rgb(34, 34, 34)");
  assert.equal(await background(".panel"), "rgb(45, 45, 45)");
  assert.equal(await background(".primary:visible"), "rgb(255, 182, 29)");
  await p.screenshot({ path: ".tools/dark.png", fullPage: true });
  await btn("Theme").click();
  await btn("EN").click();
  const search = p.getByRole("searchbox");
  await search.fill("E02");
  assert(await btn("Verify (0)").isDisabled());
  await search.fill("");
  await p.getByLabel("Read only").check();
  assert(await btn("Verify (1)").isDisabled());
  await p.getByLabel("Read only").uncheck();
  await btn("Verify (1)").click();
  await btn("Confirm").click();
  await p.getByText("Verified", { exact: true }).waitFor();
  await btn("Employee picker").click();
  await p.getByLabel("E01").check();
  await search.fill("E02");
  await p.getByText(/Hidden selections 1/).waitFor();
  await btn("Leave approval").click();
  assert(await btn("Reject").isDisabled());
  await btn("Approve").click();
  await p.getByRole("dialog").getByText("Approve").click();
  await btn("Shift editor").click();
  await p.getByText(/8h 0m/).waitFor();
  await p.getByLabel("Ends next day").uncheck();
  assert(await btn("Save").isDisabled());
  await btn("My Workspace").click();
  await btn("Next").click();
  await btn("E06").waitFor();
  await btn("Previous").click();
  await btn("ID").click();
  await btn("E12").waitFor();
  await btn("ID").click();
  await p.getByRole("combobox", { name: "Team" }).selectOption("HR");
  assert.equal(await p.locator("tbody tr").count(), 4);
  await p.getByRole("combobox", { name: "Team" }).selectOption("");
  await btn("E01").click();
  await p.getByLabel("Note", { exact: true }).fill("Demo note");
  p.once("dialog", (d) => d.dismiss());
  await p.keyboard.press("Escape");
  await btn("Save").click();
  await p.getByText("Demo note").waitFor();
  await p.getByLabel("Company").selectOption("DEMO B");
  assert.equal(await p.getByText("Demo note").count(), 0);
  await btn("Payroll review").click();
  assert(await btn("Approve run").isDisabled());
  await p.getByText("฿29,200.00").waitFor();
  await p.getByText(/Apply approved hours/).click();
  await p.getByText("฿29,400.00").waitFor();
  await p.getByLabel("Simulate role").selectOption("review");
  await btn("Approve run").click();
  await btn("Close sample run").click();
  await p.getByText(/Results locked/).waitFor();
  await btn("Icons").click();
  await p.getByLabel("Icon name").fill("clock");
  await btn("Clock3").click();
  assert.match(await p.locator("pre").innerText(), /Clock3/);
  await btn("My Workspace").click();
  await p.reload();
  await btn("E01").waitFor();
  await p.screenshot({ path: ".tools/workspace.png", fullPage: true });
  await p.setViewportSize({ width: 360, height: 740 });
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= 360));
  for (const slug of [
    "design-guide",
    "icons",
    "shift-editor",
    "payroll-review",
    "attendance",
    "form-controls",
    "employee-picker",
    "leave-approval",
    "colors-type",
  ]) {
    await p.goto(base + "#" + slug);
    await p.waitForFunction(
      (slug) =>
        document
          .querySelector('[aria-current="page"]')
          ?.textContent.toLowerCase()
          .replace(/[^a-z0-9]+/g, "-") === slug,
      slug,
    );
    assert(
      await p.evaluate(() => document.documentElement.scrollWidth <= 360),
      slug,
    );
  }
  console.log("Portal passed");
  await p.goto(
    base +
      "storybook/iframe.html?id=wolong-playground--attendance&viewMode=story",
  );
  await p.getByRole("searchbox").waitFor();
  await p.goto(
    base + "storybook/iframe.html?id=wolong-controls--busy&viewMode=story",
  );
  await p.locator('button[aria-busy="true"]:disabled').waitFor();
  console.log("Storybook passed");
  await p.setViewportSize({ width: 1280, height: 800 });
  await p.goto(base + "widgetbook/");
  await p
    .locator("flutter-view")
    .waitFor({ state: "attached", timeout: 35000 });
  await p.waitForTimeout(3500);
  await p.mouse.click(126, 114);
  await p.waitForTimeout(2000);
  console.log(p.url());
  await p.screenshot({ path: ".tools/attendance.png" });
  await p.mouse.click(125, 210);
  await p.waitForTimeout(1200);
  assert.match(p.url(), /shift-editor/);
  await p.screenshot({ path: ".tools/shift.png" });
  await p.mouse.click(795, 255);
  await p.waitForTimeout(550);
  await p.screenshot({ path: ".tools/shift-invalid.png" });
  console.log("Widgetbook mounted");
} finally {
  await browser.close();
}
