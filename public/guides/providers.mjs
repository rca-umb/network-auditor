export const att = {
  id: 'att',
  name: 'AT&T',
  example: 'AT&T Fiber BGW-series gateways',
  access: 'Gateway dashboard or existing Smart Home Manager',
  intro: 'Use the AT&T gateway dashboard for firewall settings and the Smart Home Manager you already use for connected devices. The port-forwarding directions follow the BGW320.',
  preferred: { wireless: ['wifi', 'guest', 'guestAccess'], exposure: ['forwards', 'ipv6', 'ipv6Inbound'], health: ['mesh', 'uplink', 'uplinkExpected'] },
  setup: [
    ['Identify your gateway', 'Check the gateway label or the equipment page in Smart Home Manager. Use AT&T’s gateway instructions to open the dashboard from home Wi-Fi.'],
    ['Review the reported software', 'Look at the gateway’s Device or Status page. AT&T can manage the firmware. Use the provider-managed answer if you confirm this and the dashboard shows no update control.'],
  ],
  devices: [
    ['Open Profiles & devices', 'In Smart Home Manager, open Profiles & devices to see which devices are connected. Some versions call this area Network or Connected Devices.'],
    ['Review devices behind your Wi-Fi', 'If another router provides your Wi-Fi, use its client list for devices behind it. Record names or link information that you recognize.'],
  ],
  wireless: [
    ['Review gateway Wi-Fi security', 'In the dashboard, look under Home Network, then Wi-Fi. Find Security or Authentication for the main networks. Some firmware shows more details under Advanced Options.'],
    ['Check the guest network if offered', 'Review its enable switch and any setting that describes local-device access. Keep your home-network password and gateway access code in the vendor interface.'],
  ],
  exposure: [
    ['Review NAT/Gaming', 'In the gateway dashboard, open Firewall, then NAT/Gaming. Count assigned hosted applications or enabled rules.'],
    ['Identify passthrough before interpreting rules', 'Firewall may show IP Passthrough. If you use an independent router behind the gateway, review its internet-facing settings too. Passthrough is different from turning the gateway into a simple bridge.'],
  ],
  health: [
    ['Review equipment status', 'Use Smart Home Manager or the dashboard to check the status of each gateway or extender. Record the rating or connection method if the interface shows it.'],
    ['Check a specific link', 'If you can see a negotiated Ethernet rate, use the rate for the port that connects the equipment you are troubleshooting.'],
  ],
  sources: [
    ['AT&T BGW320 equipment guide', 'https://www.att.com/device-support/article/138356/at%26t/bgw320/'],
    ['AT&T Smart Home Manager devices', 'https://www.att.com/device-support/article/137301/at%26t/bgw320/'],
    ['AT&T BGW320 port forwarding', 'https://www.att.com/device-support/article/31783/at%26t/bgw320/'],
  ],
};

