import { guides } from '../public/guides/index.mjs';
import { collectionProfiles } from '../public/collection/profiles.mjs';
import { portalAccess } from '../public/guides/portal.mjs';
import { stages, fields } from '../public/audit.mjs';

const row = (id, label, text, value = text) => ({id, label, text, value});
const result = guides.map(({id, name}, index) => {
  const { labels = {}, screens = {} } = collectionProfiles[id] ?? {};
  const version = id === 'starlink' ? '2025.1.2' : 'V' + (1 + index % 4) + '.2.' + (3 + index % 5);
  const samples = [
    row('firmware', labels.firmware?.[0] ?? 'Installed Firmware Version', version),
    row('clientCount', labels.clientCount?.[0] ?? 'Online Device Count', String(4 + index % 4)),
    ['nighthawk','orbi','genie'].includes(id)
      ? row('wifi', 'Security Options', 'WPA2-PSK [AES]', 'wpa2')
      : row('wifi', labels.wifi?.[0] ?? 'Main Wi-Fi Security', 'WPA3-Personal', 'wpa3'),
    labels.upnp ? row('upnp', labels.upnp[0], 'Disabled', 'off')
      : labels.remoteAdmin ? row('remoteAdmin', labels.remoteAdmin[0], 'Disabled', 'off')
        : row('forwards', labels.forwards?.[0] ?? 'Enabled Port Forwards', '0'),
    labels.mesh ? row('mesh', labels.mesh[0], 'Good', 'good')
      : labels.dnsEncrypted ? row('dns', labels.dnsEncrypted[0], 'Enabled', 'encrypted')
        : labels.dns ? row('dns', labels.dns[0], 'Automatic', 'provider')
          : row('uplink', labels.uplink?.[0] ?? 'Ethernet Link Speed', '1 Gbps', '1000'),
  ];
  return { id, name, source: portalAccess[id]?.source ?? null, samples: samples.map((scenario, i) => {
    const stage = stages[i];
    const field = fields[stage.id].find(field => field.id === scenario.id);
    return {...scenario, stage: stage.title, stageId: stage.id, path: screens[stage.id] ?? null,
      field: field.label, displayValue: field.options?.find(([key])=>key===scenario.value)?.[1] ?? scenario.value};
  })};
});
console.log(JSON.stringify(result));
