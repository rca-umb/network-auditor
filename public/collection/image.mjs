import { readGenieControls } from './visual-controls.mjs';
import { genieTableLayout } from './genie-tables.mjs';
import { detectNetgearStage } from './netgear.mjs';

const vendor = new URL('../ocr/', import.meta.url);
const maxSide = 2600;
const maxImageBytes = 20 * 1024 * 1024;
let tesseract;
let readerSession;

function deadline(promise, timeout, message, signal, session) {
  let timer, totalTimer, abort;
  return Promise.race([
    promise,
    new Promise((resolve, reject) => {
      const expire = () => reject(new DOMException(message, 'TimeoutError'));
      const reset = () => {
        clearTimeout(timer);
        timer = setTimeout(expire, timeout);
      };
      reset();
      if (session) {
        session.pulse = reset;
        totalTimer = setTimeout(expire, timeout * 4);
      }
      abort = () => reject(new DOMException('Collection canceled', 'AbortError'));
      if (signal?.aborted) abort();
      else signal?.addEventListener('abort', abort, { once: true });
    }),
  ]).finally(() => {
    clearTimeout(timer);
    clearTimeout(totalTimer);
    if (session) session.pulse = null;
    signal?.removeEventListener('abort', abort);
  });
}

function loadEngine() {
  if (!tesseract) {
    tesseract = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL('tesseract.min.js', vendor);
      script.onload = () => resolve(window.Tesseract);
      script.onerror = () => {
        script.remove();
        reject(new Error('The on-device reader could not load. Try pasting text from the screen.'));
      };
      document.head.append(script);
    }).catch(error => {
      tesseract = null;
      throw error;
    });
  }
  return tesseract;
}

function frame(source, width, height, enlargement = width < 1000 ? 1.5 : 1) {
  const scale = Math.min(maxSide / Math.max(width, height), enlargement);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

const screenshotTypes = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif',
};

export async function screenshotFrame(file, signal) {
  const type = Object.values(screenshotTypes).includes(file.type)
    ? file.type
    : screenshotTypes[file.name?.split('.').at(-1)?.toLowerCase()];
  if (!type || !file.size || file.size > maxImageBytes) {
    throw new Error('Choose a PNG, JPEG, or WebP screenshot under 20 MB. Some devices also support HEIC.');
  }
  const bytes = await deadline(file.arrayBuffer(), 10000, 'This screenshot could not be read. Choose it again from your Photos or Files.', signal);
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const image = new Image();
  try {
    const load = new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error('This browser could not open the image. Try a PNG or JPEG screenshot.'));
      image.src = url;
    });
    await deadline(load, 10000, 'This browser could not open the image. Try a PNG or JPEG screenshot.', signal);
    return frame(image, image.naturalWidth, image.naturalHeight);
  } finally {
    image.onload = image.onerror = null;
    image.removeAttribute('src');
    URL.revokeObjectURL(url);
  }
}

export function isRouterShareSurface(surface) {
  return surface === 'browser' || surface === 'window';
}

async function waitForFrame(video, track, signal) {
  let poll;
  const frameReady = new Promise((resolve, reject) => {
    poll = setInterval(() => {
      if (track.readyState === 'ended') reject(new Error('Sharing stopped before the browser sent an image. Try sharing again or choose a screenshot.'));
      else if (!track.muted && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) resolve();
    }, 50);
  });
  try {
    await deadline(Promise.all([video.play(), frameReady]), 9000,
      'The browser did not send a picture of the shared page. Keep the router window open and visible, or choose a screenshot.', signal);
  } finally {
    clearInterval(poll);
  }
}

