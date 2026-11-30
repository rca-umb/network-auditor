export const genie = {
  id: 'genie',
  name: 'NETGEAR genie cable gateway',
  example: 'AC1750 C6300v2 and similar NETGEAR cable modem routers',
  access: 'Cable gateway web dashboard',
  intro: 'Use the genie dashboard on your cable modem router. These directions follow the C6300v2. You can read each page with your existing settings.',
  preferred: { setup: ['model', 'firmware', 'updates'], wireless: ['wifi', 'channel24', 'channel5', 'guest', 'guestAccess'], exposure: ['forwards', 'upnp', 'upnpMappings'], health: ['uplink', 'uplinkExpected', 'cableConnection'] },
  setup: [
    ['Read the dashboard header', 'The model appears below the NETGEAR genie logo. Firmware Version appears in the upper right. Both stay visible as you change pages.'],
    ['Check firmware with your cable provider', 'The cable provider distributes firmware for the C6300v2. Compare the displayed version with NETGEAR’s table for your exact model and provider, or ask your provider. Choose the provider-managed answer for the built-in update check.'],
  ],
  devices: [
    ['Open BASIC → Attached Devices', 'Review Wired Devices, 2.4G Wireless Devices, and 5G Wireless Devices. Capture the column headings with the rows beneath each. Scroll inside the dashboard if a list extends below the window.'],
    ['Review as much as you can see', 'Each row represents a connected device. A hidden name can still be counted by hand. The Access Control setting at the top describes device admission.'],
  ],
  wireless: [
    ['Open BASIC → Wireless', 'For both bands, include the filled circle and label under Security Options, plus the Current channel next to the channel selector. You can cover network names and passphrases.'],
    ['Then open BASIC → Guest Network', 'Check Enable Guest Network for each band. Enable SSID Broadcast controls name visibility. The separate local-network checkbox controls guest access to home devices.'],
  ],
  exposure: [
    ['Open the forwarding table', 'Select ADVANCED → Advanced Setup → Port Forwarding / Port Triggering. Inspect the Port Forwarding Portmap Table. The service menu above it pre-fills the form for adding a rule.'],
    ['Then open UPnP', 'In the same Advanced Setup menu, select UPnP. Read Turn UPnP On and the Active column of the UPnP Portmap Table. The permission and the number of current mappings are separate results.'],
    ['Optional administration check', 'Some versions have Advanced Setup → Remote Management. Only record a switch that explicitly allows router sign-in over the internet. If your Web Services Management page only offers HTTPS for the dashboard, leave internet administration unverified.'],
  ],
  health: [
    ['Open ADVANCED Home', 'Click the ADVANCED tab, then ADVANCED Home at the top of the left menu. In the Internet Port panel, choose Show Statistics. The port table opens in a separate window.'],
    ['Read the port status', 'Use a negotiated rate only when the Status column shows one for the link you want to check. If you only see traffic counters or the statistics button is missing, use Cable Connection instead.'],
    ['Check the cable connection', 'Select BASIC → Cable Connection. Under Startup Procedure, capture the Connectivity State row with its Status and Comment columns. This describes the modem’s connection to your provider. Scroll for downstream and upstream channel status if you are discussing dropouts with your provider. The expected number of locked channels depends on your service.'],
  ],
  sources: [
    ['C6300v2 user manual · Internet port statistics, page 76', 'https://www.downloads.netgear.com/files/GDC/C6300v2/C6300v2_All_MSOs_UM_EN.pdf#page=76'],
    ['C6300v2 user manual · Cable connection, page 26', 'https://www.downloads.netgear.com/files/GDC/C6300v2/C6300v2_All_MSOs_UM_EN.pdf#page=26'],
    ['NETGEAR cable firmware by model and provider', 'https://kb.netgear.com/000036375/What-is-the-latest-firmware-version-of-my-NETGEAR-cable-modem-or-modem-router'],
  ],
};

