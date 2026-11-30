// The classic genie UI draws a grey grid beneath a named Portmap Table and a
// full-width cyan divider below it. Require both boundaries before counting.
function ocrRows(blocks) {
  const words = [];
  for (const block of blocks ?? []) {
    for (const paragraph of block.paragraphs ?? []) {
      for (const line of paragraph.lines ?? []) {
        for (const { text, bbox, confidence } of line.words ?? []) {
          if (bbox && confidence >= 25 && text.trim()) words.push({ text, ...bbox, y: (bbox.y0 + bbox.y1) / 2 });
        }
      }
    }
  }
  const rows = [];
  for (const word of words.sort((a, b) => a.y - b.y)) {
    const last = rows.at(-1);
    if (last && Math.abs(last.y - word.y) <= Math.max(2, (word.y1 - word.y0) * .55)) last.words.push(word);
    else rows.push({ y: word.y, words: [word] });
  }
  for (const row of rows) row.words.sort((a, b) => a.x0 - b.x0);
  return rows;
}

const grey = (r, g, b) => r >= 45 && r <= 185 && Math.max(r, g, b) - Math.min(r, g, b) < 22;
const cyan = (r, g, b) => g > r + 40 && b > r + 60 && b >= g - 12;

function tableGrid(canvas, anchor, requireCyan) {
  const scale = Math.max(6, anchor.y1 - anchor.y0);
  const left = Math.max(0, Math.floor(anchor.x0 - scale * 3));
  const top = Math.max(0, Math.floor(anchor.y1));
  const width = canvas.width - left;
  const height = Math.min(canvas.height - top, Math.ceil(90 * scale));
  if (width < 12 * scale || height < 2 * scale) return null;
  const { data } = canvas.getContext('2d').getImageData(left, top, width, height);
  const matches = (x, y, color) => {
    const i = (y * width + x) * 4;
    return color(data[i], data[i + 1], data[i + 2]);
  };

  let grid;
  // Locate the top border next to the title, independent of page zoom or position.
  for (let y = 0; y < Math.min(height, Math.ceil(1.35 * scale)) && !grid; y++) {
    let start = -1;
    for (let x = 0; x < width; x++) {
      if (matches(x, y, grey)) {
        if (start < 0) start = x;
      } else if (start >= 0) {
        if (x - start > 12 * scale && Math.abs(start + left - anchor.x0) < 2.5 * scale) {
          grid = { start, end: x - 1, y };
          break;
        }
        start = -1;
      }
    }
  }
  if (!grid) return null;
  function isRule(y, color) {
    const samples = 50;
    let hit = 0;
    for (let i = 0; i < samples; i++) {
      const x = Math.round(grid.start + (i + .5) / samples * (grid.end - grid.start));
      if (matches(x, y, color)) hit++;
    }
    return hit >= samples - 1;
  }
  const edges = [grid.y];
  let divider = -1;
  let inRule = true;
  for (let y = grid.y + 1; y < height; y++) {
    if (isRule(y, cyan)) { divider = y; break; }
    if (!requireCyan && edges.length >= 2 && y - edges.at(-1) > 3 && !matches(grid.start, y, grey) && !matches(grid.end, y, grey)) break;
    const current = isRule(y, grey);
    if (current && !inRule) edges.push(y);
    inRule = current;
  }
  if (edges.length < 2 || (requireCyan && (divider < 0 || divider - edges.at(-1) > 1.5 * scale))) return null;
  // Reject filled/obliterated rows and headings whose top edge was clipped.
  const headerHeight = edges[1] - edges[0];
  if (headerHeight < .85 * scale || headerHeight > 3.2 * scale) return null;
  const interior = Math.round(edges[0] + headerHeight * .45);
  const columns = [grid.start + left];
  let inSeparator = false;
  for (let x = grid.start + 2; x < grid.end - 2; x++) {
    const vertical = matches(x, interior, grey) && matches(x, edges[0] + 3, grey) && matches(x, edges[1] - 3, grey);
    if (vertical && !inSeparator) columns.push(x + left);
    inSeparator = vertical;
  }
  columns.push(grid.end + left);
  if (columns.length < 5 || edges.some((edge, index) => index > 0 && edge - edges[index - 1] < .8 * scale)) return null;
  return { columns, edges: edges.map(y => y + top), scale };
}

// Remove grid lines and enlarge cell text for OCR. Read only the columns needed
// for the audit. Preserve row counts and discard any uncertain read.
async function readColumn(canvas, grid, index, readText, privateNames = false) {
  if (!readText) return [];
  const { columns, edges, scale } = grid;
  const width = columns[index + 1] - columns[index] - 6;
  if (width < 8 || edges.length > 102) return [];
  const zoom = Math.min(3, Math.max(1, 32 / scale));
  const rowHeight = Math.ceil(Math.max(...edges.slice(1).map((y, i) => y - edges[i])) * zoom + 10);
  const cropWidth = Math.ceil(width * zoom) + 16;
  const cropHeight = rowHeight * (edges.length - 1);
  if (cropWidth * cropHeight > 5000000) return [];
  const crop = document.createElement('canvas');
  crop.width = cropWidth;
  crop.height = cropHeight;
  try {
    const ctx = crop.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, crop.width, crop.height);
    for (let i = 0; i < edges.length - 1; i++) {
      const height = edges[i + 1] - edges[i] - 5;
      if (height < 4) return [];
      if (privateNames && i > 0) {
        const y = Math.floor((edges[i] + edges[i + 1]) / 2);
        const { data } = canvas.getContext('2d').getImageData(columns[index] + 3, y, width, 1);
        let run = 0;
        for (let pixel = 0; pixel < data.length; pixel += 4) {
          run = Math.max(data[pixel], data[pixel + 1], data[pixel + 2]) < 45 ? run + 1 : 0;
          if (run > Math.max(18, scale * 2)) return [];
        }
      }
      ctx.drawImage(canvas, columns[index] + 3, edges[i] + 3, width, height,
        8, i * rowHeight + 5, Math.ceil(width * zoom), Math.ceil(height * zoom));
    }
    const lines = (await readText(crop)).trim().split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    return lines.length === edges.length - 1 ? lines : [];
  } finally {
    crop.width = crop.height = 0;
  }
}