export async function captureRouterSurface(stream, { signal, preview, onShare }) {
  const stop = () => stream.getTracks().forEach(track => track.stop());
  const video = document.createElement('video');
  video.className = 'capture-video';
  video.muted = true;
  video.playsInline = true;
  video.setAttribute('aria-hidden', 'true');
  signal?.addEventListener('abort', stop, { once: true });
  try {
    const track = stream.getVideoTracks()[0];
    const surface = track?.getSettings().displaySurface;
    if (!isRouterShareSurface(surface)) {
      throw new Error('Choose a router window or browser tab. If your browser only offers the entire screen, choose a screenshot instead.');
    }
    if (signal?.aborted) throw new DOMException('Capture canceled', 'AbortError');
    onShare(surface);
    preview.append(video);
    video.srcObject = stream;
    await waitForFrame(video, track, signal);
    return frame(video, video.videoWidth, video.videoHeight);
  } finally {
    signal?.removeEventListener('abort', stop);
    stop();
    video.srcObject = null;
    video.remove();
  }
}

function textInReadingOrder(blocks) {
  const words = [];
  for (const block of blocks) {
    for (const paragraph of block.paragraphs) {
      for (const line of paragraph.lines) {
        for (const word of line.words) {
          if (!word.text.trim() || word.confidence < 55) continue;
          const { x0, x1, y0, y1 } = word.bbox;
          words.push({ text: word.text, start: x0, end: x1, y: (y0 + y1) / 2, height: y1 - y0 });
        }
      }
    }
  }
  const rows = [];
  for (const word of words.sort((a, b) => a.y - b.y)) {
    const row = rows.at(-1);
    if (row && Math.abs(row.y - word.y) <= Math.min(row.height, word.height) * 0.65) row.words.push(word);
    else rows.push({ y: word.y, height: word.height, words: [word] });
  }
  return rows.map(({ words }) => words.sort((a, b) => a.start - b.start).reduce((line, word, index) => {
    const previous = words[index - 1];
    const gap = previous && word.start - previous.end;
    const separator = !previous ? '' : gap > Math.max(13, Math.min(previous.height, word.height) * 0.8) ? '\t' : ' ';
    return line + separator + word.text;
  }, '')).join('\n');
}

function closeSession(session) {
  if (!session || session.closed) return;
  session.closed = true;
  clearTimeout(session.idle);
  if (readerSession === session) readerSession = null;
  session.worker?.terminate();
}

globalThis.addEventListener?.('pagehide', () => closeSession(readerSession));

function startSession() {
  const session = { count: 0 };
  readerSession = session;
  session.boot = loadEngine().then(engine => {
    if (session.closed) throw new DOMException('Collection canceled', 'AbortError');
    return engine.createWorker('eng', 1, {
      workerPath: new URL('worker.min.js', vendor).href,
      corePath: new URL('tesseract-core-lstm.js', vendor).href,
      langPath: vendor.href,
      workerBlobURL: false,
      cacheMethod: 'none',
      legacyCore: false,
      logger: message => {
        if (session.closed) return;
        const percentage = Math.round(message.progress * 100);
        const event = message.status + ':' + percentage;
        if (event !== session.lastEvent) {
          session.lastEvent = event;
          session.pulse?.();
          if (message.status === 'recognizing text') session.progress?.(percentage);
        }
      },
      errorHandler: () => {},
    });
  }).then(worker => {
    if (session.closed) {
      worker.terminate();
      throw new DOMException('Collection canceled', 'AbortError');
    }
    session.worker = worker;
    return worker;
  });
  return session;
}

