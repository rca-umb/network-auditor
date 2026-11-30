export const stages = [
  { id: 'setup', title: 'Router setup', summary: 'Identify the equipment and check its update status.' },
  { id: 'devices', title: 'Connected devices', summary: 'Review what your router says is online.' },
  { id: 'wireless', title: 'Wi-Fi and guests', summary: 'Check how people join and what guests can reach.' },
  { id: 'exposure', title: 'Internet exposure', summary: 'Review inbound rules and router administration.' },
  { id: 'health', title: 'Network health', summary: 'Look for link, mesh, and DNS clues from the router.' },
];

const yesNo = [['on', 'On'], ['off', 'Off']];
const count = (id, label, help) => ({ id, label, help, type: 'number', min: 0, max: 10000 });
const select = (id, label, help, options) => ({ id, label, help, options });
const text = (id, label, help, placeholder) => ({ id, label, help, type: 'text', placeholder });

export const fields = {
  setup: [
    text('model', 'Router model', 'Use the model name or number, without a serial number.', 'e.g. Archer BE550'),
    text('revision', 'Hardware revision', 'If the label lists a hardware version, record it here.', 'e.g. V2'),
    text('firmware', 'Installed firmware version', 'Record the version displayed by your router.', 'e.g. 1.2.1'),
    select('updates', 'Built-in update status', 'Use the status reported by the router or its app for this hardware.', [['available', 'Update available'], ['current', 'No update offered'], ['managed', 'Provider-managed, status hidden']]),
    select('role', 'Equipment role', 'The gateway routes traffic between your home and the internet. A bridge or access point delegates that job to another router.', [['gateway', 'Main gateway / router'], ['bridge', 'Bridge or access point']]),
  ],
  devices: [
    count('clientCount', 'Online device count', 'Only count devices listed as online. Add individual rows below if you want to review them.'),
    select('accessControl', 'Device access control', 'Some routers have a separate list that allows or blocks specific devices.', yesNo),
  ],
  wireless: [
    select('wifi', 'Main Wi-Fi security', 'If several main networks or bands are enabled, choose the weakest confirmed mode. An open network has no Wi-Fi password.', [['open', 'Open'], ['legacy', 'WEP, WPA, or TKIP'], ['wpa2', 'WPA2 with AES'], ['wpa2Unspecified', 'WPA2, encryption detail unavailable'], ['transition', 'WPA2 / WPA3 transition'], ['wpa3', 'WPA3 only']]),
    select('guest', 'Guest network', 'Check the private guest Wi-Fi you manage.', yesNo),
    select('guestAccess', 'Guest access to home devices', 'Look for local-network access or isolation. Being able to see other guests is a separate setting.', [['all', 'Guests can access the home network'], ['shared', 'Only selected devices are shared'], ['isolated', 'Guest access to the home network is blocked']]),
    select('iotBoundary', 'Smart-home network boundary', 'Check the policy for smart devices such as cameras or plugs. A separate Wi-Fi name or VLAN can still allow access to your main network.', [['isolated', 'Smart-home access to the main network is blocked'], ['limited', 'Only specific services are allowed'], ['allowed', 'Smart-home access to the main network is allowed'], ['shared', 'Smart devices use the main network'], ['none', 'No smart-home devices']]),
    select('wps', 'Wi-Fi Protected Setup (WPS)', 'WPS lets devices join with a button or PIN. Distinguish the two if your router does.', [['off', 'Off'], ['button', 'Push-button only'], ['pin', 'PIN enabled'], ['on', 'On, method unclear']]),
    { id: 'channel24', label: 'Current 2.4 GHz channel', help: 'Use the channel currently in use, including when the router selects it automatically.', type: 'number', min: 1, max: 14 },
    { id: 'channel5', label: 'Current 5 GHz channel', help: 'Record the current channel for later comparison if a device has intermittent Wi-Fi.', type: 'number', min: 32, max: 177 },
  ],
  exposure: [
    select('remoteAdmin', 'Internet-facing router administration', 'Look for Web Access from WAN or Remote Management. A vendor app relay is a separate feature.', yesNo),
    select('dmz', 'IPv4 DMZ / exposed host', 'This option directs unsolicited inbound traffic to one device. Choose On only when an exposed host is configured.', yesNo),
    count('forwards', 'Enabled manual port forwards', 'Count enabled rows. Enter 0 only after checking the list.'),
    select('upnp', 'Automatic port mapping (UPnP or PCP)', 'This lets devices ask the router to create inbound mappings. Choose On if the router allows this for any device.', yesNo),
    count('upnpMappings', 'Active automatic port mappings', 'Count automatic entries in the live mapping table if the router shows one.'),
    select('ipv6', 'IPv6 internet connection', 'Use the router’s reported internet/WAN IPv6 status.', yesNo),
    select('ipv6Inbound', 'Unsolicited inbound IPv6 traffic', 'Look specifically for a default IPv6 firewall policy. A few deliberate exceptions are compatible with a default block.', [['block', 'Blocked by default'], ['allow', 'Allowed by default']]),
    count('ipv6Openings', 'Enabled IPv6 inbound exceptions', 'Count explicit IPv6 port openings if your router shows a separate list.'),
  ],
  health: [
    { ...select('cableConnection', 'Cable connection state', 'Under Startup Procedure, read the Status and Comment beside Connectivity State. Leave this blank if the row is missing or unclear.', [['operational', 'OK / Operational'], ['other', 'A different connection state is displayed']]), guides: ['genie'] },
    select('dns', 'Router DNS mode', 'DNS translates website names into addresses. Choose only what the router explicitly shows.', [['provider', 'Automatic / provider DNS'], ['custom', 'Custom server, encryption unclear'], ['plain', 'Explicitly unencrypted DNS'], ['encrypted', 'Encrypted DNS enabled (DoH / DoT)']]),
    select('mesh', 'Mesh or extender connection', 'This is the link from the extra Wi-Fi unit back to the router. Use the status the router or app reports.', [['wired', 'Wired backhaul'], ['good', 'Wireless link rated good'], ['weak', 'Wireless link rated weak / poor'], ['wireless', 'Wireless link, quality unclear'], ['single', 'Single router / no mesh']]),
    { id: 'uplink', label: 'Observed Ethernet uplink rate (Mbps)', help: 'Enter a negotiated link rate from the router, switch, or access point status. For 1 Gbps, enter 1000.', type: 'number', min: 1, max: 1000000 },
    select('uplinkExpected', 'That link’s equipment supports gigabit', 'Answer Yes only if both ports on that link support at least 1 Gbps.', [['yes', 'Yes'], ['no', 'No']]),
  ],
};

