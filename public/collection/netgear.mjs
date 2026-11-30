export const netgearScreens = {
  setup: [
    ['Router status', 'Advanced home → Router Information', 'Include the model and firmware version.'],
    ['Firmware update', 'Advanced → Administration → Router Update or Firmware Update', 'Include the current version and any update status. On Orbi, include the row labeled Router.'],
  ],
  devices: [
    ['Attached devices', 'Basic → Attached Devices', 'Include the column headings and device rows. The older interface has separate wired and wireless lists.'],
  ],
  wireless: [
    ['Main Wi-Fi', 'Basic → Wireless', 'Include the Security Options heading and the selected circle. Capture each band if the page shows separate settings.'],
    ['Guest network', 'Basic → Guest Network', 'Include Enable Guest Network and the box for allowing guests to access the local network.'],
  ],
  exposure: [
    ['Port forwarding', 'Advanced → Advanced Setup → Port Forwarding / Port Triggering', 'Select the Port Forwarding view in your router and include the whole table.'],
    ['UPnP', 'Advanced → Advanced Setup → UPnP', 'Include Turn UPnP On and the Portmap Table.'],
    ['Other controls', 'Advanced → Setup → WAN Setup (DMZ), or Advanced Setup → Remote Management if available', 'For remote sign-in, capture only a control that explicitly allows access from the internet. If the only option under Web Services Management is local HTTPS, skip the administration check.'],
  ],
  health: [
    ['Ethernet link', 'Advanced home → Internet Port → Show Statistics', 'Open the small statistics window and include the WAN row and its Status column.'],
    ['DNS or mesh', 'Internet Setup → Domain Name Server (DNS) Address, or Orbi → Attached Devices', 'Include the DNS choice, or the satellite Backhaul Status. Skip this step if your equipment does not show these details.'],
  ],
};

export function screensFor(guideId, stage) {
  if (guideId === 'genie' && stage === 'setup') return [
    ['Gateway information', 'Basic home, or the top of any NETGEAR genie page', 'Include the model beneath the logo and Firmware Version at the top right. Your cable provider distributes firmware for the C6300v2.'],
  ];
  if (guideId === 'genie' && stage === 'health') return [
    ['Port statistics', 'Advanced → Advanced Home → Internet Port → Show Statistics', 'The button opens a separate window. Look for the WAN row under Port and Status. If the button or rate is missing, try Cable connection.'],
    ['Cable connection', 'Basic → Cable Connection → Startup Procedure', 'Include the Connectivity State row with both Status and Comment. This shows whether the modem has connected to your cable provider. You can leave the channel tables out of this capture.'],
  ];
  return netgearScreens[stage];
}