export async function recognizeScreen(canvas, { signal, progress, inspect, netgearStage }) {
  const session = readerSession ?? startSession();
  if (session.busy) {
    canvas.width = canvas.height = 0;
    throw new Error('The last image is still being read. Try again when it finishes.');
  }
  session.busy = true;
  clearTimeout(session.idle);
  const close = () => closeSession(session);
  signal?.addEventListener('abort', close, { once: true });
  try {
    const worker = await deadline(session.boot, 45000, 'The on-device reader did not start. Try again or paste text from the screen.', signal, session);
    const read = async (mode, source = canvas) => {
      await deadline(worker.setParameters({ tessedit_pageseg_mode: mode, user_defined_dpi: '300' }), 15000, 'The on-device reader could not prepare the image.', signal, session);
      const { data } = await deadline(worker.recognize(source, {}, { text: true, blocks: true }), 45000,
        'The reader stopped making progress. Try a closer screenshot of this section.', signal, session);
      const blocks = data.blocks ?? [];
      const layouts = [textInReadingOrder(blocks), data.text];
      if (netgearStage) {
        const pageText = layouts.join('\n');
        const stage = detectNetgearStage(pageText, netgearStage);
        const readTableCells = async crop => {
          const result = await deadline(worker.recognize(crop, {}, { text: true, blocks: false }),
            30000, 'Reading the table took too long. Try a closer capture of the table.', signal, session);
          return result.data.text;
        };
        const controls = readGenieControls(source, blocks, stage, pageText);
        layouts.push(controls);
        try {
          layouts.push(await genieTableLayout(source, blocks, stage, readTableCells, controls));
        } catch (error) {
          // A slow secondary crop can be discarded independently of the
          // full-screen reading and any confirmed control values.
          if (error.name !== 'TimeoutError' || signal?.aborted) throw error;
          close();
        }
      }
      return layouts;
    };
    session.progress = percent => progress('Reading text on this device (' + percent + '%).');
    const layouts = await read('11');
    let result = inspect(layouts);
    const pageText = layouts.join('\n');
    const missing = id => !Object.hasOwn(result.suggestions, id) && !result.ambiguous?.includes(id);
    // A channel number or table count can succeed while the nearby form control
    // needs another layout. Do not let incidental evidence end the read early.
    const guestPage = /enable guest network|guest network settings|security options\s*[-–]\s*profile/i.test(pageText);
    const mainWireless = !guestPage && /security options/i.test(pageText) && /wireless setup|wireless settings|wireless network\s*\(/i.test(pageText);
    const missingChannel = /\bcurrent\b/i.test(pageText) && (
      (/wireless network\s*\(\s*2[.,]4\s*ghz/i.test(pageText) && missing('channel24')) ||
      (/wireless network\s*\(\s*5\s*ghz/i.test(pageText) && missing('channel5'))
    );
    const missingControl = netgearStage && (
      (guestPage && (missing('guest') || missing('guestAccess'))) ||
      (mainWireless && (missing('wifi') || missingChannel)) ||
      (/upnp port\s?map table|advertisement period|turn upnp on/i.test(pageText) && (missing('upnp') || missing('upnpMappings')))
    );
    const hasValues = Object.keys(result.suggestions).length || result.devices.length;
    if (!session.closed && (!hasValues || missingControl || result.needsConfirmation?.length)) {
      progress('Trying another text layout.');
      session.progress = percent => progress('Trying another text layout (' + percent + '%).');
      // A full desktop form reduced to laptop width can have eight-pixel
      // letters and controls. Enlarge only a retry and keep its pixels aligned.
      const scale = Math.min(2, 1920 / canvas.width, maxSide / Math.max(canvas.width, canvas.height));
      const retry = netgearStage && scale >= 1.25 ? frame(canvas, canvas.width, canvas.height, scale) : canvas;
      try {
        layouts.push(...await read('6', retry));
        result = inspect(layouts);
      } catch (error) {
        if (error.name !== 'TimeoutError' || signal?.aborted) throw error;
        // A stalled alternate pass need not discard the first pass. Stop its
        // unfinished worker before the user can start the next import.
        close();
      } finally {
        if (retry !== canvas) retry.width = retry.height = 0;
      }
    }
    session.count += 1;
    return result;
  } catch (error) {
    close();
    throw error;
  } finally {
    signal?.removeEventListener('abort', close);
    session.busy = false;
    session.progress = null;
    if (session.count >= 10) close();
    if (!session.closed) session.idle = setTimeout(close, 120000);
    canvas.width = 0;
    canvas.height = 0;
  }
}
