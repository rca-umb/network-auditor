// Screenshots contain pixels for form controls but usually no text for their state.
// Read only a small neighborhood next to an identified NETGEAR form label.
function screenLines(blocks) {
  const words = [];
  for (const block of blocks) {
    for (const paragraph of block.paragraphs ?? []) {
      for (const line of paragraph.lines ?? []) {
        for (const word of line.words ?? []) {
          if (word.text?.trim() && word.bbox) words.push(word);
        }
      }
    }
  }
  const mid = ({ bbox }) => (bbox.y0 + bbox.y1) / 2;
  const rows = [];
  for (const word of words.sort((a, b) => mid(a) - mid(b))) {
    const h = word.bbox.y1 - word.bbox.y0;
    const previous = rows.at(-1);
    if (previous && Math.abs(previous.y - mid(word)) < Math.max(2, h * .48)) previous.words.push(word);
    else rows.push({ y: mid(word), words: [word] });
  }
  const segments = [];
  for (const row of rows) {
    let segment;
    for (const word of row.words.sort((a, b) => a.bbox.x0 - b.bbox.x0)) {
      const last = segment?.at(-1)?.bbox;
      if (!last || word.bbox.x0 - last.x1 > 3 * Math.max(last.y1 - last.y0, word.bbox.y1 - word.bbox.y0)) {
        segment = [];
        segments.push(segment);
      }
      segment.push(word);
    }
  }
  return segments.map(words => ({ words, text: words.map(word => word.text).join(' ') }));
}

// Anti-aliased outlines can meet on the diagonal, especially on a scaled screenshot.
function measureComponent(seed, dark, seen, width, height) {
  const pending = [seed];
  seen[seed] = 1;
  let left = width, right = 0, top = height, bottom = 0;
  while (pending.length) {
    const position = pending.pop();
    const x = position % width, y = Math.floor(position / width);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
    for (let row = Math.max(0, y - 1); row <= Math.min(height - 1, y + 1); row++) {
      for (let col = Math.max(0, x - 1); col <= Math.min(width - 1, x + 1); col++) {
        const next = row * width + col;
        if (dark[next] && !seen[next]) {
          seen[next] = 1;
          pending.push(next);
        }
      }
    }
  }
  return { left, right, top, bottom };
}

