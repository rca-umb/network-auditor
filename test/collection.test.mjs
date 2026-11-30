import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { collectionProfiles } from '../public/collection/profiles.mjs';
import { importFields, mergeImportedDevices, parseRouterLayouts, parseRouterScreen } from '../public/collection/parse.mjs';
import { isRouterShareSurface } from '../public/collection/image.mjs';
import { createUniFiReader, summarizeUniFi } from '../public/collection/unifi-api.mjs';
import { guides } from '../public/guides/index.mjs';
import { portalAccess } from '../public/guides/portal.mjs';
import { evaluate } from '../public/audit.mjs';

const examples = [
  ['other', 'wireless', 'Security Mode: WPA2-Personal', { wifi: 'wpa2Unspecified' }],
  ['archer', 'wireless', 'Primary Wi-Fi Security: WPA2-PSK (AES)\nAllow guests to access your local network: Disabled', { wifi: 'wpa2', guestAccess: 'isolated' }],
  ['asus', 'exposure', 'Enable Web Access from WAN: No\nEnable UPnP: Yes', { remoteAdmin: 'off', upnp: 'on' }],
  ['arris', 'setup', 'Gateway Model: G36\nSoftware Version: 1.2.3', { model: 'G36', firmware: '1.2.3' }],
  ['deco', 'wireless', 'Guest Network\nOn\nIsolated From Main Network\tYes', { guest: 'on', guestAccess: 'isolated' }],
  ['eero', 'setup', 'eeroOS Version: v7.2.2-16\nDHCP & NAT: Bridge', { firmware: 'v7.2.2-16', role: 'bridge' }],
  ['fritz', 'health', 'DNS over TLS (DoT): Enabled', { dns: 'encrypted' }],
  ['genie', 'setup', 'Firmware Version\nV1.03.13', { firmware: 'V1.03.13' }],
  ['nest', 'health', 'Mesh Connection Quality: Good\nDNS Setting: Automatic', { mesh: 'good', dns: 'provider' }],
  ['linksys', 'wireless', 'Main Network\nSecurity Mode: WPA2/WPA3 Personal\nGuest Access: Off', { wifi: 'transition', guest: 'off' }],
  ['nighthawk', 'exposure', 'Default DMZ Server: Disabled\nActive Portmap Entries: 4', { dmz: 'off', upnpMappings: '4' }],
  ['orbi', 'health', 'Backhaul Status: Poor\nEthernet Link Speed: 1 Gbps', { mesh: 'weak', uplink: '1000' }],
  ['unifi', 'wireless', 'Security Protocol: WPA3 Personal', { wifi: 'wpa3' }],
  ['att', 'exposure', 'Hosted Applications Count: 2', { forwards: '2' }],
  ['centurylink', 'wireless', 'Security Type: WPA2-Personal\nGuest Wireless: Disabled', { wifi: 'wpa2Unspecified', guest: 'off' }],
  ['cox', 'health', 'Extender Connection Quality: Weak', { mesh: 'weak' }],
  ['spectrum', 'devices', 'Connected Devices Online: 8', { clientCount: '8' }],
  ['starlink', 'setup', 'Router Software Version: 2025.1.2\nRouter Mode: Bypass Mode', { firmware: '2025.1.2', role: 'bridge' }],
  ['tmobile', 'wireless', 'WPA Mode: WPA2 / WPA3', { wifi: 'transition' }],
  ['verizon', 'setup', 'Firmware Release: 3.3.0.11\nModel: CR1000A', { firmware: '3.3.0.11', model: 'CR1000A' }],
  ['verizon5g', 'health', 'Extender Status: Good\nEthernet Link Speed: 100 Mbps', { mesh: 'good', uplink: '100' }],
  ['xfinity', 'devices', 'Connected to your WiFi: 6 devices', { clientCount: '6' }],
];

test('every router guide has an import profile and a matching example', () => {
  assert.deepEqual(Object.keys(collectionProfiles).sort(), guides.map(guide => guide.id).sort());
  assert.deepEqual(examples.map(([id]) => id).sort(), Object.keys(collectionProfiles).sort());
  assert.deepEqual(parseRouterScreen('other', 'wireless', 'Security Mode: Open').suggestions, { wifi: 'open' });
});

