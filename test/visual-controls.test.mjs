import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readGenieControls } from '../public/collection/visual-controls.mjs';

function form(rows) {
  const width = 560, height = 24 * rows.length + 20;
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
  const lines = rows.map(([text, shape, selected], index) => {
    const y = 16 + index * 24;
    if (shape) {
      // Reproduce the light border, filled blue selection, and light center at
      // the size used by the C6300v2 screen. Use no client-identifying data.
      for (let dx = -8; dx <= 8; dx++) {
        for (let dy = -8; dy <= 8; dy++) {
          const distance = Math.hypot(dx, dy);
          const radius = shape === 'radio' ? distance : Math.max(Math.abs(dx), Math.abs(dy));
          const tick = (dx >= -5 && dx <= -1 && Math.abs(dy - dx - 4) <= 1) ||
            (dx >= -1 && dx <= 5 && Math.abs(dy + dx - 2) <= 1);
          const highlight = shape === 'radio' ? distance <= 2 : tick;
          if (radius > 8 || (selected && highlight && shape !== 'compressed') || (!selected && radius < 6.5)) continue;
          const offset = ((y + dy) * width + 29 + dx) * 4;
          const fill = selected ? [0, 122, 255, 255] : [155, 155, 155, 255];
          pixels.set(shape === 'compressed' && highlight ? [158, 192, 227, 255] : fill, offset);
        }
      }
    }
    let x = 43;
    const words = text.split(' ').map(word => {
      const bbox = { x0: x, x1: x + 7 * word.length, y0: y - 6, y1: y + 6 };
      x = bbox.x1 + 4;
      return { text: word, bbox, confidence: 95 };
    });
    return { words };
  });
  const canvas = {
    width, height,
    getContext() {
      return { getImageData(x, y, w, h) {
        const data = new Uint8ClampedArray(w * h * 4);
        for (let i = 0; i < h; i++) {
          const start = ((y + i) * width + x) * 4;
          data.set(pixels.subarray(start, start + w * 4), i * w * 4);
        }
        return { data };
      } };
    },
  };
  return [canvas, [{ paragraphs: [{ lines }] }]];
}

const options = [
  ['Security Options'],
  ['None', 'radio', false],
  ['WPA2-PSK [AES]', 'radio', true],
  ['WPA-PSK [TKIP] + WPA2-PSK [AES]', 'radio', false],
];

test('radio state comes from aligned visible marks on a main Wi-Fi form', () => {
  const read = rows => readGenieControls(...form(rows), 'wireless');
  assert.match(read([['Wireless Setup'], ...options]), /Main Wi-Fi Security: WPA2-PSK \[AES\]/);
  const open = options.map(([text, kind]) => [text, kind, text === 'None']);
  assert.match(read([['Wireless Setup'], ...open]), /Main Wi-Fi Security: None/);
  assert.equal(read([['Guest Network Settings'], ...options]), '');
  assert.equal(readGenieControls(...form([['Wireless Setup'], ...options]), 'wireless', 'Security Options - Profile'), '');
  assert.equal(read([['Wireless Network (2.4GHz b/g/n)'], ...options, ['Wireless Network (5GHz a/n/ac)']]), '');
  assert.equal(read(options), '');
  assert.equal(read([['Wireless Setup'], ...options.map(([text]) => [text])]), '');
  assert.equal(read([['Wireless Setup'], ...options.slice(0, 2), ...options.slice(2).map(([text, kind]) => [text, kind, true])]), '');
});

test('guest network state and access use their own boxes independently from broadcasting', () => {
  const rows = [
    ['Guest Network Settings'],
    ['Enable Guest Network', 'checkbox', false],
    ['Enable SSID Broadcast', 'checkbox', true],
    ['Allow guests to see each other and access my local network', 'checkbox', false],
    ...options,
  ];
  assert.equal(readGenieControls(...form(rows), 'wireless'), 'Guest Network Enabled: Disabled\nGuest Access to Local Network: Disabled');
  const mixedBands = [
    ['Guest Network Settings'],
    ['Wireless Network (2.4GHz b/g/n)'],
    ['Enable Guest Network', 'checkbox', true],
    ['Wireless Network (5GHz a/n/ac)'],
    ['Enable Guest Network', 'checkbox', false],
  ];
  assert.equal(readGenieControls(...form(mixedBands), 'wireless'), 'Guest Network Enabled: Enabled\nGuest Network Enabled: Disabled');
  assert.equal(readGenieControls(...form(mixedBands.slice(0, -1)), 'wireless'), '');
});

test('UPnP and the forwarding tab report checked, unchecked and missing marks separately', () => {
  const read = rows => readGenieControls(...form(rows), 'exposure');
  assert.equal(read([['Turn UPnP On', 'checkbox', true]]), 'UPnP Status: Enabled');
  assert.equal(read([['Turn UPnP On', 'compressed', true]]), 'UPnP Status: Enabled');
  assert.equal(read([['Turn UPnP On', 'checkbox', false]]), 'UPnP Status: Disabled');
  assert.equal(read([['Turn UPnP On']]), '');
  assert.equal(read([['Port Forwarding', 'radio', false], ['Port Triggering', 'radio', true]]), 'Port Triggering selected');
  assert.equal(read([['Port Forwarding'], ['Port Triggering']]), 'Port service type unconfirmed');
});
