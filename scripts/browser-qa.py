#!/usr/bin/env python3
"""Optional browser release check. See Browser testing in README.md."""

import argparse
from concurrent.futures import ProcessPoolExecutor
import html
import json
import mimetypes
from pathlib import Path
import re
import subprocess
from string import Template
from tempfile import TemporaryDirectory
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

SCRIPT_DIR = Path(__file__).resolve().parent
PUBLIC = SCRIPT_DIR.parent / 'public'
ORIGIN = 'https://audit-browser-check.test'
MARKUP = Template("""<!doctype html><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Demo router screen</title>
<style>
body { margin: 0; background: #f2f4f8; color: #101216; font: 30px Arial, sans-serif; }
header { padding: 25px 40px; background: #e3ebf7; color: #19283e; }
article { margin: 35px; padding: 30px; background: white; border: 1px solid #8e9fb5; max-width: 1000px; }
h1 { margin: 0 0 28px; font-size: 32px; }
table { border-collapse: collapse; width: 100%; }
td { border-bottom: 1px solid #ccd0d8; padding: 16px 20px; }
</style>
<header>Demo router screen</header>
<article>
<h1>$stage</h1><table><tr><td>$label:</td><td>$value</td></tr></table>
</article>""")


def header_rules():
    rules = {}
    for line in (PUBLIC / '_headers').read_text().splitlines():
        if line.startswith('/'):
            route = rules.setdefault(line.strip(), {})
        elif line.startswith('  '):
            name, value = line.strip().split(': ', 1)
            route[name] = value
    return rules


def make_route(rules):
    def handle(route):
        request = route.request
        url = urlparse(request.url)
        if url.scheme in {'blob', 'data'}:
            route.continue_()
            return
        if url.netloc != urlparse(ORIGIN).netloc or request.method != 'GET':
            route.abort()
            return
        asset = (PUBLIC / (url.path.lstrip('/') or 'index.html')).resolve()
        if not asset.is_relative_to(PUBLIC) or not asset.is_file():
            route.fulfill(status=404, body='Fixture missing')
            return
        known_types = {
            '.js': 'text/javascript',
            '.mjs': 'text/javascript',
            '.wasm': 'application/wasm',
            '.gz': 'application/octet-stream',
        }
        media_type = known_types.get(asset.suffix) or mimetypes.guess_type(asset)[0]
        route.fulfill(
            status=200,
            body=asset.read_bytes(),
            content_type=media_type,
            headers=rules['/*'] | rules.get(url.path, {}),
        )
    return handle


def button(page, name):
    return page.get_by_role('button', name=name, exact=True)


def heading(page, name):
    return page.get_by_role('heading', name=name, exact=True)


def suggestion(page, field, value):
    return (page.locator('.import-choice')
            .filter(has=page.get_by_text(field, exact=True))
            .filter(has=page.get_by_text(re.compile('^' + re.escape(value) + r'(?: · |$)', re.I))))


def manual_field(page, name):
    field = page.get_by_label(name, exact=True)
    if not field.is_visible():
        manual = page.get_by_text('Add or edit answers manually', exact=True)
        if not manual.evaluate('(e) => e.parentElement.open'):
            manual.click()
    if not field.is_visible():
        page.get_by_text('More settings, if your router shows them', exact=True).click()
    return field


def choose_guide(page, guide):
    button(page, 'Get started').click()
    search = page.get_by_label('Find your router', exact=True)
    if guide['id'] == 'other':
        search.fill('unlisted test model')
        button(page, 'Other router').click()
    else:
        search.fill(guide['name'])
        page.locator('.router-card').filter(has=page.get_by_text(guide['name'], exact=True)).click()
    expect(heading(page, 'Access your router')).to_be_focused()
    assert page.locator('.portal-guide li').count() >= 3
    if guide['source']:
        link = page.get_by_role('link', name='Official access instructions', exact=True)
        expect(link).to_have_attribute('href', guide['source'])
    button(page, 'Continue to router setup').click()


def render_fixture(page, sample, path):
    page.set_content(MARKUP.substitute(
        stage=html.escape(sample['stage']),
        label=html.escape(sample['label']),
        value=html.escape(sample['text']),
    ))
    page.screenshot(path=path)


def verify_firmware_punctuation(page, fixture_page, sample, artifacts):
    # A separate wide-column rendering once lost the first period in bundled OCR.
    image = artifacts / 'firmware-punctuation.png'
    render_fixture(fixture_page, {**sample, 'text': 'V1.2.4'}, image)
    page.bring_to_front()
    page.get_by_label('Router screenshot', exact=True).set_input_files(image)
    status = page.locator('#collection-status')
    expect(status).not_to_have_attribute('data-phase', 'busy', timeout=40000)
    correct = suggestion(page, sample['field'], 'V1.2.4')
    if not correct.is_visible():
        expect(status).to_contain_text('Conflicting settings found')
    wrong = suggestion(page, sample['field'], 'V12.4')
    expect(wrong).to_have_count(0)


