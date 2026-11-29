const vendor = new URL('../ocr/', import.meta.url);
const maxSide = 2600;
let tesseract;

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
      script.onerror = () => reject(new Error('The on-device reader could not load. Try pasting text from the screen.'));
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

async function decodeScreenshot(file) {
  if (!/^image\/(?:png|jpe?g|webp|heic|heif)$/i.test(file.type) || file.size > 20 * 1024 * 1024) {
    throw new Error('Choose a PNG, JPEG, or WebP screenshot under 20 MB. Some devices also support HEIC.');
  }
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file);
    } catch {
      // Some platforms decode HEIC through a regular image element.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } catch {
    throw new Error('This browser could not open the image. Try a PNG or JPEG screenshot.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function screenshotFrame(file) {
  const image = await decodeScreenshot(file);
  try {
    return frame(image, image.naturalWidth || image.width, image.naturalHeight || image.height);
  } finally {
    image.close?.();
  }
}

export async function captureRouterTab(stream, signal) {
  const stop = () => stream.getTracks().forEach(track => track.stop());
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  signal?.addEventListener('abort', stop, { once: true });
  try {
    if (stream.getVideoTracks()[0]?.getSettings().displaySurface !== 'browser') {
      throw new Error('Choose the specific router tab. For a router app, use a screenshot instead.');
    }
    if (signal?.aborted) throw new DOMException('Capture canceled', 'AbortError');
    video.srcObject = stream;
    await deadline(video.play(), 5000, 'The shared tab did not load. Try a screenshot.', signal);
    if (!video.videoWidth || !video.videoHeight) throw new Error('The captured tab was blank. Try a screenshot.');
    return frame(video, video.videoWidth, video.videoHeight);
  } finally {
    signal?.removeEventListener('abort', stop);
    stop();
    video.srcObject = null;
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
    if (row && Math.abs(row.y - word.y) <= Math.min(row.height, word.height) * 0.58) row.words.push(word);
    else rows.push({ y: word.y, height: word.height, words: [word] });
  }
  return rows.map(({ words }) => words.sort((a, b) => a.start - b.start).reduce((line, word, index) => {
    const previous = words[index - 1];
    const gap = previous && word.start - previous.end;
    const separator = !previous ? '' : gap > Math.max(13, Math.min(previous.height, word.height) * 0.8) ? '\t' : ' ';
    return line + separator + word.text;
  }, '')).join('\n');
}

export async function recognizeScreen(canvas, signal, progress) {
  let worker;
  let stopped = false;
  const cancel = () => {
    stopped = true;
    worker?.terminate();
  };
  signal?.addEventListener('abort', cancel, { once: true });
  try {
    const engine = await deadline(loadEngine(), 12000, 'The on-device reader could not load. Try pasting text from the screen.', signal);
    if (signal?.aborted) throw new DOMException('Capture canceled', 'AbortError');
    const boot = engine.createWorker('eng', 1, {
      workerPath: new URL('worker.min.js', vendor).href,
      corePath: new URL('tesseract-core-lstm.js', vendor).href,
      langPath: vendor.href,
      workerBlobURL: false,
      cacheMethod: 'none',
      legacyCore: false,
      logger: message => !stopped && message.status === 'recognizing text' && progress(Math.round(message.progress * 100)),
      errorHandler: () => {},
    }).then(instance => {
      if (stopped) instance.terminate();
      return instance;
    });
    worker = await deadline(boot, 25000, 'The on-device reader did not start. Try pasting text from the screen.', signal);
    if (stopped) throw new DOMException('Capture canceled', 'AbortError');
    await deadline(worker.setParameters({ tessedit_pageseg_mode: '11', user_defined_dpi: '300' }), 5000, 'The on-device reader could not prepare the image.', signal);
    const { data } = await deadline(worker.recognize(canvas, {}, { blocks: true }), 30000, 'Reading this image took too long. Try a cropped screenshot of the settings.', signal);
    return textInReadingOrder(data.blocks ?? []) || data.text;
  } finally {
    signal?.removeEventListener('abort', cancel);
    cancel();
    canvas.width = 0;
    canvas.height = 0;
  }
}