test('the optional access step has sign-in instructions for every guide', () => {
  assert.deepEqual(Object.keys(portalAccess).sort(), guides.map(guide => guide.id).sort());
  for (const guide of guides) {
    const portal = portalAccess[guide.id];
    assert.ok(portal.open && portal.signIn);
    if (guide.id !== 'other') assert.equal(new URL(portal.source).protocol, 'https:');
  }
  assert.match(portalAccess.nighthawk.open, /routerlogin\.net/);
  assert.match(portalAccess.orbi.open, /orbilogin\.com/);
});

test('tab and window sharing are allowed while whole-screen and unknown surfaces are rejected', () => {
  assert.equal(isRouterShareSurface('browser'), true);
  assert.equal(isRouterShareSurface('window'), true);
  assert.equal(isRouterShareSurface('monitor'), false);
  assert.equal(isRouterShareSurface(undefined), false);
});

test('eero encryption summaries require selected modes and keep differences between bands visible', () => {
  const read = input => parseRouterScreen('eero', 'wireless', input);
  assert.deepEqual(read('Encryption: Standard (WPA2)').suggestions, { wifi: 'wpa2Unspecified' });
  assert.deepEqual(read('Encryption: Hybrid (WPA2 + WPA3)').suggestions, { wifi: 'transition' });
  assert.deepEqual(read('Encryption: Enhanced (WPA3)').suggestions, { wifi: 'wpa3' });
  assert.deepEqual(read('Encryption\n2.4 GHz\tHybrid\n5 GHz\nHybrid').suggestions, { wifi: 'transition' });
  const mixed = read('Encryption\n2.4 GHz: Standard (WPA2)\n5 GHz: Hybrid\n6 GHz: Enhanced (WPA3)');
  assert.deepEqual(mixed.suggestions, {});
  assert.deepEqual(mixed.ambiguous, ['wifi']);
  assert.deepEqual(read('Encryption\n6 GHz: Enhanced (WPA3)').suggestions, {});
  assert.deepEqual(read('Guest Network\nEncryption\n2.4 GHz: Enhanced\n5 GHz: Enhanced').suggestions, {});
  assert.deepEqual(read('Encryption\nStandard (WPA2)\nHybrid (WPA2 + WPA3)\nEnhanced (WPA3)').suggestions, {});
  assert.deepEqual(read('Encryption\n2.4 GHz: Standard\n5 GHz\nEnhanced\nHybrid\nStandard').suggestions, {});
  assert.deepEqual(parseRouterScreen('other', 'wireless', 'Security Mode: Enhanced').suggestions, {});
});

test('device sharing permissions and WAN addressing do not become router-wide conclusions', () => {
  assert.deepEqual(parseRouterScreen('fritz', 'exposure', 'Permit independent port sharing for this device: Disabled').suggestions, {});
  assert.deepEqual(parseRouterScreen('fritz', 'exposure', 'UPnP: Enabled').suggestions, { upnp: 'on' });
  assert.deepEqual(parseRouterScreen('linksys', 'setup', 'Internet Connection Type: Automatic').suggestions, {});
  assert.deepEqual(parseRouterScreen('linksys', 'setup', 'Operating Mode: Bridge').suggestions, { role: 'bridge' });
});

for (const [id, stage, input, expected] of examples) {
  test(id + ' recognizes its screen labels', () => {
    assert.deepEqual(parseRouterScreen(id, stage, input).suggestions, expected);
    for (const [key, value] of Object.entries(expected)) {
      assert.ok(!importFields[key].options || importFields[key].options.some(([option]) => option === value));
    }
  });
}

