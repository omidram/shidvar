import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
const only = process.argv[2];
const children = [];

function launch(surface, port) {
  const env = { ...process.env, APP_SURFACE: surface, PORT: String(port) };
  console.log(`Starting ${surface} on 0.0.0.0:${port}…`);
  const child = spawn(process.execPath, [nextBin, "dev", "--port", String(port), "--hostname", "0.0.0.0"], {
    cwd: root,
    env,
    stdio: "inherit",
  });
  children.push(child);
  child.on("exit", (code, signal) => {
    for (const other of children) {
      if (other !== child && other.exitCode === null && !other.killed) other.kill();
    }
    process.exit(code ?? (signal ? 1 : 0));
  });
}

if (only !== "shidbar") launch("shidro", process.env.PORT || "5500");
if (only !== "shidro") launch("shidbar", process.env.SHIDBAR_PORT || "3019");

function stop() {
  for (const child of children) {
    if (child.exitCode === null && !child.killed) child.kill();
  }
}

process.on("SIGINT", stop);
process.on("SIGTERM", stop);
