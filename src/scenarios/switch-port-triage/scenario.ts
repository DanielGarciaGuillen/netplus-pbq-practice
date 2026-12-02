import type { DeviceInit } from "../../engine";
import type { PhysicalAction, Scenario } from "../types";

const switchDevice: DeviceInit = {
  hostname: "SW-FRONT",
  interfaces: [
    {
      name: "GigabitEthernet1/0/3",
      mode: "access",
      accessVlan: 1,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
    },
    {
      name: "GigabitEthernet1/0/5",
      mode: "access",
      accessVlan: 1,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
    },
    {
      name: "GigabitEthernet1/0/8",
      mode: "access",
      accessVlan: 1,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
    },
    {
      name: "GigabitEthernet1/0/10",
      mode: "access",
      accessVlan: 1,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: false,
    },
    {
      name: "GigabitEthernet1/0/12",
      mode: "access",
      accessVlan: 1,
      trunkNativeVlan: 1,
      trunkAllowedVlans: [],
      shutdown: true, // fault: admin down
    },
  ],
  operStatus: {
    "GigabitEthernet1/0/3": { physicalFault: "no-cable" },
    "GigabitEthernet1/0/5": { physicalFault: "crc-errors" },
    "GigabitEthernet1/0/8": { errDisabled: true, portSecurityCauseCleared: false },
  },
};

const physicalActions: PhysicalAction[] = [
  {
    id: "reconnect-gi3",
    label: "Reconnect the cable on Gi1/0/3 (Reception)",
    device: "SW-FRONT",
    interface: "GigabitEthernet1/0/3",
    effect: "clear-physical-fault",
  },
  {
    id: "replace-gi5",
    label: "Replace/reroute the bad cable on Gi1/0/5 (X-Ray)",
    device: "SW-FRONT",
    interface: "GigabitEthernet1/0/5",
    effect: "clear-physical-fault",
  },
  {
    id: "remove-rogue-gi8",
    label: "Remove the extra desk switch/PC from Gi1/0/8 (Printer hub)",
    device: "SW-FRONT",
    interface: "GigabitEthernet1/0/8",
    effect: "clear-port-security-cause",
  },
];

export const switchPortTriageScenario: Scenario = {
  id: "switch-port-triage",
  title: "Cedar Ridge Dental — five ports, five different faults",
  ticket:
    "Cedar Ridge Dental's front-desk switch (SW-FRONT) has five ports acting up: Reception, " +
    "X-Ray, the shared printer, Billing, and the Conference room. Each one has a different " +
    "problem. Use `show interfaces status` to triage all five, fix each one, and remember: a " +
    "cable or rogue-device problem has to be fixed in the real world (use the action buttons) " +
    "before the CLI fix will actually stick.",
  checklist: [
    "Run `show interfaces status` and classify each port's fault",
    "Gi1/0/3 (Reception): no cable — reconnect it",
    "Gi1/0/5 (X-Ray): bad cable (CRC errors) — replace/reroute it",
    "Gi1/0/8 (Printer hub): err-disabled from a port-security violation — remove the rogue " +
      "device, then bounce the port (shutdown / no shutdown does NOT work alone)",
    "Gi1/0/10 (Billing): already fine — don't touch it",
    "Gi1/0/12 (Conference): administratively shut down — bring it up with `no shutdown`",
  ],
  hints: [
    "`show interfaces status` on SW-FRONT lists every port's status in one shot.",
    "notconnect means no signal — that's a physical cabling issue, not something the CLI can fix by itself.",
    "An err-disabled port stays err-disabled even after `no shutdown` until the thing that tripped " +
      "it (the violation) is actually gone — use the physical action button first.",
    "Gi1/0/12 just needs `no shutdown` — nothing else is wrong with it.",
  ],
  devices: { "SW-FRONT": switchDevice },
  physicalActions,
  topology: {
    nodes: [
      { id: "SW-FRONT", label: "SW-FRONT", kind: "switch", x: 220, y: 140 },
      { id: "PC-Reception", label: "PC-Reception\n(no cable)", kind: "pc", x: 40, y: 40 },
      { id: "PC-XRay", label: "PC-XRay\n(bad cable)", kind: "pc", x: 220, y: 20 },
      { id: "PC-Printer", label: "PC-Printer\n+ PC-Extra", kind: "pc", x: 400, y: 40 },
      { id: "PC-Billing", label: "PC-Billing", kind: "pc", x: 40, y: 260 },
      { id: "PC-Conf", label: "PC-Conf\n(admin down)", kind: "pc", x: 400, y: 260 },
    ],
    links: [
      { from: "SW-FRONT", to: "PC-Reception", label: "Gi1/0/3" },
      { from: "SW-FRONT", to: "PC-XRay", label: "Gi1/0/5" },
      { from: "SW-FRONT", to: "PC-Printer", label: "Gi1/0/8" },
      { from: "SW-FRONT", to: "PC-Billing", label: "Gi1/0/10" },
      { from: "SW-FRONT", to: "PC-Conf", label: "Gi1/0/12" },
    ],
  },
};
