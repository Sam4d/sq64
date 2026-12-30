import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  for (const mobile of [true, false]) {
    const p = await b.newPage({
      isMobile: mobile,
      hasTouch: mobile,
      viewport: mobile
        ? { width: 375, height: 812 }
        : { width: 1440, height: 900 },
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => {
      localStorage.engine = '"Stockfish"';
      localStorage.sound = "false";
      localStorage.botPace = '"Quick"';
    });
    p.setDefaultTimeout(13000);
    const click = (name) =>
      p
        .getByRole("button", { name, exact: true })
        .filter({ visible: true })
        .first()
        .click();
    await p.goto(process.env.URL);
    await p.waitForSelector(".board");
    await p.screenshot({ path: "/tmp/clubsetup" + mobile + ".png" });
    await click("Choose cat");
    await p.getByLabel("Filter playing style").selectOption("Attacking");
    await p.getByLabel("Find opponent").fill("1200");
    assert.equal(await p.locator(".roster button").count(), 1);
    await p.locator(".roster button").first().click();
    if (mobile) await click("Settings");
    await click("Playing assistance");
    await click("Guided");
    const teacher = mobile ? "Meowzart" : "Professor Claw";
    await p.getByLabel("Coach personality").selectOption(teacher);
    await p.getByLabel("Bot chat").check();
    await click("Done");
    await click("Choose opening");
    const field = p.getByLabel("Custom FEN");
    await field.fill("broken");
    await click("Done");
    await p.getByRole("alert").waitFor();
    await field.fill("4k3/8/8/8/4p3/3N4/8/4K3 w - - 0 1");
    await click("Done");
    await p.locator('[data-square="d3"]').waitFor();
    await click("Start game");
    await p.locator(".arrow.threat").waitFor();
    assert.equal(
      await p.locator(".arrow.threat").first().getAttribute("aria-label"),
      "Threat e4d3",
    );
    await p.locator(".arrow.suggestion").waitFor();
    await p.locator('.square[aria-label^="d3"]').click();
    assert.equal(await p.locator(".arrow.threat").count(), 0);
    await p.locator('.square[aria-label^="f4"]').click();
    await p.locator(".botChat").waitFor({ state: "attached" });
    await p.locator(".coachGrade").waitFor({ state: "attached" });
    assert.equal(
      await p.locator(".speechBubble b").first().innerText(),
      teacher,
    );
    await p.screenshot({ path: "/tmp/clubgame" + mobile + ".png" });
    assert.deepEqual(errors, []);
    console.log(
      mobile ? "Mobile" : "Desktop",
      "roster, starting FEN, red/green arrows, chat and grades passed",
    );
    await p.close();
  }
} finally {
  await b.close();
}
