# Home Network Auditor

A no-install, browser-only audit for home router settings and connected devices. It uses ordinary JavaScript rules and text templates. Audit inputs, notes, device labels, and comparisons stay in tab memory. The Cloudflare site serves static files and has no audit endpoint.

Choose your router as the first step. Guides cover ARRIS SURFboard, ASUS, eero, FRITZ!Box, Google Nest Wifi, Linksys, NETGEAR genie cable gateways (including C6300v2), Nighthawk, Orbi, TP-Link Archer and Deco, UniFi, and gateways from AT&T, CenturyLink, Cox, Spectrum, Starlink, T-Mobile, Verizon, and Xfinity. **Other router** offers a general walkthrough and the same screenshot, screen-sharing, pasted-text, and manual inputs.

Each guide starts with directions to the dashboard or vendor app. Choose or drop one or more screenshots, paste an image from the clipboard, or capture a router tab or window. Screen sharing requires browser support and stops after one frame. If the browser offers only whole-screen sharing, use the screenshot picker. Keep the current tab open while working. Reloading clears the audit.

The bundled English OCR reader processes images on the user's device. The collection rules look for labeled settings, readable device rows, and known visual controls. On the NETGEAR genie screens, they can read selected Wi-Fi radios and guest checkboxes, distinguish manual forwards from UPnP mappings, and recognize visibly empty tables. The five main genie screens can be submitted together from Router setup. Each image gets a result, and the user reviews the proposed values before applying them. Conflicts and unreadable settings stay open. A hidden device name or an incomplete table provides insufficient evidence for a total.

**Paste copied settings** accepts a label with its current value. This works well for a text readout. Use a screenshot for choices indicated only by a dot or checkmark. Different models, firmware versions, languages, and app layouts can expose different settings. Each section supports manual entry and can be skipped. On a C6300v2, the optional connection statistics open in a separate window under **ADVANCED → ADVANCED Home → Internet Port → Show Statistics**. For the cable provider connection, open **BASIC → Cable Connection** and include **Startup Procedure → Connectivity State** with its Status and Comment columns. [NETGEAR C6300v2 manual, page 26](https://www.downloads.netgear.com/files/GDC/C6300v2/C6300v2_All_MSOs_UM_EN.pdf#page=26) · [Port statistics, page 76](https://www.downloads.netgear.com/files/GDC/C6300v2/C6300v2_All_MSOs_UM_EN.pdf#page=76)

UniFi also offers an optional direct import from Site Manager and the Cloud Connector. It uses read-only requests for the selected site’s clients, devices, Wi-Fi broadcasts, networks, and firewall policy counts. The browser sends the temporary UniFi API key directly to `api.ui.com`. A limited credential and a compatible console are needed. Counts describe what UniFi returns. They do not establish whether an inbound rule is reachable or whether a VLAN is isolated.

The report shows which checks have evidence, prioritizes findings, and links each follow-up back to the relevant section. It covers Wi-Fi authentication and channels, WPS, guest and smart-home network boundaries, device inventory, firmware status, inbound rules, UPnP, IPv6 firewall settings, DNS, and Ethernet or mesh links. Findings describe the settings the user confirmed. A routing rule or an empty mapping table by itself cannot establish whether a service is reachable from the internet. The copyable summary omits device names and technical notes. Comparison baselines stay in the same tab.

## Develop

Use Node.js 20 or newer. The browser’s OCR assets ship in `public/ocr`, so the local preview and deployment do not need a package install or build. Asset provenance is listed in `public/ocr/NOTICE.txt`.

    npm test
    npm run dev

The development server serves the static files and headers on port 3000.

## Browser testing

The optional release check uses Python Playwright and Chromium. It exercises each router guide’s access instructions, all five audit steps, pasted text, screenshot OCR, manual answer values, and the report. The inputs are fictional settings. Requests are served from the local project files with the deployed security headers.

    python3 -m pip install playwright
    python3 -m playwright install chromium
    python3 scripts/browser-qa.py

Use `--paste-only` for a quicker check, `--mobile` for a phone-sized viewport, or pass guide IDs such as `genie orbi other` to test a subset. Use `--artifacts path/to/folder` to keep the fixture images and any failure screenshots. To use WebKit, install its Playwright browser and pass `--engine webkit`.

For the C6300v2 regression, run `python3 test/netgear-browser.py --guards`. It generates five full-page screenshot fixtures, imports them together, and checks the confirmed report. It also tests redacted device rows, ambiguous radio selections, Port Triggering, and a cropped table. Add `--browser webkit` to exercise a phone-sized WebKit viewport.

## Cloudflare Workers

Deploy as a Worker with static assets. The existing `wrangler.jsonc` points `assets.directory` at `./public`. The Worker serves those files directly, without an application build, script entry point, or runtime bindings.

For automatic deployment, connect this repository to a Worker in Cloudflare. Use `main` as the production branch, leave the root directory at its repository-root default, leave the build command empty, and use `npx wrangler deploy` as the deploy command. The Worker name in Cloudflare should match `name` in `wrangler.jsonc`. To deploy from an authenticated local shell, run `npx wrangler deploy` from the repository root.

Leave Web Analytics and other injected scripts disabled to keep the deployed site’s privacy statement accurate. Workers applies `public/_headers` to static responses. The page blocks outbound connections. The OCR worker can load its same-origin engine files, and the separate UniFi worker can connect only to the official UniFi API. After deployment, verify the response headers for `/`, `/ocr/worker.min.js`, and `/collection/unifi-worker.mjs`.

[Cloudflare Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) · [Static asset configuration](https://developers.cloudflare.com/workers/static-assets/binding/) · [Static asset headers](https://developers.cloudflare.com/workers/static-assets/headers/)
