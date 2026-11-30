import { collectionProfiles } from './profiles.mjs';
import { importFields, mergeImportedDevices } from './parse.mjs';
import { stages } from '../audit.mjs';
import { screensFor } from './netgear.mjs';

import { combineScreens, includeIdentity, readEvidence } from './evidence.mjs';

const screenChoices = new WeakMap();

const textExamples = {
  setup: 'Firmware Version: V1.0.9.88',
  devices: 'Online Devices: 4',
  wireless: 'Security Mode: WPA2-Personal',
  exposure: 'UPnP Status: Disabled',
  health: 'Ethernet Link Speed: 1 Gbps',
};

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function control(label, className, act) {
  const button = node('button', className, label);
  button.type = 'button';
  button.addEventListener('click', act);
  return button;
}

function collapsible(label, content) {
  const box = node('details', 'details');
  box.append(node('summary', '', label), content);
  return box;
}

function displayValue(id, value) {
  return importFields[id]?.options?.find(([key]) => key === value)?.[1] ?? value;
}

function plural(count, word) {
  return String(count) + ' ' + word + (count === 1 ? '' : 's');
}

function makeChoice(title, text, checked) {
  const row = node('label', 'import-choice');
  const input = node('input');
  input.type = 'checkbox';
  input.checked = checked;
  const description = node('span');
  description.append(node('strong', '', title), node('span', '', text));
  row.append(input, description);
  return { row, input };
}

function renderReview(result, audit, source, publish) {
  const fields = Object.entries(result.suggestions).filter(([id, value]) => audit.answers[id] !== value);
  const observations = Object.entries(result.observations ?? {}).filter(([id, entry]) =>
    audit.collection?.[id]?.count !== entry.count);
  const devices = result.devices.filter(incoming => !audit.devices.some(stored =>
    stored.name.trim().toLowerCase() === incoming.name.trim().toLowerCase() &&
    ['network', 'connection', 'node', 'signal'].every(key => stored[key] || !incoming[key])));
  const conflicts = result.ambiguous.map(id => importFields[id].label);
  if (!fields.length && !devices.length && !observations.length) {
    if (conflicts.length) return { title: 'Conflicting settings found', message: 'Check these settings in your router and enter them manually: ' + conflicts.join(', ') + '.' };
    if (Object.keys(result.suggestions).length || result.devices.length || Object.keys(result.observations ?? {}).length) {
      return { title: 'These values are already in your audit', phase: 'complete' };
    }
    return {};
  }

  const review = node('section', 'import-review');
  review.append(node('h3', '', 'Review what was found'), node('p', 'muted', 'Confirm the selected values against your router before adding them.'));
  const selections = [];
  const list = node('div', 'import-choices');
  for (const [id, value] of fields) {
    const prior = audit.answers[id];
    const overwrite = Boolean(prior && prior !== 'unavailable');
    const uncertain = result.needsConfirmation?.includes(id);
    const description = displayValue(id, value) + (overwrite ? ' · Currently recorded as ' + displayValue(id, prior) : '') +
      (uncertain ? ' · One character was unclear. Check the value on your router before selecting it.' : '');
    const choice = makeChoice(importFields[id].label, description, !overwrite && !uncertain);
    list.append(choice.row);
    selections.push({
      input: choice.input,
      apply() {
        audit.answers[id] = value;
        audit.sources ??= {};
        audit.sources[id] = source;
      },
    });
  }
  if (devices.length) {
    const choice = makeChoice(devices.length + (devices.length === 1 ? ' device entry' : ' device entries'), 'Adds names and visible connection details. Device recognition stays for you to review.', true);
    list.append(choice.row);
    const names = node('ul', 'import-devices');
    for (const { name } of devices) names.append(node('li', '', name));
    list.append(collapsible('Review device names', names));
    selections.push({ input: choice.input, apply: () => mergeImportedDevices(audit.devices, devices) });
  }
  for (const [id, entry] of observations) {
    const choice = makeChoice(entry.label, String(entry.count), true);
    list.append(choice.row);
    selections.push({ input: choice.input, apply: () => { (audit.collection ??= {})[id] = entry; } });
  }
  review.append(list);
  if (conflicts.length) review.append(node('p', 'muted', 'Check these fields manually because the screen showed conflicting values: ' + conflicts.join(', ') + '.'));
  if (result.unavailable?.length) review.append(node('p', 'muted', 'UniFi did not return every list in full. The review includes only the data available.'));
  const add = control('Apply selected', 'primary small', () => {
    const selected = selections.filter(item => item.input.checked);
    for (const item of selected) item.apply();
    publish(plural(selected.length, 'selection') + ' applied. Continue when you’re ready.');
  });
  const updateAction = () => { add.disabled = !selections.some(item => item.input.checked); };
  for (const { input } of selections) input.addEventListener('change', updateAction);
  updateAction();
  review.append(add);
  return { review };
}

