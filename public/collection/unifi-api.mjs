import { cleanDeviceLabel, wifiSecurity } from './parse.mjs';

const api = 'https://api.ui.com';
const pageLimit = 100;
const wifiOrder = ['open', 'legacy', 'wpa2Unspecified', 'wpa2', 'transition', 'wpa3'];

function segment(value) {
  if (typeof value !== 'string' || !/^[\w:-][\w.:-]{0,127}$/.test(value)) {
    throw new Error('UniFi returned an unsupported console or site identifier.');
  }
  return encodeURIComponent(value);
}

function collections(fetched) {
  const observations = {};
  for (const [key, label] of [
    ['networks', 'Enabled networks'], ['broadcasts', 'Enabled Wi-Fi broadcasts'], ['policies', 'Enabled firewall policies'],
  ]) {
    const page = fetched[key];
    if (page?.complete && page.rows.every(row => typeof row.enabled === 'boolean')) {
      observations[key] = { label, count: page.rows.filter(row => row.enabled).length };
    }
  }
  return observations;
}

export function summarizeUniFi(fetched) {
  const suggestions = {};
  const devices = [];
  const observations = collections(fetched);
  const adopted = fetched.adopted?.rows ?? [];
  const byId = new Map(adopted.map(device => [device.id, device]));
  const gateway = adopted.filter(device => device.features?.includes?.('gateway') && device.state === 'ONLINE');
  if (gateway.length === 1 && fetched.adopted.complete) {
    suggestions.role = 'gateway';
    const router = gateway[0];
    if (typeof router.model === 'string' && /^[\w .()+-]{2,60}$/.test(router.model)) suggestions.model = router.model;
    if (typeof router.firmwareVersion === 'string' && /^\d[\w.-]{1,60}$/.test(router.firmwareVersion)) suggestions.firmware = router.firmwareVersion;
    if (router.firmwareUpdatable === true) suggestions.updates = 'available';
  }

  const clients = fetched.clients;
  const isLocal = device => ['WIRED', 'WIRELESS'].includes(device.type);
  if (clients) {
    const local = clients.rows.filter(isLocal);
    if (clients.complete && clients.rows.every(client => isLocal(client) || ['VPN', 'TELEPORT'].includes(client.type))) {
      suggestions.clientCount = String(local.length);
    }
    for (const client of local.slice(0, 100)) {
      const name = cleanDeviceLabel(client.name);
      if (!name) continue;
      devices.push({
        name, review: '', connection: client.type === 'WIRED' ? 'ethernet' : 'wifi',
        network: client.access?.type === 'GUEST' ? 'guest' : '',
        node: cleanDeviceLabel(byId.get(client.uplinkDeviceId)?.name), signal: '',
      });
    }
  }

  const networks = fetched.networks;
  const broadcasts = fetched.broadcasts;
  if (networks?.complete && broadcasts?.complete) {
    const defaults = new Set(networks.rows.filter(network => network.default === true && network.enabled === true).map(network => network.id));
    const main = broadcasts.rows.filter(broadcast => broadcast.enabled === true &&
      (broadcast.network?.type === 'SPECIFIC' && defaults.has(broadcast.network.networkId) ||
       broadcast.network?.type === 'NATIVE' && networks.rows.filter(network => network.enabled === true).length === 1 && defaults.size === 1));
    const confirmed = main.map(broadcast => wifiSecurity(broadcast.securityConfiguration?.type ?? ''));
    if (confirmed.length && confirmed.every(mode => wifiOrder.includes(mode))) {
      suggestions.wifi = wifiOrder.find(mode => confirmed.includes(mode));
    }
  }

  const ports = fetched.gatewayDetails?.interfaces?.ports;
  if (Array.isArray(ports)) {
    const slow = ports.filter(port => port.state === 'UP' && port.maxSpeedMbps >= 1000 && Number.isInteger(port.speedMbps) && port.speedMbps > 0 && port.speedMbps <= 100);
    if (slow.length) observations.ports = { label: 'Active gateway ports at 100 Mbps or less on gigabit-capable ports', count: slow.length };
  }
  return { suggestions, devices, observations, ambiguous: [] };
}

