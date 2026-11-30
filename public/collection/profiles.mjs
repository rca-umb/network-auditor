const profile = (surface, pages, labels = {}) => ({
  surface,
  screens: Object.fromEntries(['setup', 'devices', 'wireless', 'exposure', 'health'].map((id, index) => [id, pages[index]])),
  labels,
});
const netgear = (pages, labels) => ({ ...profile('web', pages, labels), netgearTable: true });

export const collectionProfiles = {
  other: profile('web', [
    'Status or System → model and firmware',
    'Network Map, Attached Devices or Online Clients',
    'Wireless settings or Guest Wi-Fi',
    'Firewall, NAT or Port Forwarding',
    'WAN status, mesh details or DNS settings',
  ]),
  archer: profile('web', [
    'Advanced → System → Firmware Update',
    'Network Map → Clients',
    'Advanced → Wireless → Wireless Settings or Guest Network',
    'Advanced → NAT Forwarding → Port Forwarding, UPnP, or DMZ',
    'Network Map → Mesh Devices, or your Internet status',
  ], {
    firmware: ['Firmware Version', 'Current Firmware Version'], revision: ['Hardware Version'],
    wifi: ['Security Version', 'Wireless Security'], guestLocal: ['Allow guests to access your local network'],
    mesh: ['Backhaul Status'], clientCount: ['Online Clients'], node: ['Linked Mesh Device'],
  }),
  asus: profile('web', [
    'Administration → Firmware Upgrade',
    'Network Map → Clients',
    'Wireless → General, or Guest Network',
    'WAN → Virtual Server / Port Forwarding, or Administration → System',
    'Network Map → Status, or AiMesh → select a node',
  ], {
    firmware: ['Firmware Version', 'Current Version'], wifi: ['Authentication Method'],
    guestLocal: ['Access Intranet'], remoteAdmin: ['Enable Web Access from WAN', 'Web Access from WAN'],
    upnp: ['Enable UPnP'], dnsEncrypted: ['DNS Privacy Protocol'], mesh: ['Backhaul Connection', 'Backhaul Status'],
    clientCount: ['Online Clients'], node: ['AiMesh Node'],
  }),
  arris: profile('web', [
    'SURFboard Web Manager → Gateway status',
    'Connected Devices → Devices → Online Devices',
    'Connection → Wi-Fi or Guest Wi-Fi',
    'Advanced → Port Forwarding or Device Discovery',
    'Gateway status → Connection',
  ], {
    model: ['Gateway Model', 'Model Name'], firmware: ['Software Version'],
    wifi: ['Security Mode'], guest: ['Guest Wi-Fi Network'], upnp: ['UPnP Setting'],
    clientCount: ['Online Devices'],
  }),
  deco: profile('app', [
    'More → System → Update Deco, or More → Advanced → Operation Mode',
    'Network → Online Clients',
    'More → Wi-Fi or Guest Network',
    'More → Advanced → NAT Forwarding → Port Forwarding or UPnP',
    'Network → tap the Deco unit you want to check',
  ], {
    firmware: ['Current Firmware Version'], guestIsolated: ['Isolated From Main Network'],
    clientCount: ['Online Clients'], node: ['Linked Deco'], mesh: ['Signal Source', 'Backhaul Status'],
    role: ['Operation Mode'],
  }),
  eero: profile('app', [
    'Settings → Software updates',
    'Devices → Online, or tap a device for details',
    'Settings → Network settings → Encryption, or Settings → Guest wifi network',
    'Settings → Advanced networking → Reservations & port forwarding or UPnP',
    'Home → tap an eero, or Settings → Advanced networking → DNS',
  ], {
    firmware: ['eeroOS Version', 'Current eeroOS Version'], wifi: ['Wi-Fi Encryption', 'Encryption'],
    role: ['DHCP & NAT'], guest: ['Guest Access', 'Enable guest network'], clientCount: ['Online Devices'],
    node: ['Connected eero', 'Connected To eero'],
  }),
  fritz: profile('web', [
    'Overview, or System → Update',
    'Home Network → Network → Network Connections',
    'Wi-Fi → Security or Guest Access',
    'Internet → Permit Access → Port Sharing, or Diagnostics → Security',
    'Home Network → Mesh, or Internet → Account Information → DNS Server',
  ], {
    firmware: ['FRITZ!OS', 'FRITZ!OS Version'], wifi: ['WPA Mode'], guest: ['Guest Access'],
    upnpMappings: ['Active Automatic Port Sharing Entries'], clientCount: ['Active Connections'],
    dnsEncrypted: ['DNS over TLS (DoT)'],
  }),
  nest: profile('app', [
    'Google Home → Home → Wifi → tap your router or point',
    'Google Home → Wifi → Devices',
    'Wifi → Settings, or Guest Wi-Fi',
    'Wifi → Settings → Advanced Networking → Port management or UPnP',
    'Wifi → Mesh points, or Settings → Advanced Networking → DNS',
  ], {
    firmware: ['Software Version', 'Point Software Version'], guest: ['Guest Wi-Fi'],
    clientCount: ['Online Devices'], mesh: ['Mesh Connection', 'Mesh Connection Quality'],
    dns: ['DNS Setting'],
  }),
  linksys: profile('web', [
    'Connectivity → Basic, or the app’s Network Administration',
    'Device List or Network Map',
    'Wi-Fi Settings or Guest Access',
    'Security → Apps and Gaming, or Linksys app → Advanced Settings → Port Settings',
    'Network Administration → select a node',
  ], {
    firmware: ['Current Firmware Version'], guest: ['Guest Access'],
    wifi: ['Security Mode'], node: ['Connected Node'],
    mesh: ['Parent Node Connection'],
  }),
  genie: netgear([
    'NETGEAR genie header → model and Firmware Version',
    'BASIC → Attached Devices → Wired, 2.4G, and 5G devices',
    'BASIC → Wireless, then BASIC → Guest Network',
    'ADVANCED → Advanced Setup → Port Forwarding / Port Triggering, then UPnP',
    'ADVANCED → ADVANCED Home → Internet Port → Show Statistics, or BASIC → Cable Connection',
  ], {
    firmware: ['Firmware Version'], wifi: ['Security Option', 'Security Options'],
    guest: ['Enable Guest Network'], guestLocal: ['Allow guests to see each other and access my local network'],
    clientCount: ['Attached Devices', 'Number of Attached Devices'], upnp: ['Turn UPnP On'],
    upnpMappings: ['Active Portmap Entries'], dmz: ['Default DMZ Server'],
  }),
  nighthawk: netgear([
    'Advanced → Administration → Router Update',
    'Basic → Attached Devices',
    'Basic → Wireless or Guest Network',
    'Advanced → Advanced Setup → Port Forwarding or UPnP',
    'Advanced → Internet Port → Show Statistics, or Internet Setup',
  ], {
    firmware: ['Router Firmware Version', 'Current Firmware Version'], wifi: ['Security Option', 'Security Options'],
    guestLocal: ['Allow guests to see each other and access my local network'],
    dmz: ['Default DMZ Server'], clientCount: ['Attached Devices', 'Number of Attached Devices'],
    upnp: ['Turn UPnP On'], upnpMappings: ['Active Portmap Entries'], uplink: ['WAN Port Link Speed'],
  }),
  orbi: netgear([
    'Advanced → Administration → Firmware Update',
    'Attached Devices',
    'Wireless or Guest Network',
    'Advanced → Advanced Setup → Port Forwarding or UPnP',
    'Attached Devices → check the satellite’s Backhaul Status',
  ], {
    firmware: ['Router Firmware Version'], wifi: ['Security Option', 'Security Options'],
    guestLocal: ['Allow guests to see each other and access my local network'],
    clientCount: ['Attached Devices', 'Number of Attached Devices'], node: ['Connected Orbi'], mesh: ['Backhaul Status'],
    upnp: ['Turn UPnP On'], upnpMappings: ['Active Portmap Entries'],
  }),
  unifi: profile('web', [
    'UniFi Devices → select the gateway',
    'Client Devices → filter to Online',
    'Settings → WiFi → select a household network',
    'Settings → Policy Engine → Port Forwarding or firewall policies',
    'UniFi Devices → select a switch, access point, or gateway',
  ], {
    firmware: ['Firmware Version', 'Device Version'], wifi: ['Security Protocol'],
    clientCount: ['Online Clients', 'Online Client Devices'], node: ['Access Point', 'Connected AP'],
    uplink: ['Uplink Speed', 'Link Speed'], mesh: ['Uplink Experience'],
  }),
  att: profile('web', [
    'Gateway dashboard → Device → Status',
    'Smart Home Manager → Profiles & devices',
    'Gateway dashboard → Home Network → Wi-Fi',
    'Gateway dashboard → Firewall → NAT/Gaming',
    'Gateway dashboard → Broadband → Status, or Smart Home Manager',
  ], {
    model: ['Model Number'], firmware: ['Software Version'], wifi: ['Security Mode', 'Authentication Type'],
    guest: ['Guest SSID Enable'], clientCount: ['Online Devices'],
    forwards: ['Hosted Applications Count'], uplink: ['Ethernet Link Speed'],
  }),
  centurylink: profile('web', [
    'Modem Status, or Utilities → Upgrade Firmware',
    'Modem Status → LAN Status or the wireless client list',
    'Wireless Setup → Wireless Security',
    'Advanced Setup → Security → Port Forwarding',
    'Modem Status, or Advanced Setup → WAN settings',
  ], {
    model: ['Modem Model'], firmware: ['Modem Firmware Version'], wifi: ['Security Type'],
    remoteAdmin: ['Remote GUI'], guest: ['Guest Wireless'], uplink: ['Ethernet Link Speed'],
  }),
  cox: profile('app', [
    'Cox WiFi app → equipment details',
    'Cox WiFi app → connected devices',
    'WiFi → WiFi details',
    'WiFi → Advanced settings → Port Forwarding',
    'WiFi equipment → select your extender',
  ], {
    model: ['Gateway Model'], wifi: ['Security Mode'], clientCount: ['Devices Online'],
    mesh: ['Extender Connection Quality'],
  }),
  spectrum: profile('app', [
    'My Spectrum → Services → Internet → equipment',
    'Your Spectrum Network → connected devices',
    'Your Spectrum Network → WiFi settings',
    'Your Spectrum Network → Advanced WiFi Settings → Port Forwarding or UPnP',
    'Advanced WiFi Settings → DNS, or select a WiFi pod',
  ], {
    firmware: ['Router Firmware Version'], wifi: ['Security Mode'],
    clientCount: ['Connected Devices Online'], mesh: ['Pod Connection Quality'],
  }),
  starlink: profile('app', [
    'Starlink app → Network → tap the router',
    'Starlink app → Network → connected devices',
    'Settings → Router → Wi-Fi settings',
    'Skip this screen on a Starlink router. In bypass mode, review your separate router.',
    'Network → tap a router or mesh unit',
  ], {
    firmware: ['Router Software Version'], wifi: ['Wi-Fi Security'], role: ['Router Mode'],
    clientCount: ['Connected Devices'], node: ['Connected Router'], mesh: ['Mesh Link Quality'],
  }),
  tmobile: profile('app', [
    'T-Life → Home Internet → gateway details',
    'T-Life → Home Internet → Devices',
    'T-Life → Home Internet → Wi-Fi network details',
    'Skip this screen on a T-Mobile gateway. Review any forwards you set on a separate router.',
    'T-Life → Home Internet → select your extender',
  ], {
    firmware: ['Gateway Firmware Version', 'Software Version'], model: ['Gateway Model'],
    wifi: ['WPA Mode', 'WPA Version'], clientCount: ['Devices Online'], mesh: ['Extender Connection Quality'],
  }),
  verizon: profile('web', [
    'Admin WebGUI → System Status',
    'Admin WebGUI → Devices',
    'Wi-Fi → Primary Network or Guest Network',
    'Advanced → Firewall → Port Forwarding or DMZ Host',
    'System Status → Network Status or extender details',
  ], {
    firmware: ['Firmware Version', 'Firmware Release'], wifi: ['Security Mode'],
    guest: ['Guest Network Enabled'], clientCount: ['Online Devices'],
    node: ['Access Point'], uplink: ['Ethernet Link Speed'],
  }),
  verizon5g: profile('web', [
    'Admin WebGUI → Device Status or System',
    'Admin WebGUI → Connected Devices',
    'Wi-Fi → main network or guest settings',
    'Admin WebGUI → Port Forwarding',
    'Admin WebGUI → port or extender status',
  ], {
    model: ['Gateway Model'], firmware: ['Current Firmware Version'], wifi: ['Security Mode'],
    clientCount: ['Connected Devices'], mesh: ['Extender Status'], uplink: ['Ethernet Link Speed'],
  }),
  xfinity: profile('app', [
    'Xfinity app → WiFi → View WiFi equipment',
    'WiFi → Connected to your WiFi',
    'WiFi → WiFi details → Edit WiFi settings',
    'WiFi → View WiFi equipment → Advanced settings → Port forwarding',
    'WiFi → View WiFi equipment → select your extender',
  ], {
    model: ['Gateway Model'], firmware: ['Software Version'], wifi: ['Security Mode'],
    upnp: ['Device Discovery'], clientCount: ['Connected to your WiFi'], mesh: ['Extender Connection Quality'],
  }),
};
