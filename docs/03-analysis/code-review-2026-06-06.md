## Code Review Report

### Summary
- Files reviewed: 22
- Issues found: 7 (Critical: 1, Major: 2, Minor: 4)
- Score: 86/100

### Critical Issues

1. **[app/admin/leads/export/route.ts:4-6] CSV formula injection.** The `cell()` helper only quotes fields containing `"`, `,`, or newline. It does not neutralize fields that *begin* with `=`, `+`, `-`, `@`, or tab. A visitor-supplied value such as a name or message of `=HYPERLINK("http://evil","click")` or `=cmd|'/c calc'!A1` is written verbatim into the CSV and executes as a formula when the admin opens the export in Excel/Sheets. The inquiry fields (`name`, `phone`, `className`, `message`) are fully attacker-controlled (public form, no-auth), so this is a stored→export injection that targets the site owner. — Suggestion: prefix any cell whose first character is one of `= + - @ \t \r` with a single quote (or a leading space/tab-escape) before quoting, e.g. `if (/^[=+\-@\t\r]/.test(v)) v = "'" + v;` inside `cell()`.

### Major Issues

1. **[app/[username]/page.tsx:15-16] Unguarded `JSON.parse` + unchecked array shape can crash the public page (500).** `JSON.parse(page.classItems)`/`JSON.parse(page.snsLinks)` are cast to arrays and `.map`-ed in `VisitorClient`. `savePage` (app/actions/admin.ts:21-26) validates only that the strings are *parseable JSON*, not that they are arrays. An admin saving `{}` or `"foo"` (valid JSON, wrong shape) persists successfully, then every visitor request throws `TypeError: ...map is not a function` and the whole public page 500s. Same exposure for any direct DB/seed edit. — Suggestion: validate the parsed value is an array in `savePage` (reject if `!Array.isArray(JSON.parse(...))`), and/or wrap the parse in `[username]/page.tsx` with a fallback to `[]`.

2. **[app/admin/leads/page.tsx:17-23] Three sequential awaits where two are independent.** `findUniqueOrThrow(... include leads)`, then `pageView.count` (total), then `pageView.count` (today) run serially. The two count queries are independent of each other and of the leads include; they add avoidable round-trips on every admin dashboard load. — Suggestion: run the page+counts concurrently with `Promise.all([...])` (resolve `page` first only if `pageId` is needed, or query views by `username` relation to parallelize all three).

### Minor Issues

1. **[components/VisitorClient.tsx:149] React key collision on duplicate SNS URLs.** `key={s.url}` breaks if the admin enters two links with the same URL (e.g. two `https://instagram.com/` placeholders, as in the seed-style data). Causes React reconciliation warnings/bugs. — Suggestion: use `key={`${s.type}-${i}`}` with the map index.

2. **[components/VisitorClient.tsx:141] Empty `<img alt="" />` when `avatarUrl` is null** issues a request to the current page URL and renders a broken-image box. — Suggestion: render a CSS placeholder `<div>` instead of an `<img>` with no `src` (the plain `<img>` for a real avatar is acceptable per prototype scope; the no-src branch is the issue).

3. **[app/actions/inquiry.ts:19-31 / lib/validation.ts:9] `className` is not validated against the page's actual class items.** The server stores whatever `className` string the client sends; a crafted request can persist an arbitrary/empty-after-trim-but-nonempty class name. Low impact for a prototype but means the lead/Slack data is not guaranteed to match a real class. — Suggestion: validate `input.className` is one of `JSON.parse(page.classItems).map(c => c.label)` before `create`.

4. **[app/actions/admin.ts:37-42] `saveSettings` stores the webhook URL with no format/scheme check**, and `sendToSlack`/`testSlack` then issue a server-side `fetch` to it (SSRF surface — internal addresses, non-HTTPS, non-Slack hosts). No-auth admin is intentional, so this is in-scope-accepted, but a trivial guard hardens it. — Suggestion: validate the URL starts with `https://hooks.slack.com/` (or at least `https://`) before saving.

### Recommendations
- **CSV hardening is the only must-fix before any real use** — it is the one place untrusted public input reaches a privileged consumer (the owner's spreadsheet). Add the formula-prefix guard.
- Add a shape (array) check in `savePage` so the JSON-textarea editing model can't brick the public page; this is the highest-value robustness fix given the deliberate JSON-textarea admin UX.
- The core submit→persist→Slack→update-status loop is sound: the lead is committed before the Slack call, `sendToSlack` swallows network errors and returns `false`, and the best-effort `notifyStatus` update is wrapped in try/catch. No data-loss path found there.
- Validation, the `globalForPrisma` singleton, `email || null` normalization, the double-submit `submitting` guard, and CSV BOM handling are all correct. Naming and type safety are consistent across the codebase.
- Optional: parallelize the admin dashboard queries with `Promise.all` for snappier loads as lead/view counts grow.
