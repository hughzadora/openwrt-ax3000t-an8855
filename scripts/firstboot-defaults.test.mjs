import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("first-boot defaults explicitly enable both Wi-Fi radios", () => {
  const root = mkdtempSync(join(tmpdir(), "ax3000t-firstboot-"));
  try {
    mkdirSync(join(root, "package/base-files/files/etc"), { recursive: true });
    execFileSync("bash", ["scripts/inject-firstboot-defaults.sh", root], { stdio: "pipe" });
    const defaults = readFileSync(join(root, "package/base-files/files/etc/uci-defaults/99-router-home-custom"), "utf8");
    assert.match(defaults, /wireless\.\$radio\.disabled='0'/);
    assert.doesNotMatch(defaults, /wireless\.\$radio\.disabled='1'/);
    assert.match(defaults, /for radio in radio0 radio1/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
