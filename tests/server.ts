import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer, type AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const freePort = () =>
  new Promise<number>((resolve) => {
    const held = createServer().listen(0, "127.0.0.1", () => {
      const { port } = held.address() as AddressInfo;

      held.close(() => resolve(port));
    });
  });

export async function until(what: string, check: () => boolean | Promise<boolean>, seconds = 30) {
  const end = Date.now() + seconds * 1000;

  while (Date.now() < end) {
    if (await check()) {
      return;
    }

    await sleep(100);
  }

  throw new Error(`timed out waiting for ${what}`);
}

/** Starts a real server and its agents, with their files in a folder of their own. */
export async function startServer(binary: string) {
  const home = mkdtempSync(join(tmpdir(), "synapse-dashboard-"));
  const env = { ...process.env, HOME: home, SYNAPSE_PASSWORD: "a password for tests" };
  const url = `http://127.0.0.1:${await freePort()}`;
  const running: ChildProcess[] = [];

  const start = (...parameters: string[]) => {
    const child = spawn(binary, parameters, { env, stdio: "ignore" });

    running.push(child);

    return child;
  };

  const stop = async () => {
    for (const child of running.filter(({ exitCode, signalCode }) => exitCode === null && signalCode === null)) {
      const ended = new Promise((resolve) => child.once("exit", resolve));

      child.kill();
      await ended;
    }

    rmSync(home, { recursive: true, force: true });
  };

  try {
    start("server", "--bind", new URL(url).host, "--state", "memory");
    await until("the server", () =>
      fetch(url).then(
        () => true,
        () => false,
      ),
    );

    const shown = spawnSync(binary, ["token", "--server", url, "--email", "tests@example.com"], { env, encoding: "utf8" });
    const token = (kind: string) => new RegExp(`${kind} token\\s+(\\S+)`).exec(shown.stdout)?.[1] ?? "";
    const admin = token("admin");
    const joining = token("join");

    if (!admin || !joining) {
      throw new Error(`the server gave no tokens: ${shown.stderr}`);
    }

    const agent = (name: string) =>
      start("agent", "--server", url, "--token", joining, "--name", name, "--device", name, "--key-file", join(home, `${name}.key`), "--concurrency", "2");

    return { url, admin, agent, stop };
  } catch (failure) {
    await stop();

    throw failure;
  }
}
