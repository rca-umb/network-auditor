export const eero = {
  id: 'eero',
  name: 'eero',
  example: 'eero, eero Pro, and eero Max',
  access: 'Existing eero app',
  preferred: { wireless: ['wifi', 'guest', 'guestAccess'], exposure: ['forwards', 'upnp', 'ipv6'], health: ['dns', 'mesh'] },
  intro: 'Use the eero app you already use. Consumer management screens are in the app. eero’s official third-party data portability program is available for eligible EU networks and requires vendor onboarding.',
  setup: [
    ['Find your eero model', 'Open Home and tap an eero unit for details. You can check the label for the exact model.'],
    ['Check software updates', 'Open Settings, then Software updates. Record the installed eeroOS version and whether the app shows an available update. eero upgrades may roll out in stages.'],
  ],
  devices: [
    ['Open Devices in the app', 'Use the Devices tab and focus on currently online entries. Tap an entry to see its connection type, its eero unit, and other details when shown.'],
    ['Identify the device in your own words', 'An app-provided manufacturer or manufacturer lookup is only a hint. Mark a device unfamiliar if you cannot match it after reviewing the list. Friendly labels are enough here.'],
  ],
  wireless: [
    ['Check encryption', 'Under Settings, then Network settings, look for Encryption or WPA3. eero documents different modes across bands and models. Record the weakest mode you can confirm.'],
    ['Check Guest Access', 'Open the Guest Access control and confirm whether your guest network is enabled. Record isolation from the controls visible on your setup, or leave it unverified.'],
  ],
  exposure: [
    ['Review options under Network settings', 'Find Reservations & port forwarding and count the enabled port forwards shown. If UPnP is visible, record its switch separately. A missing table of automatic mappings leaves the mapping count unknown.'],
    ['Check whether eero is the gateway', 'If your eero is in bridge mode, use the upstream router for inbound rules and firewall checks. The eero app may hide those options when bridged.'],
  ],
  health: [
    ['Check the affected device and eero unit', 'Open a device in Devices for signal, band, or connection details where available. The Home tab shows node activity. A wired versus wireless node connection may be visible in node details.'],
    ['Check DNS and routing role', 'Look for DNS in Network settings and DHCP & NAT for Bridge mode. If eero Plus or Local DNS Caching changes the resolver shown to devices, record only the setting you can verify.'],
  ],
  sources: [
    ['eero connected-device details', 'https://www.eero.com/support/articles/what-device-information-can-i-see-with-eero'],
    ['eero settings', 'https://eero.com/support/articles/what-can-i-do-in-the-settings-tab'],
    ['eero encryption modes', 'https://eero.com/support/articles/what-is-wpa3'],
    ['eero bridge mode limits', 'https://www.eero.com/support/articles/what-features-do-i-lose-if-i-put-my-eeros-in-bridge-mode'],
    ['eero data portability requirements', 'https://www.eero.com/support/articles/how-do-i-onboard-with-eero-data-portability-as-a-third-party'],
  ],
};
