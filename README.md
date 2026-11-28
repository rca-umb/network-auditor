# Home Network Audit

A no-install, browser-only audit for home router settings and connected devices. It uses ordinary JavaScript rules and text templates. Audit inputs, notes, device labels, and comparisons stay in tab memory. The Cloudflare site serves static files and has no audit endpoint.

The guided paths cover TP-Link Archer, ASUSWRT, Xfinity Gateways, Google Nest Wifi, eero, and UniFi. Each path explains where to find observations and links to the vendor’s documentation. Router login stays in the vendor dashboard or app. Users can paste a names-only device list, enter individual observations, or leave fields blank.

The report covers Wi-Fi authentication, WPS, guest and smart-home network boundaries, device inventory, firmware update status, inbound rules, UPnP, IPv6 firewall settings, DNS, and Ethernet or mesh links. The app distinguishes configured policies from verified connectivity. It does not scan networks, infer public reachability, or generate commands. The copyable summary omits device names and technical notes. Comparison baselines stay in the same tab.

## Develop

Use Node.js 20 or newer. There are no project dependencies to install.

    npm test
    npm run dev

The development server serves the same static files and headers as Cloudflare Pages on port 3000.

## Cloudflare Pages

Connect the repository to a Pages project with the **None** framework preset, no build command, and **public** as the output directory. Use **main** as the production branch. The included Wrangler configuration declares the same output directory. There are no functions, bindings, API tokens, or environment variables required by the app.

Leave Web Analytics and other injected scripts disabled to keep the deployed site’s privacy statement accurate. The file public/_headers blocks outbound browser connections and form submissions. After deployment, confirm that the production URL serves the header and that the vendor links open separately.

[Cloudflare Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/) · [Cloudflare Pages headers](https://developers.cloudflare.com/pages/configuration/headers/)
