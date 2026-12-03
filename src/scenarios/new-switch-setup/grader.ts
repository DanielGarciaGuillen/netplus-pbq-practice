import type { DeviceState } from "../../engine";
import type { GraderCheck, GraderResult } from "../types";

const KIOSK_PORT = "GigabitEthernet1/0/1";
const MGMT_IP = "192.168.1.2";
const MGMT_MASK = "255.255.255.0";
const DEFAULT_GATEWAY = "192.168.1.1";

export function gradeNewSwitchSetup(devices: Record<string, DeviceState>): GraderResult {
  const sw = devices["SW-CAFE1"];
  const checks: GraderCheck[] = [];

  const hostnameChanged = sw?.hostname !== undefined && sw.hostname !== "Switch";
  checks.push({
    id: "hostname-changed",
    description: "The switch has been renamed from the factory default",
    pass: hostnameChanged,
    explanation: hostnameChanged
      ? `Renamed to ${sw?.hostname}.`
      : 'Still "Switch" — use "hostname SW-CAFE1" in global config.',
  });

  const enableSecretSet = !!sw?.running.enableSecret;
  checks.push({
    id: "enable-secret-set",
    description: "An enable secret protects privileged mode",
    pass: enableSecretSet,
    explanation: enableSecretSet
      ? "Enable secret is set."
      : 'No enable secret configured. Use "enable secret <password>" in global config.',
  });

  const encryptionOn = sw?.running.passwordEncryption === true;
  checks.push({
    id: "password-encryption-enabled",
    description: "service password-encryption is on",
    pass: encryptionOn,
    explanation: encryptionOn
      ? "Password encryption is enabled."
      : 'Not enabled. Use "service password-encryption" in global config.',
  });

  const bannerSet = !!sw?.running.bannerMotd;
  checks.push({
    id: "banner-set",
    description: "A login banner is configured",
    pass: bannerSet,
    explanation: bannerSet
      ? "Banner is set."
      : 'No banner configured. Use "banner motd #your text#" in global config.',
  });

  const mgmtIp = sw?.running.interfaces["Vlan1"]?.ipAddress;
  const mgmtIpCorrect = mgmtIp?.address === MGMT_IP && mgmtIp?.mask === MGMT_MASK;
  checks.push({
    id: "management-ip-set",
    description: `Vlan1 has the management IP ${MGMT_IP}/${MGMT_MASK}`,
    pass: mgmtIpCorrect,
    explanation: mgmtIpCorrect
      ? "Management IP is correctly set on Vlan1."
      : `Vlan1's IP is ${mgmtIp ? `${mgmtIp.address} ${mgmtIp.mask}` : "unset"}. Enter ` +
        `"interface vlan1" and set "ip address ${MGMT_IP} ${MGMT_MASK}".`,
  });

  const gatewayCorrect = sw?.running.defaultGateway === DEFAULT_GATEWAY;
  checks.push({
    id: "default-gateway-set",
    description: `The default gateway is ${DEFAULT_GATEWAY}`,
    pass: gatewayCorrect,
    explanation: gatewayCorrect
      ? "Default gateway is correctly set."
      : `Default gateway is ${sw?.running.defaultGateway ?? "unset"}. Use ` +
        `"ip default-gateway ${DEFAULT_GATEWAY}" in global config — a switch doing no routing ` +
        'needs this, not "ip route".',
  });

  const domainSet = !!sw?.running.domainName;
  checks.push({
    id: "domain-name-set",
    description: "A domain name is configured",
    pass: domainSet,
    explanation: domainSet
      ? `Domain name is ${sw?.running.domainName}.`
      : 'No domain name set. Use "ip domain-name cafe.local" in global config.',
  });

  const keysGenerated = sw?.running.cryptoKeyGenerated === true;
  checks.push({
    id: "rsa-keys-generated",
    description: "RSA keys have been generated (required for SSH)",
    pass: keysGenerated,
    explanation: keysGenerated
      ? "RSA keys are generated."
      : 'Not generated yet. Run "crypto key generate rsa" — it needs a domain name set first.',
  });

  const hasLocalUser = sw ? Object.keys(sw.running.users).length > 0 : false;
  checks.push({
    id: "local-user-created",
    description: "At least one local user account exists",
    pass: hasLocalUser,
    explanation: hasLocalUser
      ? "A local account exists."
      : 'No local accounts. Use "username admin secret CafeAdmin!1" in global config.',
  });

  const sshOnly = sw?.running.vtyTransportInput === "ssh";
  checks.push({
    id: "vty-ssh-only",
    description: "Remote access is restricted to SSH only",
    pass: sshOnly,
    explanation: sshOnly
      ? "vty lines accept SSH only."
      : `vty transport is ${sw?.running.vtyTransportInput ?? "unset"}, not "ssh" specifically. ` +
        'In "line vty 0 15", use "transport input ssh" — not "all" and not "telnet".',
  });

  const loginLocal = sw?.running.vtyLoginLocal === true;
  checks.push({
    id: "vty-login-local",
    description: "vty lines use local login",
    pass: loginLocal,
    explanation: loginLocal
      ? "vty lines use the local account database."
      : 'Not set. In "line vty 0 15", use "login local".',
  });

  const kiosk = sw?.running.interfaces[KIOSK_PORT];
  const kioskHygieneOk = !!kiosk?.description && kiosk.speed === "100" && kiosk.duplex === "full";
  checks.push({
    id: "kiosk-port-hygiene",
    description: "Gi1/0/1 has a description, speed 100, and duplex full",
    pass: kioskHygieneOk,
    explanation: kioskHygieneOk
      ? "Gi1/0/1 is fully documented and hard-set to 100/full."
      : "Gi1/0/1 is still missing one of: description, speed 100, or duplex full.",
  });

  const kioskStpOk = kiosk?.spanningTreePortfast === true && kiosk?.spanningTreeBpduGuard === true;
  checks.push({
    id: "kiosk-port-stp-hardening",
    description: "Gi1/0/1 has spanning-tree portfast and bpduguard enabled",
    pass: kioskStpOk,
    explanation: kioskStpOk
      ? "Gi1/0/1 is hardened against a rogue switch and skips the STP listen/learn delay."
      : 'Gi1/0/1 is missing "spanning-tree portfast" and/or "spanning-tree bpduguard enable".',
  });

  const saved = !!sw && JSON.stringify(sw.running) === JSON.stringify(sw.startup);
  checks.push({
    id: "saved",
    description: "The configuration is saved to startup-config",
    pass: saved,
    explanation: saved
      ? "Saved — it will survive a reload."
      : 'Run "copy running-config startup-config" so none of this is lost on reload.',
  });

  return { checks, passed: checks.every((c) => c.pass) };
}
