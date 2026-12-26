import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const paths = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile())
  .map((e) => e.parentPath.replace(/^dist/, "") + "/" + e.name)
  .filter((p) => p != "/sw.js" && !p.endsWith(".txt"))
  .sort();
const hash = createHash("sha256");
for (const path of paths) hash.update(path).update(readFileSync("dist" + path));
const version =
  "sq64-" +
  hash.update(readFileSync("worker-source.js")).digest("hex").slice(0, 14);
writeFileSync(
  "dist/sw.js",
  "const version=" +
    JSON.stringify(version) +
    ",paths=" +
    JSON.stringify(paths) +
    ";\n" +
    readFileSync("worker-source.js", "utf8"),
);
