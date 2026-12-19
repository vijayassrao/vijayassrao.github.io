# Security and privacy

This repository contains only reusable source code and deliberately empty data files. Do not commit your real applicant records, résumés, calendars, private URLs or credentials here.

The worker assumes a host-enforced, authenticated **owner-only** access gate. It is not a standalone authentication service. Without that gate, do not deploy it or load real data. Require owner-only access to the page and every `/api/` route, including PDF and write endpoints, and verify signed-out access is denied. Avoid public GitHub Pages for live applicant data.

Make a new private repository and a new private Site in your own account. Do not copy anyone else's runtime database, hosting manifest, secrets or Git history. The example hosting manifest is deliberately unconfigured. Keep permission choices separate from application-send authorization.

Report any suspected leak or access-control issue privately to the project maintainer; never include applicant data or secrets in a public issue.
