# Third-Party Notices

This repository contains copies of third-party agent skills and the spec-kit scaffolding. They remain under their own licences. The licence texts are in [`LICENSES/`](LICENSES/); exact sources and commits are pinned in [`skills-lock.json`](skills-lock.json).

Checked on 2026-12-14 against each upstream repository at the pinned commit (licence file read through the GitHub API). This is a licence-attribution record, not legal advice.

| Component (in this repo) | Upstream source @ commit | Licence | Copyright notice | Licence text |
|---|---|---|---|---|
| `code-review`, `codebase-design`, `diagnosing-bugs`, `domain-modeling`, `grill-with-docs`, `grilling`, `handoff`, `pr`, `prototype`, `research`, `retro`, `tdd`, `to-questionnaire`, `to-tickets` (in `.claude/skills/` and/or `.agents/skills/`) | mattpocock/skills @ dc4eb4d | MIT | Copyright (c) 2026 Matt Pocock | [MIT-mattpocock_skills.txt](LICENSES/MIT-mattpocock_skills.txt) |
| `competitor-analysis`, `create-prd` | phuryn/pm-skills @ 9af7bfd | MIT | Copyright (c) 2026 Pawel Huryn | [MIT-phuryn_pm-skills.txt](LICENSES/MIT-phuryn_pm-skills.txt) |
| `verification-before-completion` | obra/superpowers @ 522986d | MIT | Copyright (c) 2025 Jesse Vincent | [MIT-obra_superpowers.txt](LICENSES/MIT-obra_superpowers.txt) |
| `impeccable` | pbakaus/impeccable @ f62fb69 | Apache-2.0 | Copyright 2025 Paul Bakaus | [Apache-2.0-pbakaus_impeccable.txt](LICENSES/Apache-2.0-pbakaus_impeccable.txt) |
| `playwright-cli` | microsoft/playwright-cli @ 08f3db1 | Apache-2.0 | See the licence text (no separate NOTICE file at that commit) | [Apache-2.0-microsoft_playwright-cli.txt](LICENSES/Apache-2.0-microsoft_playwright-cli.txt) |
| `gh-fix-ci`, `security-best-practices`, `security-threat-model` | openai/skills @ 49f948f | Per-skill licence | As in each skill's file | `LICENSE.txt` inside each skill folder (copied unchanged) |
| `web-design-guidelines` — bundled rules `references/command.md` | vercel-labs/web-interface-guidelines @ 434b7f9 (SHA-256 `d246b026…0234`, identical to upstream, checked 2026-12-14) | MIT (LICENSE file at that commit) | Copyright (c) 2025 Vercel Labs | [MIT-vercel-labs_web-interface-guidelines.txt](LICENSES/MIT-vercel-labs_web-interface-guidelines.txt) |
| `speckit-*` skills, `.specify/` scripts, templates and workflows | github/spec-kit v1.5.0 | MIT | Copyright GitHub, Inc. | [MIT-github_spec-kit.txt](LICENSES/MIT-github_spec-kit.txt) |

Not third-party (written for this project): `geo-business-consultant`, `phase-gate`, `release-readiness`, the `SKILL.md` of `web-design-guidelines` (its bundled rules file is third-party, listed above), and the project documents.

## Modifications

The third-party skill files are copied unchanged from the pinned commits, except `web-design-guidelines/SKILL.md`, which is project-written (see Open items). spec-kit's `constitution.md` and the project documents were written for this project from spec-kit's templates.

## Scripts and runtime downloads

- `impeccable` includes a launcher (`scripts/impeccable`, `scripts/impeccable.cmd`) that downloads its engine binary on first use and checks it against `scripts/engine-checksums.txt`. It has not been run for this project yet (Phase 02).
- `playwright-cli` needs the Playwright CLI tool, which is not installed yet (Phase 05).
- `.specify/scripts/powershell/` contains spec-kit's helper scripts (PowerShell and one Python file); they run locally and download nothing.
- `gh-fix-ci` runs `gh` commands to read CI checks; it changes code only after approval.

## Open items

- `web-design-guidelines` (**A-08**, resolved 2026-12-14 by the Human Owner's choice of option 2):
  - The bundled rules file `references/command.md` is MIT with a copyright line and a licence file; its notice is included above.
  - The upstream wrapper `SKILL.md` (from vercel-labs/agent-skills @ 18e8440, whose licence is stated only in its README) was replaced by a `SKILL.md` written for this project, and its `skills-lock.json` entry was removed. Earlier commits still contain the upstream wrapper, because history is not rewritten; this record discloses that.
