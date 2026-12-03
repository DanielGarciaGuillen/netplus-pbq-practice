import { describe, it } from "vitest";

import { applyCommand, createDevice } from "@/engine/device";
import type { DeviceState } from "@/engine/types";
import { gradeNewSwitchSetup } from "@/scenarios/new-switch-setup/grader";
import { newSwitchSetupScenario } from "@/scenarios/new-switch-setup/scenario";

function run(device: DeviceState, lines: string[]): DeviceState {
  return lines.reduce((d, line) => applyCommand(d, line).device, device);
}

function freshSwitch(): DeviceState {
  return createDevice(newSwitchSetupScenario.devices["SW-CAFE1"]);
}

const FULL_SETUP = [
  "enable",
  "conf t",
  "hostname SW-CAFE1",
  "enable secret CafeAdmin!1",
  "service password-encryption",
  "banner motd #Authorized access only#",
  "interface vlan1",
  "ip address 192.168.1.2 255.255.255.0",
  "exit",
  "ip default-gateway 192.168.1.1",
  "ip domain-name cafe.local",
  "crypto key generate rsa",
  "username admin secret CafeAdmin!1",
  "line vty 0 15",
  "transport input ssh",
  "login local",
  "exit",
  "interface gi1/0/1",
  "description Counter kiosk",
  "speed 100",
  "duplex full",
  "spanning-tree portfast",
  "spanning-tree bpduguard enable",
  "end",
  "copy running-config startup-config",
];

describe("gradeNewSwitchSetup", () => {
  it("fails everything on the untouched factory-default state", ({ expect }) => {
    expect.assertions(1);
    const result = gradeNewSwitchSetup({ "SW-CAFE1": freshSwitch() });
    expect(result.passed).toBe(false);
  });

  it("fails the RSA-key check if keys are generated before the domain name is set", ({
    expect,
  }) => {
    expect.assertions(1);
    const device = run(freshSwitch(), ["enable", "conf t", "crypto key generate rsa"]);
    const result = gradeNewSwitchSetup({ "SW-CAFE1": device });
    const rsa = result.checks.find((c) => c.id === "rsa-keys-generated");
    expect(rsa?.pass).toBe(false);
  });

  it('fails the SSH-only check when vty allows Telnet or "all" instead of just SSH', ({
    expect,
  }) => {
    expect.assertions(1);
    const device = run(freshSwitch(), ["enable", "conf t", "line vty 0 15", "transport input all"]);
    const result = gradeNewSwitchSetup({ "SW-CAFE1": device });
    const sshOnly = result.checks.find((c) => c.id === "vty-ssh-only");
    expect(sshOnly?.pass).toBe(false);
  });

  it("fails the save check when everything is configured but not saved", ({ expect }) => {
    expect.assertions(2);
    const device = run(
      freshSwitch(),
      FULL_SETUP.slice(0, -1), // everything except the final "copy running-config startup-config"
    );
    const result = gradeNewSwitchSetup({ "SW-CAFE1": device });
    const saved = result.checks.find((c) => c.id === "saved");
    expect(saved?.pass).toBe(false);
    expect(result.passed).toBe(false);
  });

  it("passes once the switch is fully set up, locked down, and saved", ({ expect }) => {
    expect.assertions(1);
    const device = run(freshSwitch(), FULL_SETUP);
    const result = gradeNewSwitchSetup({ "SW-CAFE1": device });
    expect(result.passed).toBe(true);
  });
});
