import { chromium } from "playwright";
import sharp from "sharp";
import http from "node:http";
import fs from "node:fs";
const server = http.createServer((req, res) => {
  if (req.url === "/")
    return res.end('<script type="module" src="/studio.js"></script>');
  res.setHeader("Content-Type", "text/javascript");
  res.end(
    fs.readFileSync(
      req.url === "/studio.js"
        ? "art/studio.js"
        : "node_modules/three/build/" + req.url.split("/").pop(),
    ),
  );
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--enable-unsafe-swiftshader", "--no-sandbox"],
});
try {
  const p = await browser.newPage();
  p.on("pageerror", (e) => console.log(e.message));
  await p.goto("http://127.0.0.1:" + server.address().port);
  await p.waitForFunction(() => window.draw !== undefined);
  for (const face of ["unimpressed", "talk", "smug", "stunned", "devastated"]) {
    const frames = [],
      n = face === "unimpressed" ? 48 : 32;
    for (let i = 0; i < n; i++) {
      const png = Buffer.from(
        await p.evaluate(([face, t]) => window.draw(face, t), [face, i / n]),
        "base64",
      );
      if (!i && face === "unimpressed")
        await sharp(png).resize(160).webp().toFile("public/saher/still.webp");
      const f = await sharp(png).resize(160).ensureAlpha().raw().toBuffer();
      frames.push(f);
    }
    await sharp(Buffer.concat(frames), {
      raw: { width: 160, height: 160 * n, channels: 4, pageHeight: 160 },
    })
      .webp({ loop: 0, delay: Array(n).fill(64), quality: 79 })
      .toFile("public/saher/" + face + ".webp");
    console.log(face);
  }
} finally {
  await browser.close();
  server.close();
}