export const nighthawk = {
  id: 'nighthawk',
  name: 'NETGEAR Nighthawk',
  example: 'Nighthawk RAX50 and other Nighthawk models',
  access: 'Router web dashboard',
  intro: 'These menu paths follow NETGEAR’s RAX50 Nighthawk manual. Use the router’s web dashboard for advanced settings and the existing Nighthawk app if you prefer its device list.',
  preferred: { wireless: ['wifi', 'guest', 'guestAccess', 'wps'], exposure: ['remoteAdmin', 'dmz', 'forwards', 'upnp', 'upnpMappings'] },
  setup: [
    ['Open the NETGEAR dashboard', 'While connected to home Wi-Fi, follow the login directions for your model. The web address may be printed on your router.'],
    ['Find update status', 'Use the model on the label. On supported models, open Advanced, then Administration, then Router Update or Firmware Update to see the current version and check for an update.'],
  ],
  devices: [
    ['Find Attached Devices', 'Open Attached Devices on the Basic tab, or select Device Manager in the Nighthawk app. In the app, filter to online devices.'],
    ['Review both kinds of connection', 'Check the wired and wireless lists. Record the band if it is shown. A device can appear under a name assigned by its manufacturer.'],
  ],
  wireless: [
    ['Check each active band', 'Open Basic, then Wireless. Read the security option for each active main Wi-Fi band. If you see a separate WPS setting, record whether PIN or push-button setup is available.'],
    ['Check Guest Network', 'Open Guest Network and check whether it is enabled. Look for the option that allows guests to see one another and access the local network.'],
  ],
  exposure: [
    ['Review Port Forwarding', 'Open Advanced, then Advanced Setup, then Port Forwarding / Port Triggering. Count enabled entries from the Port Forwarding view. Port triggering is a separate setting.'],
    ['Review UPnP and other controls', 'Look in Advanced Setup → UPnP for the active Portmap Table. For Default DMZ Server, open Setup → WAN Setup on the Advanced tab. Record internet-side administration only when the dashboard explicitly identifies access from the internet.'],
  ],
  health: [
    ['Check a suspected wired link', 'If the router’s statistics show a negotiated link speed, use that value for the port you are investigating. The advertised port maximum is a different number.'],
    ['Check DNS and equipment role', 'Look for Domain Name Server settings in Internet Setup. If your Nighthawk is in AP Mode, use the upstream router to check inbound rules and router DNS.'],
  ],
  sources: [
    ['NETGEAR Nighthawk RAX50 manual', 'https://www.downloads.netgear.com/files/GDC/RAX50/RAX50_UM_EN.pdf'],
    ['NETGEAR Attached Devices', 'https://kb.netgear.com/24230/How-do-I-view-the-devices-on-my-network-from-my-Nighthawk-router'],
    ['NETGEAR Nighthawk guest Wi-Fi', 'https://kb.netgear.com/24097/How-do-I-set-up-guest-WiFi-on-my-NETGEAR-Nighthawk-router-from-the-router-web-interface/'],
  ],
};

export const orbi = {
  id: 'orbi',
  name: 'NETGEAR Orbi',
  example: 'Orbi mesh, including RBR750 and RBR750P',
  access: 'Router web dashboard',
  intro: 'Use the Orbi router’s web dashboard. These steps follow consumer Orbi models such as the RBR750 series. Some options differ across Orbi generations.',
  preferred: { wireless: ['wifi', 'guest', 'guestAccess'], exposure: ['forwards', 'upnp', 'upnpMappings', 'dmz'] },
  setup: [
    ['Open the router, not a satellite', 'Connect to your Orbi network and follow the manual’s dashboard login. Check the label or dashboard for the Orbi router model.'],
    ['Check router and satellite versions', 'In Advanced, then Administration, look for Firmware Update. Check the current software and update status for the unit you are reviewing.'],
  ],
  devices: [
    ['Open Attached Devices', 'The Orbi web dashboard lists clients attached by Ethernet or Wi-Fi. Review online clients and distinguish them from Orbi satellites.'],
    ['Find the serving unit', 'If Orbi shows a Connected Orbi, Connection Type, or similar column, use it to record the client’s access point and connection.'],
  ],
  wireless: [
    ['Check Wireless settings', 'Read the security mode for the main network. Review any enabled bands that have their own settings.'],
    ['Check Guest Network access', 'If the guest network is enabled, check whether it allows guests to see each other and access the local network. Use the wording shown on your Orbi model.'],
  ],
  exposure: [
    ['Count enabled port forwards', 'Open Advanced, then Advanced Setup, then Port Forwarding / Port Triggering. Read the Port Forwarding list.'],
    ['Check UPnP', 'Look for UPnP in Advanced Setup. Check the switch and count rows only if the router reports active mappings. Leave the other controls blank when Orbi does not expose them.'],
  ],
  health: [
    ['Review satellite links', 'In Attached Devices or the satellite details, check the connection type and backhaul status. Backhaul is the link between a satellite and the rest of the mesh.'],
    ['Check AP mode if present', 'If Orbi is in access point mode, an upstream router handles inbound rules and router DNS. For a wired link, use a reported negotiated rate if available.'],
  ],
  sources: [
    ['NETGEAR Orbi RBR750P manual', 'https://www.downloads.netgear.com/files/GDC/RBK752P/RBR750P_RBS750P_UM_EN.pdf'],
    ['NETGEAR Orbi clients', 'https://kb.netgear.com/app/answers/detail/a_id/31070'],
    ['NETGEAR Orbi guest controls', 'https://kb.netgear.com/31579/How-do-I-set-up-a-guest-network-on-my-Orbi-WiFi-System'],
  ],
};
