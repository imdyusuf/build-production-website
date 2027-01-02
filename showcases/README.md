# Three frontend showcases

[Open the gallery](https://imdyusuf.github.io/build-production-website/#showcases) · [Back to the skill](../README.md)

These are independent TypeScript sites. Each starts from a short brief and includes a way to check the visitor’s result outside the UI. The prompts below describe the builds so you can try them with the skill. The studio, objects, team and records are fictional. The images were generated for these examples.

| [Alba Studio](https://imdyusuf.github.io/build-production-website/showcases/studio/) | [Form Archive](https://imdyusuf.github.io/build-production-website/showcases/objects/) | [Cadence](https://imdyusuf.github.io/build-production-website/showcases/desk/) |
| --- | --- | --- |
| ![Class schedule on a phone](screens/studio-phone.webp) | ![Object grid on a phone](screens/objects-phone.webp) | ![Project overview on a phone](screens/desk-phone.webp) |
| [Desktop view](screens/studio.webp) | [Desktop view](screens/objects.webp) | [Desktop view](screens/desk.webp) |

The briefs use Codex syntax. In Claude Code or Cursor, [select the skill from the slash menu](../docs/install.md#quick-install), then paste the text after `Use $build-production-website to`.

## Alba Studio

[Open workshop](https://imdyusuf.github.io/build-production-website/showcases/studio/) · [Next.js page](studio/pages/index.tsx) · [Storage adapter](records.ts)

> Use $build-production-website to design a warm, editorial pottery workshop for beginners in Bengaluru. Use Next.js and TypeScript. Pair a close-up of a wheel with four dated sessions. Make the schedule readable without JavaScript. Show which sessions are full. Let a visitor book the last seat, reload and find the reference, then cancel. Keep their input on failure. Prove that two people cannot take the same final seat.

Choose Sunday, enter a fictional name and reserve. Reload and open **My bookings** to compare the reference. Each available date has one demo seat left. Saturday 17 April is full. Cancellation releases your seat. No payments, email or real reservations are involved.

## Form Archive

[Open catalog](https://imdyusuf.github.io/build-production-website/showcases/objects/) · [Astro index](objects/src/pages/index.astro) · [Object data](objects/src/library.ts) · [Detail template](objects/src/pages/[slug].astro)

> Use $build-production-website to create a quiet design catalog in Astro and TypeScript. Give six objects an image, material, dimensions and a short design note. Generate a real page per object. Give filters a shareable URL and let keyboard users recover from an empty search. Test direct links, refresh and Back.

Try [oak seating](https://imdyusuf.github.io/build-production-website/showcases/objects/?kind=Seating&q=oak), open Fold Chair and press Back. Change the category to Lighting and clear the empty search with the keyboard. The six entries and detail links work without JavaScript.

## Cadence

[Open workspace](https://imdyusuf.github.io/build-production-website/showcases/desk/) · [React application](desk/main.tsx) · [Local API](preview.mjs)

> Use $build-production-website to build a React and TypeScript workspace for a design team. Show six months of budgets and project counts, a status breakdown and a searchable ledger. Base every number on the same records. Let an editor add a project, recover a failed save and retry without duplicates. Prove that viewers cannot write and that signing out revokes access.

Switch the chart to **Projects**, then create a June project. Check the totals, reload and search for its name. You can remove the projects you added. Twelve example projects provide a fixed starting portfolio. The public demo is a single browser workspace. The local server below adds team sessions and editor and viewer roles.

## Run the suite

Use Node.js 24, npm and Git. From a fresh clone of the repository, run the following commands. The root installation provides Playwright, axe-core and the measurement tools. The second lockfile keeps the frameworks out of the skill installation.

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm ci --prefix showcases --ignore-scripts
npm --prefix showcases test
npm --prefix showcases run preview
```

The preview prints the three loopback URLs. Stop it with Ctrl+C. To run just the browser checks or repeat the phone measurements against the last build, change into the showcases directory first.

```sh
cd showcases
node tests/run.mjs
node tests/measure.mjs
```

Set `CHROMIUM_PATH` to an existing compatible executable if necessary. Set `CAPTURE` to a private directory outside the repository to capture test states. Astro 7 uses a WebAssembly converter for template checks. The development dependency on `@emnapi/runtime` keeps its runtime and core versions aligned. The SVGO overrides keep the selector parser and DOM utilities on patched versions. After updating these dependencies, run the full suite and check the installed graph with `npm audit --prefix showcases` from the repository root.

## Boundaries of the demos

On GitHub Pages, workshop and project records use local storage and Web Locks in a modern browser. Use fictional names. Clear your demo records using cancellation and removal. Clearing site storage also erases records. Public examples share no inventory across browsers.

For the local team exercise, follow [Run the suite](#run-the-suite) through the showcase tests. If the ordinary preview is running, stop it with Ctrl+C. From the repository root, choose one shell below. Use two distinct, disposable keys of at least 16 characters for this session. The examples are fictional. Keep your own values out of source control.

**Bash**

```sh
export EDITOR_KEY="demo-editor-key-0001"
export VIEWER_KEY="demo-viewer-key-0002"
npm --prefix showcases run preview -- --service
```

**PowerShell**

```powershell
$env:EDITOR_KEY = "demo-editor-key-0001"
$env:VIEWER_KEY = "demo-viewer-key-0002"
npm --prefix showcases run preview -- --service
```

The server prints three URLs under `http://127.0.0.1:4174/build-production-website/showcases/`. Use two browser profiles to open the address ending in `desk/` for Cadence. Enter a key in **Local workspace key** and select **Sign in**.

- With `VIEWER_KEY`, the profile and header show **Viewer**. Inspect the overview and project ledger. **New project** and **Remove** are hidden. The server rejects project changes with HTTP 403.
- With `EDITOR_KEY`, the profile and header show **Editor**. Use **New project** to create a project, then remove it. The built-in sample projects stay fixed.

Use **Sign out** in the sidebar to end the session. To test a race for one workshop seat, open the address ending in `studio/` in both profiles. The preview uses Express sessions and in-memory SQLite with a unique constraint per slot. Reservations belong to the guest session. Ending the session removes access to its booking reference. Restarting the server discards the database and sessions. Keep this exercise on loopback with fictional data.

Stop the server with Ctrl+C. Clear both variables in the same shell.

**Bash**

```sh
unset EDITOR_KEY VIEWER_KEY
```

**PowerShell**

```powershell
Remove-Item Env:EDITOR_KEY, Env:VIEWER_KEY
```

## Verification

The [browser tests](tests/run.mjs) exercise 390 and 1440 CSS pixels, touch emulation, reduced motion on the phone, keyboard recovery, JavaScript-disabled HTML and missing routes. They compare saved IDs to storage, check cancellation, retry a rejected write, open each detail URL and check totals after reload. The [service tests](tests/service.mjs) run in two isolated clients, including a last-seat race, owner checks, unauthorized requests, sign-out and a lost response after a database commit. The suite fails when an expected result is missing.

On the local release build `c0a4d09a3b08ccd2`, all three journeys passed at both widths. Axe reported no violations across 14 evaluated states using the WCAG A and AA tags in the test. These states include the catalog detail, empty search and both failed-save dialogs.

| Local Chromium at 390 px | LCP | CLS | Interaction measured | INP |
| --- | ---: | ---: | --- | ---: |
| Alba Studio | 516 ms | 0.0008 | Open reservation form | 40 ms |
| Form Archive | 152 ms | 0 | Focus search | 16 ms |
| Cadence | 308 ms | 0 | Open project form | 32 ms |

These are single loopback samples using [the measurement script](tests/measure.mjs). Network speed, devices and competing processes affect results. The filter changes the URL, so the separate browser test checks its results and navigation. No field data, real-device testing, screen reader certification or cross-browser claims are implied.

Each build checks per-site ceilings of 220 KB for compressed external JavaScript, 20 KB for compressed external CSS, 60 KB for compressed HTML across all routes and 160 KB per WebP image. Astro includes its small script and styles in the HTML. The printed build identifier covers route files and browser assets. Generated filenames can change between builds.

## Publish and roll back

Run the suite before publishing. Copy only the contents of `dist/build-production-website/showcases/` from this package to the `showcases/` directory on the GitHub Pages branch. Preserve the root `.nojekyll`, existing website and project path. The build emits font and dependency notices in `licenses.txt`. Keep those notices with the export. Refresh the gallery thumbnails when the design changes.

Check all three links from the gallery, a catalog detail URL and an unknown path. To roll back, revert the corresponding Pages commit and verify the previous gallery. Revert the matching source commit separately if needed. The service, tests, environment variables and test records stay outside the public export.