test('missing, conflicting, unrelated and selectable labels never get treated as confirmed values', () => {
  assert.deepEqual(parseRouterScreen('archer', 'exposure', 'Port Forwarding\nNo items\nFirewall Enabled').suggestions, {});
  assert.deepEqual(parseRouterScreen('archer', 'wireless', 'Security Mode\nOpen\nWPA2 AES\nWPA3').suggestions, {});
  assert.deepEqual(parseRouterScreen('archer', 'wireless', 'Guest Network\nSecurity Mode: Open\nPassword: do-not-read').suggestions, {});
  assert.deepEqual(parseRouterScreen('archer', 'wireless', 'Main Wi-Fi Security: Open\nMain Wi-Fi Security: WPA3'), { suggestions: {}, ambiguous: ['wifi'], devices: [] });
  assert.deepEqual(parseRouterScreen('nighthawk', 'setup', 'Password: qwerty123\nFirmware Version:\nSerial Number: skip\nModel: RAX50').suggestions, { model: 'RAX50' });
  assert.deepEqual(parseRouterScreen('nighthawk', 'exposure', 'Enabled Port Forwards: 0').suggestions, { forwards: '0' });
  assert.deepEqual(parseRouterScreen('asus', 'wireless', 'Authentication Method: WPA2-Personal\nWPA Encryption: AES').suggestions, { wifi: 'wpa2' });
  assert.deepEqual(parseRouterScreen('asus', 'wireless', 'Authentication Method: WPA2-Personal\nWPA Encryption: AES\nWPA Encryption: TKIP').suggestions, { wifi: 'wpa2Unspecified' });
});

test('only recognizable device rows are imported and hardware addresses stay out of the result', () => {
  const data = [
    'Online Clients: 2',
    'Device Name\tIP Address\tMAC Address\tStatus\tBand\tLinked Deco\tRSSI',
    'Kitchen Tablet\t192.168.1.3\t11:22:33:44:55:66\tOnline\t5 GHz\tHallway\t-67',
    'Offline Speaker\t192.168.1.4\t11:22:33:44:55:67\tOffline\t2.4 GHz\tHallway\t-90',
  ].join('\n');
  const result = parseRouterScreen('deco', 'devices', data);
  assert.deepEqual(result.devices, [{ name: 'Kitchen Tablet', review: '', connection: '5', node: 'Hallway', network: '', signal: '-67' }]);
  assert.deepEqual(result.suggestions, { clientCount: '2' });
  assert.doesNotMatch(JSON.stringify(result), /192\.168|11:22/);
});

test('device detail cards need visible online or connection evidence', () => {
  const data = 'Online Devices\nKitchen Tablet\n5 GHz\nNo idea\nOffline Devices\nOffice Tablet\n5 GHz';
  const result = parseRouterScreen('eero', 'devices', data);
  assert.deepEqual(result.devices.map(({ name, connection }) => [name, connection]), [['Kitchen Tablet', '5']]);
  assert.deepEqual(result.suggestions, {});
});

test('NETGEAR imports recognize bracketed security, sidebar-aligned settings and flattened device tables', () => {
  assert.deepEqual(parseRouterScreen('nighthawk', 'wireless', 'Wireless\tSecurity Options\tWPA2-PSK [AES]').suggestions, { wifi: 'wpa2' });
  assert.deepEqual(parseRouterScreen('orbi', 'wireless', 'Security Options\tNone\tWPA2-PSK [AES]\tWPA3-Personal').suggestions, {});
  assert.deepEqual(parseRouterScreen('nighthawk', 'exposure', 'Advanced Setup\tTurn UPnP On\tEnabled\nNo port forwarding rules configured').suggestions, { upnp: 'on', forwards: '0' });
  const deviceText = 'Attached Devices (3)\nWired Devices\nIP Address Device Name MAC Address\n1 192.168.1.2 Family TV 02:00:00:00:00:02\nWireless Devices\n2 192.168.1.3 Kitchen Tablet 02:00:00:00:00:03 5GHz';
  const result = parseRouterScreen('nighthawk', 'devices', deviceText);
  assert.deepEqual(result.suggestions, { clientCount: '3' });
  assert.deepEqual(result.devices.map(({ name, connection }) => [name, connection]), [['Family TV', 'ethernet'], ['Kitchen Tablet', '5']]);
  assert.doesNotMatch(JSON.stringify(result), /192\.168|02:00/);
});

