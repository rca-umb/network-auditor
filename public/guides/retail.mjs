export const deco = {
  id: 'deco',
  name: 'TP-Link Deco',
  example: 'Deco mesh Wi-Fi',
  access: 'Existing Deco app',
  intro: 'Use the Deco app you already use for your mesh. Available settings depend on the Deco model, firmware, and whether it is in router or access point mode.',
  preferred: { wireless: ['wifi', 'guest', 'guestAccess', 'iotBoundary'], exposure: ['forwards', 'upnp'], health: ['mesh', 'dns'] },
  setup: [
    ['Find the main Deco', 'In the Network tab, tap your Deco system and identify the main unit. Find its model on the unit or in its details.'],
    ['Check firmware and operation mode', 'In More, look for Update Deco, sometimes under System. Look for Operation Mode in the advanced settings to identify a router or an access point. Record the firmware and the update status shown.'],
  ],
  devices: [
    ['Open the online client list', 'In the Network tab, find the client list. Tap a client to see which Deco it uses and its connection or band, where shown.'],
    ['Review familiar devices', 'Use the app’s client details to identify devices. Enter a friendly label rather than the address the app assigns it.'],
  ],
  wireless: [
    ['Check main and guest Wi-Fi', 'In More, open Wi-Fi or Guest Network, depending on the app version. Read the main network’s Security setting. If a guest network is enabled, look for Isolated From Main Network where shown.'],
    ['Check device isolation separately', 'Some Deco models provide Device Isolation in Security or a client’s settings. Check what devices the feature covers before recording whether smart devices can reach the home network.'],
  ],
  exposure: [
    ['Review inbound mappings', 'In router mode, open More → Advanced → NAT Forwarding. Select Port Forwarding to review rules, then return to NAT Forwarding and select UPnP to check whether devices can request their own mappings.'],
    ['Check which router handles inbound traffic', 'In access point mode, review the upstream router instead. If a screen does not list a setting or mapping, mark it unverified.'],
  ],
  health: [
    ['Inspect each Deco connection', 'In the Network tab, use node details to check whether a satellite is wired or wireless and whether the app shows a link quality rating.'],
    ['Check DNS mode if offered', 'Look under Internet Connection for the DNS settings for the active connection. A custom server address alone does not confirm encryption.'],
  ],
  sources: [
    ['TP-Link Deco app overview', 'https://www.tp-link.com/us/support/faq/1593/'],
    ['TP-Link Deco guest Wi-Fi', 'https://www.tp-link.com/us/support/faq/1460/'],
    ['TP-Link Deco port forwarding', 'https://www.tp-link.com/us/support/faq/1797/'],
    ['TP-Link Deco UPnP', 'https://www.tp-link.com/us/support/faq/4624/'],
  ],
};

export const linksys = {
  id: 'linksys',
  name: 'Linksys',
  example: 'Velop, Atlas, and Smart Wi-Fi routers',
  access: 'Router web dashboard or existing Linksys app',
  intro: 'Use Linksys Smart Wi-Fi or the Linksys app you already use. These steps follow the management screens documented for newer Velop and Atlas mesh routers.',
  preferred: { wireless: ['wifi', 'guest', 'guestAccess'], exposure: ['forwards', 'upnp', 'dmz'] },
  setup: [
    ['Open your network', 'Select your home network in the Linksys app or sign in to the web dashboard in a separate tab.'],
    ['Check Connectivity or Network Administration', 'In the web dashboard, open Connectivity, then Basic for firmware. In the app, use Network Administration to check your nodes and software.'],
  ],
  devices: [
    ['Open Device List or Network Map', 'Select Device List or Network Map in the web dashboard, or Devices in the app. Review the devices identified as online.'],
    ['Record connection details if shown', 'The app can show the wired or Wi-Fi connection and may show which node serves the client. Guest clients may be listed separately.'],
  ],
  wireless: [
    ['Read security mode', 'In the web dashboard, look under Wi-Fi Settings. Record the security of the main network. Check each band if options differ.'],
    ['Review Guest Access', 'Open Guest Access to identify an enabled guest network. Use only an explicit description of what guests can reach to assess isolation.'],
  ],
  exposure: [
    ['Review port settings', 'In the web dashboard, open Security → Apps and Gaming. In the app, open Advanced Settings → Port Settings. Check both Single Port Forwarding and Port Range Forwarding. Leave port triggering out of this count.'],
    ['Look for UPnP', 'On supported web dashboards, open Connectivity, then Administration, and read the UPnP setting. If Linksys is in bridge mode, use the upstream router for these checks.'],
  ],
  health: [
    ['Review mesh nodes', 'In the app, use Network Administration to inspect nodes. Record the type and quality of the selected node’s uplink when shown.'],
    ['Check Internet Settings', 'Look for the connection type and DNS mode under Advanced Settings. If a separate router handles internet access, DNS may be configured there.'],
  ],
  sources: [
    ['Linksys web interface overview', 'https://support.linksys.com/kb/article/356-en/'],
    ['Linksys Device List', 'https://support.linksys.com/kb/article/291-en/'],
    ['Linksys advanced settings', 'https://support.linksys.com/kb/article/148-en/'],
    ['Linksys web port forwarding', 'https://support.linksys.com/kb/article/318-en/'],
    ['Linksys mesh app menu', 'https://support.linksys.com/kb/article/166-en/'],
  ],
};

