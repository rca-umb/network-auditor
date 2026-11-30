import {
  stages, fields, statusNames, connectionOptions, networkOptions, deviceOptions,
  emptyAudit, parseDeviceNames, evaluate, formatReport,
} from './audit.mjs';
import { guideGroups, other } from './guides/index.mjs';
import { archer } from './guides/archer.mjs';
import { portalAccess } from './guides/portal.mjs';
import { renderCollector } from './collection/interface.mjs';

const main = document.querySelector('#main');
const privacy = document.querySelector('#privacy');
const audits = new Map();
const baselines = new Map();
const notes = new Map();
const importNotices = new Map();
let closeCollector;
const routerStep = { title: 'Choose your router', summary: 'Choose the equipment you use to manage your home network.' };
const accessStep = { id: 'access', title: 'Access your router', summary: 'Use this optional step to open the router dashboard or app.' };
const auditSteps = [routerStep, accessStep, ...stages];
const setupStep = auditSteps.indexOf(stages[0]);
const state = { screen: 'home', guide: null, step: 0, example: false };
// Browser history gets only an opaque key. Router choices and answers stay in memory.
const views = new Map();
function rememberView(replace = false) {
  const previous = views.get(history.state?.auditView);
  if (previous && previous.screen === state.screen && previous.guide === state.guide &&
      previous.step === state.step && previous.example === state.example) return;
  const auditView = performance.timeOrigin.toString(36) + '-' + views.size;
  views.set(auditView, { ...state });
  if (replace) history.replaceState({ auditView }, '');
  else history.pushState({ auditView }, '');
}
const exampleAudit = {
  answers: {
    model: 'Archer BE550', firmware: 'Example version', role: 'gateway', updates: 'available',
    clientCount: '3', wifi: 'open', guest: 'on', guestAccess: 'all', iotBoundary: 'shared', wps: 'off', remoteAdmin: 'off',
    dmz: 'off', forwards: '0', upnp: 'on', upnpMappings: '1', ipv6: 'on', ipv6Inbound: 'block',
    ipv6Openings: '0', dns: 'provider', mesh: 'weak', uplink: '100', uplinkExpected: 'yes',
  },
  devices: [
    { name: 'Kitchen tablet', connection: '5', network: 'main', review: 'known', signal: '-56', node: 'Hallway point' },
    { name: 'Living room console', connection: 'ethernet', network: 'main', review: 'known', signal: '', node: '' },
    { name: 'Generic IoT entry', connection: '2.4', network: 'main', review: 'unfamiliar', signal: '-78', node: 'Hallway point' },
  ],
};

function element(tag, className = '', value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = value;
  return node;
}