test('NETGEAR recognizes the security subsection for the active mode without choosing a radio option', () => {
  const menu = 'Security Options\nNone\nWPA2-PSK [AES]\nWPA3-Personal';
  assert.deepEqual(parseRouterScreen('nighthawk', 'wireless', menu + '\nSecurity Options (WPA3-Personal)').suggestions, { wifi: 'wpa3' });
  assert.deepEqual(parseRouterScreen('nighthawk', 'wireless', menu + '\nGuest Network\nSecurity Options (WPA3-Personal)').suggestions, {});
  assert.deepEqual(parseRouterScreen('nighthawk', 'wireless', menu + '\nSecurity Options (WPA3-Personal)\nSecurity Options (WPA2-PSK [AES])').ambiguous, ['wifi']);
  assert.deepEqual(parseRouterScreen('orbi', 'wireless', 'Security Options\nNone\nO WPA2-PSK [AES]\nWPA-PSK [TKIP] + WPA2-PSK [AES]\nWPA3-Personal').suggestions, {});
  assert.deepEqual(parseRouterScreen('orbi', 'wireless', 'Security Options\tNone\nO WPA2-PSK [AES]\nWPA3-Personal').suggestions, {});
});

test('guest and IoT headings still apply after several lines of controls', () => {
  const guest = 'Guest Network Settings\nEnable Guest Network\nEnable SSID Broadcast\nAllow guests to see each other and access my local network\nGuest Wireless Network Name (SSID)\nQA_GUEST\nSecurity Options: WPA3-Personal';
  assert.deepEqual(parseRouterScreen('nighthawk', 'wireless', guest).suggestions, {});
  assert.deepEqual(parseRouterScreen('nighthawk', 'wireless', guest.replace('Guest Network Settings', 'IoT Network Settings')).suggestions, {});
  assert.deepEqual(parseRouterScreen('nighthawk', 'wireless', guest + '\nMain Wi-Fi Settings\nSecurity Options: WPA2-PSK [AES]').suggestions, { wifi: 'wpa2' });
});

test('Orbi firmware update tables use the router row and ignore satellite versions', () => {
  const htmlTableText = 'Model Name\tDevice Name\tCurrent Firmware Version\tStatus\nRouter\tRBR750\tRBR750\tV3.2.18.1\tNo New Firmware Available\nSatellite\tRBS750\tOffice\tV3.2.16.22\tNo New Firmware Available';
  const expected = { model: 'RBR750', firmware: 'V3.2.18.1', updates: 'current' };
  assert.deepEqual(parseRouterScreen('orbi', 'setup', htmlTableText).suggestions, expected);
  assert.deepEqual(parseRouterScreen('orbi', 'setup', htmlTableText.replaceAll('\t', ' ')).suggestions, expected);
  const withoutRouter = htmlTableText.split('\n').filter(line => !line.startsWith('Router\t')).join('\n');
  assert.deepEqual(parseRouterScreen('orbi', 'setup', withoutRouter).suggestions, {});
});

test('NETGEAR device tables stay aligned when OCR includes sidebar text or partial addresses', () => {
  const table = [
    'Attached Devices (2)', 'Attached Devices',
    '#\tIP Address\tDevice Name\tMAC Address\tConnection Type\tConnected Orbi',
    'Guest Network',
    '1\t192.0.2.10\tLiving Room TV\t02:00:00:00:00:01\tWired\tRouter',
    'Advanced\t2\t192.0.2.11\tOffice Tablet\t0:02\t5 GHz\tOffice Satellite',
    'Setup',
  ].join('\n');
  const flattened = 'Attached Devices\nOffice Tablet\n02:00:00\n0:02\n5 GHz';
  const withoutIp = table.replace('\t2\t192.0.2.11', '').replace('0:02\t5 GHz', '02:00:00:00:00:02\t5 GHz');
  for (const aligned of [table, table.replace('\t2\t192.0.2.11', '\t2 192.0.2.11'), withoutIp]) {
    const result = parseRouterLayouts('orbi', 'devices', [aligned, flattened]);
    assert.deepEqual(result.suggestions, { clientCount: '2' });
    assert.deepEqual(result.devices.map(({ name, connection }) => [name, connection]), [['Living Room TV', 'ethernet'], ['Office Tablet', '5']]);
    assert.doesNotMatch(JSON.stringify(result), /192\.0\.2|0:02/);
  }
});

