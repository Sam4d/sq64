import { chromium } from "playwright";
import assert from "node:assert/strict";
import { courses, tracks, order } from "./courses.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  await page.goto(process.env.URL + "/#courses");
  await page.waitForSelector(".shelf");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().tap();
  const select = (label, value) =>
    page.getByLabel(label, { exact: true }).selectOption(value);
  const shot = async (name) => {
    await page.screenshot({ path: "/tmp/" + name + ".png" });
  };
  assert.equal(
    await page.locator(".tilegrid button:not(:has(.lessonIcon))").count(),
    0,
  );
  const icons = await page
    .locator(".tilegrid .lessonIcon")
    .evaluateAll((list) =>
      list.map((icon) => [...icon.children].map((el) => el.src).join(" ")),
    );
  assert.equal(new Set(icons).size, icons.length);
  assert.equal(icons.length, courses.length + 11);
  assert.equal(order.length, new Set(order).size);
  await page.evaluate(() => document.fonts.ready);
  await shot("catshelf");
  await select("Level", "Advanced");
  await select("Topic", "Calculation");
  assert.equal(
    await page.locator(".tilegrid button").count(),
    tracks.at(-1)[2].length,
  );
  await click("The opera finish");
  await page.waitForSelector(".saher .rendered");
  const face = page.locator(".saher .cat");
  await page.waitForTimeout(420);
  await shot("catcoach");
  const sprite = face.locator(".rendered");
  await page.waitForSelector(".headPlane image");
  const frame = await sprite.screenshot();
  await page.waitForTimeout(320);
  assert(
    !(await sprite.screenshot()).equals(frame),
    "Saher must move between frames",
  );
  const advice = await page.locator(".saher p").innerText();
  await click("Ask Saher for a tip");
  assert.notEqual(await page.locator(".saher p").innerText(), advice);
  await page.waitForTimeout(550);
  assert.match(await face.getAttribute("class"), /smug/);
  await shot("catpet");
  await click("All courses");
  assert.equal(
    await page.getByLabel("Level", { exact: true }).inputValue(),
    "Advanced",
  );
  await select("Progress", "Completed");
  await click("Clear filters");
  await page.setViewportSize({ width: 320, height: 568 });
  await shot("catsmall");
  assert(
    await page.evaluate(
      () => document.querySelector(".library").scrollWidth <= innerWidth,
    ),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(
    await page
      .locator(".daily .cat")
      .evaluate((el) => el.getAnimations({ subtree: true }).length),
    0,
  );
  await page.waitForSelector('.daily .cat image[href="/saher-anime.webp"]');
  assert.deepEqual(errors, []);
  console.log(
    icons.length,
    "unique icons. Filters, speech, layered animation and reduced motion passed.",
  );
} finally {
  await browser.close();
}