export const verizon = {
  id: 'verizon',
  name: 'Verizon Fios',
  example: 'CR1000A/B and Fios Router G3100',
  access: 'Admin WebGUI',
  intro: 'Use the Fios gateway’s Admin WebGUI. These directions follow the CR1000A guide. If your home service uses a cellular gateway, choose the Verizon 5G Home guide.',
  preferred: { wireless: ['wifi', 'guest', 'guestAccess', 'wps'], exposure: ['forwards', 'upnp', 'dmz'], health: ['mesh', 'uplink', 'uplinkExpected'] },
  setup: [
    ['Sign in to the Admin WebGUI', 'Connect to the home network and follow Verizon’s sign-in guide. Locate the model and software version on the label or status page.'],
    ['Identify your routing equipment', 'Run this guide for the Fios router if it manages your network. A separate router used for Wi-Fi may have its own client list and security settings.'],
  ],
  devices: [
    ['Open Devices', 'In the dashboard, review connected devices. In a device’s details, look for Access Point and the connection type where shown.'],
    ['Use current entries', 'Filter to online devices when the interface offers that option. The router may remember devices that are currently offline.'],
  ],
  wireless: [
    ['Review the primary Wi-Fi', 'Open Wi-Fi settings and identify the primary network’s security mode. Review any separately configured IoT or guest network.'],
    ['Check guest access settings', 'Find Guest Network and use the reported local access or isolation policy. Treat a separate network name alone as insufficient evidence of isolation.'],
  ],
  exposure: [
    ['Check Firewall settings', 'On the CR1000A, open the advanced Firewall settings. Review Port Forwarding and DMZ Host where shown.'],
    ['Check automatic mappings', 'Look for Universal Plug and Play under the advanced network settings. Record the toggle. Count mappings only if the router identifies active entries.'],
  ],
  health: [
    ['Review connection and extender status', 'Check System Status or Network Status for the relevant link. Ethernet and coax links may have separate status screens.'],
    ['Check DNS for the active connection', 'Use the DNS configuration for the internet connection if Verizon exposes it. Copy the reported mode or leave it blank.'],
  ],
  sources: [
    ['Verizon Admin WebGUI sign-in', 'https://www.verizon.com/support/knowledge-base-239713/'],
    ['Verizon CR1000A router guide', 'https://www.verizon.com/content/dam/support/pdf/user_guide/cr1000a-verizon-router-user-guide.pdf'],
    ['Verizon Fios router model guides', 'https://www.verizon.com/support/residential/internet/equipment/routers/'],
  ],
};

export const spectrum = {
  id: 'spectrum',
  name: 'Spectrum',
  example: 'Advanced Home WiFi routers',
  access: 'Existing My Spectrum app',
  intro: 'Use My Spectrum for a Spectrum Advanced Home WiFi router. If you bought your own router, select its brand or use the general guide.',
  preferred: { wireless: ['wifi'], exposure: ['forwards', 'upnp'], health: ['dns', 'mesh'] },
  setup: [
    ['Identify your Spectrum router', 'Open Services, then Internet, in My Spectrum. Check the installed equipment and confirm which router provides your home Wi-Fi. The model may be on its label.'],
    ['Check what the provider exposes', 'Record software or update information only if the app or Spectrum confirms it. Some provider-managed equipment does not show customer update controls.'],
  ],
  devices: [
    ['Find connected devices', 'Open Services, then Internet or Your Spectrum Network. Open the connected device list and focus on devices currently online.'],
    ['Record the available details', 'Use a friendly label for devices you recognize. If the app does not show signal or link speed for a client, leave those fields blank.'],
  ],
  wireless: [
    ['Check your private Wi-Fi settings', 'From Your Spectrum Network, review the private Wi-Fi settings. Record the security mode if it is shown.'],
    ['Check any guest settings', 'Use the guest settings if your equipment exposes them. Leave guest access unverified if the app gives no indication of the isolation policy.'],
  ],
  exposure: [
    ['Open Advanced WiFi Settings', 'Under Your Spectrum Network, look for Advanced WiFi Settings. Review enabled Port Forwarding entries and the UPnP switch.'],
    ['Separate reservations from forwards', 'An IP reservation gives a device a consistent local address. Count only explicit forwarding rules.'],
  ],
  health: [
    ['Review DNS configuration', 'In Advanced WiFi Settings, open DNS. Record the type only if the interface identifies it.'],
    ['Check pods or other equipment', 'If your network has a Spectrum extender or pod, find the unit in the equipment view and use any displayed connection status.'],
  ],
  sources: [
    ['Spectrum Advanced Settings', 'https://www.spectrum.net/support/internet/managing-advanced-settings-my-spectrum-app'],
    ['Spectrum connected devices', 'https://www.spectrum.net/support/internet/advanced-home-wifi-manage-connected-devices'],
  ],
};

