import { stages } from '../audit.mjs';
import { mergeImportedDevices, parseRouterLayouts, wifiSecurity } from './parse.mjs';
import { collectionProfiles } from './profiles.mjs';
import { detectNetgearStage } from './netgear.mjs';

function genieBanner(text) {
  if (!text) return '';
  const header = text.split(/\r?\n/).slice(0, 24).join('\n')
    .split(/(?:wired devices|wireless devices|wireless setup|guest network settings|portmap table|security options|access control\s*:)/i)[0];
  return /(?:^|\s)C6300v2(?:\s|$)/im.test(header) && /firmware version/i.test(header) ? header : '';
}

function genieDetails(texts, section) {
  const readings = new Map();
  function add(key, value) {
    if (!readings.has(key)) readings.set(key, new Set());
    readings.get(key).add(value);
  }
  for (const text of texts) {
    if (!text) continue;
    if (section === 'setup' && genieBanner(text)) add('model', 'C6300v2');
    if (section !== 'wireless' || /enable guest network|guest wireless network name|security options\s*[-–]\s*profile/i.test(text)) continue;
    let band;
    const lines = text.split(/\r?\n/);
    for (const [index, line] of lines.entries()) {
      const header = line.match(/wireless network\s*\(\s*(2[.,]4|5)\s*ghz/i);
      if (header) band = header[1] === '5' ? 'channel5' : 'channel24';
      const channel = line.match(/\bcurrent\s*:\s*(\d{1,3})\b/i) ||
        (/\bcurrent[\s|]*$/i.test(line) && (lines[index + 1] ?? '').match(/^\s*:\s*(\d{1,3})[\s)|]*$/));
      if (!band || !channel) continue;
      const value = Number(channel[1]);
      if ((band === 'channel24' && value >= 1 && value <= 14) || (band === 'channel5' && value >= 32 && value <= 177)) add(band, String(value));
    }
  }
  return readings;
}

// Tesseract sometimes reads the 3 in a WPA3 status value as "S3". Only
// consider that reading on a labeled status row, then ask for explicit review.
function recoverSecurityMode(guide, layouts, result) {
  const corrected = [];
  for (const text of layouts) {
    if (!text || /\bguest\b|smart home|\biot\b|security options/i.test(text)) continue;
    const lines = text.split(/\r?\n/);
    if (lines.some(line => wifiSecurity(line.trim().replace(/^[○◉●•]\s*/, '')))) continue;
    const status = /^(\s*(?:(?:main|primary) wi-fi security|(?:wi-fi )?security mode|authentication (?:method|type)|security (?:protocol|type)|wi-fi encryption|wpa (?:mode|version))\s*:?\s*)WPAS3([- ](?:personal|sae))\s*$/gim;
    const repaired = text.replace(status, '$1WPA3$2');
    if (repaired !== text) corrected.push(repaired);
  }
  if (!corrected.length) return;
  const verified = parseRouterLayouts(guide, 'wireless', [...layouts, ...corrected]);
  if (verified.ambiguous.includes('wifi')) {
    delete result.suggestions.wifi;
    if (!result.ambiguous.includes('wifi')) result.ambiguous.push('wifi');
  } else if (!result.suggestions.wifi && !result.ambiguous.includes('wifi') && verified.suggestions.wifi === 'wpa3') {
    result.suggestions.wifi = verified.suggestions.wifi;
    result.needsConfirmation = ['wifi'];
  }
}

export function readEvidence(guide, stage, layouts, { screenshot = false } = {}) {
  const detected = collectionProfiles[guide].netgearTable && detectNetgearStage(layouts.filter(Boolean).join('\n'), null);
  const section = detected || stage;
  const read = id => {
    const parsed = parseRouterLayouts(guide, id, layouts);
    if (collectionProfiles[guide].netgearTable) {
      for (const [key, values] of genieDetails(layouts, id)) {
        if (parsed.suggestions[key]) values.add(parsed.suggestions[key]);
        if (values.size > 1) {
          delete parsed.suggestions[key];
          parsed.ambiguous.push(key);
        } else if (!parsed.ambiguous.includes(key)) [parsed.suggestions[key]] = values;
      }
    }
    if (screenshot && id === 'wireless') recoverSecurityMode(guide, layouts, parsed);
    return { ...parsed, section: id };
  };
  const hasEvidence = result => Object.keys(result.suggestions).length || result.devices.length || result.ambiguous.length;
  const result = read(section);
  if (detected && section !== 'setup') {
    const banner = layouts.map(genieBanner).filter(Boolean);
    if (banner.length) result.identity = readIdentity(banner, guide);
  }
  if (detected || hasEvidence(result) || !result.readableLines) return result;
  const others = stages.filter(item => item.id !== section).map(item => read(item.id)).filter(hasEvidence);
  return others.length === 1 ? others[0] : result;
}

function readIdentity(layouts, guide) {
  const banner = parseRouterLayouts(guide, 'setup', layouts);
  const identity = { model: 'C6300v2' };
  if (banner.suggestions.firmware) identity.firmware = banner.suggestions.firmware;
  return identity;
}

// Include the recurring gateway banner after OCR has finished its search for this page's settings.
export function includeIdentity(result) {
  if (!result.identity) return result;
  return { ...result, suggestions: { ...result.identity, ...result.suggestions } };
}

export function combineScreens(readings) {
  const suggestions = {};
  const devices = [];
  const ambiguous = new Set();
  const needsConfirmation = new Set();
  let readableLines = 0;
  for (const result of readings) {
    readableLines += result.readableLines ?? 0;
    mergeImportedDevices(devices, result.devices);
    for (const key of result.ambiguous) ambiguous.add(key);
    for (const key of result.needsConfirmation ?? []) needsConfirmation.add(key);
    for (const [key, value] of Object.entries(result.suggestions)) {
      if (Object.hasOwn(suggestions, key) && suggestions[key] !== value) ambiguous.add(key);
      else suggestions[key] = value;
    }
  }
  for (const key of ambiguous) delete suggestions[key];
  return { suggestions, devices, ambiguous: [...ambiguous], needsConfirmation: [...needsConfirmation], readableLines };
}