export const statusNames = {
  fix: 'Fix first',
  review: 'Review',
  pass: 'In good shape',
  info: 'Observed',
  unknown: 'Couldn’t check',
  na: 'Doesn’t apply',
};

export const connectionOptions = [
  ['', 'Unknown'], ['ethernet', 'Ethernet'], ['2.4', '2.4 GHz Wi-Fi'], ['5', '5 GHz Wi-Fi'], ['6', '6 GHz Wi-Fi'], ['wifi', 'Wi-Fi, band unknown'],
];
export const networkOptions = [
  ['', 'Unknown'], ['main', 'Main'], ['guest', 'Guest'], ['iot', 'IoT / separate'],
];
export const deviceOptions = [
  ['', 'Unreviewed'], ['known', 'Recognized'], ['unfamiliar', 'Unfamiliar'],
];

export function emptyAudit() {
  return { answers: {}, devices: [] };
}

export function parseDeviceNames(source) {
  const names = new Set();
  for (const line of source.split(/\r?\n/)) {
    const label = line.split('\t', 1)[0].trim().slice(0, 100);
    if (label) names.add(label);
    if (names.size >= 100) break;
  }
  return Array.from(names);
}

export function readNumber(value, min = 0, max = 10000) {
  if (String(value ?? '').trim() === '') return null;
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= max ? number : null;
}

