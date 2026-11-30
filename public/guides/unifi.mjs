export const unifi = {
  id: 'unifi',
  name: 'UniFi',
  example: 'UniFi Network with a UniFi Gateway or Cloud Gateway',
  access: 'UniFi Network dashboard',
  preferred: { wireless: ['wifi', 'guest', 'guestAccess', 'iotBoundary'], exposure: ['forwards', 'upnp', 'ipv6', 'ipv6Inbound', 'ipv6Openings'] },
  intro: 'Select your home site in UniFi Network. You can capture its dashboard or use the optional UniFi connection to read supported inventory through Site Manager. If you have only UniFi access points, use the separate router for firewall settings.',
  setup: [
    ['Open your Network application', 'Open your existing local UniFi console or UniFi Site Manager in a separate tab. Choose your home site and open Network.'],
    ['Find gateway and firmware status', 'Under UniFi Devices select the gateway and read its model and version. Use the displayed update status for that device. If you only have UniFi access points, check the actual gateway separately.'],
  ],
  devices: [
    ['Open Client Devices', 'Filter to online clients. Use the Network and Connection columns or select a client to see its access point, connection type, and signal where available.'],
    ['Review connected devices by network', 'Mark guest clients as Guest and separately segmented devices as IoT / separate. A client name by itself does not establish that the client belongs to that network.'],
  ],
  wireless: [
    ['Check the broadcast settings', 'In Settings, open WiFi. Select each enabled household network and check Security Protocol. Enter the weakest main-network setting you saw.'],
    ['Check isolation at the right layer', 'When using a guest or smart-home VLAN or zone, check Settings, then Networks or the Policy Engine. Look for policies from each network toward the main network, including exceptions. WiFi Client Device Isolation affects client-to-client communication and does not on its own establish isolation from the main network.'],
  ],
  exposure: [
    ['Review forwarding and automatic mappings', 'Recent versions expose Port Forwarding in Settings under Policy Engine or the policy table. Inspect enabled rules. Under Internet or the WAN configuration, look for UPnP if shown. Keep forward count and UPnP mappings separate.'],
    ['Check the policy actually shown', 'Review External-to-Gateway and External-to-Internal access in the zone firewall if available. Enter settings you can verify, including any explicitly allowed IPv6 ingress. UniFi Site Manager remote access is different from an Internet-facing local router admin page.'],
  ],
  health: [
    ['Read negotiated uplink and client signal', 'In UniFi Devices, select a gateway, switch, or AP and look at the actual uplink or port link speed and peer. In Client Devices, record signal on affected clients if displayed.'],
    ['Check DNS and gateway role', 'Settings, then Networks or Internet, may expose DHCP DNS or gateway DNS. If your console manages APs only, use the upstream router for routing, firewall, and DNS checks.'],
  ],
  sources: [
    ['UniFi Network and client isolation', 'https://help.ui.com/hc/en-us/articles/18965560820247-Implementing-Network-and-Client-Isolation-in-UniFi'],
    ['UniFi port forwarding', 'https://help.ui.com/hc/en-us/articles/235723207-UniFi-Gateway-Port-Forwarding'],
    ['UniFi Wi-Fi settings', 'https://help.ui.com/hc/en-us/articles/32065480092951-UniFi-WiFi-SSID-and-AP-Settings-Overview'],
    ['UniFi official APIs', 'https://help.ui.com/hc/en-us/articles/30076656117655-Getting-Started-with-the-Official-UniFi-API'],
  ],
};
