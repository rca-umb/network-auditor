export const eero = {
  id: 'eero',
  name: 'eero',
  example: 'eero, eero Pro, and eero Max',
  access: 'Existing eero app',
  preferred: { wireless: ['wifi', 'guest', 'guestAccess'], exposure: ['forwards', 'upnp', 'ipv6'], health: ['dns', 'mesh'] },
  intro: 'Open your home network in the eero app. If your eeros are in bridge mode, you can still check Wi-Fi and connected devices here. Use the router upstream of your eeros for port forwarding and firewall settings.',
  setup: [
    ['Find your eero model', 'Open Home and tap an eero unit for details. You can check the label for the exact model.'],
    ['Check software updates', 'Open Settings, then Software updates. Record the installed eeroOS version and whether the app shows an available update. eero upgrades may roll out in stages.'],
  ],
  devices: [
    ['Open Devices in the app', 'Use the Devices tab and focus on currently online entries. Tap an entry to see its connection type, its eero unit, and other details when shown.'],
    ['Identify the device in your own words', 'An app-provided manufacturer or manufacturer lookup is only a hint. Mark a device unfamiliar if you cannot match it after reviewing the list. Friendly labels are enough here.'],
  ],
  wireless: [
    ['Read the selected mode for each band', 'Open Settings → Network settings → Encryption. Standard uses WPA2, Hybrid allows WPA2 and WPA3, and Enhanced requires WPA3. Include the selected modes for 2.4 and 5 GHz. A 6 GHz reading alone only describes that band.'],
    ['Check guest Wi-Fi', 'Open Settings → Guest wifi network and read Enable guest network. eero documents that its guest network isolates guests from home devices and from each other.'],
  ],
  exposure: [
    ['Review port forwarding and UPnP', 'In Settings, open Advanced networking (Network settings on some versions). Open Reservations & port forwarding. Count the forwards attached to devices, skipping address reservations with no forward. Then read the separate UPnP switch.'],
    ['Check whether eero is the gateway', 'If your eero is in bridge mode, use the upstream router for inbound rules and firewall checks. The eero app may hide those options when bridged.'],
  ],
  health: [
    ['Check the affected device and eero unit', 'Open a device in Devices for signal, band, or connection details where available. The Home tab shows node activity. A wired versus wireless node connection may be visible in node details.'],
    ['Check DNS and routing role', 'Under Settings → Advanced networking, look for DNS and DHCP & NAT. The DNS screen shows whether the network uses the provider default or custom servers. DHCP & NAT identifies bridge mode.'],
  ],
  sources: [
    ['eero connected-device details', 'https://www.eero.com/support/articles/what-device-information-can-i-see-with-eero'],
    ['eero settings', 'https://eero.com/support/articles/what-can-i-do-in-the-settings-tab'],
    ['eero encryption modes', 'https://eero.com/support/articles/what-is-wpa3'],
    ['eero guest network and isolation', 'https://eero.com/support/articles/how-do-i-share-my-eero-network-with-guests'],
    ['eero advanced networking', 'https://eero.com/support/articles/what-are-the-advanced-networking-settings'],
    ['eero bridge mode limits', 'https://www.eero.com/support/articles/what-features-do-i-lose-if-i-put-my-eeros-in-bridge-mode'],
  ],
};