async function tableCount(canvas, grid, rows, kind, readText) {
  const { columns, edges } = grid;
  const count = edges.length - 2;
  if (!count) return 0;
  const states = [];
  for (let index = 2; index < edges.length; index++) {
    const body = rows.filter(row => row.y > edges[index - 1] && row.y < edges[index])
      .flatMap(row => row.words.filter(word => word.x0 >= columns[0] - 1 && word.x1 <= columns.at(-1) + 1))
      .map(word => word.text).join(' ');
    if (kind === 'upnp') {
      states.push(body.match(/^[^\w]*(yes|no|active|inactive)\b.*\b(?:tcp|udp)\b/i)?.[1].toLowerCase());
    } else {
      states.push(/(?:^|\s)\d{1,4}\s+\S.+?\s+\d{1,5}(?:[-~]\d{1,5})?(?:\s|$)/.test(body) ? 'rule' : null);
    }
  }
  if (states.every(Boolean)) return kind === 'upnp' ? states.filter(v => v === 'yes' || v === 'active').length : count;
  if (kind === 'upnp') {
    const [heading, ...values] = await readColumn(canvas, grid, 0, readText);
    if (/^active$/i.test(heading) && values.length === count && values.every(v => /^(yes|no|active|inactive)$/i.test(v))) {
      return values.filter(v => /^(yes|active)$/i.test(v)).length;
    }
  } else {
    // Some versions place an untitled radio-button cell before the row numbers.
    for (const i of [0, 1]) {
      const [heading, ...numbers] = await readColumn(canvas, grid, i, readText);
      if (/^[#№]$/.test(heading ?? '') && numbers.length === count && numbers.every((n, index) => n === String(index + 1))) return count;
    }
    const portColumn = columns.length - 3;
    const [heading, ...ports] = await readColumn(canvas, grid, portColumn, readText);
    if (/^internal port$/i.test(heading) && ports.length === count && ports.every(v => /^\d{1,5}(?:[-~]\d{1,5})?$/.test(v))) return count;
  }
  return null;
}

export async function genieTableLayout(canvas, blocks, stage, readText, controls = '') {
  if (stage !== 'exposure' && stage !== 'devices') return '';
  const rows = ocrRows(blocks);
  // The shared form also displays a Port Triggering view. When both radio
  // labels are visible, the selected control determines which count is valid.
  const rowLabels = rows.map(row => row.words.map(word => word.text).join(' '));
  const hasServicePicker = rowLabels.some(line => /\bport forwarding$/i.test(line)) &&
    rowLabels.some(line => /\bport triggering$/i.test(line) && !/forwarding\s*\//i.test(line));
  const forwardingSelected = /port forwarding selected/i.test(controls);
  const skipForwards = /port triggering selected|port service type unconfirmed/i.test(controls) ||
    (hasServicePicker && !forwardingSelected);
  const found = [];
  for (const { words } of rows) {
    for (let i = 0; i < words.length; i++) {
      const text = words.slice(i, i + 8).map(word => word.text).join(' ').replace(/[^\w. ]/g, '').toLowerCase();
      if (stage === 'devices') {
        const band = text.match(/^(2[.,]4|5|6)\s*g(?:hz)? wireless devices\b/);
        if (!band && !/^wired devices\b/.test(text)) continue;
        const grid = tableGrid(canvas, words[i], false);
        if (!grid || grid.edges.length <= 2) continue;
        const [header, ...names] = await readColumn(canvas, grid, grid.columns.length - 2, readText, true);
        if (!/^device name$/i.test(header)) continue;
        const connection = band ? band[1] + ' GHz' : 'Ethernet';
        for (const name of names) found.push('Device Name: ' + name, connection);
        break;
      }
      const kind = /^upnp port\s?map table\b/.test(text) ? 'upnp'
        : /^port forwarding port\s?map table\b/.test(text) ? 'forwarding' : '';
      if (!kind) continue;
      if (kind === 'forwarding' && skipForwards) continue;
      const grid = tableGrid(canvas, words[i], true);
      if (!grid) continue;
      const count = await tableCount(canvas, grid, rows, kind, readText);
      if (count !== null) found.push((kind === 'upnp' ? 'Active UPnP Mappings: ' : 'Enabled Port Forwards: ') + count);
      break;
    }
  }
  return found.join('\n');
}
