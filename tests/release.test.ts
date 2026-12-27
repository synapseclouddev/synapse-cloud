import assert from "node:assert/strict";
import { test } from "node:test";

import { type ApiRelease, describe, selectRelease } from "@/lib/release";

function release(tag: string, publishedAt: string, names: string[], flags: Partial<ApiRelease> = {}): ApiRelease {
  const assets = names.map((name) => ({ name, browser_download_url: `https://example.test/${encodeURIComponent(tag)}/${name}` }));

  return { tag_name: tag, published_at: publishedAt, draft: false, prerelease: false, assets, ...flags };
}

const releases = [
  release("v0.11.0", "2026-12-27T10:07:47Z", []),
  release("v0.10.0", "2026-12-27T06:36:36Z", ["Synapse-Setup.exe", "synapse-macos-aarch64.tar.gz"]),
  release("client/v0.12.0-rc.1", "2026-12-27T12:00:00Z", ["Synapse-Setup.exe"], { prerelease: true }),
  release("client/v0.11.0", "2026-12-27T10:09:38Z", ["SHA256SUMS", "Synapse-Setup.exe", "Synapse-Android.apk", "Synapse-Desktop-windows-x86_64-setup.exe"]),
  release("v0.4.0", "2026-12-26T20:49:51Z", ["Synapse-Setup-0.4.0.exe"]),
];

test("the newest published release wins, whatever order the API lists", () => {
  const selected = selectRelease(releases);

  assert.equal(selected.version, "v0.11.0");
  assert.equal(selected.publishedAt, "2026-12-27T10:09:38Z");
  assert.equal(selected.files.find((file) => file.name === "Synapse-Setup.exe")?.url, "https://example.test/client%2Fv0.11.0/Synapse-Setup.exe");
});

test("a file the newest release lacks comes from the newest release that has it", () => {
  const { files } = selectRelease(releases);
  const found = files.map((file) => `${file.system} ${file.name} ${file.version}`).sort();

  assert.deepEqual(found, [
    "Android Synapse-Android.apk v0.11.0",
    "Other files SHA256SUMS v0.11.0",
    "Windows Synapse-Desktop-windows-x86_64-setup.exe v0.11.0",
    "Windows Synapse-Setup.exe v0.11.0",
    "macOS synapse-macos-aarch64.tar.gz v0.10.0",
  ]);
});

test("the platform and label come from the file name", () => {
  assert.deepEqual(describe("Synapse-Desktop-macos-aarch64.dmg"), { system: "macOS", label: "Desktop app, Apple silicon dmg" });
  assert.deepEqual(describe("synapse-linux-aarch64.tar.gz"), { system: "Linux", label: "Command line, ARM64 tar.gz" });
  assert.equal(describe("SHA256SUMS"), null);
});

test("no downloads is an error", () => {
  assert.throws(() => selectRelease([release("v0.11.0", "2026-12-27T10:07:47Z", [])]));
});
