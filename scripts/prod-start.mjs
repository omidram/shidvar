import { spawn, spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { copyStandaloneAssets } from "./copy-standalone-assets.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const only = process.argv[2];
const ensure = path.join(root, "scripts", "ensure-schema.mjs");
const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");

const sync = spawnSync(process.execPath, [ensure], { cwd: root, env: process.env, stdio: "inherit" });
if ((sync.status ?? 1) !== 0) process.exit(sync.status ?? 1);

if (only !== "shidbar") {
  const blank = path.join(root, "scripts", "blank-slate.mjs");
  const wiped = spawnSync(process.execPath, [blank], { cwd: root, env: process.env, stdio: "inherit" });
  if ((wiped.status ?? 1) !== 0) {
    console.error("Blank slate did not finish. Start continues so the site stays up.");
  }
}

const standalone = copyStandaloneAssets();
const children = [];

function launch(surface, port) {
  const env = { ...process.env, PORT: String(port), HOSTNAME: "0.0.0.0", APP_SURFACE: surface };
  console.log(`Starting ${surface} on 0.0.0.0:${port}…`);
  const child = standalone
    ? spawn(process.execPath, [standalone], { cwd: path.dirname(standalone), env, stdio: "inherit" })
    : spawn(process.execPath, [nextBin, "start", "--port", String(port), "--hostname", "0.0.0.0"], { cwd: root, env, stdio: "inherit" });
  children.push(child);
  child.on("exit", (code, signal) => {
    console.error(`${surface} stopped (${signal || code}).`);
    for (const other of children) {
      if (other !== child && other.exitCode === null && !other.killed) other.kill();
    }
    process.exit(code ?? 1);
  });
}

if (only !== "shidbar") launch("shidro", process.env.PORT || "5500");
if (only !== "shidro") launch("shidbar", process.env.SHIDBAR_PORT || "3019");

function stop(signal) {
  for (const child of children) {
    if (child.exitCode === null && !child.killed) child.kill(signal);
  }
}

process.on("SIGINT", () => stop("SIGINT"));
process.on("SIGTERM", () => stop("SIGTERM"));