function renderUniFi(onResult, dispose) {
  const fields = node('div', 'unifi-fields');
  const status = node('p', 'feedback');
  status.setAttribute('role', 'status');
  let worker = null;

  function close() {
    worker?.terminate();
    worker = null;
  }
  dispose.push(close);

  function choose(label, entries, actionLabel, next) {
    const wrapper = node('div', 'field');
    const caption = node('label', '', label);
    const input = node('select');
    input.id = 'unifi-choice';
    caption.htmlFor = input.id;
    for (const entry of entries) {
      const option = node('option', '', entry.label);
      option.value = entry.id;
      input.append(option);
    }
    wrapper.append(caption, input);
    fields.replaceChildren(wrapper, control(actionLabel, 'primary small', () => next(input.value)), control('Start over', 'link-button', start));
    input.focus();
  }

  function start() {
    close();
    status.textContent = '';
    const key = node('input');
    key.type = 'password';
    key.autocomplete = 'off';
    key.spellcheck = false;
    key.maxLength = 300;
    key.id = 'unifi-key';
    const label = node('label', 'stacked-label', 'UniFi Site Manager API key');
    label.htmlFor = key.id;
    label.append(key);
    fields.replaceChildren(label, control('Find my consoles', 'primary small', () => {
      const value = key.value.trim();
      if (!value) {
        status.textContent = 'Enter a UniFi API key to continue.';
        key.focus();
        return;
      }
      key.value = '';
      fields.replaceChildren(control('Cancel', 'secondary small', start));
      status.textContent = 'Looking up consoles in UniFi Site Manager.';
      let host;
      worker = new Worker(new URL('./unifi-worker.mjs', import.meta.url), { type: 'module' });
      function showError(message) {
        start();
        status.textContent = message;
      }
      worker.onerror = () => showError('The UniFi reader could not start. You can still read a router screen.');
      worker.onmessage = event => {
        const { action, result, error } = event.data;
        if (error) {
          showError(error);
        } else if (action === 'hosts' && !result.length) {
          showError('There are no consoles available to this API key.');
        } else if (action === 'hosts') {
          status.textContent = '';
          choose('Choose your UniFi console', result, 'Find sites', value => {
            host = value;
            fields.replaceChildren(control('Cancel', 'secondary small', start));
            status.textContent = 'Looking up sites on this console.';
            worker.postMessage({ action: 'sites', host });
          });
        } else if (action === 'sites' && !result.length) {
          showError('No UniFi Network sites were returned for this console.');
        } else if (action === 'sites') {
          status.textContent = '';
          choose('Choose your UniFi Network site', result, 'Read this site', site => {
            fields.replaceChildren(control('Cancel', 'secondary small', start));
            status.textContent = 'Reading the selected site, including its devices and network settings.';
            worker.postMessage({ action: 'import', host, site });
          });
        } else if (action === 'import') {
          start();
          status.textContent = 'Finished reading this site. Review the results below.';
          onResult(result, 'UniFi API');
        }
      };
      worker.postMessage({ action: 'hosts', value });
    }));
  }

  const body = node('div', 'unifi-import');
  const docs = node('a', '', 'UniFi API key instructions');
  docs.href = 'https://developer.ui.com/site-manager/v1.0.0/gettingstarted';
  docs.target = '_blank';
  docs.rel = 'noopener noreferrer';
  body.append(
    node('p', '', 'UniFi’s official Cloud Connector can read devices, firmware, Wi-Fi settings, and network counts. Choose your console and site before importing. Use a dedicated key with the least available access.'),
    node('p', 'muted', 'Your key goes directly to UniFi from this tab and is cleared when the import ends. The audit uses read-only requests.'),
    docs, fields, status,
  );
  const section = collapsible('Connect to UniFi', body);
  section.addEventListener('toggle', () => { if (!section.open) start(); });
  start();
  return section;
}

