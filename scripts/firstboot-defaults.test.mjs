import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chmodSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("first boot enables generated setup APs and disables exposed services", () => {
  const root = mkdtempSync(join(tmpdir(), "ax3000t-firstboot-"));
  try {
    mkdirSync(join(root, "package/base-files/files/etc"), { recursive: true });
    execFileSync("bash", ["scripts/inject-firstboot-defaults.sh", root], { stdio: "pipe" });
    const defaults = readFileSync(join(root, "package/base-files/files/etc/uci-defaults/99-router-home-custom"), "utf8");
    assert.match(defaults, /for radio in radio0 radio1/);
    assert.match(defaults, /uci -q set wireless\.\$radio\.disabled='0'/);
    assert.match(defaults, /iface="default_\$radio"/);
    assert.match(defaults, /uci -q set wireless\.\$iface\.disabled='0'/);
    assert.match(defaults, /ttyd\.\@ttyd\[0\]\.enable='0'/);
    assert.match(defaults, /upnpd\.config\.enabled='0'/);
    assert.match(defaults, /upnpd\.config\.enable_upnp='0'/);
    assert.match(defaults, /wifi reload/);

    const configDir = join(root, "etc/config");
    mkdirSync(configDir, { recursive: true });
    for (const config of ["luci", "ttyd", "upnpd"]) writeFileSync(join(configDir, config), "");
    const runnable = defaults.replaceAll("/etc/config", configDir);
    const runnablePath = join(root, "firstboot.sh");
    writeFileSync(runnablePath, runnable);
    const binDir = join(root, "bin");
    mkdirSync(binDir);
    const logPath = join(root, "commands.log");
    const uciPath = join(binDir, "uci");
    writeFileSync(uciPath, `#!/bin/sh\nprintf 'uci %s\\n' "$*" >> '${logPath}'\ncase "$*" in *get*wireless.*radio1*) if [ "\${MISSING_RADIO1:-}" = 1 ]; then exit 0; fi; printf present ;; *get*) printf present ;; esac\n`);
    chmodSync(uciPath, 0o755);
    const wifiPath = join(binDir, "wifi");
    writeFileSync(wifiPath, `#!/bin/sh\nprintf 'wifi %s\\n' "$*" >> '${logPath}'\n`);
    chmodSync(wifiPath, 0o755);
    const initDir = join(root, "etc/init.d");
    mkdirSync(initDir, { recursive: true });
    for (const service of ["ttyd", "miniupnpd"]) {
      const servicePath = join(initDir, service);
      writeFileSync(servicePath, `#!/bin/sh\nprintf '${service} %s\\n' "$*" >> '${logPath}'\n`);
      chmodSync(servicePath, 0o755);
    }
    execFileSync("sh", [runnablePath], { env: { ...process.env, PATH: `${binDir}:${process.env.PATH}` } });
    const commands = readFileSync(logPath, "utf8");
    assert.match(commands, /wireless\.radio0\.disabled=0/);
    assert.match(commands, /wireless\.default_radio0\.disabled=0/);
    assert.match(commands, /wireless\.radio1\.disabled=0/);
    assert.match(commands, /wireless\.default_radio1\.disabled=0/);
    assert.match(commands, /uci -q set ttyd\.\@ttyd\[0\]\.enable=0/);
    assert.match(commands, /uci -q set upnpd\.config\.enabled=0/);
    assert.match(commands, /uci -q set upnpd\.config\.enable_upnp=0/);
    assert.doesNotMatch(commands, /ttyd\.\@ttyd\[0\]\.enable=1/);
    assert.doesNotMatch(commands, /upnpd\.config\.enabled=1/);
    assert.doesNotMatch(commands, /wireless\.default_radio[01]\.ssid=/);
    assert.doesNotMatch(commands, /wireless\.default_radio[01]\.key=/);
    assert.match(commands, /wifi reload/);

    writeFileSync(logPath, "");
    execFileSync("sh", [runnablePath], {
      env: { ...process.env, PATH: `${binDir}:${process.env.PATH}`, MISSING_RADIO1: "1" },
    });
    const singleRadioCommands = readFileSync(logPath, "utf8");
    assert.match(singleRadioCommands, /wireless\.radio0\.disabled=0/);
    assert.doesNotMatch(singleRadioCommands, /wireless\.radio1\.disabled=0/);
    assert.doesNotMatch(singleRadioCommands, /wireless\.default_radio1\.disabled=0/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
