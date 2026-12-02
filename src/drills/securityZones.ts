import type { DrillSet } from "./types";

const ZONE_OPTIONS = ["Screened subnet (DMZ)", "Trusted LAN"];

export const securityZonesDrill: DrillSet = {
  id: "security-zones",
  title: "Security zone placement",
  description:
    "Gwing Cove Marina is redesigning its network with a firewall separating a screened " +
    "subnet (DMZ) from the trusted internal LAN. For each device, pick the zone it belongs in.",
  questions: [
    {
      id: "booking-web-server",
      context: "Booking web server — reached directly from the internet over HTTPS by customers.",
      prompt: "Which zone does the booking web server belong in?",
      options: ZONE_OPTIONS,
      correctIndex: 0,
      explanation:
        "Anything reached directly from the internet belongs in the screened subnet, so a " +
        "compromise there can't pivot straight into the trusted LAN.",
    },
    {
      id: "mail-relay",
      context:
        "Mail relay — receives inbound mail from the internet before handing it to the internal mail server.",
      prompt: "Which zone does the mail relay belong in?",
      options: ZONE_OPTIONS,
      correctIndex: 0,
      explanation:
        "It also receives inbound internet traffic directly, so it belongs in the DMZ, not inside.",
    },
    {
      id: "internal-mail-server",
      context:
        "Internal mail server — only ever talks to the mail relay, never reached directly from the internet.",
      prompt: "Which zone does the internal mail server belong in?",
      options: ZONE_OPTIONS,
      correctIndex: 1,
      explanation:
        "It's never exposed directly to the internet — the relay is the only thing that talks " +
        "to it, so it stays on the trusted LAN.",
    },
    {
      id: "file-server",
      context: "File server — staff files, accessed only by employees on the internal network.",
      prompt: "Which zone does the file server belong in?",
      options: ZONE_OPTIONS,
      correctIndex: 1,
      explanation: "Staff-only files with no internet exposure belong on the trusted LAN.",
    },
    {
      id: "wifi-ap",
      context:
        "Wi-Fi AP — guest traffic is tagged into its own VLAN that the firewall routes only to the internet.",
      prompt: "Which zone does the Wi-Fi AP itself belong in?",
      options: ZONE_OPTIONS,
      correctIndex: 1,
      explanation:
        "The AP is a trusted piece of infrastructure managed from inside — it's the guest " +
        "*traffic* that gets isolated by VLAN/firewall policy, not the AP's own management plane.",
    },
  ],
};
