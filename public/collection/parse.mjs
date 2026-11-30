import { fields } from '../audit.mjs';
import { collectionProfiles } from './profiles.mjs';
import { netgearTableValues } from './netgear.mjs';

export const importFields = Object.fromEntries(
  Object.values(fields).flat().map(field => [field.id, field]),
);

const shared = {
  model: ['Router Model', 'Device Model', 'Model'],
  revision: ['Hardware Revision', 'Hardware Version'],
  firmware: ['Installed Firmware Version', 'Firmware Version', 'Current Firmware Version', 'Software Version'],
  updates: ['Firmware Update Status', 'Software Update Status', 'Update Status'],
  role: ['Operating Mode', 'Operation Mode', 'Router Mode'],
  clientCount: ['Online Devices', 'Devices Online', 'Online Device Count', 'Online Clients', 'Connected Clients'],
  wifi: ['Main Wi-Fi Security', 'Primary Wi-Fi Security', 'Wi-Fi Security Mode', 'Security Mode', 'Authentication Method', 'Security Protocol'],
  guest: ['Guest Network Enabled', 'Guest Network', 'Guest Wi-Fi'],
  guestLocal: ['Guest Access to Local Network', 'Allow Guests to Access Local Network'],
  guestIsolated: ['Guest Network Isolation', 'Isolate Guests from Main Network'],
  iotIsolated: ['IoT Network Isolation', 'Smart Home Network Isolation'],
  wps: ['WPS Status', 'WPS Mode', 'WPS'],
  remoteAdmin: ['Internet-facing Administration', 'Remote Management from WAN', 'Web Access from WAN', 'Remote Administration'],
  dmz: ['DMZ Enabled', 'DMZ Host Enabled', 'DMZ'],
  forwards: ['Enabled Port Forwards', 'Active Port Forwards', 'Port Forwards Enabled', 'Enabled Manual Port Forwards'],
  upnp: ['UPnP Status', 'UPnP Enabled', 'UPnP', 'Automatic Port Mapping'],
  upnpMappings: ['Active UPnP Mappings', 'Active Automatic Port Mappings'],
  ipv6: ['IPv6 Internet Status', 'WAN IPv6 Status', 'IPv6 Internet Connection'],
  ipv6Inbound: ['Default IPv6 Inbound Policy', 'IPv6 Inbound Default', 'Unsolicited Inbound IPv6 Traffic'],
  ipv6Openings: ['Enabled IPv6 Inbound Exceptions', 'Active IPv6 Port Openings'],
  dns: ['Router DNS Mode', 'DNS Mode', 'DNS Configuration Mode'],
  dnsEncrypted: ['DNS over HTTPS', 'DNS over TLS', 'Encrypted DNS'],
  mesh: ['Backhaul Status', 'Backhaul Connection', 'Mesh Link Quality'],
  uplink: ['Negotiated Ethernet Link Speed', 'Ethernet Uplink Rate', 'Ethernet Link Speed', 'Ethernet Port Speed'],
  uplinkExpected: ['Both Ports Support Gigabit'],
};

const keyedStage = Object.fromEntries(
  Object.entries(fields).flatMap(([stage, entries]) => entries.map(({ id }) => [id, stage])),
);
Object.assign(keyedStage, { guestLocal: 'wireless', guestIsolated: 'wireless', iotIsolated: 'wireless', dnsEncrypted: 'health' });

const riskyContent = /\b(?:password|passphrase|pre.shared key|api key|access token|serial number|secret|recovery code)\b/i;
const address = /(?:\b(?:\d{1,3}\.){3}\d{1,3}\b|(?:[a-f\d]{2}[:-]){5}[a-f\d]{2}|(?:[\da-f]+:){2,}[\da-f:]+|::[\da-f]+|@)/i;
const orbiFirmwareHeading = /^model\s+name\s+device\s+name\s+current\s+firmware\s+version\s+status$/i;

function normalize(value) {
  return value.trim().replace(/\s+/g, ' ').replace(/[’‘]/g, "'").replace(/[‐‑‒–—]/g, '-').toLowerCase();
}

