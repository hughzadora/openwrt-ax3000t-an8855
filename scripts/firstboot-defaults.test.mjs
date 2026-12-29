import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const services = readFileSync("package/base-files/files/etc/uci-defaults/99-router-services", "utf8");
for (const fresh of [false, true]) {
  test(`AX3000T first boot, new network: ${fresh}`, () => {
    const script = services.replace("[ -f /tmp/router-new-network ]", fresh ? "true" : "false")
      .replaceAll("/etc/init.d/", "service_stub ");
    const output = execFileSync("sh", ["-c", `uci() { echo "$*"; }
service_stub() { :; }
${script}`], { encoding: "utf8" });
    if (!fresh) expect(output).toBe("");
    else expect(output).toContain("upnpd.config.secure_mode=1");
    expect(output).not.toMatch(/network\.|dhcp\.|wireless\./);
  });
}

test("stock FIT budget includes the boundary and rejects one byte over", () => {
  const rules = readFileSync("target/linux/mediatek/image/filogic.mk", "utf8");
  const check = rules.match(/define Build\/ax3000t-check-fit[^]*?endef/)[0];
  const run = size => execFileSync("make", ["-s", "-f", "-", "probe"], {
    input: `${check}\n.PHONY: probe\nprobe:\n\t$(call Build/ax3000t-check-fit)\n`.replace('stat -c%s "$@"', `echo ${size}`),
    stdio: "pipe"
  });
  run(26 * 1024 * 1024);
  expect(() => run(26 * 1024 * 1024 + 1)).toThrow(/exceeds stock/);
});
