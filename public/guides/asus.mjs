export const asus = {
  id: 'asus',
  name: 'ASUS',
  example: 'ASUSWRT and AiMesh',
  access: 'Router web dashboard',
  preferred: { exposure: ['remoteAdmin', 'dmz', 'forwards', 'upnp'] },
  intro: 'Use the ASUSWRT web dashboard. Some ASUS models use a Guest Network page, and newer models may call it Guest Network Pro or Smart Home Master.',
  setup: [
    ['Open the dashboard', 'From your home network, open the ASUS router address shown in its official login instructions or printed on the router. Sign in to ASUSWRT in a separate tab.'],
    ['Find the model and update status', 'Read the model from Network Map or the label. Open Administration, then Firmware Upgrade. Use the update status for your exact router. AiMesh nodes may have separate versions.'],
  ],
  devices: [
    ['Open the client list', 'On Network Map, select Clients to see client status. For a mesh setup, open AiMesh and select a node if you want to see which node a device uses.'],
    ['Review the active devices', 'Record the online entries. If a device is unrecognized, leave it marked for your own review. Many phones use a private Wi-Fi address that can change how they appear.'],
  ],
  wireless: [
    ['Check the main Wi-Fi', 'Open Wireless, then General. Read the Authentication Method and encryption for each enabled band. On models that show it, check WPS on the adjacent Wireless tab.'],
    ['Check guest access', 'On Guest Network, open an enabled network. Older ASUSWRT models label the local-access control Access Intranet. On Guest Network Pro or Smart Home Master, look for the guest profile’s network isolation or access controls. If you can only see client-to-client isolation, leave guest access to the home network unknown.'],
  ],
  exposure: [
    ['Review inbound settings', 'Under WAN, open Virtual Server / Port Forwarding to review enabled rules. In WAN Internet Connection, look for Enable UPnP. Check the WAN DMZ tab if your model shows it.'],
    ['Check remote administration', 'Open Administration, then System, then check Web Access from WAN. That switch is different from local dashboard HTTPS or an app relay. Check the IPv6 firewall only if ASUSWRT explicitly shows an IPv6 firewall status.'],
  ],
  health: [
    ['Check reported link rates', 'Look in Network Map or its Status panel for Ethernet Ports if supported. Record the negotiated rate of the uplink you are investigating. AiMesh may identify wired or wireless backhaul for a selected node.'],
    ['Check DNS', 'WAN Internet Connection may show DNS or DNS Privacy Protocol. A custom DNS server address alone does not show that queries are encrypted. Record only the mode you can identify.'],
  ],
  sources: [
    ['ASUS client list', 'https://www.asus.com/support/faq/1005513/'],
    ['ASUS router security settings', 'https://www.asus.com/support/faq/1039292/'],
    ['ASUS guest networks', 'https://www.asus.com/support/faq/1042732/'],
    ['ASUS port forwarding', 'https://www.asus.com/support/faq/1037906/'],
  ],
};
