// Frees the port used by the Playwright web server.
//
// An interrupted test run can leave `vite preview` listening on the e2e port
// (serving a stale build), which makes the next run fail with "port is already
// used". This runs automatically as `pretest:e2e`.
import { execSync } from "node:child_process";

const PORT = 3100;

const run = (command) => {
  try {
    return execSync(command, { encoding: "utf8" });
  } catch {
    return "";
  }
};

const findPids = () => {
  if (process.platform === "win32") {
    return [
      ...run("netstat -ano -p tcp").matchAll(
        new RegExp(`:${PORT}\\s+\\S+\\s+LISTENING\\s+(\\d+)`, "g")
      ),
    ].map(match => match[1]);
  }

  if (process.platform === "darwin") {
    return run(`lsof -ti:${PORT}`).split("\n").filter(Boolean);
  }

  // linux: lsof is not always installed, fall back to ss
  const viaLsof = run(`lsof -ti:${PORT}`).split("\n").filter(Boolean);
  if (viaLsof.length > 0) {
    return viaLsof;
  }

  return run("ss -tlnp")
    .split("\n")
    .filter(line => line.includes(`:${PORT} `))
    .map(line => line.match(/pid=(\d+)/)?.[1])
    .filter(Boolean);
};

for (const pid of findPids()) {
  try {
    process.kill(Number(pid), "SIGTERM");
    console.log(`[e2e] freed port ${PORT} (pid ${pid})`);
  } catch (error) {
    console.warn(`[e2e] could not free port ${PORT} (pid ${pid}): ${error.message}`);
  }
}