function simpleSetting(value) {
  if (/^(?:on|yes|enabled|active|connected)$/i.test(value)) return 'on';
  if (/^(?:off|no|disabled|inactive|disconnected)$/i.test(value)) return 'off';
  return '';
}

export function wifiSecurity(value) {
  if (typeof value !== 'string') return '';
  const name = normalize(value.replaceAll('[', ' (').replaceAll(']', ')')).replaceAll('_', ' ');
  if (!/^[a-z0-9 /_()+-]{1,65}$/i.test(name)) return '';
  if (/^(?:open(?: network)?|none|no security|unsecured)$/.test(name)) return 'open';
  if (/\b(?:wep|tkip|wpa(?:1)?)(?:\b|_)/.test(name)) return 'legacy';
  if (/\bwpa2\b/.test(name) && /\bwpa3\b/.test(name)) return 'transition';
  if (/^wpa3(?:[- ](?:only|personal|sae|enterprise))?$/.test(name)) return 'wpa3';
  if (/^wpa2(?:[- /()]+(?:personal|psk|aes|ccmp|enterprise))*[)]?$/.test(name)) {
    return /\b(?:aes|ccmp)\b/.test(name) ? 'wpa2' : 'wpa2Unspecified';
  }
  return '';
}

function rate(value) {
  const match = value.match(/^(\d+(?:\.\d+)?)\s*(mbps|gbps|m\b|g\b)(?:\s*[/ -]\s*(?:full(?: duplex)?|half(?: duplex)?))?$/i);
  if (!match) return '';
  const mbps = Number(match[1]) * (match[2][0].toLowerCase() === 'g' ? 1000 : 1);
  return Number.isInteger(mbps) && mbps > 0 && mbps <= 1000000 ? String(mbps) : '';
}

function eeroEncryption(value) {
  if (/^standard(?:\s*\(wpa2\))?$/i.test(value)) return 'wpa2Unspecified';
  if (/^hybrid(?:\s*\(wpa2\s*[+/]\s*wpa3\))?$/i.test(value)) return 'transition';
  if (/^enhanced(?:\s*\(wpa3\))?$/i.test(value)) return 'wpa3';
  return '';
}

