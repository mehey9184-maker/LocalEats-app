# Customer security candidate 4.2.3 (2026-12-24)

Base: 9784b4aeeb90a1e14cdbed78a3cde622d77da28a (Customer v4.2.2). Isolated branch only; owner review required before production integration.

Aikido PRs #222 and #224 were closed unmerged. #223, #225, #226 and #227 were open; all failed the release version gate, #226 also failed npm ci. Do not merge these overlapping patches as-is.

- Dependency verification: the active npm lock was checked against the npm advisory registry, not the stale Bun lock. Current CI and the verified v4.2.2 Vercel build both run npm. bun.lock was a historical, divergent second dependency graph and has no documented build consumer; removed so future installs/scan results use one lock. Source and manifest changes remain reversible in the PR.
- Vite 6.4.1 -> 6.4.6; both manifest entries agree. Refresh security-sensitive dependencies within existing ranges: gRPC, Firestore/Firebase SDKs, Express/body-parser/proxy-addr, websocket-driver, ws, cross-spawn, es-toolkit, DOMPurify, brace-expansion, serialize-javascript, enhanced-resolve and other independently flagged transitive packages.
- Scoped overrides only: Firebase Firestore's pinned Node gRPC dependency -> 1.14.7; Workbox's build-only glob -> 14.0.9 and minimatch -> 11.0.22. Explicitly check the used gRPC unary and globSync API and verify the real service-worker build. No global major-version dependency overrides.
- protobufjs already resolved at 7.6.6 on npm main; no unnecessary duplicate update.
- Do not apply the bot's raw-body 4.0.0 blanket override: it crosses to ESM-only/Node 22 and both body-parser parent versions were written for earlier majors. The proposed issue concerns invalid size-limit configuration; this server uses a static valid 10mb limit, no untrusted configuration. Test bounded valid/invalid/oversize JSON parsing and existing fail-closed order guard. Keep vendor finding for rescan; npm advisory results are not proof every Aikido issue is resolved.
- Express: disable X-Powered-By, apply nosniff/referrer policy; production adds same-origin framing and object/base restrictions. Vercel static headers mirror implementation. Avoid default Helmet CSP/opener policies which could break inline boot scripts, Firebase popups, maps and QR. Full CSP still requires provider acceptance; development remains embeddable. No changes to server auth/ordering, payment, DB or merchant config.
- Photo avatar upload was a dormant legacy helper with no active caller and a shim that does not implement storage. Pickup uses device-local vector avatars. Fail closed rather than constructing attacker-controlled paths or making direct profile writes; preserve active preset flow.

No new paid dependencies, new services, live data writes or credentials. No claims about exploitation or production vulnerability reachability; test results are scoped to checked dependency tree and isolated app flows.

## Executed verification (local, 24 Dec 2026)
- npm audit --package-lock-only: baseline 152 flagged dependency entries (7 critical, 46 high, 32 moderate, 67 low); final 0 (all severities). Counts are package entries including transitive propagation, not distinct CVEs. Exact npm ci clean install successful (no force install or skipped security checks).
- 409/409 full Node regressions, including six new checks for disabled avatar writes, header parity, HTTP JSON body limits and legacy order guards, scoped gRPC unary loopback and globSync, offline Firebase startup and malformed admin token rejection.
- TypeScript and full ordering/profile-writes-OFF build passed; actual PWA emitted 24 precache entries.
- Compiled Express server launched with empty credentials: real local HTTP health/header parity, unauthorized reads, legacy order mutation rejected, malformed JSON rejected, 10MB body cap returned 413, static page returned 200. No external HTTP.
- Actual first-use app, location recovery journey, checkout simulator each passed at 320, 390, 1440px; zero live writes. Sign-in entry and account routing tested with network blocked; real Firebase sign-in, physical phone GPS, hosted pickup persistence and Aikido re-scan remain separate.
