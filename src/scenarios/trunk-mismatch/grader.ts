import type { ConfigSnapshot, DeviceState } from "../../engine";
import { vlanListsEqual } from "../../engine";
import type { GraderCheck, GraderResult } from "../types";

const TRUNK_PORT = "GigabitEthernet1/0/24";
const NATIVE_VLAN = 99;
const ALLOWED_VLANS = [10, 20, 99];

function trunkConfigured(config: ConfigSnapshot | undefined): boolean {
  const iface = config?.interfaces[TRUNK_PORT];
  return (
    iface?.mode === "trunk" &&
    iface.trunkNativeVlan === NATIVE_VLAN &&
    vlanListsEqual(iface.trunkAllowedVlans, ALLOWED_VLANS)
  );
}

function checksForDevice(hostname: string, device: DeviceState | undefined): GraderCheck[] {
  const iface = device?.running.interfaces[TRUNK_PORT];
  const modePass = iface?.mode === "trunk";
  const nativePass = iface?.trunkNativeVlan === NATIVE_VLAN;
  const allowedPass = iface != null && vlanListsEqual(iface.trunkAllowedVlans, ALLOWED_VLANS);
  const savedPass = trunkConfigured(device?.running) && trunkConfigured(device?.startup);

  return [
    {
      id: `${hostname}-trunk-mode`,
      description: `${hostname} Gi1/0/24 is in trunk mode`,
      pass: modePass,
      explanation: modePass
        ? `${hostname} Gi1/0/24 is correctly in trunk mode.`
        : `${hostname} Gi1/0/24 is still an access port. Use "switchport mode trunk" in interface config mode.`,
    },
    {
      id: `${hostname}-native-vlan`,
      description: `${hostname} Gi1/0/24 native VLAN is ${NATIVE_VLAN}`,
      pass: nativePass,
      explanation: nativePass
        ? `${hostname} Gi1/0/24 native VLAN is correctly set to ${NATIVE_VLAN}.`
        : `${hostname} Gi1/0/24 native VLAN is ${iface?.trunkNativeVlan ?? "unset"}, not ${NATIVE_VLAN}. ` +
          `Use "switchport trunk native vlan ${NATIVE_VLAN}".`,
    },
    {
      id: `${hostname}-allowed-vlans`,
      description: `${hostname} Gi1/0/24 allows exactly VLANs ${ALLOWED_VLANS.join(",")}`,
      pass: allowedPass,
      explanation: allowedPass
        ? `${hostname} Gi1/0/24 allows exactly VLANs ${ALLOWED_VLANS.join(",")}.`
        : `${hostname} Gi1/0/24 allows [${(iface?.trunkAllowedVlans ?? []).join(",")}], not exactly ` +
          `${ALLOWED_VLANS.join(",")}. Remember a dash means a range: "10-20,99" opens VLANs 10 through 20 ` +
          'plus 99. Use "switchport trunk allowed vlan 10,20,99" (commas only).',
    },
    {
      id: `${hostname}-saved`,
      description: `${hostname} trunk configuration is saved to startup-config`,
      pass: savedPass,
      explanation: savedPass
        ? `${hostname}'s trunk configuration is saved and will survive a reload.`
        : `${hostname}'s running-config isn't saved yet. Run "copy running-config startup-config".`,
    },
  ];
}

export function gradeTrunkMismatch(devices: Record<string, DeviceState>): GraderResult {
  const checks = [
    ...checksForDevice("SW-TAPROOM", devices["SW-TAPROOM"]),
    ...checksForDevice("SW-BREWHOUSE", devices["SW-BREWHOUSE"]),
  ];
  return { checks, passed: checks.every((c) => c.pass) };
}
