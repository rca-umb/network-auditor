import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { emptyAudit, evaluate, fields, formatReport, parseDeviceNames, readNumber, stages } from '../public/audit.mjs';
import { guides, other } from '../public/guides/index.mjs';

function audit(answers = {}, devices = []) {
  return evaluate({ answers, devices });
}

function check(result, id) {
  return result.checks.find(finding => finding.id === id);
}

test('router guides cover each audit stage and point to valid form fields', () => {
  assert.deepEqual(guides.map(guide => guide.id).sort(), [
    'archer', 'arris', 'asus', 'att', 'centurylink', 'cox', 'deco', 'eero', 'fritz', 'genie', 'linksys',
    'nest', 'nighthawk', 'orbi', 'other', 'spectrum', 'starlink', 'tmobile', 'unifi',
    'verizon', 'verizon5g', 'xfinity',
  ]);
  for (const guide of guides) {
    for (const stage of stages) assert.ok(guide[stage.id].length, guide.id + ' ' + stage.id);
    if (guide !== other) assert.ok(guide.sources.length, guide.id + ' official sources');
    assert.ok(guide.sources.every(([, href]) => href.startsWith('https://')));
    for (const [stage, preferred] of Object.entries(guide.preferred ?? {})) {
      const fieldIds = fields[stage].map(field => field.id);
      assert.ok(preferred.every(id => fieldIds.includes(id)), guide.id + ' ' + stage);
    }
  }
});

test('an empty audit gives zero coverage and no passes', () => {
  const result = evaluate(emptyAudit());
  assert.equal(result.checked, 0);
  assert.equal(result.applicable, result.checks.length);
  assert.ok(result.checks.every(finding => finding.level === 'unknown'));
  assert.equal(check(result, 'forwards').level, 'unknown');
});

test('zero forwards is recorded separately from a blank mapping count', () => {
  const result = audit({ forwards: '0', upnp: 'on', upnpMappings: '' });
  assert.equal(check(result, 'forwards').level, 'pass');
  assert.equal(check(result, 'upnpMappings').level, 'unknown');
  assert.equal(check(result, 'upnp').level, 'review');
});

test('conflicting UPnP observations prompt a recheck', () => {
  const result = audit({ upnp: 'off', upnpMappings: '1' });
  assert.equal(check(result, 'upnp').level, 'review');
  assert.match(check(result, 'upnp').evidence, /setting was reported off/);
  assert.match(check(result, 'upnpMappings').evidence, /Public reachability was not checked/);
});

test('unavailable or merely configured evidence is distinguished from a live measurement', () => {
  const result = audit({ guest: 'on', guestAccess: 'isolated', dns: 'custom', wps: 'unavailable' });
  assert.match(check(result, 'guestAccess').evidence, /Live device reachability was not tested/);
  assert.match(check(result, 'dns').evidence, /does not establish encryption/);
  assert.equal(check(result, 'wps').level, 'unknown');
  assert.match(check(result, 'wps').evidence, /unavailable/);
});

test('bridge or access point does not inherit old gateway conclusions', () => {
  const result = audit({ role: 'bridge', remoteAdmin: 'off', dmz: 'on', dns: 'encrypted' });
  assert.equal(check(result, 'gatewayExposure').level, 'na');
  assert.equal(check(result, 'dns').level, 'na');
  assert.equal(check(result, 'remoteAdmin'), undefined);
  assert.notEqual(check(result, 'role').level, 'pass');
});

test('IPv6 default allow is prioritized only when IPv6 internet access is confirmed', () => {
  assert.equal(check(audit({ ipv6Inbound: 'allow' }), 'ipv6Inbound').level, 'review');
  assert.equal(check(audit({ ipv6Inbound: 'allow', ipv6: 'on' }), 'ipv6Inbound').level, 'fix');
  assert.equal(check(audit({ ipv6Inbound: 'allow', ipv6: 'off' }), 'ipv6Inbound').level, 'na');
});

test('older encryption and confirmed weak links get different priorities', () => {
  const result = audit({ wifi: 'legacy', iotBoundary: 'allowed', uplink: '100', uplinkExpected: 'yes', mesh: 'weak' });
  assert.equal(check(result, 'wifi').level, 'fix');
  assert.equal(check(result, 'iotBoundary').level, 'review');
  assert.equal(check(result, 'uplink').level, 'review');
  assert.equal(check(result, 'mesh').level, 'review');
  assert.equal(check(audit({ uplink: '100', uplinkExpected: 'no' }), 'uplink').level, 'info');
});

test('device review retains recorded details and shareable summary omits labels', () => {
  const result = audit({ clientCount: '3' }, [
    { name: 'Private label', review: 'unfamiliar', connection: '5', signal: '-80', node: 'Private node' },
    { name: 'Other device', review: 'known', connection: 'ethernet', signal: '-90' },
    { name: 'Pending review', review: '' },
  ]);
  assert.equal(result.unfamiliar, 1);
  assert.equal(result.unreviewed, 1);
  assert.equal(check(result, 'clientSignal').level, 'review');
  assert.match(check(result, 'clientSignal').evidence, /^1 listed/);
  assert.doesNotMatch(formatReport('Archer', result), /Private label|Private node|Pending review|Other device/);
});

test('pasted names are trimmed, deduplicated, and limited to a bounded list', () => {
  assert.deepEqual(parseDeviceNames('  Tablet \r\n\nConsole\t192.168.1.10\nTablet'), ['Tablet', 'Console']);
  assert.equal(parseDeviceNames(Array.from({ length: 110 }, (_, i) => 'Device ' + i).join('\n')).length, 100);
});

test('numeric observations reject missing, out-of-range and non-integer values', () => {
  assert.equal(readNumber('', 0), null);
  assert.equal(readNumber(undefined), null);
  assert.equal(readNumber('2.5'), null);
  assert.equal(readNumber('-1'), null);
  assert.equal(readNumber('10001'), null);
  assert.equal(readNumber('0'), 0);
  assert.equal(readNumber('-70', -120, -1), -70);
});

test('Cloudflare and standalone page prohibit data submits and outbound connection APIs', async () => {
  const strings = await Promise.all(['../public/_headers', '../public/index.html'].map(path => readFile(new URL(path, import.meta.url), 'utf8')));
  for (const source of strings) {
    assert.match(source, /connect-src 'none'/);
    assert.match(source, /form-action 'none'/);
  }
  const app = await readFile(new URL('../public/app.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /\b(?:fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB)\b/);
});