export function renderCollector({ guide, stage, audit, applied, publish, openManual }) {
  const profile = collectionProfiles[guide.id];
  if (!profile) return null;
  const dispose = [];
  let pending;
  const panel = node('section', 'collector');
  panel.setAttribute('aria-labelledby', 'collector-heading');
  const heading = node('h2', '', 'Read a router screen');
  heading.id = 'collector-heading';
  const paths = profile.netgearTable ? screensFor(guide.id, stage.id) : [];
  const choices = screenChoices.get(audit) ?? {};
  screenChoices.set(audit, choices);
  let selectedPath = choices[stage.id] ?? 0;
  const pathText = () => paths[selectedPath]?.[1] ?? profile.screens[stage.id];
  const location = node('p', 'collection-path', pathText());
  const instructions = node('p', 'muted capture-instructions');
  const screenPicker = node('div', 'screen-picker');
  screenPicker.setAttribute('role', 'group');
  screenPicker.setAttribute('aria-label', 'Router screens for this step');
  const selectPath = index => {
    selectedPath = choices[stage.id] = index;
    location.textContent = pathText();
    instructions.textContent = paths[index][2];
    Array.from(screenPicker.children).forEach((child, at) => child.setAttribute('aria-pressed', String(at === index)));
  };
  if (paths.length) {
    for (const [index, [label]] of paths.entries()) screenPicker.append(control(label, 'screen-option', () => selectPath(index)));
    selectPath(selectedPath);
  }
  const status = node('p', 'feedback');
  status.id = 'collection-status';
  status.tabIndex = -1;
  status.setAttribute('role', 'status');
  const manualRecovery = control('Enter answers manually', 'link-button manual-recovery', openManual);
  manualRecovery.hidden = true;
  const results = node('div', 'import-results');
  const buttons = node('div', 'actions collector-actions');
  const preview = node('div', 'capture-preview');
  const fileInput = node('input');
  fileInput.type = 'file';
  fileInput.multiple = true;
  fileInput.accept = 'image/png,image/jpeg,image/webp,image/heic,image/heif';
  fileInput.hidden = true;
  fileInput.setAttribute('aria-label', 'Router screenshot');
  const sourceText = node('textarea');
  sourceText.id = 'router-screen-text';
  sourceText.rows = 4;
  sourceText.maxLength = 50000;
  sourceText.spellcheck = false;
  sourceText.autocomplete = 'off';
  sourceText.setAttribute('aria-describedby', 'paste-instructions');
  const typedLabel = node('label', 'stacked-label', 'Text copied from your router');
  typedLabel.htmlFor = sourceText.id;
  typedLabel.append(sourceText);
  const pasteBox = node('div', 'paste-box');
  const pasteDetails = collapsible('Paste copied settings', pasteBox);
  const announce = (message, phase = '', detail) => {
    if (detail) status.replaceChildren(node('strong', '', message), node('span', '', detail));
    else status.textContent = message;
    status.dataset.phase = phase;
    manualRecovery.hidden = phase !== 'warning';
  };

  const collected = (title, phase, detail) => {
    announce(title, phase, detail);
    status.focus({ preventScroll: true });
    status.scrollIntoView({ block: 'center' });
  };
  const onResult = (result, source, prefix = '') => {
    const { review, title, phase, message } = renderReview(result, audit, source, publish);
    if (review) {
      results.replaceChildren(review);
      const differentStep = result.section && result.section !== stage.id;
      const destination = stages.find(item => item.id === result.section)?.title;
      announce(prefix + (differentStep ? 'Found values for ' + destination + '. Applying them updates that part of your report.' :
        source === 'Copied settings' ? 'Finished reading the pasted text.' : 'Finished reading. Review the values below.'));
      if (result.section === 'devices' && !result.devices.length && profile.netgearTable) {
        review.append(node('p', 'muted', 'No readable device names were found. You can still apply the settings above. Use the live list locally if you want to review individual devices.'));
      }
      const reviewTitle = review.querySelector('h3');
      reviewTitle.tabIndex = -1;
      reviewTitle.focus({ preventScroll: true });
      reviewTitle.scrollIntoView({ block: 'nearest' });
      return;
    }
    results.replaceChildren();
    if (title) {
      collected(prefix + title, phase || 'warning', message);
    } else if (source === 'Copied settings') {
      collected('No settings matched the pasted text', 'warning',
        'Copy both the label and the value from ' + pathText() + '. If a switch or menu value didn’t copy, you can type it beside the label.');
    } else if (result.readableLines === 0) {
      collected(prefix + 'No readable text found', 'warning',
        'Zoom in on the router page or use a closer screenshot so the labels and current values are legible.');
    } else if (source === 'UniFi API') {
      collected('No supported settings returned', 'warning', 'Check the selected site in UniFi or try reading a router screen.');
    } else {
      collected(prefix + 'No settings matched this step', 'warning',
        'Text was detected. Try a close-up of ' + pathText() + ' showing the labels and current values. If the selected option is unclear, enter it manually.');
    }
  };
  const withRead = async (capture, source) => {
    if (pending) return;
    const controller = new AbortController();
    pending = controller;
    results.replaceChildren();
    announce(source === 'Screenshot' ? 'Opening your screenshot.' : 'Choose the router’s tab or window when your browser asks.', 'busy');
    for (const button of buttons.querySelectorAll('button:not(.cancel-import)')) button.disabled = true;
    readPaste.disabled = true;
    cancel.hidden = false;
    try {
      const reader = await import('./image.mjs');
      const captures = Array.isArray(capture) ? capture : [capture];
      const batch = captures.length > 1;
      const readings = [];
      const receipts = node('ol', 'capture-receipts');
      let unresolved = 0;
      for (const [index, takePicture] of captures.entries()) {
        const position = batch ? 'Image ' + (index + 1) + ' of ' + captures.length + '. ' : '';
        try {
          const image = await takePicture(reader, controller.signal);
          if (controller.signal.aborted) {
            image.width = image.height = 0;
            return;
          }
          const prefix = position + (source === 'Screenshot' ? '' : 'Sharing stopped. ');
          announce(prefix + 'Reading text on this device.', 'busy');
          const result = includeIdentity(await reader.recognizeScreen(image, {
            signal: controller.signal,
            netgearStage: profile.netgearTable ? stage.id : undefined,
            progress: message => announce(prefix + message, 'busy'),
            inspect: layouts => readEvidence(guide.id, stage.id, layouts, { screenshot: true }),
          }));
          if (controller.signal.aborted) return;
          if (!batch) {
            onResult(result, source, prefix);
            return;
          }
          readings.push(result);
          const count = Object.keys(result.suggestions).length;
          const section = stages.find(item => item.id === result.section)?.title ?? stage.title;
          const matches = [count && plural(count, 'setting'), result.devices.length && plural(result.devices.length, 'device')].filter(Boolean);
          if (!matches.length || result.ambiguous.length) unresolved++;
          receipts.append(node('li', '', section + ' · ' + (matches.join(', ') || (result.ambiguous.length ? 'Conflicting values' : 'No settings identified'))));
        } catch (error) {
          if (controller.signal.aborted) return;
          if (!batch) throw error;
          unresolved++;
          receipts.append(node('li', '', error?.message || 'Couldn’t read this screenshot.'));
        }
      }
      if (readings.length) onResult(combineScreens(readings), source);
      else collected('Couldn’t read these screenshots', 'warning', 'See the result for each file below, or try copied settings.');
      const receiptPanel = collapsible('Results for ' + plural(captures.length, 'screenshot'), receipts);
      receiptPanel.open = unresolved > 0;
      results.append(receiptPanel);
    } catch (error) {
      if (!controller.signal.aborted) {
        const sharingBlocked = source !== 'Screenshot' && (error?.name === 'NotAllowedError' || error?.name === 'AbortError');
        collected(sharingBlocked ? 'Sharing was canceled or blocked' : 'Couldn’t read the ' + (source === 'Screenshot' ? 'screenshot' : 'shared view'), 'warning',
          sharingBlocked ? 'Try again or choose a screenshot.' : error?.message || 'Try a screenshot or copied text.');
      }
    } finally {
      if (pending === controller) {
        pending = null;
        cancel.hidden = true;
        for (const button of buttons.querySelectorAll('button:not(.cancel-import)')) button.disabled = false;
        readPaste.disabled = false;
      }
    }
  };
  const cancel = control('Cancel', 'link-button cancel-import', () => {
    pending?.abort();
    announce('Collection canceled.');
  });
  cancel.hidden = true;
  const screenshot = control('Choose screenshot', profile.surface === 'app' || !navigator.mediaDevices?.getDisplayMedia ? 'primary' : 'secondary', () => fileInput.click());
  const canShare = Boolean(navigator.mediaDevices?.getDisplayMedia);
  const tab = control('Read tab or window', profile.surface === 'web' ? 'primary' : 'secondary', () => {
    // The capture permission must be requested in the click handler.
    announce('Choose the router’s tab or window when your browser asks.', 'busy');
    let stream;
    try {
      stream = navigator.mediaDevices.getDisplayMedia({
        video: true, audio: false, selfBrowserSurface: 'exclude',
        monitorTypeSurfaces: 'exclude', surfaceSwitching: 'exclude', systemAudio: 'exclude',
      });
    } catch {
      collected('Your browser could not start sharing', 'warning', 'Choose a screenshot instead.');
      return;
    }
    stream.catch(() => {});
    void withRead(async (reader, signal) => reader.captureRouterSurface(await stream, {
      signal, preview,
      onShare: surface => announce('Sharing the selected ' + (surface === 'window' ? 'window' : 'tab') + '. Waiting for one picture.', 'busy'),
    }), 'Shared router view').finally(async () => {
      // Also stop a granted stream if the reader module failed to load.
      (await stream.catch(() => null))?.getTracks().forEach(track => track.stop());
    });
  });
  if (profile.surface === 'app') buttons.append(screenshot);
  if (canShare) buttons.append(tab);
  if (profile.surface === 'web') buttons.append(screenshot);
  buttons.append(cancel);
  const readFiles = async files => {
    const captures = Array.from(files ?? [], file => (reader, signal) => reader.screenshotFrame(file, signal));
    if (captures.length) await withRead(captures, 'Screenshot');
  };
  fileInput.addEventListener('change', () => {
    // Keep the selection available to Safari until every file has been decoded.
    void readFiles(fileInput.files).finally(() => { fileInput.value = ''; });
  });
  const onImagePaste = event => {
    if (pending || document.querySelector('dialog[open]')) return;
    if (event.target !== sourceText && event.target.closest?.('input,textarea,[contenteditable=true]')) return;
    const images = Array.from(event.clipboardData?.files ?? []).filter(file => file.type.startsWith('image/'));
    if (images.length) {
      event.preventDefault();
      void readFiles(images);
    }
  };
  document.addEventListener('paste', onImagePaste);
  dispose.push(() => document.removeEventListener('paste', onImagePaste));
  panel.addEventListener('dragover', event => {
    if (!Array.from(event.dataTransfer.types).includes('Files')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = pending ? 'none' : 'copy';
    panel.classList.toggle('drop-active', !pending);
  });
  panel.addEventListener('dragleave', event => {
    if (!panel.contains(event.relatedTarget)) panel.classList.remove('drop-active');
  });
  panel.addEventListener('drop', event => {
    panel.classList.remove('drop-active');
    if (!event.dataTransfer.files.length) return;
    event.preventDefault();
    if (!pending) void readFiles(event.dataTransfer.files);
  });
  const pasteHelp = node('p', 'muted', 'Copy and paste the text from the router page, including each setting’s label and current value. The audit looks for the same settings in pasted text and screenshots. You can also type a missing value.');
  pasteHelp.id = 'paste-instructions';
  const example = node('p', 'paste-example', 'For example, ');
  example.append(node('code', '', textExamples[stage.id]));
  const readPaste = control('Read pasted settings', 'secondary small', () => {
    if (pending) return;
    const text = sourceText.value.trim();
    if (!text) {
      results.replaceChildren();
      collected('Paste some router text first', 'warning', 'Include the setting’s label and its current value.');
      return;
    }
    onResult(includeIdentity(readEvidence(guide.id, stage.id, [text])), 'Copied settings');
  });
  pasteBox.append(pasteHelp, example, typedLabel, readPaste);

  panel.append(heading);
  if (paths.length > 1) panel.append(screenPicker);
  panel.append(location);
  if (paths.length) panel.append(instructions);
  const help = node('div', 'input-help');
  help.append(node('p', '', 'Keep passwords hidden. Select one or more screenshots, review the values, then choose Apply selected. Conflicting readings are marked for you to check.'));
  if (canShare) help.append(node('p', '', 'Sharing takes one picture. If your browser offers windows, put the router page in its own window before sharing.'));
  if (guide.id === 'unifi' && stage.id === 'setup' && typeof Worker === 'function') {
    panel.append(renderUniFi(onResult, dispose));
  }
  panel.append(buttons, node('p', 'capture-tip', 'Choose, drop, or paste one or more screenshots. Keep passwords hidden.'), status, manualRecovery, preview, results, fileInput, pasteDetails, collapsible('How screen reading works', help));
  if (applied) status.textContent = applied;
  return {
    panel,
    close() {
      pending?.abort();
      for (const close of dispose) close();
    },
  };
}