function parseValue(id, input, profile) {
  const value = normalize(input);
  const setting = simpleSetting(value);
  if (!value || riskyContent.test(value)) return '';
  if (['guest', 'remoteAdmin', 'dmz', 'upnp', 'ipv6'].includes(id)) return setting;
  if (['clientCount', 'forwards', 'upnpMappings', 'ipv6Openings'].includes(id)) {
    const count = value.match(/^(\d{1,5})(?: (?:devices|clients|rules|entries|mappings|online|active))?$/) ?? value.match(/^\((\d{1,5})\)$/);
    return count && Number(count[1]) <= 10000 ? String(Number(count[1])) : '';
  }
  if (id === 'model') return /^[\w!+ .()/\\-]{2,60}$/.test(input) && !address.test(input) ? input : '';
  if (id === 'revision') return /^[\w. -]{1,20}$/.test(input) ? input : '';
  if (id === 'firmware') {
    // Match versions, never an entire line of unrelated device identifiers.
    return /^(?:v(?:er(?:sion)?[. ]*)?)?\d+(?:[._-][a-z0-9]+)+(?:\s+(?:build|rel\.?)\s*[.0-9a-z]+)*$/i.test(value) ? input : '';
  }
  if (id === 'updates') {
    if (/^(?:new )?(?:firmware |software )?(?:update )?available$/.test(value)) return 'available';
    if (/^(?:up[ -]to[ -]date|latest version(?: installed)?|no updates?(?: available| offered)?)$/.test(value)) return 'current';
    if (/^(?:provider[ -]managed|managed by (?:the )?(?:isp|provider))$/.test(value)) return 'managed';
  }
  if (id === 'role') {
    if (/^(?:router(?: mode)?|wireless router(?: mode)?|gateway(?: mode)?|automatic)$/.test(value)) return 'gateway';
    if (/^(?:bridge(?: mode)?|bridged|(?:wireless )?access point(?: \(ap\))?(?: mode)?|ap mode|bypass mode)$/.test(value)) return 'bridge';
  }
  if (id === 'wifi') return (profile === collectionProfiles.eero && eeroEncryption(value)) || wifiSecurity(value);
  if (id === 'guestLocal' && setting) return setting === 'on' ? 'all' : 'isolated';
  if (id === 'guestIsolated' && setting === 'on') return 'isolated';
  if (id === 'guestIsolated' && setting === 'off') return 'all';
  if (id === 'iotIsolated' && setting === 'on') return 'isolated';
  if (id === 'wps') {
    if (/^(?:push[ -]button only|pbc only)$/.test(value)) return 'button';
    if (/^(?:pin (?:allowed|enabled)|pin)$/.test(value)) return 'pin';
    return setting;
  }
  if (id === 'ipv6Inbound') {
    if (/^(?:block|deny|drop)(?:ed|ped)?(?: by default)?$/.test(value)) return 'block';
    if (/^(?:allow|accept)(?:ed)?(?: by default)?$/.test(value)) return 'allow';
  }
  if (id === 'dnsEncrypted' && (setting === 'on' || /^(?:dns over (?:tls|https)|dot|doh)$/.test(value))) return 'encrypted';
  if (id === 'dns') {
    if (/^(?:automatic|default|provider|isp dns)$/.test(value)) return 'provider';
    if (/^(?:manual|custom|static)$/.test(value)) return 'custom';
    if (/^(?:unencrypted|plain dns|standard dns)$/.test(value)) return 'plain';
    if (/^(?:encrypted|dns over (?:tls|https)|dot|doh)$/.test(value)) return 'encrypted';
  }
  if (id === 'mesh') {
    if (/^(?:ethernet|wired)(?: backhaul| connection)?$/.test(value)) return 'wired';
    if (/^(?:good|excellent|strong)$/.test(value)) return 'good';
    if (/^(?:weak|poor|bad)$/.test(value)) return 'weak';
    if (/^(?:wireless|wi-?fi)(?: backhaul| connection)?$/.test(value)) return 'wireless';
  }
  if (id === 'uplink') return rate(value);
  if (id === 'uplinkExpected') return setting === 'on' ? 'yes' : setting === 'off' ? 'no' : '';
  return '';
}

const resultKey = id => ({
  guestLocal: 'guestAccess', guestIsolated: 'guestAccess', iotIsolated: 'iotBoundary', dnsEncrypted: 'dns',
})[id] || id;

function labelPattern(label) {
  const parts = label.trim().split(/\s+/).map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp('^' + parts.join('\\s+') + '(?=\\s|:|\\(|$)\\s*:?\\s*', 'i');
}