function button(label, className, action) {
  const node = element('button', className, label);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

function externalLink(label, href) {
  const link = element('a', '', label);
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function details(label, ...children) {
  const container = element('details', 'details');
  container.append(element('summary', '', label), ...children);
  return container;
}

function title(value, id) {
  const heading = element('h1', '', value);
  heading.tabIndex = -1;
  if (id) heading.id = id;
  return heading;
}

function pill(level) {
  return element('span', 'pill ' + level, statusNames[level]);
}

function currentAudit() {
  return state.example ? exampleAudit : audits.get(state.guide.id);
}

function showHome() {
  state.screen = 'home';
  state.example = false;
  render();
}

function openAudit(step = 0) {
  state.step = step;
  state.screen = 'audit';
  state.example = false;
  render();
}

function selectGuide(guide) {
  state.guide = guide;
  if (!audits.has(guide.id)) audits.set(guide.id, emptyAudit());
  openAudit(auditSteps.indexOf(accessStep));
}

function showExample() {
  state.screen = 'report';
  state.example = true;
  render();
}

function showReport() {
  state.screen = 'report';
  render();
}

function render(focus = true) {
  if (focus) rememberView();
  closeCollector?.();
  closeCollector = null;
  const renderers = { home: renderHome, audit: renderAudit, report: renderReport };
  main.replaceChildren(renderers[state.screen]());
  document.title = state.screen === 'home' ? 'Home Network Audit' : main.querySelector('h1').textContent + ' · Home Network Audit';
  const current = main.querySelector('.step-button[aria-current]');
  if (current && matchMedia('(max-width: 680px)').matches) {
    const strip = current.closest('ol');
    strip.scrollLeft = current.getBoundingClientRect().left - strip.getBoundingClientRect().left - (strip.clientWidth - current.clientWidth) / 2;
  }
  if (focus) {
    main.querySelector('h1').focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }
}

function renderHome() {
  const page = element('div', 'home-page');
  const hero = element('section', 'hero');
  hero.setAttribute('aria-labelledby', 'hero-title');
  const intro = element('div', 'intro');
  intro.append(
    title('Audit your home network', 'hero-title'),
    element('p', 'lead', 'Use your router’s screens to check Wi-Fi security, recognize connected devices, and find connection problems worth fixing.'),
  );
  const actions = element('div', 'actions');
  actions.append(state.guide ? button('Resume audit', 'primary', () => openAudit(state.step)) : button('Get started', 'primary', () => openAudit()), button('View an example', 'secondary', showExample));
  intro.append(actions, element('p', 'privacy-note', 'Runs in your browser. Your screenshots stay on your device.'));
  hero.append(intro);
  page.append(hero, sampleCard());
  return page;
}

function routerCard(guide) {
  const card = button('', 'router-card', () => selectGuide(guide));
  if (state.guide === guide) card.setAttribute('aria-current', 'true');
  card.append(element('strong', '', guide.name), element('span', '', guide.example), element('span', 'guide-access', guide.access));
  return card;
}

function routerSearchKey(value) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function renderRouterPicker() {
  const routerList = element('div', 'router-list');
  const filter = element('div', 'router-filter');
  const label = element('label', '', 'Find your router');
  label.htmlFor = 'router-search';
  const input = element('input');
  input.type = 'search';
  input.id = label.htmlFor;
  input.autocomplete = 'off';
  input.placeholder = 'Search for a brand or model';
  filter.append(label, input);

  const groups = element('div', 'router-groups');
  const feedback = element('p', 'feedback');
  feedback.setAttribute('role', 'status');
  const cards = guideGroups.map(group => {
    const section = element('section', 'router-group');
    const grid = element('div', 'router-grid');
    const options = group.guides.map(guide => ({ guide, card: routerCard(guide) }));
    grid.append(...options.map(option => option.card));
    section.append(element('h2', '', group.name), grid);
    groups.append(section);
    return { section, options };
  });

  input.addEventListener('input', () => {
    const query = input.value.split(/\s+/).map(routerSearchKey).filter(Boolean);
    let total = 0;
    for (const { section, options } of cards) {
      let visible = 0;
      for (const { guide, card } of options) {
        const terms = routerSearchKey(guide.name + ' ' + guide.example);
        card.hidden = !query.every(term => terms.includes(term));
        if (!card.hidden) visible += 1;
      }
      section.hidden = visible === 0;
      total += visible;
    }
    feedback.textContent = query.length === 0 ? '' : total === 0
      ? 'No matching guide. Choose Other router to continue.'
      : total + (total === 1 ? ' matching guide' : ' matching guides');
  });

  const fallback = element('div', 'router-fallback');
  const fallbackCopy = element('div');
  fallbackCopy.append(element('strong', '', 'Router not listed?'), element('p', 'muted', other.example + '.'));
  fallback.append(fallbackCopy, button(other.name, 'secondary small', () => selectGuide(other)));
  routerList.append(filter, feedback, fallback, groups);
  return routerList;
}

function sampleCard() {
  const card = element('aside', 'sample-card');
  card.setAttribute('aria-label', 'Example report preview');
  const top = element('div', 'sample-title');
  top.append(element('h2', '', 'Example findings'));
  card.append(top);
  for (const [level, finding, evidence] of [
    ['fix', 'Main Wi-Fi is open', 'The router shows no password requirement.'],
    ['review', 'A mesh point has a weak link', 'The router rates its connection back to the network as poor.'],
    ['pass', 'WPS is off', 'The router’s shortcut for joining Wi-Fi is disabled.'],
    ['info', 'Three devices are online', 'Inventory based on the router’s client list.'],
  ]) {
    const row = element('div', 'sample-row');
    const copy = element('div', '');
    copy.append(element('strong', '', finding), element('span', '', evidence));
    row.append(pill(level), copy);
    card.append(row);
  }
  return card;
}

function renderAudit() {
  const guide = state.guide;
  const stage = auditSteps[state.step];
  const page = element('div', 'audit-page');
  const grid = element('div', 'audit-grid');
  const nav = element('nav', 'step-nav');
  nav.setAttribute('aria-label', 'Network audit steps');
  const navHeading = element('div', 'nav-heading');
  navHeading.append(element('h2', 'sidebar-label', 'Network audit'), element('span', 'step-position', 'Step ' + (state.step + 1) + ' of ' + auditSteps.length));
  nav.append(navHeading);
  const steps = element('ol', 'step-list');
  for (const [index, item] of auditSteps.entries()) {
    const line = element('li');
    const control = button(item.title, 'step-button', () => openAudit(index));
    const marker = element('span', 'step-marker', String(index + 1));
    marker.setAttribute('aria-hidden', 'true');
    control.prepend(marker);
    control.disabled = index > 0 && !guide;
    if (state.step === index) control.setAttribute('aria-current', 'step');
    line.append(control);
    steps.append(line);
  }
  nav.append(steps);
  if (guide && state.step) nav.append(button('View current report', 'secondary sidebar-report', showReport));

  const mainPanel = element('section', 'audit-panel');
  mainPanel.setAttribute('aria-labelledby', 'step-title');
  const head = element('header', 'step-heading');
  if (guide && state.step) head.append(element('p', 'step-router', guide.name));
  head.append(title(stage.title, 'step-title'), element('p', 'lead', stage.summary));
  mainPanel.append(head);
  grid.append(nav, mainPanel);
  page.append(grid);

  if (state.step === 0) {
    mainPanel.append(element('p', 'vendor-intro', 'If you bought your own router or mesh system, choose its brand. If you use the equipment supplied by your internet provider, choose the provider if it is listed.'));
    mainPanel.append(renderRouterPicker());
    return page;
  }
  if (stage === accessStep) {
    mainPanel.append(renderPortalAccess(guide));
    const controls = element('div', 'step-controls');
    controls.append(
      button('Back', 'secondary', () => openAudit(0)),
      button('Continue to router setup', 'primary', () => openAudit(setupStep)),
    );
    mainPanel.append(controls);
    return page;
  }

  const audit = currentAudit();
  const noticeKey = guide.id + '-' + stage.id;
  let manualDetails;
  const collector = renderCollector({
    guide, stage, audit, applied: importNotices.get(noticeKey),
    publish(message) {
      importNotices.set(noticeKey, message);
      render(false);
      document.querySelector('#collection-status').focus();
    },
    openManual() {
      manualDetails.open = true;
      const summary = manualDetails.querySelector('summary');
      summary.focus({ preventScroll: true });
      summary.scrollIntoView({ block: 'center' });
    },
  });
  const directions = renderGuide(guide, stage.id);
  if (collector) {
    closeCollector = collector.close;
    mainPanel.append(collector.panel, details('Help finding this screen', directions));
  } else {
    if (stage.id === 'setup') mainPanel.append(element('p', 'vendor-intro', guide.intro));
    mainPanel.append(directions);
  }
  const data = element('form', 'evidence-form');
  data.autocomplete = 'off';
  data.addEventListener('submit', event => {
    event.preventDefault();
    advance();
  });
  const manual = element('div', 'manual-settings');
  if (stage.id === 'devices' && audit.devices.length) data.append(renderInventory(audit));
  if (!collector) manual.append(element('h2', '', stage.id === 'devices' ? 'Record the inventory' : 'Record what you saw'));
  manual.append(element('p', 'muted', 'Leave a field blank when you can’t verify the answer.'));
  const fieldBox = element('div', 'field-grid');
  const extras = element('div', 'field-grid');
  const preferred = guide.preferred?.[stage.id];
  for (const field of fields[stage.id]) {
    if (field.guides && !field.guides.includes(guide.id)) continue;
    const target = preferred && !preferred.includes(field.id) ? extras : fieldBox;
    target.append(renderField(field, audit));
  }
  manual.append(fieldBox);
  if (extras.childElementCount) {
    const extra = details('More settings, if your router shows them', extras);
    if (fields[stage.id].some(field => preferred && !preferred.includes(field.id) && audit.answers[field.id])) extra.open = true;
    manual.append(extra);
  }
  if (stage.id === 'devices' && !audit.devices.length) manual.append(renderInventory(audit));
  if (stage.id === 'exposure' || stage.id === 'health') manual.append(renderNotes(guide, stage));
  if (collector) manualDetails = details('Add or edit answers manually', manual);
  data.append(manualDetails ?? manual);
  const controls = element('div', 'step-controls');
  const advance = () => {
    const invalid = data.querySelector(':invalid');
    for (let parent = invalid?.closest('details'); parent; parent = parent.parentElement.closest('details')) parent.open = true;
    if (!data.reportValidity()) return;
    if (state.step < auditSteps.length - 1) openAudit(state.step + 1);
    else showReport();
  };
  controls.append(
    button('Back', 'secondary', () => openAudit(state.step - 1)),
    button(state.step === auditSteps.length - 1 ? 'See my report' : 'Continue', 'primary', advance),
  );
  data.append(controls);
  mainPanel.append(data);
  return page;
}

function renderPortalAccess(guide) {
  const portal = portalAccess[guide.id];
  const steps = element('ol', 'guide-list portal-steps');
  for (const [heading, text] of [
    ['Connect to your home network', 'Join your main home Wi-Fi or connect by Ethernet. A guest Wi-Fi network may block access to the dashboard.'],
    ['Open the dashboard or app', portal.open],
    ['Sign in there', portal.signIn],
  ]) {
    const item = element('li');
    item.append(element('strong', '', heading), element('p', '', text));
    steps.append(item);
  }
  const panel = element('section', 'guide portal-guide');
  panel.append(steps, element('p', '', 'Leave the dashboard or app open and return here. Enter your password only in the router dashboard or vendor app.'));
  if (portal.local) {
    const addresses = element('ul', 'guide-list');
    for (const instruction of [
      'On iPhone or iPad, open Settings, then Wi-Fi, then tap the information button beside your connected network. Look for Router.',
      'On a Mac, open System Settings, then Wi-Fi. Choose Details beside the connected network and open TCP/IP to see Router.',
      'On Windows, open Settings, then Network & internet, then Advanced network settings. Look under Hardware and connection properties for the IPv4 default gateway.',
    ]) addresses.append(element('li', '', instruction));
    panel.append(details('Find your router’s current address', addresses));
  }
  if (portal.source) panel.append(externalLink('Official access instructions', portal.source));
  return panel;
}

function renderGuide(guide, stageId) {
  const area = element('section', 'guide');
  const heading = element('h2', '', 'Where to look');
  heading.id = 'guide-title';
  area.setAttribute('aria-labelledby', heading.id);
  const list = element('ol', 'guide-list');
  for (const [label, text] of guide[stageId]) {
    const item = element('li');
    item.append(element('strong', '', label), element('p', '', text));
    list.append(item);
  }
  const links = element('ul', 'source-links');
  for (const [label, href] of guide.sources) {
    const item = element('li');
    item.append(externalLink(label, href));
    links.append(item);
  }
  area.append(heading, list);
  if (links.childElementCount) area.append(details('Official ' + guide.name + ' guides', links));
  return area;
}

function selectInput(options, value) {
  const input = element('select');
  for (const [key, label] of options) {
    const option = element('option', '', label);
    option.value = key;
    input.append(option);
  }
  input.value = value ?? '';
  return input;
}

function renderField(field, audit) {
  const { answers } = audit;
  const wrapper = element('div', 'field');
  const label = element('label', '', field.label);
  const help = element('span', 'field-help', field.help);
  const id = 'field-' + field.id;
  help.id = id + '-help';
  label.htmlFor = id;
  let input;
  if (field.options) {
    input = selectInput([['', 'Choose an answer'], ...field.options, ['unavailable', 'Not shown by my router']], answers[field.id]);
  } else {
    input = element('input');
    input.type = field.type;
    input.value = answers[field.id] ?? '';
    if (field.type === 'number') {
      input.min = field.min;
      input.max = field.max;
      input.step = '1';
    } else {
      input.maxLength = 80;
      input.placeholder = field.placeholder;
    }
  }
  input.id = id;
  input.setAttribute('aria-describedby', help.id);
  const source = element('span', 'field-source', audit.sources?.[field.id] ?? '');
  input.addEventListener('input', () => {
    answers[field.id] = input.value;
    if (audit.sources) delete audit.sources[field.id];
    source.textContent = '';
  });
  wrapper.append(label, input, help, source);
  return wrapper;
}

function renderInventory(audit) {
  const section = element('section', 'inventory');
  section.append(element('h3', '', 'Review individual devices'), element('p', 'muted', 'Use names you recognize. IP addresses and hardware addresses are optional in your router and unnecessary here.'));
  const rows = element('div', 'device-rows');
  const feedback = element('p', 'feedback');
  feedback.setAttribute('role', 'status');

  function addDevice(name = '') {
    if (audit.devices.length >= 100) return false;
    audit.devices.push({ name, connection: '', network: '', review: '', signal: '', node: '' });
    return true;
  }

  function redraw(focusIndex) {
    rows.replaceChildren(...audit.devices.map((device, index) => {
      const row = element('fieldset', 'device-row');
      row.append(element('legend', '', 'Device ' + (index + 1)));
      const grid = element('div', 'device-grid');
      for (const descriptor of [
        { key: 'name', label: 'Friendly name', placeholder: 'e.g. Kitchen tablet' },
        { key: 'review', label: 'Recognition', options: deviceOptions },
        { key: 'connection', label: 'Connection', options: connectionOptions },
        { key: 'network', label: 'Network', options: networkOptions },
        { key: 'node', label: 'Access point / mesh node', placeholder: 'Optional' },
        { key: 'signal', label: 'Signal (dBm)', numeric: true, placeholder: 'e.g. -68' },
      ]) {
        const { key, label, options, numeric, placeholder } = descriptor;
        const group = element('div', 'device-field');
        const fieldLabel = element('label', '', label);
        const input = options ? selectInput(options, device[key]) : element('input');
        if (!options) {
          input.type = numeric ? 'number' : 'text';
          input.placeholder = placeholder;
          input.maxLength = 100;
          input.value = device[key] || '';
          if (numeric) {
            input.min = '-120';
            input.max = '-1';
            input.step = '1';
          }
        }
        if (key === 'name') input.className = 'device-name';
        input.id = 'device-' + index + '-' + key;
        fieldLabel.htmlFor = input.id;
        input.addEventListener('input', () => { device[key] = input.value; });
        group.append(fieldLabel, input);
        grid.append(group);
      }
      row.append(grid, button('Remove device ' + (index + 1), 'link-button row-remove', () => {
        audit.devices.splice(index, 1);
        redraw(Math.min(index, audit.devices.length - 1));
        if (!audit.devices.length) add.focus();
      }));
      return row;
    }));
    add.disabled = audit.devices.length >= 100;
    if (focusIndex >= 0) rows.querySelectorAll('.device-name')[focusIndex]?.focus();
  }

  const add = button('Add device', 'secondary small', () => {
    if (addDevice()) redraw(audit.devices.length - 1);
  });
  const pasted = element('textarea');
  pasted.rows = 4;
  pasted.maxLength = 12000;
  pasted.placeholder = 'Kitchen tablet\nLiving room console';
  const pasteLabel = element('label', 'stacked-label', 'Device names, one per line');
  pasteLabel.append(pasted);
  const paste = details('Paste device names', pasteLabel, button('Add names', 'secondary small', () => {
    const existing = new Set(audit.devices.map(device => device.name.trim()));
    let added = 0;
    for (const name of parseDeviceNames(pasted.value)) {
      if (!existing.has(name) && addDevice(name)) added += 1;
    }
    if (added) {
      pasted.value = '';
      redraw();
    }
    feedback.textContent = added
      ? 'Added ' + added + (added === 1 ? ' device.' : ' devices.')
      : 'No new names added. Each distinct name is added once, up to 100 devices.';
  }));
  section.append(rows, add, paste, feedback);
  redraw();
  return section;
}

function renderNotes(guide, stage) {
  const id = guide.id + '-' + stage.id;
  const parent = element('label', 'stacked-label', stage.id === 'exposure'
    ? 'Record the intended device, service, and protocol for any rule you want to revisit.'
    : 'Record the affected room, mesh point, or Ethernet link for your own follow-up.');
  const input = element('textarea');
  input.rows = 4;
  input.maxLength = 1500;
  input.value = notes.get(id) || '';
  input.addEventListener('input', () => { notes.set(id, input.value); });
  parent.append(input);
  const area = details('Add optional technical notes', parent);
  area.open = Boolean(input.value);
  return area;
}

function renderCoverage(report) {
  const list = element('div', 'coverage-list');
  for (const stage of stages) {
    const applicable = report.checks.filter(item => item.section === stage.id && item.level !== 'na');
    const checked = applicable.filter(item => item.level !== 'unknown').length;
    const row = state.example ? element('div', 'coverage-row') : button('', 'coverage-row', () => openAudit(auditSteps.indexOf(stage)));
    const count = applicable.length ? checked + ' of ' + applicable.length : 'Doesn’t apply';
    row.append(element('strong', '', stage.title), element('span', 'coverage-count', count));
    const meter = element('progress', 'evidence-meter');
    meter.setAttribute('aria-hidden', 'true');
    meter.max = applicable.length || 1;
    meter.value = checked;
    row.append(meter);
    list.append(row);
  }
  const breakdown = details('Coverage by section', list);
  breakdown.classList.add('coverage-breakdown');
  return breakdown;
}

function renderReport() {
  const guide = state.example ? archer : state.guide;
  const audit = currentAudit();
  const report = evaluate(audit);
  const page = element('div', 'report-page');
  const top = element('header', 'report-header');
  top.append(
    button(state.example ? 'Back to home' : 'Edit audit answers', 'link-button', () => {
      if (state.example) showHome();
      else openAudit(state.step);
    }),
    title(state.example ? 'Example report' : 'Your network report'),
    element('p', 'lead', state.example
      ? 'Fictional results for a TP-Link Archer. Run your own audit to see findings from your router.'
      : guide.name + ' · Based on the settings and devices you reviewed.'),
  );
  const coverage = element('section', 'coverage');
  coverage.setAttribute('aria-label', 'Report overview');
  for (const level of ['fix', 'review']) {
    const count = report.checks.filter(item => item.level === level).length;
    const metric = count ? button('', 'report-metric metric-' + level, () => {
      const heading = document.getElementById('findings-' + level);
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start' });
    }) : element('div', 'report-metric');
    metric.append(element('span', 'metric-label', statusNames[level]), element('strong', 'metric-number', String(count)));
    coverage.append(metric);
  }
  const evidence = element('div', 'report-metric metric-evidence');
  const score = element('div', 'coverage-number', report.checked + ' / ' + report.applicable);
  evidence.append(element('span', 'metric-label', 'Checks with evidence'), score);
  coverage.append(evidence);
  top.append(coverage, renderCoverage(report));
  page.append(top);
  if (!state.example && !report.checked) {
    const empty = element('section', 'report-empty');
    empty.append(element('h2', '', 'Add your first observation'),
      element('p', '', 'A router screenshot, copied settings, or a manual answer gives the audit something to check. You can start with any screen you recognize.'),
      button('Add router evidence', 'secondary', () => openAudit(setupStep)));
    page.append(empty);
  }

  const baseline = state.example ? null : baselines.get(guide.id);
  if (baseline) page.append(renderComparison(baseline, report));
  const summary = element('div', 'actions report-actions');
  const feedback = element('p', 'feedback');
  feedback.setAttribute('role', 'status');
  const manualCopy = element('div', 'manual-copy');
  manualCopy.hidden = true;
  const copyText = element('textarea');
  copyText.rows = 8;
  copyText.readOnly = true;
  copyText.setAttribute('aria-label', 'Select and copy the audit summary');
  manualCopy.append(copyText);
  summary.append(button('Copy shareable summary', 'primary', async () => {
    const summaryText = formatReport(guide.name, report);
    try {
      await navigator.clipboard.writeText(summaryText);
      feedback.textContent = 'Summary copied. It leaves out device names and notes.';
      manualCopy.hidden = true;
    } catch {
      copyText.value = summaryText;
      manualCopy.hidden = false;
      copyText.focus();
      copyText.select();
      feedback.textContent = 'Select and copy the summary below.';
    }
  }));
  if (!state.example) {
    summary.append(button(baseline ? 'Replace comparison baseline' : 'Compare after a change', 'secondary', () => {
      baselines.set(guide.id, report.checks.map(check => ({ ...check })));
      openAudit(setupStep);
    }));
  } else {
    summary.append(button('Start my own audit', 'secondary', () => openAudit()));
  }
  page.append(summary, feedback, manualCopy);
  if (!state.example && !baseline) {
    page.append(element('p', 'muted comparison-tip', 'To compare, keep this tab open, make the change in your router, then update the relevant answers.'));
  }

  const groups = element('div', 'findings');
  for (const level of Object.keys(statusNames)) {
    const items = report.checks.filter(check => check.level === level);
    if (!items.length) continue;
    const heading = statusNames[level] + ' (' + items.length + ')';
    if (level === 'pass' || level === 'unknown' || level === 'na') {
      const list = element('div', 'finding-list');
      for (const item of items) list.append(renderFinding(item));
      const group = details(heading, list);
      group.classList.add('finding-' + level);
      groups.append(group);
    } else {
      const group = element('section', 'finding-group finding-' + level);
      const sectionTitle = element('h2', '', heading);
      sectionTitle.id = 'findings-' + level;
      sectionTitle.tabIndex = -1;
      group.append(sectionTitle);
      for (const item of items) group.append(renderFinding(item));
      groups.append(group);
    }
  }
  page.append(groups, renderTechnical(audit, report, guide));
  const scope = element('section', 'report-scope');
  scope.append(element('h2', '', 'What this audit can see'), element('p', '', 'This report uses the settings and devices you confirmed from screens, imported data, or manual answers. It cannot verify an offline device, a computer’s firewall or backups, or whether a service is reachable from the internet.'));
  page.append(scope);
  return page;
}

function renderFinding(item) {
  const article = element('article', 'finding');
  article.append(element('h3', '', item.title), element('p', 'muted', item.evidence));
  if (item.action) article.append(element('p', 'finding-action', item.action));
  if (!state.example && ['fix', 'review', 'unknown'].includes(item.level)) {
    const step = auditSteps.findIndex(stage => stage.id === item.section);
    const edit = button('Open ' + auditSteps[step].title.toLowerCase() + ' check', 'link-button finding-link', () => {
      openAudit(step);
      const field = document.getElementById('field-' + item.id);
      if (field) {
        for (let panel = field.closest('details'); panel; panel = panel.parentElement.closest('details')) panel.open = true;
        field.focus({ preventScroll: true });
        field.scrollIntoView({ block: 'center' });
      }
    });
    article.append(edit);
  }
  return article;
}

function renderComparison(previous, report) {
  const before = new Map(previous.map(check => [check.id, check]));
  const after = new Set(report.checks.map(check => check.id));
  const changed = report.checks.filter(check => {
    const earlier = before.get(check.id);
    return !earlier || earlier.level !== check.level || earlier.evidence !== check.evidence;
  });
  const removed = previous.filter(check => !after.has(check.id));
  const section = element('section', 'compare-panel');
  section.append(element('h2', '', 'Changes since your saved baseline'));
  if (!changed.length && !removed.length) {
    section.append(element('p', 'muted', 'No changes in recorded findings yet.'));
    return section;
  }
  const list = element('ul', '');
  for (const check of changed) {
    const earlier = before.get(check.id);
    const row = element('li');
    row.append(element('strong', '', check.title), element('span', '', (earlier ? statusNames[earlier.level] : 'Not assessed') + ' to ' + statusNames[check.level] + '. ' + check.evidence));
    list.append(row);
  }
  for (const check of removed) {
    const row = element('li');
    row.append(element('strong', '', check.title), element('span', '', 'No longer present in the current findings. Check that the relevant observation is still recorded.'));
    list.append(row);
  }
  section.append(list);
  return section;
}

function renderTechnical(audit, report, guide) {
  const wrapper = element('div', 'technical-content');
  const list = element('dl', 'raw-evidence');
  for (const stage of stages) {
    for (const field of fields[stage.id]) {
      const value = audit.answers[field.id];
      if (value === undefined || value === '') continue;
      const label = value === 'unavailable' ? 'Unavailable' : field.options?.find(option => option[0] === value)?.[1] || value;
      const origin = audit.sources?.[field.id];
      list.append(element('dt', '', field.label), element('dd', '', origin ? label + ' · ' + origin : label));
    }
  }
  wrapper.append(list.childElementCount ? list : element('p', 'muted', 'No answers entered yet.'));
  if (report.recorded.length) {
    const heading = element('h3', '', 'Reviewed device details');
    const devices = element('ul', 'report-devices');
    for (const device of report.recorded) {
      const row = element('li');
      const detail = [
        networkOptions.find(option => option[0] === device.network)?.[1],
        connectionOptions.find(option => option[0] === device.connection)?.[1],
        deviceOptions.find(option => option[0] === device.review)?.[1],
        device.node, device.signal ? device.signal + ' dBm' : '',
      ].filter(Boolean).join(' · ');
      row.append(element('strong', '', device.name), element('span', '', detail));
      devices.append(row);
    }
    wrapper.append(heading, devices);
  }
  if (!state.example) {
    for (const stage of stages) {
      const note = notes.get(guide.id + '-' + stage.id);
      if (note?.trim()) wrapper.append(element('h3', '', stage.title + ' notes'), element('p', 'user-note', note));
    }
  }
  return details('Technical details from this tab', wrapper);
}

document.querySelector('#home-button').addEventListener('click', showHome);
document.querySelector('#example-button').addEventListener('click', showExample);
document.querySelector('#privacy-button').addEventListener('click', () => privacy.showModal());
document.querySelector('#privacy-close').addEventListener('click', () => privacy.close());
window.addEventListener('pagehide', () => closeCollector?.());
window.addEventListener('pageshow', event => { if (event.persisted) render(false); });
window.addEventListener('popstate', event => {
  const view = views.get(event.state?.auditView);
  if (!view) return;
  Object.assign(state, view);
  render();
});
rememberView(true);
render(false);