export const arris = {
  id: 'arris',
  name: 'ARRIS SURFboard',
  example: 'SURFboard G34 and G36 Wi-Fi cable gateways',
  access: 'SURFboard Web Manager',
  intro: 'Use this guide for an ARRIS cable gateway that provides Wi-Fi, such as the G34 or G36. If your SURFboard is a modem only, audit the separate Wi-Fi router.',
  preferred: { wireless: ['wifi', 'guest', 'guestAccess'], exposure: ['forwards', 'upnp', 'dmz'], health: ['uplink', 'uplinkExpected'] },
  setup: [
    ['Open Web Manager', 'Connect to the home network and use the login steps for your SURFboard model. Check the label for the model and the Web Manager status page for software information.'],
    ['Check where updates come from', 'Some cable providers manage gateway firmware. Record the update status only if you can verify it in the interface or with the provider.'],
  ],
  devices: [
    ['Find connected clients', 'In Web Manager, open Connected Devices or Connected Device, then check the online list under Devices. Or use the device list in the SURFboard Central app you already use.'],
    ['Record how clients connect', 'Keep wired, main Wi-Fi, and guest Wi-Fi clients distinct if the interface identifies them.'],
  ],
  wireless: [
    ['Open the Wi-Fi settings', 'In the G34/G36 Web Manager, look under Connection for Wi-Fi and Guest Wi-Fi. Read the security mode shown for each enabled main band.'],
    ['Review the guest network', 'Check whether Guest Wi-Fi is on. Use the documented isolation behavior for your model or the router’s access setting.'],
  ],
  exposure: [
    ['Review Advanced settings', 'Check Port Forwarding and the UPnP control under Device Discovery. Look for DMZ if your model shows it. Use Port Forwarding to count active entries separately from port triggering.'],
    ['Check your gateway mode', 'If the SURFboard is in bridge mode, a separate router controls internet exposure. Run that router’s guide for those settings.'],
  ],
  health: [
    ['Check the actual connection', 'If the Web Manager reports the negotiated speed of a particular Ethernet link, record that reading. Use the actual rate rather than the highest speed listed on the product box.'],
    ['Find DNS mode if available', 'Record the mode only if you can confirm it. A provider-managed internet connection may hide those settings.'],
  ],
  sources: [
    ['ARRIS G34/G36 Web Manager', 'https://arris.my.salesforce-sites.com/consumers/articles/Knowledge/G34-G36-Web-Manager-Access/'],
    ['ARRIS G36 product help', 'https://arris.my.salesforce-sites.com/consumers/ConsumerProductDetail?c=SURFboard+Gateways&p=a0h4Q00000ZuW2ZQAV&pageIdentifier=faqs'],
    ['ARRIS guest Wi-Fi settings', 'https://arris.my.salesforce-sites.com/consumers/articles/Knowledge/G34-G36-Customize-Guest-Wi-Fi-Network/'],
    ['ARRIS G34/G36 UPnP', 'https://arris.my.salesforce-sites.com/consumers/articles/Knowledge/G34-G36-UPnP-Setup/'],
  ],
};

export const fritz = {
  id: 'fritz',
  name: 'FRITZ!Box',
  example: 'FRITZ!Box running FRITZ!OS',
  access: 'FRITZ!Box web dashboard',
  intro: 'These directions use the English FRITZ!OS menu names. The screens can vary by model or provider firmware.',
  preferred: { wireless: ['wifi', 'guest', 'guestAccess', 'wps'], exposure: ['forwards', 'upnp', 'upnpMappings', 'ipv6Openings'] },
  setup: [
    ['Open FRITZ!Box settings', 'Open the FRITZ!Box interface from your home network. The Overview page identifies the model and installed FRITZ!OS.'],
    ['Check the update screen', 'Look in System, then Update, if this menu is offered. On some models, the internet provider handles firmware.'],
  ],
  devices: [
    ['Open Home Network', 'Select Network and inspect the Network Connections list. Review devices listed as currently active.'],
    ['Check mesh assignments', 'Home Network, then Mesh may show the device’s access point or connection. Record whichever details the dashboard identifies.'],
  ],
  wireless: [
    ['Read Wi-Fi Security', 'Open Wi-Fi, then Security, and record the main network’s encryption setting. Check WPS separately if its controls are visible.'],
    ['Review Guest Access', 'Open Wi-Fi, then Guest Access. Check whether it is enabled. A control for guests to communicate with each other is separate from access to the home network.'],
  ],
  exposure: [
    ['Review Permit Access', 'Open Internet, then Permit Access, then Port Sharing. Count enabled manual rules. Record explicitly permitted IPv6 openings separately.'],
    ['Check automatic port sharing', 'FRITZ!Box can grant automatic sharing to individual devices. Review the whole list before recording a network-wide setting. Diagnostics → Security shows which ports are currently open.'],
  ],
  health: [
    ['Inspect the mesh link', 'In Home Network, then Mesh, check whether the unit you care about connects over Wi-Fi or Ethernet. Use the status shown for that link.'],
    ['Look for the reported DNS mode', 'In Internet, then Account Information, look for DNS Server if the model exposes it. Record DNS over TLS only if it is explicitly enabled.'],
  ],
  sources: [
    ['FRITZ!Box support', 'https://fritz.com/en/'],
    ['FRITZ!Box guest access', 'https://uk.fritz.com/service/knowledge-base/dok/FRITZ-Box-7581-int/294_Setting-up-Wi-Fi-guest-access-private-hotspot-in-the-FRITZ-Box/'],
    ['FRITZ!Box automatic port sharing', 'https://uk.fritz.com/service/knowledge-base/dok/FRITZ-Box-7590-AX/894_Setting-up-automatic-port-sharing-in-the-FRITZ-Box/'],
  ],
};