function collectCandidates(lines, profile, stage) {
  const values = new Map();
  const add = (id, parsed) => {
    const key = resultKey(id);
    if (!values.has(key)) values.set(key, new Set());
    values.get(key).add(parsed);
  };
  const wirelessScopes = [];
  if (stage === 'wireless') {
    let scope;
    for (const line of lines) {
      const pane = normalize(line).match(/^(main|primary|guest|iot|smart home) (?:wi-?fi(?: network)?|(?:wireless )?network|access)(?: (?:settings|details))?(?:\s*\([^)]{1,50}\))?:?$/);
      if (pane) scope = pane[1];
      wirelessScopes.push(scope);
    }
  }
  for (const [id, standard] of Object.entries(shared)) {
    if (keyedStage[id] !== stage) continue;
    const aliases = [...new Set([...(profile.labels[id] ?? []), ...standard])]
      .sort((a, b) => b.length - a.length).map(label => ({ label, pattern: labelPattern(label) }));
    for (const [index, line] of lines.entries()) {
      if (riskyContent.test(line) || (stage === 'setup' && orbiFirmwareHeading.test(line))) continue;
      // OCR often places the navigation, label, and value in separate columns on the same row.
      const columns = line.split('\t');
      for (const [col, cell] of columns.entries()) {
        const segment = columns.slice(col).join('\t');
        const match = aliases.find(candidate => candidate.pattern.test(segment));
        if (!match) continue;
        const genericSecurity = id === 'wifi' && !/^(?:main|primary)\b/i.test(match.label);
        if (genericSecurity && ['guest', 'iot', 'smart home'].includes(wirelessScopes[index])) continue;
        const inline = segment.replace(match.pattern, '');
        const parts = inline.split('\t');
        const raw = parts[0] || lines[index + 1] || '';
        const netgearOptions = profile.netgearTable && id === 'wifi' && /^security options?$/i.test(match.label);
        // NETGEAR also names the password section after the active security option.
        const activeOption = netgearOptions && parts[0].match(/^\((.+)\)$/);
        const parsed = parseValue(id, activeOption ? activeOption[1] : raw, profile);
        // A row or dropdown may list several possible values without identifying the selected one.
        if (!parsed || parts.slice(1).some(part => parseValue(id, part, profile)) || (!inline && (cell !== line || parseValue(id, lines[index + 2] ?? '', profile)))) continue;
        if (id === 'wifi' && profile === collectionProfiles.eero && eeroEncryption(lines[index + (inline ? 1 : 2)] ?? '')) continue;
        if (netgearOptions && !activeOption) {
          // A radio mark may become 'O' in OCR, even for the selected option.
          const alternatives = [...parts.slice(1), ...lines.slice(index + 1, index + 6)];
          if (!inline || alternatives.some(part => wifiSecurity(part.replace(/^\s*[oO0○●◉•]\s+/, '')))) continue;
          if (parsed === 'open' && !/^security options?\s*:/i.test(segment)) continue;
        }
        add(id, parsed);
      }
    }
  }
  if (stage === 'wireless' && profile === collectionProfiles.eero) {
    // The summary lists a selected mode for each band. The mode picker instead
    // lists alternatives. A single 6 GHz row can't establish security on 2.4 or 5 GHz.
    const bands = new Set();
    const modes = new Set();
    let inEncryption = false;
    for (const [index, line] of lines.entries()) {
      if (/^(?:wi-?fi )?encryption$/i.test(line)) inEncryption = true;
      if (!inEncryption || ['guest', 'iot', 'smart home'].includes(wirelessScopes[index])) continue;
      const band = line.match(/^(2[.,]4|5|6)\s*ghz\s*[:\t ]*([^\t]*)$/i);
      if (!band) continue;
      const inline = band[2].trim();
      const mode = eeroEncryption(inline || lines[index + 1] || '');
      if (!mode || eeroEncryption(lines[index + (inline ? 1 : 2)] ?? '')) {
        bands.clear();
        break;
      }
      bands.add(band[1].replace(',', '.'));
      modes.add(mode);
    }
    if (bands.has('2.4') && bands.has('5')) {
      for (const mode of modes) add('wifi', mode);
    }
  }
  if (profile.netgearTable && stage === 'setup') {
    // Orbi lists the router and its satellites together on the firmware update page.
    for (const [index, line] of lines.entries()) {
      if (!orbiFirmwareHeading.test(line)) continue;
      const row = lines[index + 1] ?? '';
      const separate = row.match(/^router\t+([^\t]+)\t+[^\t]+\t+([^\t]+)\t+([^\t]+)$/i);
      const flattened = row.match(/^router\s+(\S+)\s+.+\s+(v?\d+(?:[._-][a-z0-9]+)+)\s+((?:no )?new firmware available)$/i);
      const router = separate ?? flattened;
      if (!router) continue;
      const [, model, version, status] = router.map(value => value.trim());
      if (!/^(?:rbr|rbe|cbr)[a-z0-9-]+$/i.test(model) || !parseValue('firmware', version)) continue;
      add('model', model);
      add('firmware', version);
      const update = normalize(status) === 'no new firmware available' ? 'current' : parseValue('updates', status);
      if (update) add('updates', update);
    }
  }
  if (stage === 'exposure') {
    if (lines.some(line => /^no (?:port forwarding rules|port forwards) configured\.?$/i.test(line))) add('forwards', '0');
    if (lines.some(line => /^no active (?:upnp|automatic port) mappings\.?$/i.test(line))) add('upnpMappings', '0');
  }
  if (profile.netgearTable) {
    for (const [id, value] of netgearTableValues(lines, stage, profile === collectionProfiles.genie)) add(id, value);
  }
  const suggestions = {};
  const ambiguous = [];
  for (const [id, candidates] of values) {
    if (candidates.size === 1) [suggestions[id]] = candidates;
    else ambiguous.push(id);
  }
  if (stage === 'wireless' && suggestions.wifi === 'wpa2Unspecified') {
    const encryption = lines.map(line => line.match(/^(?:wpa encryption|wireless cipher)\s*[:\t]\s*(.+)$/i)).filter(Boolean);
    const guestOrIoT = lines.some(line => /^(?:guest|iot)\s+(?:wi-?fi|network)$/i.test(line));
    if (encryption.length === 1 && !guestOrIoT && /^(?:aes|ccmp)$/i.test(encryption[0][1])) suggestions.wifi = 'wpa2';
  }
  return { suggestions, ambiguous };
}

