# Installation and updates

## Find the skill on skills.sh

[Read the listing and provider audits](https://skills.sh/imdyusuf/build-production-website/build-production-website). To check the publisher and preview the available skills from a terminal, run these commands. Neither command adds the skill to your project.

```sh
npx skills find build-production-website --owner imdyusuf
npx skills add imdyusuf/build-production-website@v1.0.0 --list
```

Look for `imdyusuf/build-production-website@build-production-website`. Compare the [source](../skills/build-production-website/SKILL.md) with the [trust boundaries](../SECURITY.md#trust-boundaries) before installing. Review any CLI warnings and the revision covered by an audit. The registry may show an older snapshot.

## Quick install

In a terminal at the root of your site, run the command for your agent with Node.js 24, npm and Git. Review the source and any prompts before installing. Each command uses the [skills CLI](https://github.com/vercel-labs/skills) to install the [v1.0.0 release](https://github.com/imdyusuf/build-production-website/releases/tag/v1.0.0). Keep the generated `skills-lock.json` with your site so a teammate can restore the recorded commit.

### Codex

```sh
npx skills add imdyusuf/build-production-website@v1.0.0 --skill build-production-website -a codex
```

Start a new Codex session in the project. Type `$` and choose `build-production-website`. [Copy a Codex brief](https://imdyusuf.github.io/build-production-website/#install).

### Claude Code

```sh
npx skills add imdyusuf/build-production-website@v1.0.0 --skill build-production-website -a claude-code
```

Start Claude Code in the project. Type `/build-production-website` followed by a space and your brief. [Copy a Claude Code brief](https://imdyusuf.github.io/build-production-website/?agent=claude-code#install).

### Cursor

```sh
npx skills add imdyusuf/build-production-website@v1.0.0 --skill build-production-website -a cursor
```

Open the project folder in Cursor. In a new Agent chat, type `/`, choose `build-production-website` from the menu and paste the brief. [Copy a Cursor brief](https://imdyusuf.github.io/build-production-website/?agent=cursor#install).

## Try the v1.1 release candidate

Use a fresh test project to try the [component kit](../skills/build-production-website/references/components.md), journey planner, design planner and visual checks. This command follows the moving `main` branch. Keep the lockfile to record the installed revision.

```sh
npx skills add imdyusuf/build-production-website#main --skill build-production-website -a codex
```

Replace `codex` with `claude-code` or `cursor` as needed. Look for `assets/components/components.js` and `components.d.ts` inside the installed skill. The [live gallery](https://imdyusuf.github.io/build-production-website/components/) uses the same files.

## Choose a scope

These instructions install into one project. The [agent directory list](https://github.com/vercel-labs/skills/blob/main/docs/agents.md) covers other clients and global paths. Keep one copy per discovery path.

| Agent | Project entry point | Discovery guide |
| --- | --- | --- |
| Codex | `.agents/skills/build-production-website/SKILL.md` | [Codex skills](https://developers.openai.com/codex/skills/) |
| Claude Code | `.claude/skills/build-production-website/SKILL.md` | [Claude Code skills](https://code.claude.com/docs/en/skills) |
| Cursor | `.agents/skills/build-production-website/SKILL.md` | [Cursor skills and slash menu](https://cursor.com/changelog/2-4) |

**Using both Codex and Cursor?** They share the same project directory. Install once. Keep the entire folder together so relative links to scripts, references and assets work. For the example sites and test dependencies, follow [Browser checks](#browser-checks).

### Install from a local checkout

In a reviewed checkout, run this example for Claude Code. Replace `claude-code` with `codex` or `cursor` for those agents. Point the command at an existing project directory. Quote paths with spaces in PowerShell and POSIX shells.

```sh
node tools/install.mjs "../my-site" --agent claude-code
```

The local installer uses only Node.js, defaults to Codex and refuses to overwrite an existing destination. It copies the skill without installing packages or creating a lockfile. Use this option when you want to review the checkout before installing.

### Install the tagged release without the CLI

Start in the parent folder of your site. This example targets Codex. Choose `--agent cursor` or `--agent claude-code` for the other agents.

```sh
git clone --branch v1.0.0 --depth 1 https://github.com/imdyusuf/build-production-website.git
cd build-production-website
node tools/install.mjs "../my-site" --agent codex
```

### Install just the skill from a ZIP

Download the [v1.0.0 skill ZIP](https://imdyusuf.github.io/build-production-website/releases/v1.0.0/build-production-website.zip) and [SHA-256 checksum](https://imdyusuf.github.io/build-production-website/releases/v1.0.0/SHA256SUMS.txt). To check the download, run `sha256sum -c SHA256SUMS.txt` on Linux or `shasum -a 256 -c SHA256SUMS.txt` on macOS in the download folder. In PowerShell, compare the output of `Get-FileHash .\build-production-website.zip -Algorithm SHA256` with the checksum.

Extract the archive in a temporary folder. Copy the complete `build-production-website` folder into `.agents/skills/` for Codex or Cursor, or `.claude/skills/` for Claude Code. Check that the [entry point](#choose-a-scope) has exactly one directory named `build-production-website`. Examples and browser dependencies live in the full repository.

### Upgrade from the release candidate

Back up any local edits first. Compare the installed folder with the tagged version. Move the old folder outside all skill discovery paths, then run the new installer for the same project. Existing Codex and Cursor paths still work. A Claude Code project can use the same installer with `--agent claude-code`. Check that only one entry appears in the picker and run the smoke test below.

## Smoke test

Run the read-only stack inspector from the site root. Pick the path that matches the installation.

```sh
# Codex or Cursor
node .agents/skills/build-production-website/scripts/inspect-stack.mjs .
```

```sh
# Claude Code
node .claude/skills/build-production-website/scripts/inspect-stack.mjs .
```

Look for JSON with `selection` and `language`. In a new chat, select the skill as described above and try this read-only request.

> Inspect this project without changing files. Tell me which framework and language you found, name the matching reference file in this skill and propose one visitor journey to test. Do not publish.

If the skill is missing, reopen the folder containing the entry point above and start a new session. For a CLI install, check `npx skills list -a cursor`, substituting your agent ID. The CLI uses local profiles to identify agents and can show “not linked” when it cannot detect a profile. Check the editor's own picker before reinstalling.

### What the automated tests cover

From a checkout of `v1.0.0`, run `npm ci --ignore-scripts` and `npm run test:agents`. The suite uses the pinned CLI against the local checkout and tests the standalone installer. It creates temporary projects and profile directories, checks every installed file, runs the stack inspector, verifies CLI removal and protects existing local copies. These tests do not start editors or send model requests.

## Browser checks

The guidance and stack inspector work without the distribution's test dependencies. The executable browser checks require a trusted Node workspace with Playwright and Chromium. To keep the test dependencies out of your site, use a separate checkout. If you used the quick install, run these commands outside your site first.

```sh
git clone --branch v1.0.0 --depth 1 https://github.com/imdyusuf/build-production-website.git
cd build-production-website
```

From the repository root, run the following once.

```sh
npm ci --ignore-scripts
npx playwright install chromium
```

On Linux runners that need browser system packages, use the documented [Playwright CI setup](https://playwright.dev/docs/ci-intro) with appropriate permissions. For an existing compatible browser, set `CHROMIUM_PATH` to its executable instead of downloading another copy. Browser versions can change results.

Start the site's production preview on a loopback port. From the distribution, replace the example origin and paths with actual local routes.

```sh
node skills/build-production-website/scripts/check-site.mjs http://127.0.0.1:4173 / --visual
node skills/build-production-website/scripts/check-render.mjs http://127.0.0.1:4173 / --selector "main h1" --mode html
```

Adapt [journey tests](../skills/build-production-website/references/journeys.md) and [quality budgets](../skills/build-production-website/references/quality.md) to your project. Review executable modules before running them. Keep credentials, external integrations and customer records out of local fixtures.

## Change versions or remove

For a CLI installation, run `npx skills check` to inspect the installed revision. To switch releases, choose a reviewed tag in place of `@v1.0.0`, run the matching install command and review the change to `skills-lock.json`. Review local edits first. To remove a CLI install and update its lockfile, run `npx skills remove build-production-website -a codex`, replacing `codex` with `claude-code` or `cursor` as appropriate. Removing the shared `.agents` copy affects both Codex and Cursor.

For a manual installation, compare your installed directory with the new release. Preserve local changes and move the existing copy outside the agent's discovery paths. Install the new version, then rerun the inspector and the site's tests. To roll back, restore the previous copy after moving aside the new one. To remove the skill, remove only its installed directory. Leave sibling skills and site files intact.