export const cox = {
  id: 'cox',
  name: 'Cox',
  example: 'Cox Panoramic Wifi gateways',
  access: 'Existing Cox WiFi app',
  intro: 'Use the app Cox provides for your Panoramic Wifi gateway. Cox’s help may call it Panoramic Wifi or Cox WiFi by Spectrum, depending on the version.',
  preferred: { wireless: ['wifi'], exposure: ['forwards', 'upnp', 'dmz'], health: ['mesh'] },
  setup: [
    ['Find your Panoramic gateway', 'Review the app’s equipment view or check the gateway label for its model. If you supply your own router, use the matching router guide.'],
    ['Check available software details', 'Read the software version only if the app or an already enabled Admin Tool shows it. Mark the update status according to what Cox confirms.'],
  ],
  devices: [
    ['Open the device list', 'Use the Cox app’s overview of connected devices. Check which devices are online and review the connection details the app provides.'],
    ['Check what the gateway sees', 'When another router supplies Wi-Fi, inspect that router’s inventory for its clients.'],
  ],
  wireless: [
    ['Check Wi-Fi details', 'In WiFi, select WiFi details or the equivalent network settings screen. Read the security setting when shown.'],
    ['Review local guest access if offered', 'Check only a private guest network you control. Use the displayed isolation setting to judge guest access.'],
  ],
  exposure: [
    ['Open Advanced settings', 'In the gateway’s app controls, open Advanced settings and look for Port Forwarding. Review the configured active entries.'],
    ['Check any existing Admin Tool', 'If you already use the local Admin Tool, record UPnP, DMZ, or firewall controls it shows. Leave less visible settings blank.'],
  ],
  health: [
    ['Review extender status', 'In the app’s equipment view, check each Panoramic Wifi extender. Record the link quality only when the app identifies it.'],
    ['Check an Ethernet or DNS setting when visible', 'Use a reported link rate or a mode shown in the app or an already enabled Admin Tool.'],
  ],
  sources: [
    ['Cox Panoramic Wifi app features', 'https://www.cox.com/residential/support/panoramic-wifi-app-features.html'],
    ['Cox WiFi app guide', 'https://www.cox.com/residential/internet/learn/panoramic-wifi-app.html'],
  ],
};

export const centurylink = {
  id: 'centurylink',
  name: 'CenturyLink',
  example: 'C4000 and other CenturyLink gateways',
  access: 'Modem settings dashboard',
  intro: 'Use CenturyLink’s modem settings dashboard when your gateway provides Wi-Fi. Exact screens differ by model. If it only provides the internet connection, audit your separate router.',
  preferred: { wireless: ['wifi', 'guest', 'guestAccess', 'wps'], exposure: ['remoteAdmin', 'dmz', 'forwards', 'upnp'] },
  setup: [
    ['Open the modem settings dashboard', 'Connect to the local network and follow the dashboard login instructions for your model. Use the model printed on the gateway.'],
    ['Review Modem Status or Utilities', 'Find the reported software version. On models with an Upgrade Firmware screen, check for the available version through Utilities.'],
  ],
  devices: [
    ['Identify active clients', 'In Modem Status or LAN Status, look for connected devices. Some models report Wi-Fi clients or current DHCP leases separately.'],
    ['Distinguish leases from online devices', 'A DHCP lease is an address assignment that may remain after the client disconnects. Use the current online count only when it is visible.'],
  ],
  wireless: [
    ['Check Wireless Setup', 'Select the active band and locate Wireless Security. Use the weakest security shown for your primary home networks.'],
    ['Check guest and WPS settings', 'Under Wireless Setup, look for Guest Wireless or WPS if supported. Record guest access to your home network only when it is identified.'],
  ],
  exposure: [
    ['Review Advanced Setup', 'Under Security in Advanced Setup, review Port Forwarding, DMZ, and Remote GUI where shown. Keep the settings as you found them while collecting evidence.'],
    ['Check UPnP', 'Find the UPnP control for your model. Record the switch independently of any active mapping table.'],
  ],
  health: [
    ['Review Modem Status', 'For a wired link, use a negotiated port rate if the dashboard displays it. For DSL, the line rate describes the DSL link separately.'],
    ['Review DNS settings', 'Look in Advanced Setup for WAN or DHCP settings. Record only a DNS mode you can verify.'],
  ],
  sources: [
    ['CenturyLink modem settings overview', 'https://www.centurylink.com/home/help/internet/modems-and-routers/modem-settings-overview.html'],
    ['CenturyLink advanced security settings', 'https://www.centurylink.com/home/help/internet/modems-and-routers/advanced-setup/security-settings.html'],
  ],
};

