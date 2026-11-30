export const nest = {
  id: 'nest',
  name: 'Google Nest Wifi',
  example: 'Nest Wifi Pro, Nest Wifi, and Google Wifi',
  access: 'Existing Google Home app',
  preferred: { wireless: ['wifi', 'guest', 'guestAccess'], exposure: ['forwards', 'upnp', 'ipv6', 'ipv6Openings'], health: ['dns', 'mesh'] },
  intro: 'Use the Wi-Fi area of the Google Home app you already use to manage this network. Select the correct home first if more than one appears.',
  setup: [
    ['Find the router and points', 'In Google Home, open Home, then Wifi. Open the router or point details for the model or software version, or check the device label.'],
    ['Record update evidence', 'Use the reported software version or an explicit update status if the app shows one. Google publishes firmware release notes. Rollout timing and model differences make a version alone insufficient for a current/old verdict.'],
  ],
  devices: [
    ['Open the device list', 'In Google Home, open Wifi, then Devices. Choose the entries that are connected now and tap a device for details.'],
    ['Use the available details', 'Record the name and wired or wireless connection if shown. The app may also show data usage. Usage can help explain contention at a point in time.'],
  ],
  wireless: [
    ['Check Wi-Fi security', 'In Google Home, open Home → Wifi → Settings and read the WPA3 switch if your model shows it. Google identifies this switch as WPA3 transition mode. When enabled, compatible clients can use WPA3 and older clients can use WPA2.'],
    ['Check guest sharing', 'Open the guest Wi-Fi settings. Inspect shared devices. If your guest Wi-Fi can access only devices you explicitly shared, choose Selected shared devices and count or note the intended devices separately.'],
  ],
  exposure: [
    ['Find port management', 'Open Home, then Wifi, then Settings, then Advanced Networking. Look for Port management. IPv4 forwarding and IPv6 port openings are separate, where shown.'],
    ['Find UPnP', 'Look in Advanced Networking for UPnP. Record the switch independently of any active mappings. Leave active mappings unknown if the app does not list them.'],
  ],
  health: [
    ['Check the mesh', 'In the Wifi area, use the mesh test or select a Wifi point if offered. Record the app’s connection rating for the affected point. The result is the link between the mesh point and the network, separate from a client’s Wi-Fi signal.'],
    ['Check DNS and addressing', 'Open Advanced Networking. DNS and IPv6 settings may be shown. Select the DNS mode the app identifies and leave encrypted DNS unconfirmed unless the app or provider explicitly shows it.'],
  ],
  sources: [
    ['Google Home client list', 'https://support.google.com/googlehome/answer/6263633'],
    ['Nest Wifi security and WPA3', 'https://support.google.com/googlehome/answer/6309220'],
    ['Google Home guest Wi-Fi', 'https://support.google.com/googlehome/answer/6327302'],
    ['Google Home UPnP', 'https://support.google.com/googlehome/answer/6274337'],
  ],
};