function markAt(canvas, word, kind) {
  const { x0, y0, y1 } = word.bbox;
  const h = Math.max(5, y1 - y0);
  if (h > 80) return null;
  const x = Math.max(0, Math.floor(x0 - h * 3.2));
  const y = Math.max(0, Math.floor(y0 - h * .9));
  const w = Math.min(canvas.width - x, Math.ceil(x0 + h * 1.9 - x));
  const height = Math.min(canvas.height - y, Math.ceil(y1 + h * .9 - y));
  if (w < 7 || height < 7) return null;
  const { data } = canvas.getContext('2d').getImageData(x, y, w, height);
  const dark = new Uint8Array(w * height);
  // Light grey outlines can occupy less than a pixel at browser zoom levels.
  // Use the local background so grey panel fill does not become part of the mark.
  const corners = [0, w - 1, w * (height - 1), w * height - 1];
  const lights = corners.map(p => (data[4 * p] + data[4 * p + 1] + data[4 * p + 2]) / 3).sort((a, b) => a - b);
  const threshold = Math.min(230, lights[2] - 16);

  for (let p = 0; p < dark.length; p++) {
    const i = p * 4;
    dark[p] = (data[i] + data[i + 1] + data[i + 2]) / 3 < threshold;
  }
  const seen = new Uint8Array(dark.length);
  const candidates = [];
  for (let seed = 0; seed < dark.length; seed++) {
    if (!dark[seed] || seen[seed]) continue;
    const { left, right, top, bottom } = measureComponent(seed, dark, seen, w, height);
    const width = right - left + 1, size = bottom - top + 1;
    if (left === 0 || top === 0 || right === w - 1 || bottom === height - 1) continue;
    if (size < Math.max(7, h * .62) || size > h * 2.05 || width / size < .8 || width / size > 1.23) continue;
    if (Math.abs(y + (top + bottom) / 2 - (y0 + y1) / 2) > h * .47) continue;
    const gap = x0 - (x + right);
    // OCR sometimes includes the mark in the bounding box of the first word.
    const merged = Math.abs(x + left - x0) <= Math.max(2, h * .18);
    if ((gap < -1 || gap > 1.7 * h) && !merged) continue;
    let ink = 0, blue = 0, core = 0, coreArea = 0;
    let minRed = 255, maxRed = 0;
    for (let b = top; b <= bottom; b++) {
      for (let a = left; a <= right; a++) {
        const p = b * w + a, i = p * 4;
        const dx = (a - left + .5) / width, dy = (b - top + .5) / size;
        if (dark[p]) ink++;
        if (data[i + 2] - data[i] > 65 && data[i + 2] > 118 && data[i + 1] > data[i] + 12) blue++;
        if (dx > .25 && dx < .75 && dy > .25 && dy < .75) {
          coreArea++;
          core += dark[p];
          minRed = Math.min(minRed, data[i]);
          maxRed = Math.max(maxRed, data[i]);
        }
      }
    }
    const near = (u, v) => {
      const a = left + Math.round(u * (width - 1)), b = top + Math.round(v * (size - 1));
      return dark[b * w + a];
    };
    // JPEG and fractional scaling can shift the outermost pixel away from
    // the midpoint. Require evidence at the center region of all four edges.
    const middle = [.35, .42, .5, .58, .65];
    if (!coreArea || !middle.some(i => near(i, 0) || near(i, .08)) ||
      !middle.some(i => near(i, 1) || near(i, .92)) ||
      !middle.some(i => near(0, i) || near(.08, i)) ||
      !middle.some(i => near(1, i) || near(.92, i))) continue;
    const area = width * size;
    // A downsampled white tick can be pale blue throughout. Its contrast
    // against the surrounding blue still distinguishes it from a solid box.
    const tintedMark = blue / area > .26 && maxRed - minRed > 80;
    if ((ink / area > .95 && !tintedMark) || ink / area < .13) continue;
    // The outer silhouette stays stable for both filled and hollow controls:
    // circles have short caps, rounded boxes have nearly full-width caps.
    const span = (horizontal, reverse) => {
      const length = horizontal ? width : size;
      const edge = reverse ? .93 : .07;
      let min = length, max = -1;
      for (let i = 0; i < length; i++) {
        const position = i / (length - 1);
        if (horizontal ? near(position, edge) : near(edge, position)) {
          min = Math.min(i, min);
          max = Math.max(i, max);
        }
      }
      return (max - min + 1) / length;
    };
    const capWidth = (span(true, false) + span(true, true) + span(false, false) + span(false, true)) / 4;
    if (kind === 'radio' && capWidth > .76) continue;
    if (kind === 'checkbox' && capWidth < .66) continue;
    let state = null;
    if (blue / area > .26 && ink / area > .40 && (ink < area - 2 || tintedMark)) state = true;
    else if (core / coreArea < .025 && ink / area < .56) state = false;
    else if (core / coreArea > .13 && core / coreArea < .95 && ink / area < .84 && blue / area < .03) state = true;
    if (state !== null) candidates.push({ state, x: x + (left + right) / 2, y: y + (top + bottom) / 2, size });
  }
  return candidates.length === 1 ? candidates[0] : null;
}

const checkboxLabels = [
  { match: /enable guest network\b/i, start: /enable/i, key: 'guest' },
  { match: /allow guests to see each other and access my local network\b/i, start: /allow/i, key: 'access' },
  { match: /turn upnp on\b/i, start: /turn/i, key: 'upnp' },
];

