# Home Network Audit

A no-install, browser-only audit for home router settings and connected devices. It uses ordinary JavaScript rules and text templates. Audit inputs, notes, device labels, and comparisons stay in tab memory. The Cloudflare site serves static files and has no audit endpoint.

Choose your router as the first step. The audit has guides for ARRIS SURFboard, ASUS, eero, FRITZ!Box, Google Nest Wifi, Linksys, NETGEAR Nighthawk and Orbi, TP-Link Archer and Deco, UniFi, and gateways from AT&T, CenturyLink, Cox, Spectrum, Starlink, T-Mobile, Verizon, and Xfinity. Other router opens the general guide for any brand.

Users collect observations in their router dashboard or existing vendor app. They can paste a names-only device list, enter specific settings, or leave fields blank. The browser applies audit rules, prioritizes findings, and compares changes using those observations. Router login stays in the vendor dashboard or app.

The report covers Wi-Fi authentication, WPS, guest and smart-home network boundaries, device inventory, firmware update status, inbound rules, UPnP, IPv6 firewall settings, DNS, and Ethernet or mesh links. The app distinguishes configured policies from verified connectivity. It does not scan networks, infer public reachability, or generate commands. The copyable summary omits device names and technical notes. Comparison baselines stay in the same tab.

## Develop

Use Node.js 20 or newer. There are no project dependencies to install.

    npm test
    npm run dev

The development server serves the static files and headers on port 3000.

## Cloudflare Workers

Deploy as a Worker with static assets. The existing `wrangler.jsonc` points `assets.directory` at `./public`. The Worker serves those files directly, without an application build, script entry point, or runtime bindings.

For automatic deployment, connect this repository to a Worker in Cloudflare. Use `main` as the production branch, leave the root directory at its repository-root default, leave the build command empty, and use `npx wrangler deploy` as the deploy command. The Worker name in Cloudflare should match `name` in `wrangler.jsonc`. To deploy from an authenticated local shell, run `npx wrangler deploy` from the repository root.

Leave Web Analytics and other injected scripts disabled to keep the deployed site’s privacy statement accurate. Workers applies `public/_headers` to static responses. After deployment, check that the production response includes the Content Security Policy and that vendor links open separately.

[Cloudflare Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) · [Static asset configuration](https://developers.cloudflare.com/workers/static-assets/binding/) · [Static asset headers](https://developers.cloudflare.com/workers/static-assets/headers/)
