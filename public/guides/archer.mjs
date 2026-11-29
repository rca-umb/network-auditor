export const archer = {
  id: 'archer',
  name: 'TP-Link Archer',
  example: 'Archer BE550 and similar Archer web dashboards',
  access: 'Router web dashboard',
  preferred: { exposure: ['remoteAdmin', 'dmz', 'forwards', 'upnp', 'upnpMappings'] },
  intro: 'Use the Archer web dashboard. These steps follow the Archer BE550 v2 manual. Menu labels and available settings vary by model, hardware revision, and firmware.',
  setup: [
    ['Open the dashboard', 'Connect to your home Wi-Fi or Ethernet. In a separate tab, open the router address from its label or TP-Link’s login guide. Sign in there and return here.'],
    ['Find the model and update status', 'Check the router label for the model and hardware revision. In the dashboard, open Advanced, then System, then Firmware Update or Firmware Upgrade. Record the installed version and the result of the built-in update check if shown.'],
  ],
  devices: [
    ['Open the client list', 'Select Network Map, then Clients. Review the entries that are currently online. For a mesh setup, the Mesh Devices panel may show which node a device uses.'],
    ['Record details you can verify', 'Copy a names-only column if your dashboard allows it, or enter friendly names. If displayed, record whether each device uses Ethernet or Wi-Fi, its band, or its mesh node.'],
  ],
  wireless: [
    ['Check the main Wi-Fi', 'Open Advanced, then Wireless, then Wireless Settings. Read Security and Version for each enabled band. Select the weakest setting you actually saw. WPS, if offered, has its own Wireless menu item.'],
    ['Check the guest network boundary', 'Open Advanced, then Wireless, then Guest Network. Check which bands are enabled and whether Allow guests to access your local network is selected. Allow guests to see each other is a separate setting.'],
  ],
  exposure: [
    ['Review manual and automatic mappings', 'Under Advanced, open NAT Forwarding. Read the Port Forwarding table, the UPnP switch and client list, and the DMZ page. Count active rows separately from disabled entries.'],
    ['Check router administration and firewall', 'Look for Remote Management under Advanced, then System, then Administration. Look for IPv6 and firewall controls under Advanced. Use Couldn’t tell if your dashboard shows only an IPv4 firewall or does not show a separate IPv6 status.'],
  ],
  health: [
    ['Check what the router reports', 'Network Map can show per-band channels and mesh devices. Use a speed shown in the status page for a specific Ethernet link, if available. A port’s advertised maximum is a different value.'],
    ['Check DNS and network role', 'Look in Internet or DHCP Server settings for DNS details. Record the DNS mode only if the router identifies it. Use Operation Mode to distinguish Router from Access Point if your model exposes that page.'],
  ],
  sources: [
    ['Archer BE550 v2 manual', 'https://static.tp-link.com/upload/manual/2025/202504/20250427/1910013872_Archer%20BE550_UG_REV2.0.0.pdf'],
    ['TP-Link router login guide', 'https://www.tp-link.com/us/support/faq/87/'],
    ['TP-Link support and firmware by model', 'https://www.tp-link.com/us/support/download/'],
  ],
};