export const tmobile = {
  id: 'tmobile',
  name: 'T-Mobile Home Internet',
  example: 'T-Mobile 5G Home Internet gateways',
  access: 'Existing T-Life app or gateway dashboard',
  intro: 'Use the T-Life app you already use, or the management interface supported by your T-Mobile gateway model. T-Mobile documents limits on gateway port forwarding and DNS configuration.',
  preferred: { wireless: ['wifi'], exposure: ['forwards', 'ipv6'], health: ['mesh', 'dns'] },
  setup: [
    ['Find your gateway model', 'Read the model from the label or check the Home Internet area in T-Life. Use T-Mobile’s gateway support page for model-specific management instructions.'],
    ['Check reported software', 'Check gateway details for the software version. Use the update status only if the interface or T-Mobile confirms it.'],
  ],
  devices: [
    ['Open Home Internet in T-Life', 'Find the connected-device list on the gateway’s network. Check which clients are online and use familiar names for entries you recognize.'],
    ['Check a separate router if you use one', 'When a personal router provides Wi-Fi behind the gateway, use that router’s audit for devices and settings it manages.'],
  ],
  wireless: [
    ['Review WPA mode', 'Under Wi-Fi network management in T-Life, open the active private network and read the security mode. Review separate 2.4 and 5 GHz networks if configured.'],
    ['Check whether extra networks are isolated', 'A second Wi-Fi network name is different from guest isolation. Record what its settings allow only when the app explicitly describes it.'],
  ],
  exposure: [
    ['Skip the forwarding screen on a T-Mobile gateway', 'T-Mobile manages NAT and port forwarding on its Home Internet gateways. You can continue to Network health without a forwarding screenshot.'],
    ['Review a personal router separately', 'A second router can have its own configured forwards. Its rules do not establish reachability through the T-Mobile connection.'],
  ],
  health: [
    ['Check the gateway’s service connection', 'T-Life offers a connection diagnostic and placement guidance. If you use it, record gateway-to-T-Mobile findings separately from the Wi-Fi link to your device.'],
    ['Review a mesh extender if present', 'Use T-Life to inspect its link to the gateway. T-Mobile documents the gateway’s DNS configuration as fixed.'],
  ],
  sources: [
    ['T-Mobile gateway models', 'https://www.t-mobile.com/support/home-internet/t-mobile-gateway.html'],
    ['T-Mobile T-Life management', 'https://www.t-mobile.com/support/home-internet/app'],
    ['T-Mobile gateway settings and limitations', 'https://www.t-mobile.com/support/home-internet/connect'],
  ],
};

