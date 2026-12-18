import { spawn } from "node:child_process";
import path from "node:path";

const args = process.argv.slice(2);

let port = process.env.PORT || "3000";
let hostname = "0.0.0.0";

for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  if (arg === "--port" && args[i + 1]) {
    port = args[++i];
  } else if (arg.startsWith("--port=")) {
    port = arg.slice("--port=".length);
  } else if ((arg === "--host" || arg === "--hostname") && args[i + 1]) {
    hostname = args[++i];
  } else if (arg.startsWith("--host=")) {
    hostname = arg.slice("--host=".length);
  } else if (arg.startsWith("--hostname=")) {
    hostname = arg.slice("--hostname=".length);
  }
}

const nextBin = path.resolve(process.cwd(), "node_modules", "next", "dist", "bin", "next");

const child = spawn(
  process.execPath,
  [nextBin, "dev", "--port", port, "--hostname", hostname],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      PORT: port,
    },
  }
);

const forwardSignal = (signal) => {
  if (!child.killed) {
    child.kill(signal);
  }
};

process.on("SIGINT", () => forwardSignal("SIGINT"));
process.on("SIGTERM", () => forwardSignal("SIGTERM"));

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
  } else {
    process.exit(code ?? 0);
  }
});