export function cleanDeviceLabel(value) {
  const label = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (!/[\p{L}\p{N}]/u.test(label) || label.length > 100 || riskyContent.test(label) || address.test(label) || /[<>{}=\t]/.test(label)) return '';
  if (/^(?:[a-f\d]{1,2}:){1,5}[a-f\d]{1,2}$/i.test(label)) return '';
  if (/^(?:unknown|--+|(?:offline|online) devices?|online|offline|name|device name|host.?name|client name|\d+)$/i.test(label)) return '';
  return label;
}

function deviceConnection(value) {
  const type = normalize(value);
  if (/^(?:wired|ethernet|lan)(?:\s|$)/.test(type)) return 'ethernet';
  const band = type.match(/^(2[.,]4|5|6)\s*g(?:hz)?\b/);
  if (band) return band[1].replace(',', '.');
  return /^(?:wi-?fi|wireless|wlan)(?:\s|$)/.test(type) ? 'wifi' : '';
}

function networkType(value) {
  const type = normalize(value);
  if (/^(?:main|primary|default)(?: network| wi-?fi)?$/.test(type)) return 'main';
  if (/^(?:guest)(?: network| wi-?fi)?$/.test(type)) return 'guest';
  if (/^(?:iot|smart home)(?: network| wi-?fi)?$/.test(type)) return 'iot';
  return '';
}

function signalLevel(value) {
  const match = value.match(/^(-\d{1,3})(?:\s*dbm)?$/i);
  return match && Number(match[1]) >= -120 && Number(match[1]) < 0 ? match[1] : '';
}

function isNameHeader(label) {
  return /^(?:name|client name|device name|host ?name|friendly name)$/i.test(label);
}

function netgearDevice(line, section) {
  const ip = line.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/);
  const mac = line.match(/\b(?:[a-f\d]{2}[:-]){5}[a-f\d]{2}\b/i);
  if (!ip || !mac || ip.index > mac.index || /\boffline\b/i.test(line)) return null;
  const before = line.slice(0, ip.index).replace(/^\s*\d+\b/, '').trim();
  const between = line.slice(ip.index + ip[0].length, mac.index).trim();
  const name = cleanDeviceLabel(before || between);
  if (!name || (before && between)) return null;
  const connection = deviceConnection(line.slice(mac.index + mac[0].length).trim()) || section;
  return { name, review: '', connection, network: '', node: '', signal: '' };
}