test('alternate screenshot layouts retain matches and discard conflicting values', () => {
  const result = parseRouterLayouts('nighthawk', 'wireless', [
    'Security Options: WPA2-PSK [AES]\nGuest Network: Off',
    'Security Options: WPA3-Personal\nGuest Network: Off',
  ]);
  assert.deepEqual(result.suggestions, { guest: 'off' });
  assert.deepEqual(result.ambiguous, ['wifi']);
  assert.equal(result.readableLines, 2);
  assert.equal(parseRouterLayouts('nighthawk', 'wireless', ['\n ']).readableLines, 0);
});

test('importing clients keeps existing review and connection decisions', () => {
  const current = [{ name: 'Tablet', review: 'known', signal: '', connection: '5', node: '', network: '' }];
  mergeImportedDevices(current, [{ name: 'tablet', review: '', connection: 'wifi', signal: '-80', network: 'guest', node: 'Hall' }]);
  assert.deepEqual(current, [{ name: 'Tablet', review: 'known', connection: '5', signal: '-80', network: 'guest', node: 'Hall' }]);
});

const page = (...rows) => ({ rows, complete: true });

test('UniFi import uses only recognized settings and excludes VPN sessions and addresses', () => {
  const data = {
    clients: page({ type: 'WIRELESS', name: 'Tablet', access: { type: 'DEFAULT' }, uplinkDeviceId: 'ap', ipAddress: '192.168.4.2' },
      { type: 'WIRED', name: '192.168.4.10', access: { type: 'GUEST' } }, { type: 'VPN', name: 'remote' }),
    adopted: page({ id: 'gateway', state: 'ONLINE', name: 'Gateway', model: 'UDM', firmwareVersion: '4.2.12', firmwareUpdatable: true, features: ['gateway'] }, { id: 'ap', name: 'Hall AP' }),
    networks: page({ id: 'lan', default: true, enabled: true }, { id: 'other', enabled: true, default: false }),
    broadcasts: page({ enabled: true, network: { type: 'SPECIFIC', networkId: 'lan' }, securityConfiguration: { type: 'WPA2_WPA3_PERSONAL' } },
      { enabled: true, network: { type: 'SPECIFIC', networkId: 'other' }, securityConfiguration: { type: 'OPEN' } }),
    policies: page({ enabled: true, name: 'PRIVATE-FIREWALL-RULE' }, { enabled: false }),
    gatewayDetails: { interfaces: { ports: [{ state: 'UP', maxSpeedMbps: 1000, speedMbps: 100 }] } },
  };
  const result = summarizeUniFi(data);
  assert.deepEqual(result.suggestions, { role: 'gateway', model: 'UDM', firmware: '4.2.12', updates: 'available', clientCount: '2', wifi: 'transition' });
  assert.deepEqual(result.devices, [{ name: 'Tablet', review: '', connection: 'wifi', network: '', node: 'Hall AP', signal: '' }]);
  assert.equal(result.observations.policies.count, 1);
  assert.equal(result.observations.ports.count, 1);
  assert.doesNotMatch(JSON.stringify(result), /192\.168|PRIVATE|remote/);
  const report = evaluate({ answers: result.suggestions, devices: result.devices, collection: result.observations });
  assert.ok(report.checks.some(check => check.id === 'collected-policies' && check.level === 'info'));
  assert.ok(!Object.hasOwn(summarizeUniFi({ clients: { rows: [], complete: false } }).suggestions, 'clientCount'));
});