export function detectNetgearStage(text, fallback) {
  // Match the contents of each form. The navigation sidebar repeats several page names.
  if (/\bstartup procedure\b/i.test(text) && /\bconnectivity state\b/i.test(text)) return 'health';
  if (/UPnP Portmap Table|advertisement (?:time to live|period)|Port Forwarding Portmap Table|please select the service type/i.test(text)) return 'exposure';
  if (/Enable Guest Network|Allow guests to see each other|Security Options(?:\s*[-–]\s*Profile)?\s*[\n\t]|Wireless Network\s*\(\s*(?:2\.4|5)\s*GHz/i.test(text)) return 'wireless';
  if (/(?:2\.4|5)\s*G(?:Hz)? Wireless Devices|Wired Devices|IP Address\s+MAC Address\s+Device Name/i.test(text)) return 'devices';
  if (/system up time|\bport\s+status\s+txpkts|backhaul status/i.test(text)) return 'health';
  return fallback;
}

function cableStartupValues(lines) {
  const values = [];
  let inStartup = false;
  for (const [i, line] of lines.entries()) {
    if (/\bstartup procedure\s*$/i.test(line)) inStartup = true;
    if (/\b(?:upstream|downstream) bonded channels\b/i.test(line)) inStartup = false;
    if (!inStartup) continue;
    // Use the modem's Connectivity State row. A lock on one channel, a
    // completed Boot State, or an OK in the sidebar is a different observation.
    const row = line.match(/(?:^|\t)\s*connectivity state\b\s*[:|]?\s*(.*)$/i);
    if (!row) continue;
    const terms = [row[1], ...lines.slice(i + 1, i + 3)];
    const cells = [];
    for (const term of terms) {
      if (!term) continue;
      cells.push(term.trim().replace(/[\t|]+/g, ' ').replace(/\s+/g, ' ').trim());
      const value = cells.join(' ');
      if (/^ok operational$/i.test(value)) { values.push('operational'); break; }
      if (/^in progress (?:not synchronized|other|access denied)$/i.test(value)) { values.push('other'); break; }
      if (!/^(?:ok|in progress)$/i.test(value)) break;
    }
  }
  return values;
}

export function netgearTableValues(lines, stage, isGenie = false) {
  const table = lines.map(line => line.trim().replace(/\s+/g, ' '));
  const results = [];
  if (isGenie && stage === 'health') {
    for (const state of cableStartupValues(lines)) results.push(['cableConnection', state]);
  }
  if (stage === 'devices') {
    for (const line of table) {
      const state = line.match(/\baccess control\s*:\s*(?:turned\s+)?(on|off|enabled|disabled)(?:\s+refresh)?$/i);
      if (state) results.push(['accessControl', /^(?:on|enabled)$/i.test(state[1]) ? 'on' : 'off']);
    }
    const counts = ['wired', 'wireless'].map(type => table
      .map(line => line.match(new RegExp('^' + type + ' (?:devices|clients)\\s*[:(]\\s*(\\d{1,4})\\)?$', 'i'))?.[1])
      .find(value => value !== undefined));
    if (counts.every(value => value !== undefined)) results.push(['clientCount', String(Number(counts[0]) + Number(counts[1]))]);
  }
  if (stage === 'health' && table.some(line => /\bport\s+status\s+(?:txpkts|tx packets)\b/i.test(line))) {
    for (const line of table) {
      const wan = line.match(/^wan\s+(10|100|1000|2500|5000|10000)\s*(?:mbps|m)(?=$|[ /-])/i);
      if (wan) results.push(['uplink', wan[1]]);
    }
  }
  if (stage !== 'exposure') return results;

  for (const [index, heading] of table.entries()) {
    const mappingTable = /\bactive\s+protocol\s+(?:int(?:ernal)?\.?\s+port)\s+(?:ext(?:ernal)?\.?\s+port)\s+ip address\b/i.test(heading);
    const forwardingTable = /\bservice name\b.*\bexternal (?:start(?:ing)? |end(?:ing)? )?ports?\b.*\binternal (?:ip address|ports?|start(?:ing)? port)\b/i.test(heading);
    if (!mappingTable && !forwardingTable) continue;
    const end = table.findIndex((line, row) => row > index &&
      (mappingTable ? /^(?:refresh|help center)$/i.test(line) : /\b(?:add custom service|add service)(?:\s|$)/i.test(line)));
    if (end === -1) continue;
    const rows = table.slice(index + 1, end);
    // Browsers can omit an entire table body when copying. Empty screenshot tables
    // are verified against their visible grid and divider in genie-tables.mjs.
    if (!rows.length) continue;
    if (mappingTable) {
      const states = rows.map(line => line.match(/^(yes|no|active|inactive)\s+(?:tcp|udp|tcp\/udp)\s+\d{1,5}\s+\d{1,5}(?:\s|$)/i)?.[1].toLowerCase());
      if (states.every(Boolean)) results.push(['upnpMappings', String(states.filter(state => state === 'yes' || state === 'active').length)]);
    } else {
      // Forwarding and triggering share a screen. Confirm the forwarding view before using its table.
      if (!table.some(line => /^(?:port forwarding portmap table|port forwarding selected|service type:\s*port forwarding)$/i.test(line))) continue;
      if (table.some(line => /^(?:port triggering selected|service type:\s*port triggering)$/i.test(line))) continue;
      const bothChoices = table.some(line => /^port triggering$/i.test(line)) && table.some(line => /^port forwarding$/i.test(line));
      if (bothChoices && !table.some(line => /^(?:port forwarding selected|service type:\s*port forwarding)$/i.test(line))) continue;
      const rule = /^\d{1,4}\s+.+?\s+\d{1,5}(?:\s*[-~]\s*\d{1,5})?\s+(?:(?:any|(?:\d{1,3}\.){3}\d{1,3})\s+)?\d{1,5}(?:\s*[-~]\s*\d{1,5})?\s+(?:\d{1,3}\.){3}\d{1,3}$/i;
      if (rows.every(line => rule.test(line))) results.push(['forwards', String(rows.length)]);
    }
  }
  return results;
}
