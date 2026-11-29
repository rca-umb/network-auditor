export const other = {
  id: 'other',
  name: 'Other router',
  example: 'Use this guide for any brand or model',
  access: 'Your router dashboard or existing app',
  intro: 'Follow the terms below in your router’s own dashboard or app. You can complete the audit with any combination of observations you can verify.',
  preferred: { wireless: ['wifi', 'guest', 'guestAccess', 'wps'], exposure: ['remoteAdmin', 'forwards', 'upnp'], health: ['mesh', 'dns'] },
  setup: [
    ['Find the router that manages your network', 'Look for the brand and model on the equipment label. If two boxes have Wi-Fi, start with the one that your devices are connected to. If it is an access point or mesh in bridge mode, use the upstream router for firewall and DNS settings.'],
    ['Find the management screen', 'Use the vendor’s app if you already manage the router there, or use the local web address from the label or official manual. On iPhone, open Settings, Wi-Fi, and the information button beside your network to find Router. On Mac, look in Wi-Fi Details under TCP/IP. Look for Default Gateway on other devices. Sign in on the router’s own page.'],
    ['Find firmware information', 'Look under Status, System, Administration, or Software Update. Record the exact model and the update status shown if available.'],
  ],
  devices: [
    ['Find a list of clients', 'Look for Connected Devices, Attached Devices, Clients, or Network Map. Use online entries for the count. A DHCP lease list can include devices that have already left.'],
    ['Review the entries you recognize', 'Enter friendly names or paste a names-only list. You can add connection type, Wi-Fi band, and access point if your router shows them. Generic device names can come from devices you already own.'],
  ],
  wireless: [
    ['Read main Wi-Fi security', 'Look for Wi-Fi, Wireless, or Security settings and find the mode called Authentication or Encryption. Review separate active bands if your router uses them.'],
    ['Find guest and smart-home access settings', 'Look for Guest Wi-Fi, Local Network Access, Isolation, IoT, and WPS. A separate network name alone does not establish that devices are isolated.'],
  ],
  exposure: [
    ['Look for inbound sharing', 'Under Advanced, Firewall, Security, or NAT, look for Port Forwarding, Port Mapping, Virtual Server, UPnP, or DMZ. Count configured rules only where the router identifies them as enabled or active.'],
    ['Look for internet-side administration', 'Check for Remote Administration, Remote GUI, or Web Access from WAN. A vendor app for managing the router is a separate feature. Leave controls you cannot identify blank.'],
  ],
  health: [
    ['Look at the connection you care about', 'In Status, Network Map, or Mesh, look for the negotiated Ethernet rate or the quality of a mesh node’s connection back to the network.'],
    ['Check DNS mode if shown', 'Look for DNS under Internet, WAN, or Advanced. Record whether your router reports automatic, custom, or explicitly encrypted DNS.'],
  ],
  sources: [],
};
