# Release notes

## 1.1.0

Released January 2, 2027 under the MIT license.

- Turn short briefs into [visitor journeys](skills/build-production-website/references/short-briefs.md) and check saved records, reloads and recovery after an interrupted reply.
- Compare screenshots against an approved baseline and detect misplaced or obscured controls with [visual regression checks](skills/build-production-website/references/visual-regression.md).
- Explore five layouts in the [design lab](https://imdyusuf.github.io/build-production-website/design/) and export reusable CSS variables.
- Adapt six [native components](skills/build-production-website/references/components.md) with JavaScript and TypeScript declarations. [Try the examples](https://imdyusuf.github.io/build-production-website/components/).
- Check keyboard focus after removing the last saved note in both success and retry scenarios at phone and desktop widths.
- Add [local service instructions for Bash and PowerShell](showcases/README.md#boundaries-of-the-demos) from [#8](https://github.com/imdyusuf/build-production-website/pull/8) and two Astro detection tests from [#9](https://github.com/imdyusuf/build-production-website/pull/9).
- Update the root test tools to Playwright 1.66.1 and TypeScript 7.1.2. Pin actions/checkout to v7.0.1. The separate showcase build keeps its own compiler.

[Install or upgrade](docs/install.md#quick-install) using Node.js 24, npm and Git. Existing project paths still work. For browser checks, reinstall Chromium from the updated lockfile using the [browser setup](docs/install.md#browser-checks).

## 1.1.0-rc.1

The release candidate completed the v1.1 feature set.

- Build from [six reusable components](skills/build-production-website/references/components.md) with native controls, CSS variables, JavaScript modules and TypeScript declarations. No runtime package is required.
- Try the [interactive kit](https://imdyusuf.github.io/build-production-website/components/) with keyboard controls, narrow containers, a dark theme and a simulated form failure. Copy or download the original files.
- Run `npm run test:components` to check interaction, focus return, failed submissions, disposal, script-free behavior, responsive layouts and automated accessibility.
- Includes the journey planner, visual regression checks and design planner introduced in the three development previews below.

## 1.1.0-dev.3

Development preview on `main` before the stable v1.1.0 release.

- Translate a structured design brief into responsive layout guidance, a type scale, color pairs and reusable CSS variables.
- Check the contrast of supplied colors before exporting CSS. Use the CLI or the typed JavaScript module.
- Explore [five interactive examples](design/README.md) and change the visitor priority while keeping selections intact.

## 1.1.0-dev.2

Development preview on `main` before the stable v1.1.0 release.

- Compare full-page screenshots with a reviewed baseline and inspect changed pixels in an offline report.
- Check required element positions, prohibited overlaps, covered controls and horizontal overflow across viewport widths.
- Include visual results in the release plan. Missing, unstable or incompatible evidence blocks a pass.
- Run `npm run proof:visual` to compare the workshop with v1.0.0 and test four deliberate changes.

## 1.1.0-dev.1

Development preview on `main` before the stable v1.1.0 release.

- Turn a short brief into a reviewable browser test plan for bookings, inquiries, catalogs and saved selections.
- Run a visitor journey in a specified browser time zone. Distinguish a rejected write from a saved record whose reply never arrived.
- Bind release evidence to the reviewed route, time zone, expected fields and values. Existing hand-written release rows remain supported.

## 1.0.0

Released December 31, 2026 under the MIT license.

This first stable release covers the portable website skill, its project installer and the local verification tools. Start with a brief, build a JavaScript or TypeScript site, then check whether a visitor's action actually persisted and whether a failed attempt can be retried.

### Highlights

- [Install a specific version](docs/install.md#quick-install) in Codex, Claude Code or Cursor. The local installer keeps existing copies intact.
- Try three [TypeScript showcases](showcases/README.md) with source, starter briefs and browser tests. Book a seat with Next.js, share a filtered Astro catalog or update a React dashboard.
- [Verify a booking](docs/benchmarks.md) against the local server after a refresh. Exercise a failed save, a retry and two clients competing for the same seat.
- Test contact forms using [isolated receipts](skills/build-production-website/references/journeys.md#contact-form-receipts). The receiver discards message text and the test checks the number of accepted submissions.
- Review the [directory listing](https://skills.sh/imdyusuf/build-production-website/build-production-website) and [release boundaries](SECURITY.md#trust-boundaries). A successful test grants no permission to publish.

### Compatibility and upgrade

Use Node.js 24, npm and Git. Browser tests use Chromium in a trusted workspace. The included examples use synthetic data. Live integrations, deployment authorization and real-user measurements remain specific to each site.

Existing installations can keep their project paths. Follow the [upgrade steps](docs/install.md#upgrade-an-existing-installation). The skill directory now includes version metadata. The showcase build uses Astro 7, and the development tools use YAML 2.9.1.

## 0.1.0-rc.1

First release candidate for the Build Production Website agent skill.

- Turn a JavaScript or TypeScript brief into a site with route, interaction and release checks.
- Detect framework and workspace signals, then load only the guidance needed by the target.
- Verify a browser action against a separate record and exercise recovery after failure.
- Inspect rendering with JavaScript off and on, review responsive states and audit accessibility before and after interaction.
- Evaluate client budgets and reconcile release evidence against a specific build.
- Try two local projects, a false-confirmation experiment and a race for one seat.

See the [installation instructions](docs/install.md) and [benchmark protocol](docs/benchmarks.md). The initial scope is local Chromium verification. The examples use synthetic data. Publication, live integrations and real-user measurements remain outside the test suite.
