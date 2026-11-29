export const xfinity = {
  id: 'xfinity',
  name: 'Xfinity',
  example: 'Xfinity Gateway, including XB models',
  access: 'Existing Xfinity app',
  preferred: { wireless: ['wifi'], exposure: ['forwards', 'upnp', 'dmz'], health: ['mesh'] },
  intro: 'Use the WiFi area of the Xfinity app if you already manage an Xfinity Gateway there. Owners using their own router should choose that router’s guide. If a screen is unavailable, continue with the screens your gateway exposes.',
  setup: [
    ['Find your gateway', 'In the Xfinity app, select WiFi, then View WiFi equipment. Select your gateway. The model may also be printed on the gateway label.'],
    ['Check firmware information where visible', 'Use gateway details or read the version in an Admin Tool that is already enabled. A missing update control on provider-managed equipment does not establish that firmware is current.'],
  ],
  devices: [
    ['Open the device list', 'In the app’s WiFi tab, find Connected to your WiFi. Use devices currently connected to your private home network. Older disconnected entries may also be listed separately.'],
    ['Review the names', 'Some names are set by the manufacturer or previously assigned in the app. Choose friendly names if you enter them here. Devices behind an additional router may be absent from the gateway list.'],
  ],
  wireless: [
    ['Check Security Mode', 'In WiFi, select WiFi details, then Edit WiFi settings. Read Security Mode for the main private network. Keep the Wi-Fi password in the app.'],
    ['Check for a private guest network', 'Only record a guest network if your own equipment exposes one you manage. The public xfinitywifi hotspot is separate from the private home network. If the gateway does not show these controls, use the unavailable option.'],
  ],
  exposure: [
    ['Review configured port forwards', 'In the Xfinity app, open WiFi, then View WiFi equipment, then Advanced settings, then Port forwarding. Review the active rules if shown.'],
    ['Use the Admin Tool only if you already have it', 'Some gateway models expose UPnP as Device Discovery under Advanced in the Admin Tool. You can also record DMZ and firewall settings if they are visible on your model. Leave unknown settings unverified.'],
  ],
  health: [
    ['Review your equipment', 'WiFi, then View WiFi equipment shows gateway and extender status. If you see a wired link rate on a status screen, record the rate it negotiated. Equipment listed as online does not show whether the link is performing well.'],
    ['Record the network role if known', 'If your Xfinity gateway is bridged and a separate router supplies your Wi-Fi and routes traffic, run this audit using that router’s guide to see its settings.'],
  ],
  sources: [
    ['Xfinity app Wi-Fi settings', 'https://www.xfinity.com/support/articles/xfi-advanced-settings'],
    ['Xfinity device list', 'https://www.xfinity.com/support/articles/xfinity-xfi-faqs'],
    ['Xfinity port forwarding', 'https://www.xfinity.com/support/articles/xfi-port-forwarding'],
    ['Xfinity gateway UPnP and model differences', 'https://www.xfinity.com/support/articles/configure-device-discovery-for-wifi'],
  ],
};
