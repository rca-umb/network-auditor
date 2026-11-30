"""Run the optional NETGEAR screenshot regression in a real browser.

Install Playwright with `python -m pip install playwright` and install a browser
with `python -m playwright install chromium` or `python -m playwright install webkit`.
Run `python test/netgear-browser.py` for desktop Chromium, or add `--browser webkit`
for WebKit with a mobile viewport. `--guards` adds incomplete captures and the
Cable Connection alternative.
"""

import argparse
from html import escape
from mimetypes import guess_type
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright


PUBLIC = Path(__file__).resolve().parents[1] / "public"
TEMPLATE = Path(__file__).with_name("fixtures") / "netgear-genie.html"
TEST_ORIGIN = "https://network-audit.test"
WIDTH, HEIGHT = 1952, 1269


def choice(label, selected=False, kind="radio"):
    state = " on" if selected else ""
    return f'<div class="choice"><div class="{kind}{state}"></div><span>{escape(label)}</span></div>'


def row(label, value, status=None):
    detail = f"<span>{escape(status)}</span>" if status else ""
    return f'<div class="row"><span>{escape(label)}</span><span class="input">{escape(value)}</span>{detail}</div>'


def section(y, body):
    return f'<div class="bin" style="top:{y - 284}px">{body}</div>'


def actions(*labels):
    buttons = "".join(f'<div class="action">{escape(label)}</div>' for label in labels)
    return f'<div class="actions">{buttons}</div>'


def table(headers, rows=()):
    heading = "".join(f"<th>{escape(label)}</th>" for label in headers)
    body = "".join("<tr>" + "".join(f"<td>{value}</td>" for value in cells) + "</tr>" for cells in rows)
    return f'<table class="table"><tr>{heading}</tr>{body}</table>'


def device_screen():
    hidden = '<span class="redacted">Hidden</span>'
    wireless_headers = ("SSID", "IP Address", "MAC Address", "Device Name")
    body = "<h1>Attached Devices</h1>"
    body += section(410, "<b>Access Control:</b> Turned Off")
    body += section(492, "<h2>Wired Devices</h2>" + table(("#", "IP Address", "MAC Address", "Device Name")))
    for band, y in (("2.4G", 616), ("5G", 840)):
        heading = f"<h2>{band} Wireless Devices (Wireless intruders also show up here)</h2>"
        body += section(y, heading + table(wireless_headers, [(hidden,) * 4]))
    return body


def wireless_screen(guest=False, ambiguous=False):
    heading = "Guest Network Settings" if guest else "Wireless Setup"
    body = f"<h1>{heading}</h1><hr>"
    bands = (
        ("2.4GHz b/g/n", "1", "Up to 450 Mbps", 550),
        ("5GHz a/n/ac", "153", "Up to 1.3 Gbps", 867),
    )
    options = ("None", "WPA2-PSK [AES]", "WPA-PSK [TKIP] + WPA2-PSK [AES]")
    for index, (band, channel, mode, y) in enumerate(bands):
        profile = " - Profile" if guest else ""
        content = f"<h2>Wireless Network ({band}){profile}</h2>"
        if guest:
            content += choice("Enable Guest Network", kind="check")
            content += choice("Enable SSID Broadcast", selected=True, kind="check")
            content += choice("Allow guests to see each other and access my local network", kind="check")
            content += row("Guest Wireless Network Name (SSID):", "Guest Example")
        else:
            content += row("Name (SSID):", "Example House")
            content += row("Channel:", "Auto", status=f"Current : {channel}")
            content += row("Mode:", mode)
        content += f"<hr><h3>Security Options{profile}</h3>"
        for option, label in enumerate(options):
            selected = option == (0 if guest else 1) or (ambiguous and index == 0 and option == 0)
            content += choice(label, selected=selected)
        body += section(y, content)
    return body


def forwarding_screen(triggering=False, cropped=False):
    body = "<h1>Port Forwarding / Port Triggering</h1>"
    form = choice("Port Forwarding", selected=not triggering) + choice("Port Triggering", selected=triggering)
    form += row("Service Name", "FTP ▾") + row("Server IP Address:", "192.0.2.1") + actions("Add")
    body += section(344, form)
    grid = "<h3>Port Forwarding Portmap Table</h3>"
    grid += table(("#", "Service Name", "External Port", "External IP Address", "Internal Port", "Internal IP Address"))
    if not cropped:
        grid += '<div class="cyan"></div>' + actions("Edit Service", "Delete Service", "Add Custom Service")
    return body + section(518, grid)


