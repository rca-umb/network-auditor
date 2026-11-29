const vendor = new URL('../ocr/', import.meta.url);
const maxSide = 2600;
const maxImageBytes = 20 * 1024 * 1024;
let tesseract;
let readerSession;

function deadline(promise, timeout, message, signal) {
  let timer;
  let abort;
  return Promise.race([
    promise,
    new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error(message)), timeout);
      abort = () => reject(new DOMException('Collection canceled', 'AbortError'));
      if (signal?.aborted) abort();
      else signal?.addEventListener('abort', abort, { once: true });
    }),
  ]).finally(() => {
    clearTimeout(timer);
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

function frame(source, width, height) {
  const scale = Math.min(maxSide / Math.max(width, height), width < 1000 ? 1.5 : 1);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d', { alpha: false });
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
        if (!session.closed && message.status === 'recognizing text') session.progress?.(Math.round(message.progress * 100));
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

export async function recognizeScreen(canvas, { signal, progress, inspect }) {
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
    const worker = await deadline(session.boot, 25000, 'The on-device reader did not start. Try again or paste text from the screen.', signal);
    const read = async mode => {
      await deadline(worker.setParameters({ tessedit_pageseg_mode: mode, user_defined_dpi: '300' }), 5000, 'The on-device reader could not prepare the image.', signal);
      const { data } = await deadline(worker.recognize(canvas, {}, { text: true, blocks: true }), 20000,
        'Reading this image took too long. Try a cropped screenshot of the settings.', signal);
      return [textInReadingOrder(data.blocks ?? []), data.text];
    };
    session.progress = percent => progress('Reading text on this device (' + percent + '%).');
    const layouts = await read('11');
    let result = inspect(layouts);
    if (!Object.keys(result.suggestions).length && !result.devices.length) {
      progress('Trying another text layout.');
      session.progress = percent => progress('Trying another text layout (' + percent + '%).');
      layouts.push(...await read('6'));
      result = inspect(layouts);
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