function collectDevices(lines, profile) {
  const rows = new Map();
  const nodeLabels = ['access point', 'connected ap', 'mesh node', 'node', ...(profile.labels.node ?? []).map(normalize)];
  let columns = null;
  let inOnlineList = false;
  let connectionSection = '';
  let nameAfterMac = false;
  const genieList = profile.netgearTable && lines.some(line => /(?:2[.,]4|5)\s*g(?:hz)?\s+wireless devices\b/i.test(line));
  const headings = [...shared.clientCount, ...(profile.labels.clientCount ?? []), 'Attached Devices', 'Connected Devices'];
  const listHeading = headings.map(labelPattern);
  for (const [index, line] of lines.entries()) {
    const section = line.match(/(?:^|\t)((?:2[.,]4|5|6)\s*g(?:hz)?\s+wireless|wired|wireless) (?:devices|clients)(?:\s*\((?:\d+|wireless intruders also show up here)\))?$/i);
    if (profile.netgearTable && section) {
      connectionSection = deviceConnection(section[1]);
      inOnlineList = true;
      columns = null;
      nameAfterMac = false;
      continue;
    }
    if (listHeading.some(pattern => pattern.test(line) && /^(?:|\d{1,5}|\(\d{1,5}\))$/.test(line.replace(pattern, '')))) {
      inOnlineList = true;
      columns = null;
      connectionSection = '';
      continue;
    }
    if (/^(?:offline|disconnected|previously connected)(?: devices| clients)?(?:\s*:?\s*\d+)?$/i.test(line)) {
      inOnlineList = false;
      columns = null;
      connectionSection = '';
      continue;
    }
    let cells = line.split(/\t+| {2,}|\s+\|\s+/).map(cell => cell.trim());
    const header = cells.map(normalize);
    const nameIndex = header.findIndex(isNameHeader);
    if (profile.netgearTable && /\bmac address\s+device name$/i.test(line)) nameAfterMac = true;
    const hasDeviceColumn = header.some(label => /^(?:ip(?:v[46])? address|mac address|status|state|interface|band|connection(?: type| band)?|signal(?: strength)?(?: \(dbm\))?|rssi|network(?: type)?|ssid)$/.test(label) || nodeLabels.includes(label));
    if (nameIndex >= 0 && hasDeviceColumn) {
      columns = {
        name: nameIndex,
        ip: header.findIndex(label => /^(?:ip|ipv4) address$/.test(label)),
        mac: header.indexOf('mac address'),
        state: header.findIndex(label => /^(?:status|state|online)$/.test(label)),
        connection: header.findIndex(label => /^(?:connection(?: type)?|type|band|interface|connection band)$/.test(label)),
        network: header.findIndex(label => /^(?:network(?: type)?|ssid)$/.test(label)),
        node: header.findIndex(label => nodeLabels.includes(label)),
        signal: header.findIndex(label => /^(?:signal(?: strength)?(?: \(dbm\))?|rssi)$/.test(label)),
        width: cells.length,
      };
      continue;
    }
    if (profile.netgearTable && columns?.ip >= 0) {
      // The OCR row may also contain a left sidebar label. Align the table by its address column.
      if (columns.ip > 0) {
        cells = cells.flatMap(cell => cell.match(/^(\d{1,5})\s+((?:\d{1,3}\.){3}\d{1,3})$/)?.slice(1) ?? [cell]);
      }
      const addressIndex = cells.findIndex(cell => /^(?:\d{1,3}\.){3}\d{1,3}$/.test(cell));
      const start = addressIndex - columns.ip;
      if (addressIndex >= 0 && start >= 0 && cells.length >= start + columns.width) {
        cells = cells.slice(start, start + columns.width);
      } else {
        // If OCR dropped the IP, a full MAC and a readable connection can still anchor this row.
        const mac = cells.findIndex(cell => /^(?:[a-f\d]{2}[:-]){5}[a-f\d]{2}$/i.test(cell));
        const offset = mac - columns.mac;
        if (mac < 0 || columns.mac < 0 || (!connectionSection && columns.connection < 0)) continue;
        const aligned = Array.from({ length: columns.width }, (_, index) => cells[index + offset] ?? '');
        if (!(connectionSection || deviceConnection(aligned[columns.connection] ?? '')) || /^(?:basic|advanced|setup|guest network|attached devices)$/i.test(aligned[columns.name])) continue;
        cells = aligned;
      }
    }
    if (cells.length === columns?.width) {
      if (/\boffline\b|\bdisconnected\b/i.test(cells[columns.state] ?? '')) continue;
      const name = cleanDeviceLabel(cells[columns.name]);
      if (!name) continue;
      rows.set(name.toLowerCase(), {
        name, review: '', connection: deviceConnection(cells[columns.connection] ?? '') || connectionSection,
        network: networkType(cells[columns.network] ?? ''),
        node: cleanDeviceLabel(cells[columns.node]), signal: signalLevel(cells[columns.signal] ?? ''),
      });
      continue;
    }
    if (profile.netgearTable && inOnlineList) {
      if (nameAfterMac) {
        const suffix = line.match(/\b(?:[a-f\d]{2}[:-]){5}[a-f\d]{2}\s+(.+)$/i);
        const name = suffix && cleanDeviceLabel(suffix[1]);
        if (name) rows.set(name.toLowerCase(), { name, review: '', connection: connectionSection, network: '', node: '', signal: '' });
        continue;
      }
      // Genie places the SSID before the addresses. A lost header must not turn it into a device name.
      if (genieList) continue;
      const device = netgearDevice(line, connectionSection);
      if (device) {
        rows.set(device.name.toLowerCase(), device);
        continue;
      }
    }
    // Individual details cards include explicit labels even when copied without columns.
    const card = line.match(/^(?:device name|client name|host name)\s*:\s*(.+)$/i);
    const next = lines[index + 1] ?? '';
    // App cards often identify the connection on a second line. Free text in an unlabeled list does not qualify.
    const marker = cells.slice(1).find(cell => /^(?:online|connected)$/i.test(cell) || deviceConnection(cell));
    const appRow = inOnlineList && (marker || /^(?:online|connected)$/i.test(next) || deviceConnection(next));
    if (card || (appRow && !genieList)) {
      const label = card?.[1] ?? cells[0];
      const name = /^(?:connected|linked|access point|refresh|manage|device list|backhaul)\b/i.test(label) ? '' : cleanDeviceLabel(label);
      if (name) rows.set(name.toLowerCase(), {
        name, review: '', connection: marker ? deviceConnection(marker) : deviceConnection(next), network: '', node: '', signal: '',
      });
    }
    if (cells.length < 2) columns = null;
  }
  return Array.from(rows.values()).slice(0, 100);
}

