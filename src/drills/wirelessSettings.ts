import type { DrillSet } from "./types";

export const wirelessSettingsDrill: DrillSet = {
  id: "wireless-settings",
  title: "Wireless settings: picking the right answer",
  description:
    "Gwing Cove Marina's office needs staff and guest Wi-Fi. For each setting, pick the right " +
    "answer given the neighboring APs and the security requirements.",
  questions: [
    {
      id: "staff-ssid-security",
      context:
        'SSID "Marina staff" — employees authenticate with their existing domain accounts via RADIUS.',
      prompt: "What security mode fits the staff SSID?",
      options: ["Open", "WPA2-PSK", "WPA3-Enterprise (RADIUS)", "WEP"],
      correctIndex: 2,
      explanation:
        "Per-user authentication against a RADIUS server is the Enterprise mode, and WPA3 is the " +
        "current standard — WPA2-PSK would mean one shared password for everyone, which doesn't " +
        'match "existing domain accounts."',
    },
    {
      id: "guest-ssid-security",
      context:
        'SSID "Marina guest" — visitors should get internet access with no password, and must not see each other\'s traffic.',
      prompt: "What security mode and extra setting fits the guest SSID?",
      options: [
        "WPA3-Enterprise, no isolation",
        "Open + captive portal, client isolation ON",
        "WPA2-PSK, client isolation OFF",
        "Open, no captive portal, client isolation OFF",
      ],
      correctIndex: 1,
      explanation:
        '"No password" means Open; a captive portal still gates access with a login page even ' +
        "without encryption, and client isolation stops guests from reaching each other's devices.",
    },
    {
      id: "channel-pick",
      context: "Neighboring APs already use channels 1 and 6 on 2.4 GHz.",
      prompt: "Which 2.4 GHz channel should this AP use?",
      options: ["Channel 3", "Channel 6", "Channel 11", "Channel 1"],
      correctIndex: 2,
      explanation:
        "Channel 11 is the only non-overlapping option left — channel 3 overlaps both 1 and 6, " +
        "and reusing 1 or 6 directly would co-channel interfere with a neighbor.",
    },
    {
      id: "band-steering",
      context:
        "Dual-band clients keep connecting to the slower, more congested 2.4 GHz band when 5 GHz is available.",
      prompt: "What setting addresses this?",
      options: [
        "Enable band steering",
        "Lower the 2.4 GHz transmit power to zero",
        "Disable 5 GHz",
        "Enable client isolation",
      ],
      correctIndex: 0,
      explanation:
        "Band steering nudges capable clients toward the less congested 5 GHz band instead of " +
        "letting them default to 2.4 GHz.",
    },
  ],
};