def upnp_screen():
    body = "<h1>UPnP</h1><hr>"
    form = choice("Turn UPnP On", selected=True, kind="check")
    form += row("Advertisement Period (in minutes):", "30")
    form += row("Advertisement Time to Live (in hops):", "4")
    body += section(450, form)
    grid = "<h3>UPnP Portmap Table</h3>" + table(("Active", "Protocol", "Int. Port", "Ext. Port", "IP Address"))
    return body + section(575, grid + '<div class="cyan"></div>' + actions("Refresh"))


def cable_connection_screen():
    procedure = table(
        ("Procedure", "Status", "Comment"),
        (
            ("Acquire Downstream Channel", "393000000 Hz", "Locked"),
            ("Connectivity State", "OK", "Operational"),
            ("Boot State", "OK", "Operational"),
            ("Security", "Enabled", "BPI+"),
        ),
    )
    return "<h1>Cable Connection</h1>" + section(381, "<h2>Startup Procedure</h2>" + procedure)


def fixture_markup(selected, body):
    labels = (
        "Home", "Internet", "Wireless", "Attached Devices", "Guest Network", "USB Storage",
        "Advanced Home", "Setup Wizard", "Setup", "Administration", "Advanced Setup",
        "Port Forwarding / Port Triggering", "UPnP",
    )
    navigation = "".join(
        f'<div class="{"active" if label == selected else ""}">{escape(label)}</div>' for label in labels
    )
    return TEMPLATE.read_text(encoding="utf-8").replace("{{NAV}}", navigation).replace("{{BODY}}", body)


def generate_fixtures(browser, directory, guards):
    screens = {
        "devices": ("Attached Devices", device_screen()),
        "wireless": ("Wireless", wireless_screen()),
        "guest": ("Guest Network", wireless_screen(guest=True)),
        "forwarding": ("Port Forwarding / Port Triggering", forwarding_screen()),
        "upnp": ("UPnP", upnp_screen()),
    }
    if guards:
        screens.update({
            "wireless-ambiguous": ("Wireless", wireless_screen(ambiguous=True)),
            "triggering": ("Port Forwarding / Port Triggering", forwarding_screen(triggering=True)),
            "forwarding-crop": ("Port Forwarding / Port Triggering", forwarding_screen(cropped=True)),
            "cable-connection": ("Cable Connection", cable_connection_screen()),
        })
    page = browser.new_page(viewport={"width": WIDTH, "height": HEIGHT})
    paths = {}
    for name, (label, markup) in screens.items():
        path = directory / f"{name}.png"
        page.set_content(fixture_markup(label, markup))
        crop = {"x": 664, "y": 284, "width": 862, "height": 360} if name == "cable-connection" else None
        page.screenshot(path=path, clip=crop, animations="disabled")
        paths[name] = path
    page.context.close()
    return paths


def configured_headers():
    groups = {}
    for line in (PUBLIC / "_headers").read_text(encoding="utf-8").splitlines():
        if line.startswith("/"):
            groups[line.strip()] = current = {}
        elif line.startswith("  "):
            name, value = line.strip().split(": ", 1)
            current[name] = value
    return groups


def serve_static_files(context):
    headers = configured_headers()

    def handle(route):
        url = urlsplit(route.request.url)
        if url.scheme in ("blob", "data"):
            route.continue_()
            return
        if url.hostname != "network-audit.test":
            raise AssertionError(f"Unexpected external request in browser regression: {url.hostname}")
        if route.request.method != "GET":
            raise AssertionError(f"Unexpected {route.request.method} request in browser regression")
        asset = (PUBLIC / (unquote(url.path).lstrip("/") or "index.html")).resolve()
        if not asset.is_relative_to(PUBLIC) or not asset.is_file():
            route.fulfill(status=404)
            return
        content_type = {
            ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm",
            ".gz": "application/octet-stream",
        }.get(asset.suffix, guess_type(asset)[0] or "application/octet-stream")
        route.fulfill(
            status=200, body=asset.read_bytes(), content_type=content_type,
            headers=headers["/*"] | headers.get(url.path, {}),
        )

    context.route("**/*", handle)


def choose_genie(page):
    page.goto(TEST_ORIGIN + "/")
    page.get_by_role("button", name="Get started", exact=True).click()
    page.get_by_role("button", name="NETGEAR genie cable gateway", exact=False).click()
    page.get_by_role("button", name="Continue to router setup", exact=True).click()
    expect(page.get_by_role("heading", name="Router setup", exact=True)).to_be_visible()


def choose_screenshots(page, paths):
    button = page.get_by_role("button", name="Choose screenshot", exact=True)
    with page.expect_file_chooser() as opened:
        button.click()
    opened.value.set_files(paths)
    expect(button).to_be_enabled(timeout=240_000)


