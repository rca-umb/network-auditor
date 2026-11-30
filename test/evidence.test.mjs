import test from 'node:test';
import assert from 'node:assert/strict';
import { readEvidence, combineScreens, includeIdentity } from '../public/collection/evidence.mjs';
import { evaluate, formatReport } from '../public/audit.mjs';

test('Genie screenshots route by content and retain a readable gateway banner', () => {
  const page = 'C6300v2\nFirmware Version: V1.03.13\nUPnP Portmap Table\nUPnP Status: Enabled\nActive UPnP Mappings: 0';
  const result = readEvidence('genie', 'setup', [page]);
  assert.equal(result.section, 'exposure');
  assert.deepEqual(result.suggestions, { upnp: 'on', upnpMappings: '0' });
  assert.deepEqual(includeIdentity(result).suggestions, { model: 'C6300v2', firmware: 'V1.03.13', upnp: 'on', upnpMappings: '0' });
  const roster = 'Firmware Version: V2.0.0\nWired Devices\nIP Address MAC Address Device Name\nC6300v2';
  assert.equal(includeIdentity(readEvidence('genie', 'setup', [roster])).suggestions.model, undefined);
});

test('only explicit current channels are recorded under a main Wi-Fi band', () => {
  const text = 'Wireless Network (2.4GHz b/g/n)\nChannel: Auto   Current : 1\nMode: Up to 450 Mbps\nWireless Network (5GHz a/n/ac)\nChannel: 153 Current : 153';
  assert.deepEqual(readEvidence('genie', 'health', [text]).suggestions, { channel24: '1', channel5: '153' });
  assert.equal(readEvidence('genie', 'wireless', [text.replace('Current : 153', 'Current |\n: 153)')]).suggestions.channel5, '153');
  assert.deepEqual(readEvidence('genie', 'wireless', ['Guest Wireless Network Name\n' + text]).suggestions, {});
  assert.deepEqual(readEvidence('genie', 'wireless', [text, text.replace('Current : 153', 'Current : 36')]).ambiguous, ['channel5']);
});

test('batch imports keep independent readings and flag conflicting settings for review', () => {
  const readings = ['Firmware Version: V1.2.3', 'UPnP Status: Disabled', 'UPnP Status: Enabled'].map(text => readEvidence('other', 'setup', [text]));
  const combined = combineScreens(readings);
  assert.deepEqual(combined.suggestions, { firmware: 'V1.2.3' });
  assert.deepEqual(combined.ambiguous, ['upnp']);
});

test('report distinguishes a UPnP permission from its empty table and keeps equipment text local', () => {
  const report = evaluate({ answers: { model: 'private label', upnp: 'on', upnpMappings: '0' }, devices: [] });
  assert.match(report.checks.find(check => check.id === 'upnp').evidence, /no active mappings/i);
  assert.doesNotMatch(formatReport('Guide', report), /private label/);
});

test('an uncertain OCR security character requires review and copied text is left literal', () => {
  const screen = 'Security Mode:\nWPAS3-Personal';
  const read = (...layouts) => readEvidence('other', 'wireless', layouts, { screenshot: true });
  assert.deepEqual(readEvidence('other', 'wireless', [screen]).suggestions, {});
  assert.equal(read(screen).suggestions.wifi, 'wpa3');
  assert.deepEqual(combineScreens([read(screen)]).needsConfirmation, ['wifi']);
  assert.deepEqual(read('Guest Network\n' + screen).suggestions, {});
  assert.deepEqual(read(screen + '\nWPA2-Personal').suggestions, {});
  assert.ok(read(screen, 'Security Mode: WPA2-Personal').ambiguous.includes('wifi'));
});

test('cable connectivity describes the captured provider status without claiming measured speed', () => {
  const check = state => evaluate({ answers: { cableConnection: state }, devices: [] }).checks.find(item => item.id === 'cableConnection');
  assert.equal(check('operational').level, 'info');
  assert.match(check('other').action, /Status and Comment/);
  assert.equal(check('unavailable'), undefined);
});
