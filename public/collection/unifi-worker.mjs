import { createUniFiReader } from './unifi-api.mjs';

const reader = createUniFiReader();

self.onmessage = async event => {
  const { action, value, host, site } = event.data;
  try {
    if (action === 'hosts') self.postMessage({ action, result: await reader.listHosts(value) });
    if (action === 'sites') self.postMessage({ action, result: await reader.listSites(host) });
    if (action === 'import') self.postMessage({ action, result: await reader.readSite(host, site) });
  } catch (error) {
    // Do not include the URL, request headers, or response bodies in the UI.
    const message = error instanceof TypeError || error.name === 'TimeoutError'
      ? 'Could not reach the official UniFi API. Check the connection or use a router screen.'
      : error instanceof SyntaxError ? 'UniFi returned an unexpected response.' : error.message;
    self.postMessage({ action, error: message });
  }
};