export function createUniFiReader(fetcher = fetch) {
  let key = '';
  const hosts = new Set();
  let siteHost = '';
  const sites = new Set();

  async function get(path) {
    const response = await fetcher(api + path, {
      method: 'GET',
      credentials: 'omit',
      redirect: 'error',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      headers: { Accept: 'application/json', 'X-API-Key': key },
      signal: AbortSignal.timeout(12000),
    });
    if ([401, 403].includes(response.status)) throw new Error('UniFi could not authorize this request. Check the API key and console access.');
    if ([404, 409, 503].includes(response.status)) throw new Error('The console is unavailable through UniFi’s Cloud Connector. Check the console and its firmware, or read a router screen instead.');
    if (!response.ok) throw new Error('UniFi could not finish this request. Try again later or read a router screen.');
    const data = await response.json();
    return data;
  }

  async function pages(path) {
    const rows = [];
    let offset = 0;
    for (let page = 0; page < 6; page += 1) {
      const result = await get(path + '?offset=' + offset + '&limit=' + pageLimit);
      if (!Array.isArray(result?.data)) throw new Error('UniFi returned an unsupported response.');
      rows.push(...result.data);
      offset += result.data.length;
      if (Number.isInteger(result.totalCount) && offset >= result.totalCount) return { rows, complete: true };
      if (!result.data.length || !Number.isInteger(result.totalCount)) break;
    }
    return { rows, complete: false };
  }

  const consolePath = host => '/v1/connector/consoles/' + segment(host) + '/proxy/network/integration/v1/sites';

  return {
    async listHosts(value) {
      if (typeof value !== 'string' || !/^[\x21-\x7e]{8,300}$/.test(value)) throw new Error('Enter the API key created in UniFi Site Manager.');
      key = value;
      hosts.clear();
      sites.clear();
      siteHost = '';
      const choices = [];
      let token = '';
      for (let page = 0; page < 6; page += 1) {
        const params = new URLSearchParams({ pageSize: '100' });
        if (token) params.set('nextToken', token);
        const result = await get('/v1/hosts?' + params);
        if (!Array.isArray(result?.data)) throw new Error('UniFi returned an unsupported console list.');
        for (const host of result.data) {
          if (typeof host.id !== 'string' || hosts.has(host.id)) continue;
          hosts.add(host.id);
          choices.push({ id: host.id, label: cleanDeviceLabel(host.reportedState?.hostname ?? host.reportedState?.name ?? host.name) || 'Console ' + (choices.length + 1) });
        }
        if (typeof result.nextToken !== 'string' || !result.nextToken || result.nextToken === token) break;
        token = result.nextToken;
      }
      return choices;
    },

    async listSites(host) {
      if (!hosts.has(host)) throw new Error('Choose a console from the list returned by UniFi.');
      const result = await pages(consolePath(host));
      sites.clear();
      siteHost = host;
      return result.rows.filter(row => typeof row.id === 'string').map((site, index) => {
        sites.add(site.id);
        return { id: site.id, label: cleanDeviceLabel(site.name) || 'Site ' + (index + 1) };
      });
    },

    async readSite(host, site) {
      if (host !== siteHost || !sites.has(site)) throw new Error('Choose a site from the list returned by UniFi.');
      const base = consolePath(host) + '/' + segment(site);
      const endpoints = {
        clients: '/clients', adopted: '/devices', networks: '/networks', broadcasts: '/wifi/broadcasts', policies: '/firewall/policies',
      };
      const results = await Promise.allSettled(Object.entries(endpoints).map(async ([name, path]) => [name, await pages(base + path)]));
      const fetched = Object.fromEntries(results.filter(result => result.status === 'fulfilled').map(result => result.value));
      const gateway = fetched.adopted?.rows.filter(device => device.features?.includes?.('gateway') && device.state === 'ONLINE');
      if (fetched.adopted?.complete && gateway.length === 1) {
        try {
          fetched.gatewayDetails = await get(base + '/devices/' + segment(gateway[0].id));
        } catch {
          // Device details are optional and do not block the rest of the import.
        }
      }
      const summary = summarizeUniFi(fetched);
      const unavailable = Object.keys(endpoints).filter(name => !fetched[name]?.complete);
      if (unavailable.length === Object.keys(endpoints).length && Object.keys(fetched).length === 0) {
        throw new Error('UniFi could not read this site. Check its Cloud Connector access or read a router screen instead.');
      }
      return { ...summary, unavailable };
    },
  };
}