def verify_stage(page, fixture_page, guide, sample, artifacts, paste_only):
    stage = sample['stage']
    expect(heading(page, stage)).to_be_focused()
    expect(button(page, stage)).to_have_attribute('aria-current', 'step')
    expect(heading(page, 'Read a router screen')).to_be_visible()
    path = page.locator('.collection-path')
    if sample['path']:
        expect(path).not_to_have_text('')
    expect(button(page, 'Choose screenshot')).to_be_visible()
    page.get_by_text('Paste copied settings', exact=True).click()
    paste = page.get_by_label('Text copied from your router', exact=True)
    paste.fill(sample['label'] + ':\t' + sample['text'])
    button(page, 'Read pasted settings').click()
    row = suggestion(page, sample['field'], sample['displayValue'])
    choice = row.get_by_role('checkbox')
    expect(choice).to_be_checked()
    if not paste_only:
        image = artifacts / (guide['id'] + '-' + sample['stageId'] + '.png')
        render_fixture(fixture_page, sample, image)
        page.bring_to_front()
        page.get_by_label('Router screenshot', exact=True).set_input_files(image)
        try:
            expect(choice).to_be_visible(timeout=40000)
            if 'One character was unclear.' in row.inner_text():
                expect(choice).not_to_be_checked()
            choice.check()
        except AssertionError as error:
            status = page.locator('#collection-status').inner_text()
            raise AssertionError('Screenshot expected ' + sample['label'] + ' / ' + sample['text'] + '. ' + status) from error
    button(page, 'Apply selected').click()
    expect(page.locator('#collection-status')).to_contain_text('1 selection applied')
    target = manual_field(page, sample['field'])
    expected = sample['value']
    if sample['id'] == 'firmware':
        expected = re.compile('^' + re.escape(expected) + '$', re.I)
    expect(target).to_have_value(expected)


def verify_guide(page, fixture_page, guide, artifacts, paste_only):
    choose_guide(page, guide)
    for index, sample in enumerate(guide['samples']):
        try:
            if index == 0 and guide['id'] == 'starlink' and not paste_only:
                verify_firmware_punctuation(page, fixture_page, sample, artifacts)
                button(page, sample['stage']).click()
            verify_stage(page, fixture_page, guide, sample, artifacts, paste_only)
        except Exception:
            page.screenshot(path=artifacts / ('failure-' + guide['id'] + '-' + sample['stageId'] + '.png'))
            raise
        button(page, 'See my report' if index + 1 == len(guide['samples']) else 'Continue').click()
    expect(heading(page, 'Your network report')).to_be_focused()
    expect(page.get_by_text(guide['name'] + ' · Based on the settings', exact=False)).to_be_visible()
    button(page, 'Edit audit answers').click()
    expect(heading(page, 'Network health')).to_be_focused()
    button(page, 'View current report').click()
    expect(heading(page, 'Your network report')).to_be_focused()


def run_batch(browser_args):
    guides, options, artifacts = browser_args
    failures = []
    passed = 0
    with sync_playwright() as playwright:
        browser_type = getattr(playwright, options['engine'])
        browser = browser_type.launch(executable_path=options['executable'])
        for guide in guides:
            context = browser.new_context(
                viewport={'width': 390 if options['mobile'] else 1280, 'height': 800},
                is_mobile=options['mobile'], has_touch=options['mobile'], reduced_motion='reduce',
            )
            context.route('**/*', make_route(header_rules()))
            page = context.new_page()
            page.set_default_timeout(12000)
            errors = []
            page.on('pageerror', lambda err: errors.append(str(err)))
            fixture_page = None if options['paste_only'] else context.new_page()
            if fixture_page is not None:
                fixture_page.set_viewport_size({'width': 1280, 'height': 800})
            page.bring_to_front()
            try:
                page.goto(ORIGIN)
                verify_guide(page, fixture_page, guide, artifacts, options['paste_only'])
                assert not errors, errors
                passed += 1
                print(f'PASS {guide["id"]}: access, five stages, apply, report', flush=True)
            except Exception as error:
                failures.append(guide['id'])
                print(f'FAIL {guide["id"]}: {error}', flush=True)
            finally:
                context.close()
        browser.close()
    return passed, failures


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--engine', choices=['chromium', 'webkit'], default='chromium')
    parser.add_argument('--executable', help='Use an installed browser executable instead of Playwright’s browser')
    parser.add_argument('--paste-only', action='store_true', help='Skip image OCR for a quicker UI check')
    parser.add_argument('--mobile', action='store_true', help='Use a 390px viewport with touch')
    parser.add_argument('--jobs', type=int, default=2, help='Number of browser processes to use')
    parser.add_argument('--artifacts', type=Path, help='Save fixtures and any failure screenshots to this directory')
    parser.add_argument('guides', nargs='*', help='Optional guide IDs. Exercises all guides by default')
    options = parser.parse_args()
    guides = json.loads(subprocess.check_output(['node', SCRIPT_DIR / 'browser-qa-fixtures.mjs']))
    selected = [guide for guide in guides if not options.guides or guide['id'] in options.guides]
    unknown = set(options.guides) - {guide['id'] for guide in selected}
    if unknown or options.jobs < 1:
        parser.error('Unknown guide IDs: ' + ', '.join(sorted(unknown)) if unknown else '--jobs must be at least 1')
    jobs = min(options.jobs, len(selected))
    passed, failures = 0, []
    with TemporaryDirectory(prefix='network-audit-browser-') as temporary:
        artifacts = options.artifacts or Path(temporary)
        artifacts.mkdir(parents=True, exist_ok=True)
        batches = [(selected[index::jobs], vars(options), artifacts) for index in range(jobs)]
        with ProcessPoolExecutor(max_workers=jobs) as pool:
            for count, faults in pool.map(run_batch, batches):
                passed += count
                failures.extend(faults)
    mode = 'paste' if options.paste_only else 'paste and OCR'
    print(f'{passed}/{len(selected)} guides passed all five stages with {mode}.')
    if failures:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