def suggestions(page):
    return {
        row.locator("strong").inner_text(): row.locator("span").inner_text()
        for row in page.locator(".import-choice > span").all()
    }


def check_five_screens(page, paths):
    choose_genie(page)
    order = ("devices", "wireless", "guest", "forwarding", "upnp")
    choose_screenshots(page, [paths[name] for name in order])
    receipts = page.get_by_text("Results for 5 screenshots", exact=True)
    expect(receipts).to_be_visible()
    receipts.click()
    readings = page.locator(".capture-receipts li").all_text_contents()
    sections = ("Connected devices", "Wi-Fi and guests", "Wi-Fi and guests", "Internet exposure", "Internet exposure")
    assert len(readings) == len(sections), readings
    assert all(receipt.startswith(section + " ·") for receipt, section in zip(readings, sections)), readings
    required = {
        "Router model": "C6300v2",
        "Installed firmware version": "V1.03.13",
        "Device access control": "Off",
        "Main Wi-Fi security": "WPA2 with AES",
        "Guest network": "Off",
        "Guest access to home devices": "Guest access to the home network is blocked",
        "Current 2.4 GHz channel": "1",
        "Current 5 GHz channel": "153",
        "Enabled manual port forwards": "0",
        "Automatic port mapping (UPnP or PCP)": "On",
        "Active automatic port mappings": "0",
    }
    found = suggestions(page)
    assert required.items() <= found.items(), f"Unexpected batch review: {found!r}"
    assert not any("device entr" in field.lower() for field in found), found
    page.get_by_role("button", name="Apply selected", exact=True).click()
    page.get_by_role("button", name="View current report", exact=True).click()
    for finding in ("Device access control is off", "Main Wi-Fi uses WPA2-AES", "Guest Wi-Fi is off"):
        expect(page.get_by_role("heading", name=finding, exact=True)).to_be_visible()
    expect(page.get_by_text("UPnP is enabled. The router showed no active mappings", exact=False)).to_be_visible()
    report = page.locator("main").text_content()
    for private_fixture_value in ("192.0.2.", "Example House", "Guest Example"):
        assert private_fixture_value not in report


def check_guards(page, paths):
    choose_genie(page)
    page.get_by_role("button", name="Internet exposure", exact=True).click()
    choose_screenshots(page, paths["wireless"])
    expect(page.locator("#collection-status")).to_contain_text("Found values for Wi-Fi and guests")
    assert suggestions(page)["Main Wi-Fi security"] == "WPA2 with AES"
    choose_screenshots(page, paths["wireless-ambiguous"])
    assert "Main Wi-Fi security" not in suggestions(page)
    for name in ("triggering", "forwarding-crop"):
        choose_screenshots(page, paths[name])
        assert "Enabled manual port forwards" not in suggestions(page)


def check_cable_connection(page, path):
    choose_genie(page)
    page.get_by_role("button", name="Connected devices", exact=True).click()
    choose_screenshots(page, path)
    expect(page.locator("#collection-status")).to_contain_text("Found values for Network health")
    assert suggestions(page) == {"Cable connection state": "OK / Operational"}
    page.get_by_role("button", name="Apply selected", exact=True).click()
    page.get_by_role("button", name="View current report", exact=True).click()
    expect(page.get_by_role("heading", name="Cable gateway reports an operational connection", exact=True)).to_be_visible()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=("chromium", "webkit"), default="chromium")
    parser.add_argument("--executable-path", help="Use an existing compatible browser binary")
    parser.add_argument("--guards", action="store_true", help="Also exercise incomplete captures and Cable Connection")
    args = parser.parse_args()
    with sync_playwright() as playwright, TemporaryDirectory(prefix="netgear-browser-") as temp:
        browser = getattr(playwright, args.browser).launch(executable_path=args.executable_path)
        fixtures = generate_fixtures(browser, Path(temp), args.guards)
        context_options = {}
        if args.browser == "webkit":
            context_options = {"viewport": {"width": 390, "height": 844}, "is_mobile": True, "has_touch": True}
        context = browser.new_context(**context_options)
        serve_static_files(context)
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        check_five_screens(page, fixtures)
        print(f"{args.browser}: five screenshots reviewed and applied from Router setup.", flush=True)
        if args.guards:
            check_guards(page, fixtures)
            print(f"{args.browser}: cross-step, ambiguous radio, triggering and crop guards passed.", flush=True)
            check_cable_connection(page, fixtures["cable-connection"])
            print(f"{args.browser}: Cable Connection routed to Network health and appeared in the report.", flush=True)
        assert not errors, errors
        browser.close()


if __name__ == "__main__":
    main()