export function evaluate({ answers: a, devices, collection = {} }) {
  const checks = [];
  const add = (id, section, level, title, evidence, action = '') => {
    checks.push({ id, section, level, title, evidence, action });
  };
  const absent = (id, section, title) => {
    const evidence = a[id] === 'unavailable' ? 'You marked this setting as unavailable in the router interface.' : 'No result was entered for this check.';
    add(id, section, 'unknown', title, evidence);
  };
  const delegated = a.role === 'bridge';
  const identity = [a.model, a.firmware].filter(value => value && value !== 'unavailable');
  if (identity.length) {
    const details = [a.model && a.model !== 'unavailable' && 'Model ' + a.model, a.firmware && a.firmware !== 'unavailable' && 'Firmware ' + a.firmware].filter(Boolean);
    add('equipment', 'setup', 'info', 'Equipment identified', details.join(' · '),
      /^c6300v2$/i.test(a.model ?? '') ? 'Your internet provider distributes firmware for this cable gateway. Give them this model and version to confirm the release supplied for your service.' : '');
  }

  const update = {
    available: ['review', 'A firmware update is offered', 'The router or app reports an available update.', 'Check the release notes for your model and use the vendor’s update process when a brief restart is convenient.'],
    current: ['pass', 'No firmware update offered', 'The router or app reports no available update.'],
    managed: ['info', 'The provider manages firmware', 'The update status is hidden on this equipment.', 'Ask your provider if you need to confirm support for your model.'],
  }[a.updates];
  if (update) add('updates', 'setup', ...update);
  else absent('updates', 'setup', 'Firmware update status');

  if (delegated) {
    add('role', 'setup', 'info', 'Another router handles your internet boundary', 'This equipment is in bridge or access-point mode.', 'Use the upstream gateway’s guide to review internet exposure and router DNS.');
  }

  const recorded = devices.filter(device => device.name.trim());
  const recognized = recorded.filter(device => device.review === 'known').length;
  const unfamiliar = recorded.filter(device => device.review === 'unfamiliar').length;
  const unreviewed = recorded.length - recognized - unfamiliar;
  const countEntered = readNumber(a.clientCount);
  if (countEntered !== null || recorded.length) {
    add('clientCount', 'devices', 'info', 'Connected-device inventory', [
      countEntered === null ? 'Online total not provided.' : 'Router shows ' + countEntered + ' online.',
      recorded.length + ' listed here, ' + recognized + ' recognized, ' + unfamiliar + ' unfamiliar, ' + unreviewed + ' unreviewed.',
    ].join(' '));
  } else absent('clientCount', 'devices', 'Connected-device inventory');

  if (a.accessControl === 'on' || a.accessControl === 'off') {
    add('accessControl', 'devices', 'info', 'Device access control is ' + a.accessControl,
      'The router’s device allow/block list is ' + (a.accessControl === 'on' ? 'enabled.' : 'disabled.') + ' Wi-Fi authentication is assessed separately.');
  }

  if (unfamiliar) {
    add('deviceReview', 'devices', 'review', 'Identify unfamiliar entries', unfamiliar + (unfamiliar === 1 ? ' entry was marked unfamiliar.' : ' entries were marked unfamiliar.'), 'Open the router’s detail view and compare with your own devices. Private Wi-Fi addresses and generic names can make a familiar device hard to recognize.');
  } else if (countEntered !== null && recorded.length && recorded.length !== countEntered) {
    add('deviceReview', 'devices', 'review', 'Reconcile the device inventory', 'The router reported ' + countEntered + ' online. You have ' + recorded.length + ' named entries in this audit.',
      'Refresh Attached Devices and compare the entries at the same time. Devices can go to sleep or reconnect between screenshots.');
  } else if (recorded.length && !unreviewed) {
    add('deviceReview', 'devices', 'pass', 'All listed entries were recognized', 'You recognized all ' + recognized + ' entries you entered. The inventory only covers the devices you reviewed.');
  } else {
    add('deviceReview', 'devices', 'unknown', 'Device recognition', 'Mark each listed device as recognized or unfamiliar to complete this check.');
  }

  const wifi = {
    open: ['fix', 'Protect your open main Wi-Fi', 'The main network was reported open.', 'Use WPA3 Personal or WPA2 with AES where your devices require it. Set a strong, unique passphrase in the router.'],
    legacy: ['fix', 'Replace legacy Wi-Fi security', 'At least one main-network band uses WEP, original WPA, or TKIP.', 'Choose WPA3 Personal or WPA2 with AES if your devices need compatibility.'],
    wpa2: ['info', 'Main Wi-Fi uses WPA2-AES', 'WPA2 with AES was the weakest main-network mode you saw.', 'You can consider WPA3 if your router and household devices support it.'],
    wpa2Unspecified: ['info', 'Main Wi-Fi reports WPA2', 'The router reports WPA2. Its encryption details were unverified.', 'Check whether AES or CCMP is selected if your router shows a separate encryption setting.'],
    transition: ['info', 'Main Wi-Fi allows WPA2 and WPA3', 'Transition mode lets compatible devices use WPA3 while keeping support for WPA2 devices.'],
    wpa3: ['pass', 'Main Wi-Fi uses WPA3', 'WPA3-only was the weakest mode you recorded across the main networks.'],
  }[a.wifi];
  if (wifi) add('wifi', 'wireless', ...wifi);
  else absent('wifi', 'wireless', 'Main Wi-Fi security');
  const channels = [
    ['2.4 GHz', readNumber(a.channel24, 1, 14)], ['5 GHz', readNumber(a.channel5, 32, 177)],
  ].filter(([, channel]) => channel !== null);
  if (channels.length) {
    add('channels', 'wireless', 'info', 'Operating Wi-Fi channels', channels.map(([band, channel]) => band + ' uses channel ' + channel).join('. ') + '.',
      'Use these values to compare repeat readings if Wi-Fi drops. Channel numbers alone cannot measure interference.');
  }

  if (a.guest === 'off') {
    add('guestAccess', 'wireless', 'info', 'Guest Wi-Fi is off', 'No private guest network was reported for this router.', 'If you routinely share Wi-Fi with visitors, consider an isolated guest network.');
  } else if (a.guest === 'on' && a.guestAccess === 'all') {
    add('guestAccess', 'wireless', 'review', 'Guests can reach home devices', 'The guest network is enabled and the router setting allows access to the home network.', 'Turn off guest access to your home network if visitors only need internet access.');
  } else if (a.guest === 'on' && a.guestAccess === 'shared') {
    add('guestAccess', 'wireless', 'review', 'Confirm devices shared with guests', 'The router is configured to share selected household devices.', 'Check that each shared device is intentionally available to visitors.');
  } else if (a.guest === 'on' && a.guestAccess === 'isolated') {
    add('guestAccess', 'wireless', 'pass', 'Guest access is blocked by configuration', 'The router setting blocks guest access to the home network. Live device reachability was not tested.');
  } else absent('guestAccess', 'wireless', 'Guest network isolation');

  const smartHome = {
    isolated: ['pass', 'Smart-home access is blocked by configuration', 'The recorded router policy blocks the smart-home network from accessing the main network. Live reachability was not tested.'],
    limited: ['info', 'Smart-home access is limited by configuration', 'The router allows only selected services between the smart-home and main networks.', 'Check that each exception is still needed.'],
    allowed: ['review', 'The smart-home network can reach the main network', 'The recorded policy allows access from the smart-home network.', 'Check whether the devices need this access. Change isolation only after checking what household controls or casting depend on.'],
    shared: ['info', 'Smart devices share the main network', 'You reported that smart devices use the same network as other household devices.', 'If your router supports it, consider a separate smart-home or guest network for devices that only need internet access.'],
    none: ['na', 'Smart-home network boundary', 'You reported no smart-home devices.'],
  }[a.iotBoundary];
  if (smartHome) add('iotBoundary', 'wireless', ...smartHome);
  else absent('iotBoundary', 'wireless', 'Smart-home network boundary');

  const wps = {
    off: ['pass', 'WPS is off', 'The router’s Wi-Fi Protected Setup switch was off.'],
    pin: ['review', 'WPS PIN is enabled', 'The router allows joining with a WPS PIN.', 'Disable the PIN if you do not use it.'],
    button: ['info', 'WPS is push-button only', 'Joining requires pressing the router’s setup button.', 'Turn it off if you do not need it.'],
    on: ['review', 'Check the WPS method', 'WPS is on and the joining method is unknown.', 'Check whether the router permits PIN joining and turn it off if unused.'],
  }[a.wps];
  if (wps) add('wps', 'wireless', ...wps);
  else absent('wps', 'wireless', 'Wi-Fi Protected Setup');

  if (delegated) {
    add('gatewayExposure', 'exposure', 'na', 'Check inbound settings on the upstream router', 'These checks apply to the equipment that routes traffic to the internet.');
  } else {
    const exposureSwitches = [
      ['remoteAdmin', 'Internet-facing administration', 'Review internet-facing router administration', 'The router is configured to allow administration from the internet side.', 'Turn it off if you only maintain the router at home. Confirm the supported access method first if you rely on remote administration.'],
      ['dmz', 'IPv4 exposed host', 'Review the exposed IPv4 host', 'A device is configured to receive unsolicited IPv4 traffic through the router’s exposed-host option.', 'If this was unintended, disable the exposed host. Review the reason for the setting before changing it.'],
    ];
    for (const [id, label, title, evidence, action] of exposureSwitches) {
      if (a[id] === 'on') add(id, 'exposure', 'review', title, evidence, action);
      else if (a[id] === 'off') add(id, 'exposure', 'pass', label + ' is off', 'The router setting was reported off.');
      else absent(id, 'exposure', label);
    }

    function reviewCount(id, label, positiveAction) {
      const number = readNumber(a[id]);
      if (number === null) absent(id, 'exposure', label);
      else if (number > 0) add(id, 'exposure', 'review', 'Review ' + label.toLowerCase(), number + ' reported in the router. Public reachability was not checked.', positiveAction);
      else add(id, 'exposure', 'pass', 'No ' + label.toLowerCase() + ' reported', 'You checked the displayed table and recorded zero.');
    }

    reviewCount('forwards', 'Enabled manual port forwards', 'Check which device and service each rule was created for. Remove rules you have confirmed are no longer needed.');

    if (a.upnp === 'off' && readNumber(a.upnpMappings) > 0) {
      add('upnp', 'exposure', 'review', 'Recheck the automatic port-mapping status', 'The automatic mapping setting was reported off while the live table showed active mappings.', 'Confirm both readings on the same gateway before drawing a conclusion.');
    } else if (a.upnp === 'off') add('upnp', 'exposure', 'pass', 'Automatic port mapping is off', 'The router was reported to disallow automatic mappings.');
    else if (a.upnp === 'on') add('upnp', 'exposure', 'review', 'Devices may request inbound mappings',
      readNumber(a.upnpMappings) === 0 ? 'UPnP is enabled. The router showed no active mappings at the time of the check.' : 'The router was reported to allow automatic mappings.',
      'If you rely on a console or another app for inbound connections, check the table while it is in use. If nothing needs UPnP, you can turn it off and recheck your devices.');
    else absent('upnp', 'exposure', 'Automatic port mapping');

    if (readNumber(a.upnpMappings) !== null || a.upnp !== 'off') {
      reviewCount('upnpMappings', 'Active automatic port mappings', 'Confirm which device requested each mapping. Game consoles and other recognized devices may legitimately use automatic mapping.');
    } else {
      add('upnpMappings', 'exposure', 'na', 'Active automatic port mappings', 'Automatic mapping was reported off and no active table was available.');
    }

    if (a.ipv6 === 'off') {
      add('ipv6Inbound', 'exposure', 'na', 'IPv6 inbound policy', 'Internet-facing IPv6 was reported off.');
    } else if (a.ipv6Inbound === 'allow') {
      add('ipv6Inbound', 'exposure', a.ipv6 === 'on' ? 'fix' : 'review', 'Check the default IPv6 firewall policy', a.ipv6 === 'on' ? 'IPv6 internet access is on and the router policy allows unsolicited IPv6 inbound traffic by default.' : 'The router policy allows unsolicited IPv6 by default. IPv6 internet connection status is unverified.', 'If unintended, set unsolicited inbound IPv6 to block by default and retain only exceptions you need.');
    } else if (a.ipv6Inbound === 'block') {
      add('ipv6Inbound', 'exposure', 'pass', 'Default IPv6 policy blocks unsolicited traffic', 'The default was confirmed in the router interface. Exceptions are checked separately.');
    } else absent('ipv6Inbound', 'exposure', 'IPv6 inbound policy');
    if (a.ipv6 !== 'off' || readNumber(a.ipv6Openings) !== null) {
      reviewCount('ipv6Openings', 'Enabled IPv6 inbound exceptions', 'Review each permitted service and keep only the exceptions you need.');
    }
  }

  if (delegated) {
    add('dns', 'health', 'na', 'Router DNS', 'Use the upstream gateway to check the advertised or forwarded DNS configuration.');
  } else {
    const dns = {
      provider: ['info', 'Router uses automatic DNS', 'The router inherits DNS settings. DNS encryption was not verified.'],
      custom: ['info', 'Router uses a custom DNS server', 'A custom server is configured. Its IP address alone does not establish encryption.'],
      plain: ['info', 'Router reports unencrypted DNS', 'The reported router DNS mode is unencrypted.', 'Consider an encrypted mode supported by your router and DNS provider if you want to protect queries on the upstream path.'],
      encrypted: ['info', 'Router reports encrypted DNS', 'DoH or DoT is enabled in router settings. A device can still use its own DNS configuration.'],
    }[a.dns];
    if (dns) add('dns', 'health', ...dns);
    else absent('dns', 'health', 'Router DNS');
  }

  const mesh = {
    wired: ['info', 'Mesh uses a wired connection', 'The selected node was reported as using wired backhaul.'],
    good: ['info', 'Router rates the mesh link as good', 'The vendor interface reported a good wireless link for the selected point.'],
    weak: ['review', 'A mesh point has a weak link', 'The router or app rated this point’s wireless connection weak.', 'Try moving the point closer to the router, or use Ethernet if both devices support wired backhaul. Then check again.'],
    wireless: ['info', 'Mesh uses a wireless connection', 'Wireless backhaul was reported. The app did not confirm its quality.'],
    single: ['na', 'Mesh link quality', 'This setup has no mesh or extender.'],
  }[a.mesh];
  if (mesh) add('mesh', 'health', ...mesh);
  else absent('mesh', 'health', 'Mesh link quality');

  const rate = readNumber(a.uplink, 1, 1000000);
  if (rate !== null && rate <= 100 && a.uplinkExpected === 'yes') {
    add('uplink', 'health', 'review', 'A gigabit-capable link is running at 100 Mbps or less', 'The reported negotiated rate is ' + rate + ' Mbps and both ports support at least 1 Gbps.', 'Check both ends of the cable or try a known-good cable and port. Reread the negotiated rate afterward.');
  } else if (rate !== null) {
    add('uplink', 'health', 'info', 'Ethernet link rate recorded', 'The router reported ' + rate + ' Mbps on this link. This describes that link, not actual internet throughput.');
  } else absent('uplink', 'health', 'Ethernet link rate');

  if (a.cableConnection === 'operational') {
    add('cableConnection', 'health', 'info', 'Cable gateway reports an operational connection',
      'The gateway reported OK / Operational for its connection to the cable provider when you captured the page.',
      'If service drops intermittently, compare this row during the next interruption.');
  } else if (a.cableConnection === 'other') {
    add('cableConnection', 'health', 'review', 'Check the cable gateway’s connection state',
      'The gateway showed a different connectivity state when you captured the page.',
      'Recheck after the gateway finishes starting. If internet service is still interrupted, give your provider the exact Status and Comment and the time of the interruption.');
  }

  const weakClients = recorded.filter(device => {
    const signal = readNumber(device.signal, -120, -1);
    return device.connection !== 'ethernet' && signal !== null && signal <= -75;
  }).length;
  if (weakClients) {
    add('clientSignal', 'health', 'review', 'Review weak client Wi-Fi signal', weakClients + (weakClients === 1 ? ' listed client' : ' listed clients') + ' reported −75 dBm or weaker. This is a screening threshold and varies by device and use.', 'Recheck the affected client where it normally sits and compare it nearer its access point.');
  }

  for (const [id, observation] of Object.entries(collection)) {
    add('collected-' + id, 'health', 'info', observation.label, 'UniFi reported ' + observation.count + ' for the selected site. This describes its current configuration or status.');
  }

  const applicable = checks.filter(check => check.level !== 'na');
  const checked = applicable.filter(check => check.level !== 'unknown');
  return { checks, checked: checked.length, applicable: applicable.length, recorded, recognized, unfamiliar, unreviewed };
}

export function formatReport(guideName, report) {
  const summary = ['Home Network Audit — ' + guideName, report.checked + ' of ' + report.applicable + ' applicable checks had evidence.'];
  for (const level of Object.keys(statusNames)) {
    const entries = report.checks.filter(check => check.level === level);
    if (!entries.length) continue;
    summary.push('', statusNames[level].toUpperCase());
    for (const check of entries) {
      summary.push('• ' + check.title, '  ' + (check.id === 'equipment' ? 'Equipment details were recorded locally.' : check.evidence));
      if (check.action) summary.push('  ' + check.action);
    }
  }
  return summary.join('\n');
}
