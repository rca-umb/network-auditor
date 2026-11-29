# Home Network Audit

A no-install, browser-only audit for home router settings and connected devices. It uses ordinary JavaScript rules and text templates. Audit inputs, notes, device labels, and comparisons stay in tab memory. The Cloudflare site serves static files and has no audit endpoint.

Choose your router as the first step. The audit has guides for ARRIS SURFboard, ASUS, eero, FRITZ!Box, Google Nest Wifi, Linksys, NETGEAR Nighthawk and Orbi, TP-Link Archer and Deco, UniFi, and gateways from AT&T, CenturyLink, Cox, Spectrum, Starlink, T-Mobile, Verizon, and Xfinity. Other router opens the general guide for any brand.

Each guide begins with an optional access step that explains how to open the router dashboard or vendor app. For named routers the audit then points to the relevant screen and offers screenshot reading, capture of a browser tab or window on supported browsers, and copied settings. The reader recognizes visible English labels and can fill in supported settings or device rows after review. A share stops after one picture. Screenshots and shared frames are processed in the browser using bundled OCR. If the browser only offers whole-screen sharing, use a screenshot. Unverified settings can still be entered manually. Other router uses the manual walkthrough.

Use **Paste copied settings** to paste the text of a label and its current value together. The audit looks for the same settings in pasted text and screenshots. When it cannot identify a value, it explains what happened above the paste controls and offers a shortcut to manual entry.

UniFi also offers an optional direct import from Site Manager and the Cloud Connector. It uses read-only requests for the selected site’s clients, devices, Wi-Fi broadcasts, networks, and firewall policy counts. The browser sends the temporary UniFi API key directly to `api.ui.com`. A limited credential and a compatible console are needed. Counts describe what UniFi returns. They do not establish whether an inbound rule is reachable or whether a VLAN is isolated.

The report covers Wi-Fi authentication, WPS, guest and smart-home network boundaries, device inventory, firmware update status, inbound rules, UPnP, IPv6 firewall settings, DNS, and Ethernet or mesh links. The app distinguishes configured policies from verified connectivity. It does not scan networks, infer public reachability, or generate commands. The copyable summary omits device names and technical notes. Comparison baselines stay in the same tab.

## Develop

Use Node.js 20 or newer. The browser’s OCR assets ship in `public/ocr`, so the local preview and deployment do not need a package install or build. Asset provenance is listed in `public/ocr/NOTICE.txt`.

    npm test
    npm run dev

The development server serves the static files and headers on port 3000.

## Cloudflare Workers

Deploy as a Worker with static assets. The existing `wrangler.jsonc` points `assets.directory` at `./public`. The Worker serves those files directly, without an application build, script entry point, or runtime bindings.

For automatic deployment, connect this repository to a Worker in Cloudflare. Use `main` as the production branch, leave the root directory at its repository-root default, leave the build command empty, and use `npx wrangler deploy` as the deploy command. The Worker name in Cloudflare should match `name` in `wrangler.jsonc`. To deploy from an authenticated local shell, run `npx wrangler deploy` from the repository root.

Leave Web Analytics and other injected scripts disabled to keep the deployed site’s privacy statement accurate. Workers applies `public/_headers` to static responses. The page blocks outbound connections. The OCR worker can load its same-origin engine files, and the separate UniFi worker can connect only to the official UniFi API. After deployment, verify the response headers for `/`, `/ocr/worker.min.js`, and `/collection/unifi-worker.mjs`.

[Cloudflare Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) · [Static asset configuration](https://developers.cloudflare.com/workers/static-assets/binding/) · [Static asset headers](https://developers.cloudflare.com/workers/static-assets/headers/)