export const verizon5g = {
  id: 'verizon5g',
  name: 'Verizon 5G Home',
  example: 'Verizon 5G Home Router and Internet Gateway',
  access: 'Gateway Admin WebGUI',
  intro: 'Use Verizon’s sign-in instructions for the model on your gateway label. This is the guide for Verizon home service delivered over a cellular gateway.',
  preferred: { wireless: ['wifi', 'guest', 'guestAccess'], exposure: ['forwards', 'upnp'], health: ['mesh', 'uplink', 'uplinkExpected'] },
  setup: [
    ['Open the model’s admin page', 'Connect to the gateway and use Verizon’s Access Admin Page guide. The model and supported login path can vary.'],
    ['Check model and firmware', 'Use the gateway’s System or Device Status screen if available. Record the software and whichever update status you can confirm.'],
  ],
  devices: [
    ['Review the gateway device list', 'In Admin WebGUI, find Devices or Connected Devices. My Verizon can also show devices on some models.'],
    ['Record online count and connection details', 'Use devices listed as online. Keep clients shown behind an extender distinct from the extender itself.'],
  ],
  wireless: [
    ['Open Wi-Fi settings', 'Read the security mode of the main private network. Check separate bands if the gateway uses different settings for them.'],
    ['Check guest access when shown', 'Record the guest network and what local access it gives. Leave the isolation field blank if the interface only shows the guest network name.'],
  ],
  exposure: [
    ['Find the model’s Port Forwarding list', 'Verizon documents port forwarding through Admin WebGUI on supported 5G Home routers. Look in the firewall or advanced network section and count enabled rules.'],
    ['Review other controls when visible', 'Check for UPnP or a DMZ only if your model offers them. Configured rules are evidence about the gateway settings.'],
  ],
  health: [
    ['Separate gateway signal from Wi-Fi', 'Use signal or connection information for the gateway’s service link if available. A weak 5G connection and weak Wi-Fi are different observations.'],
    ['Check the link you are troubleshooting', 'Record the negotiated Ethernet rate or mesh link status when you can see it.'],
  ],
  sources: [
    ['Verizon Internet Gateway admin access', 'https://www.verizon.com/support/knowledge-base-301456/'],
    ['Verizon 5G Home connected devices', 'https://www.verizon.com/support/knowledge-base-227039/'],
    ['Verizon 5G Home port forwarding', 'https://www.verizon.com/support/knowledge-base-227033/'],
  ],
};

export const starlink = {
  id: 'starlink',
  name: 'Starlink',
  example: 'Starlink router and mesh units',
  access: 'Existing Starlink app',
  intro: 'Use the Starlink app for Starlink-provided Wi-Fi. In bypass mode, use the guide for the separate router that provides your Wi-Fi and local network settings.',
  preferred: { wireless: ['wifi'], exposure: ['forwards', 'ipv6'], health: ['mesh', 'uplink', 'uplinkExpected'] },
  setup: [
    ['Find your router and mode', 'Open Network or Settings, then Router, in the Starlink app. Check the router model and whether it is in bypass mode.'],
    ['Check available software information', 'In the app, use the details or status screen for the router rather than the dish when looking for the router’s software version.'],
  ],
  devices: [
    ['Open the Network screen', 'Review the Starlink app’s list of connected devices. Use the current online entries and the connection details the app shows.'],
    ['Recognize devices you own', 'Use friendly names to record clients. If you use a separate router, review that router’s clients instead.'],
  ],
  wireless: [
    ['Read the main Wi-Fi security', 'In Settings, then Router, look for the Wi-Fi security mode if the app exposes it. Use the active setting rather than the model’s factory default.'],
    ['Check any separate networks', 'Use displayed settings to assess guest or device isolation if supported. Splitting the Wi-Fi bands is a different setting.'],
  ],
  exposure: [
    ['Skip the forwarding screen on a Starlink router', 'Starlink manages these settings and its router has no forwarding table for you to capture. Continue to Network health. If you use bypass mode, review the forwarding and firewall screens on your separate router.'],
    ['Separate the service plan from router settings', 'Starlink normally assigns shared IPv4 addressing. A configured forward on a separate router does not show whether visitors on the internet can reach it.'],
  ],
  health: [
    ['Review Network or mesh details', 'Look for which Starlink unit serves the client and whether a mesh link is reported as wired or wireless. Use a quality reading only if it is shown.'],
    ['Separate Wi-Fi from the satellite link', 'If the app shows obstructions or a service-side issue, record it in technical notes as a separate observation from local Wi-Fi.'],
  ],
  sources: [
    ['Starlink Router 3 guide', 'https://starlink.com/support/article/63357ec4-8fbe-7f65-530f-76fd55192104'],
    ['Starlink connected devices', 'https://starlink.com/support/article/b3de8ce8-3123-38ab-6061-4f477106a7b4'],
    ['Starlink router and addressing limits', 'https://starlink.com/support/article/1192f3ef-2a17-31d9-261a-a59d215629f4'],
  ],
};