test('UniFi reader uses only GET on the documented origin and selected site, including partial responses', async () => {
  const calls = [];
  const clientPage = { data: [{ name: 'Tablet', type: 'WIRELESS' }], totalCount: 1 };
  const routes = new Map([
    ['/v1/hosts', { data: [{ id: 'verified-host', reportedState: { hostname: 'Home Console' } }] }],
    ['/v1/connector/consoles/verified-host/proxy/network/integration/v1/sites', { data: [{ id: 'verified-site', name: 'Home' }], totalCount: 1 }],
    ['/v1/connector/consoles/verified-host/proxy/network/integration/v1/sites/verified-site/clients', clientPage],
  ]);
  const reader = createUniFiReader(async (url, options) => {
    calls.push({ url, options });
    const route = routes.get(new URL(url).pathname);
    return { status: route ? 200 : 404, ok: Boolean(route), json: async () => route };
  });
  assert.deepEqual(await reader.listHosts('fixture-key'), [{ id: 'verified-host', label: 'Home Console' }]);
  await assert.rejects(reader.listSites('other-host'), /Choose a console/);
  assert.deepEqual(await reader.listSites('verified-host'), [{ id: 'verified-site', label: 'Home' }]);
  await assert.rejects(reader.readSite('verified-host', 'other-site'), /Choose a site/);
  const result = await reader.readSite('verified-host', 'verified-site');
  assert.equal(result.suggestions.clientCount, '1');
  assert.ok(result.unavailable.includes('policies'));
  for (const { url, options } of calls) {
    assert.equal(new URL(url).origin, 'https://api.ui.com');
    assert.equal(options.method, 'GET');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers['X-API-Key'], 'fixture-key');
  }
});

test('collection workers have separate scopes and the page keeps outbound connections disabled', async () => {
  const headers = await readFile(new URL('../public/_headers', import.meta.url), 'utf8');
  assert.match(headers, /^\/\n.*worker-src 'self'; connect-src 'none'/m);
  assert.match(headers, /^\/ocr\/worker\.min\.js\n.*connect-src 'self'$/m);
  assert.match(headers, /^\/collection\/unifi-worker\.mjs\n.*connect-src https:\/\/api\.ui\.com$/m);
  assert.match(headers, /display-capture=\(self\)/);
});

test('genie attaches devices to the reported band and keeps access control separate from Wi-Fi security', () => {
  const prefix = 'Attached Devices\nAccess Control: Turned Off\tRefresh\n';
  const sections = 'Wired Devices\n#\tIP Address\tMAC Address\tDevice Name\n2.4G Wireless Devices (Wireless intruders also show up here)\nSSID\tIP Address\tMAC Address\tDevice Name\n';
  const result = parseRouterScreen('genie', 'devices', prefix + sections + 'Example\t192.0.2.2\t02:00:00:00:00:02\tKitchen plug\n5G Wireless Devices (Wireless intruders also show up here)\nSSID\tIP Address\tMAC Address\tDevice Name\nExample\t192.0.2.3\t02:00:00:00:00:03\tWork tablet');
  assert.deepEqual(result.suggestions, { accessControl: 'off' });
  assert.deepEqual(result.devices.map(({ name, connection }) => [name, connection]), [['Kitchen plug', '2.4'], ['Work tablet', '5']]);
  assert.doesNotMatch(JSON.stringify(result), /192\.0\.2|02:00|Example/);
  assert.deepEqual(parseRouterScreen('genie', 'devices', prefix + sections).devices, []);
});

test('copied portmap rows need positive evidence before counting entries', () => {
  const mappings = 'UPnP Portmap Table\nActive\tProtocol\tInt. Port\tExt. Port\tIP Address\n';
  assert.deepEqual(parseRouterScreen('genie', 'exposure', mappings + 'YES TCP 123 123 192.0.2.1\nNO UDP 100 102 192.0.2.3\nRefresh').suggestions, { upnpMappings: '1' });
  assert.deepEqual(parseRouterScreen('genie', 'exposure', mappings + 'Refresh').suggestions, {});
  assert.deepEqual(parseRouterScreen('genie', 'exposure', mappings + 'UNKNOWN TCP 123 123 192.0.2.1\nRefresh').suggestions, {});
  const forwards = 'Port Forwarding Portmap Table\n#\tService Name\tExternal Port\tExternal IP Address\tInternal Port\tInternal IP Address\n';
  const rule = '1 Example 8080 Any 8080 192.0.2.1\nEdit Service Delete Service Add Custom Service';
  assert.deepEqual(parseRouterScreen('genie', 'exposure', forwards + 'Edit Service Delete Service Add Custom Service').suggestions, {});
  assert.deepEqual(parseRouterScreen('genie', 'exposure', forwards + rule).suggestions, { forwards: '1' });
  assert.deepEqual(parseRouterScreen('genie', 'exposure', 'Port Triggering\nPort Forwarding\n' + forwards + rule).suggestions, {});
  assert.deepEqual(parseRouterLayouts('genie', 'exposure', [forwards + rule, 'Port Triggering selected']).suggestions, {});
});