const guestForm = /enable guest network|guest network settings|guest wireless network name|(?:security options|wireless network[^)]*\))\s*[-–]?\s*profile/i;
const wirelessBand = /wireless network\s*\(\s*(2[.,]4|5|6)\s*ghz/i;

export function readGenieControls(canvas, blocks, stage, pageText = '') {
  if (!['wireless', 'exposure'].includes(stage)) return '';
  const lines = screenLines(blocks);
  const result = [];
  const guestPage = guestForm.test(pageText) || lines.some(line => guestForm.test(line.text));
  const bands = new Set(lines.map(line => line.text.match(wirelessBand)?.[1]).filter(Boolean));
  const mainPage = bands.size || lines.some(line => /wireless (?:setup|settings)|main wi-?fi/i.test(line.text));
  const groups = [];
  const serviceTypes = [];
  const checkboxStates = new Map();
  let group;
  for (const line of lines) {
    for (const label of checkboxLabels) {
      if ((stage === 'exposure') !== (label.key === 'upnp') || !label.match.test(line.text)) continue;
      const first = line.words.find(word => label.start.test(word.text));
      const mark = first && markAt(canvas, first, 'checkbox');
      if (!checkboxStates.has(label.key)) checkboxStates.set(label.key, []);
      checkboxStates.get(label.key).push(mark?.state);
    }
    if (stage === 'exposure') {
      const type = line.text.match(/^[^a-z0-9]{0,3}(?:o ?)?port (forwarding|triggering)$/i);
      if (type) {
        const word = line.words.find(word => /port/i.test(word.text));
        const mark = word && markAt(canvas, word, 'radio');
        serviceTypes.push({ name: type[1].toLowerCase(), mark });
      }
    }
    if (stage !== 'wireless' || guestPage || !mainPage) continue;
    if (/^security options\s*:?$/i.test(line.text.trim())) {
      group = [];
      groups.push(group);
      continue;
    }
    if (!group) continue;
    const index = line.words.findIndex(word => /(?:none|wpa[23]?(?:-|$)|wep\b)/i.test(word.text));
    if (index < 0) continue;
    const first = line.words[index];
    const match = first.text.match(/none|wpa|wep/i);
    if (!match || match.index > 3) continue;
    const security = [first.text.slice(match.index), ...line.words.slice(index + 1).map(word => word.text)].join(' ');
    const mark = markAt(canvas, first, 'radio');
    group.push({ security, mark });
  }
  if (groups.length && groups.length >= bands.size) {
    const selected = [];
    for (const options of groups) {
      const active = options.filter(option => option.mark?.state);
      if (active.length !== 1 || !options.some(option => option.mark?.state === false) || options.some(option => !option.mark)) continue;
      const { x, size } = active[0].mark;
      if (options.some(option => Math.abs(x - option.mark.x) > size * .65)) continue;
      selected.push(active[0].security);
    }
    if (selected.length === groups.length) {
      for (const value of selected) result.push('Main Wi-Fi Security: ' + value);
    }
  }
  if (serviceTypes.length === 2) {
    const [a, b] = serviceTypes;
    const sameColumn = a.mark && b.mark && Math.abs(a.mark.x - b.mark.x) < a.mark.size * .65;
    const adjacent = sameColumn && b.mark.y - a.mark.y < a.mark.size * 4;
    if (a.name !== b.name && adjacent && a.mark.state !== b.mark.state) {
      const active = a.mark.state ? a : b;
      result.push(active.name === 'forwarding' ? 'Port Forwarding selected' : 'Port Triggering selected');
    } else if (a.name !== b.name) {
      result.push('Port service type unconfirmed');
    }
  }
  for (const [key, states] of checkboxStates) {
    if (states.includes(undefined) || (key !== 'upnp' && states.length < bands.size)) continue;
    const label = { guest: 'Guest Network Enabled', access: 'Guest Access to Local Network', upnp: 'UPnP Status' }[key];
    for (const state of new Set(states)) result.push(label + ': ' + (state ? 'Enabled' : 'Disabled'));
  }
  return result.join('\n');
}
