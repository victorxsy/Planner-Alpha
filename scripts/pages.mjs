// Build in a clean directory: never copy .env files, server routes or private credentials.
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  rmSync,
} from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
const base = "/Planner-Alpha";
const dir = mkdtempSync(".demo-build-");
try {
  for (const path of [
    "src",
    "public",
    "tsconfig.json",
    "postcss.config.mjs",
    "package.json",
  ])
    cpSync(path, dir + "/" + path, {
      recursive: true,
      filter: (p) => p !== "src/app/api",
    });
  const css = dir + "/src/app/globals.css";
  writeFileSync(
    css,
    readFileSync(css, "utf8").replaceAll("url(/", "url(" + base + "/"),
  );
  writeFileSync(
    dir + "/next.config.mjs",
    "export default " +
      JSON.stringify({
        output: "export",
        basePath: base,
        devIndicators: false,
      }),
  );
  const env = { ...process.env };
  for (const key of Object.keys(env))
    if (/SUPABASE|OPENAI|NEXT_PUBLIC|PRIVATE_AI/.test(key)) delete env[key];
  execFileSync(
    process.execPath,
    [resolve("node_modules/next/dist/bin/next"), "build", "--webpack"],
    { cwd: dir, stdio: "inherit", env },
  );
  rmSync("out/Planner-Alpha", { force: true, recursive: true });
  cpSync(dir + "/out", "out/Planner-Alpha", { recursive: true });
} finally {
  rmSync(dir, { recursive: true, force: true });
}