export function parseRouterScreen(guideId, stage, source) {
  const profile = Object.hasOwn(collectionProfiles, guideId) ? collectionProfiles[guideId] : null;
  if (!profile || !Object.hasOwn(profile.screens, stage)) return { suggestions: {}, devices: [], ambiguous: [] };
  const lines = String(source).slice(0, 50000).split(/\r?\n/).map(line => line.trim().replaceAll('−', '-')).filter(Boolean).slice(0, 550);
  const result = collectCandidates(lines, profile, stage);
  return { ...result, devices: stage === 'devices' ? collectDevices(lines, profile) : [] };
}

export function parseRouterLayouts(guideId, stage, layouts) {
  const suggestions = {};
  const ambiguous = new Set();
  const devices = [];
  let readableLines = 0;
  for (const text of new Set(layouts.filter(Boolean))) {
    if (typeof text !== 'string') continue;
    readableLines = Math.max(readableLines, text.split(/\r?\n/).filter(line => /[a-z0-9]/i.test(line)).length);
    const result = parseRouterScreen(guideId, stage, text);
    for (const id of result.ambiguous) ambiguous.add(id);
    for (const [id, value] of Object.entries(result.suggestions)) {
      if (Object.hasOwn(suggestions, id) && suggestions[id] !== value) ambiguous.add(id);
      else suggestions[id] = value;
    }
    mergeImportedDevices(devices, result.devices);
  }
  for (const id of ambiguous) delete suggestions[id];
  // A cropped or flattened OCR layout can lose the service type shown in a
  // different reading of the same screenshot.
  if (stage === 'exposure' && collectionProfiles[guideId]?.netgearTable) {
    const marks = layouts.filter(text => typeof text === 'string').join('\n');
    if (/^port triggering selected$/im.test(marks) ||
      (/^port service type unconfirmed$/im.test(marks) && !/^port forwarding selected$/im.test(marks))) {
      delete suggestions.forwards;
    }
  }
  return { suggestions, ambiguous: Array.from(ambiguous), devices, readableLines };
}
export function mergeImportedDevices(current, next) {
  const byName = new Map(current.map(device => [device.name.trim().toLowerCase(), device]));
  for (const device of next) {
    const key = device.name.trim().toLowerCase();
    const existing = byName.get(key);
    if (!existing) {
      if (current.length >= 100) continue;
      const entry = { ...device };
      current.push(entry);
      byName.set(key, entry);
    } else {
      for (const key of ['network', 'connection', 'node', 'signal']) {
        if (!existing[key] && device[key]) existing[key] = device[key];
      }
    }
  }
}
