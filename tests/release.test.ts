import assert from "node:assert/strict";
import { test } from "node:test";

import { type ApiRelease, describe, fetchRelease, MOBILE_RELEASE_LIST, selectRelease } from "@/lib/release";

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

const mobile = [
  release("v0.12.0", "2026-12-28T09:00:00Z", ["Synapse-Android.apk", "Synapse-Android-Play.aab"]),
  release("v0.13.0-rc.1", "2026-12-29T09:00:00Z", ["Synapse-Android.apk"], { prerelease: true }),
];

test("the APK comes from the mobile releases and the heading keeps the version of synapse", () => {
  const selected = selectRelease(releases, mobile);
  const android = selected.files.filter((file) => file.system === "Android");

  assert.equal(selected.version, "v0.11.0");
  assert.deepEqual(android.map((file) => file.url), ["https://example.test/v0.12.0/Synapse-Android.apk"]);
  assert.equal(selected.files.some((file) => file.name.endsWith(".aab")), false);
});

test("the companion of the Android app has its own label, after the app", () => {
  const both = release("v0.14.0", "2026-12-30T09:00:00Z", ["Synapse-Android-Linux-source.tar.gz", "Synapse-Android-Linux.apk", "Synapse-Android.apk"]);
  const android = selectRelease(releases, [both]).files.filter((file) => file.system === "Android");

  assert.deepEqual(android.map((file) => `${file.name}: ${file.label}`), ["Synapse-Android.apk: APK", "Synapse-Android-Linux.apk: Synapse Linux, the companion for shell commands"]);
});

test("the last APK of synapse stays when the mobile releases cannot be read", async (context) => {
  context.mock.method(globalThis, "fetch", async (url: string) =>
    url === MOBILE_RELEASE_LIST ? new Response("", { status: 404 }) : Response.json(releases),
  );

  const { files } = await fetchRelease();

  assert.equal(files.find((file) => file.system === "Android")?.version, "v0.11.0");
});