test('Genie cable status reads the modem connectivity row inside its startup table', async () => {
  const { detectNetgearStage } = await import('../public/collection/netgear.mjs');
  const heading = 'Basic\tCable Connection\nStartup Procedure\nProcedure\tStatus\tComment\n';
  const boot = '\nBoot State\tOK\tOperational\nDownstream Bonded Channels\n1 Locked QAM256';
  const state = text => parseRouterScreen('genie', 'health', text);
  const connected = heading + 'Wireless\tConnectivity State\tOK\tOperational' + boot;
  assert.equal(detectNetgearStage(connected, 'devices'), 'health');
  assert.deepEqual(state(connected).suggestions, { cableConnection: 'operational' });
  assert.deepEqual(state(heading + 'Connectivity State\nOK\nOperational').suggestions, { cableConnection: 'operational' });
  assert.deepEqual(state(heading + 'Connectivity State | In Progress | Not Synchronized' + boot).suggestions, { cableConnection: 'other' });
  assert.deepEqual(state(heading + 'Connectivity State\tOK' + boot).suggestions, {});
  assert.deepEqual(state(heading + boot + '\nConnectivity State OK Operational').suggestions, {});
  assert.deepEqual(state('Cable Connection\nConnectivity State OK Operational').suggestions, {});
  assert.deepEqual(state(heading + 'Connectivity State OK Operational\nConnectivity State In Progress Other').ambiguous, ['cableConnection']);
  for (const guideId of ['other', 'asus', 'nighthawk', 'orbi']) {
    assert.deepEqual(parseRouterScreen(guideId, 'health', connected).suggestions, {});
  }
  assert.equal(detectNetgearStage('Cable Connection\nHome\nWireless', 'devices'), 'devices');
});

test('a genie empty portmap count requires the complete on-screen grid and its closing divider', async () => {
  const { genieTableLayout } = await import('../public/collection/genie-tables.mjs');
  const width = 420, height = 145;
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
  const paint = (left, top, right, bottom, rgb) => {
    for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) pixels.set(rgb, (y * width + x) * 4);
  };
  const canvas = {
    width, height,
    getContext: () => ({ getImageData(x, y, w, h) {
      const data = new Uint8ClampedArray(w * h * 4);
      for (let row = 0; row < h; row++) {
        const i = ((row + y) * width + x) * 4;
        data.set(pixels.subarray(i, i + w * 4), row * w * 4);
      }
      return { data };
    } }),
  };
  const words = ['UPnP', 'Portmap', 'Table'].map((text, i) => ({ text, confidence: 95, bbox: { x0: 20 + 55 * i, y0: 20, x1: 67 + 55 * i, y1: 32 } }));
  const blocks = [{ paragraphs: [{ lines: [{ words }] }] }];
  const border = [115, 115, 115];
  for (const y of [37, 58]) paint(20, y, 400, y + 1, border);
  for (const x of [20, 85, 160, 250, 320, 400]) paint(x, 37, x + 1, 59, border);
  assert.equal(await genieTableLayout(canvas, blocks, 'exposure'), '');
  paint(20, 68, 400, 69, [0, 168, 205]);
  assert.equal(await genieTableLayout(canvas, blocks, 'exposure'), 'Active UPnP Mappings: 0');
  assert.equal(await genieTableLayout(canvas, blocks, 'wireless'), '');
  paint(20, 68, 400, 69, [255, 255, 255]);
  paint(20, 82, 400, 83, border);
  paint(20, 92, 400, 93, [0, 168, 205]);
  assert.equal(await genieTableLayout(canvas, blocks, 'exposure'), '');
});
