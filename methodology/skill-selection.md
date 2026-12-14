# Skill Selection — What, Why, and for Whom

> Three research answers were compared (Claude + two other AI assistants), and every claim was checked against the original repository on GitHub before deciding.
> Source, commit and hash of every installed third-party skill: [`skills-lock.json`](../skills-lock.json).

## 1. Principles
- **The backbone is the assignment's six phases**, not an external framework.
- **spec-kit** is the specs/plan/tasks tool inside that lifecycle. It is installed with one integration only (`claude`), because its documentation says only the Claude integration is multi-install safe. Codex and Antigravity read its outputs (`specs/`) as plain Markdown.
- The smallest set of skills that covers the work, with one source per job to avoid conflicts.
- Fixed rules (no assumptions, stop at the spec, evidence before "done") are **instructions in `AGENTS.md`**, not skills.
- **Light method (DEC-69):** a skill is used where it adds value (mainly consistency of output); routine tasks need none. Reviews are proportional to risk, and the same output is not reviewed again without a material change.

## 2. Full map: each skill, for whom, in which phase

✅ installed and verified · 🔒 runs only when called by name · 🛠️ custom (built for this project)

**How 🔒 is enforced per agent (checked 2026-12-14):** Claude — `disable-model-invocation: true` in the `.claude` copy (the 9 `speckit-*` skills carry it too). Codex — `agents/openai.yaml` with `policy.allow_implicit_invocation: false` in the `.agents` copy. Antigravity — no documented field that stops the model from invoking a skill on its own (its `disable-slash-command` does the opposite: it hides the `/` command and leaves automatic use on), so on AGY 🔒 is **instruction-only**: briefs name the skills AGY may use, and AGY runs stay read-only unless a write is delegated. Details: [`qa-skills-research-review.md`](qa-skills-research-review.md) §1.

### Phase 00 — Methodology (whole project)
| Skill | Source | Claude | Codex | AGY | Why |
|---|---|---|---|---|---|
| verification-before-completion | obra/superpowers | ✅ | ✅ | ✅ | No agent may say "done" without evidence |
| handoff 🔒 | mattpocock | ✅ | ✅ | ✅ | Hand context between agents without losing it |
| codex-delegate / agy-delegate | Local | ✅ | — | — | Claude assigns work and reviews the output |
| skill-creator | Anthropic (local) | ✅ | — | — | Build the custom skills and run evals on them |
| speckit-constitution | spec-kit | ✅ | — | — | Project principles in `.specify/memory/constitution.md` (v1.0.0 written 2026-12-14; current v1.1.0) |
| phase-gate 🛠️ | Custom | ✅ | ✅ | ✅ | Check a phase is complete and approved before moving on |

### Phase 01 — Business Analysis
| Skill | Owner | Why |
|---|---|---|
| research | **AGY** | Research from primary sources, saved as Markdown in the repo |
| competitor-analysis | **AGY** | Review and extend the competitor research (the first pass had errors) |
| grilling + domain-modeling + grill-with-docs 🔒 | **Claude** | Break down the requirements; produce a glossary and ADRs. Installed together because `grill-with-docs` calls the other two |
| to-questionnaire 🔒 | **Claude** | A questionnaire for the decision maker — exactly what we need for the BO |
| create-prd | **Claude** | Basis for the Approved Business once the BO answers |
| speckit-specify / clarify / checklist | **Claude** | Turn the Approved Business into a spec, find ambiguity, check requirement quality |
| (independent review) | **Codex**, read-only | Challenge the gaps from a technical angle |
| geo-business-consultant 🛠️ | **Claude** | Every gap becomes a question with options, pros/cons and a recommendation |

### Phase 02 — Product Design
| Skill | Owner | Why |
|---|---|---|
| impeccable | **AGY** (designs) + **Claude** (critique) | Design + critique + audit + harden (error states, i18n); verified to work on all three agents |
| prototype | **AGY** | Try the asset-registration flow in more than one way before approval |
| web-design-guidelines | **Codex** | Independent accessibility and UX review (rules bundled locally) |

### Phase 03 — Engineering Planning (⛔ STOP afterwards)
| Skill | Owner | Why |
|---|---|---|
| speckit-plan / tasks / analyze | **Claude** | Plan, tasks, and consistency/traceability check |
| codebase-design | **Claude** + Codex | Simple, testable modules |
| domain-modeling | **Claude** | Data model and ADRs |
| security-threat-model | **Codex** | Threat model for RBAC, photo upload and the API |
| to-tickets 🔒 | **Claude** | Tasks become tickets (local; GitHub issues after approval) |

### Phase 04 — Implementation (only after explicit approval of Engineering Planning and the Technical Specification, DEC-48)
| Skill | Owner | Why |
|---|---|---|
| codex-delegate | **Claude** → Codex | Codex implements, Claude reviews the diff |
| tdd | **Codex** | Tests before code (guidance G10) |
| diagnosing-bugs | **Codex** | Structured bug diagnosis |
| code-review | **Claude** | Review against standards and the spec |
| security-best-practices | **Codex** | Security rules — covers Python (Django/FastAPI/Flask), JS/TS (Express, Next.js, React, Vue, jQuery) and Go only; another backend needs another reference |
| speckit-implement / converge | ⛔ | Not allowed before approval, and probably not used (implementation goes through codex-delegate) |

### Phase 05 — Testing & QA
| Skill / Tool | Owner | Why |
|---|---|---|
| playwright-cli | **AGY** | Exploratory testing in the browser |
| Playwright Test + TypeScript | **Codex** + Human Owner | Regression suite (the Human Owner's expertise) |
| postman:api-testing (local plugin) | **Claude** | API testing |
| security-best-practices | **Codex** | Security review |
| diagnosing-bugs | **Codex** | Bug fixing |

### Phase 06 — Release
| Skill | Owner | Why |
|---|---|---|
| pr | **Claude** | Clear PR descriptions linked to tasks |
| gh-fix-ci | **Codex** | Reads failing GitHub Actions checks with `gh`, drafts a fix plan, and applies it **only after explicit approval** |
| retro 🔒 | **Claude** | Material for the final report (challenges and lessons) |
| release-readiness 🛠️ | **Claude** | Checklist before delivery |

## 3. Installation (done 2026-12-14)
```powershell
pip install --user specify-cli==1.5.0
specify init geoassets --integration claude --script ps --non-interactive --ignore-agent-tools
npx skills@1.11.0 add mattpocock/skills -s research grilling domain-modeling grill-with-docs to-questionnaire handoff prototype codebase-design to-tickets tdd diagnosing-bugs code-review pr retro -a claude-code codex antigravity --copy -y
npx skills@1.11.0 add phuryn/pm-skills -s competitor-analysis create-prd -a claude-code antigravity --copy -y
npx skills@1.11.0 add obra/superpowers -s verification-before-completion -a claude-code codex antigravity --copy -y
npx skills@1.11.0 add openai/skills -s security-threat-model security-best-practices gh-fix-ci -a codex --copy -y
npx skills@1.11.0 add vercel-labs/agent-skills -s web-design-guidelines -a codex --copy -y   # original install; its SKILL.md was later replaced by a project-written one (A-08), and the lock entry removed
npx skills@1.11.0 add microsoft/playwright-cli -s playwright-cli -a antigravity codex --copy -y
npx skills@1.11.0 add pbakaus/impeccable -s impeccable -a claude-code antigravity --copy -y
```
- `npx skills` needs Node 22.20+. `--copy` is used instead of symlinks because of Windows.
- `.agents/skills/` is shared by Codex and AGY, so a skill installed for one is visible to the other.
- Skills only in `.agents/skills/` (`security-*`, `gh-fix-ci`, `playwright-cli`, `web-design-guidelines`) are not loaded natively by Claude. When Claude reviews that work it reads their `SKILL.md` as a file ("applied", §7.1).
- **Reviewed before installing:** most skills are Markdown only. Those with scripts: `gh-fix-ci` (`gh` commands to read checks; code changes only after approval), `diagnosing-bugs` (an interactive bash template), `impeccable` (a launcher that downloads a checksummed engine binary on first use).
- **Impeccable was installed without hooks** (`npx skills` copies only the skill folder). The design hook will only be enabled with approval.
- The `playwright-cli` skill is installed; the tool itself (Playwright 1.59+) will be installed in Phase 05.
- The three custom skills are kept in `.claude/skills/` and copied to `.agents/skills/`. They are version-controlled in this repo, not in `skills-lock.json` (which only tracks third-party skills).

**Confirmation from each agent (read-only check):**
| Agent | Skills | Note |
|---|---|---|
| Claude | 30 (`.claude/skills/`) | 9 from spec-kit, 3 custom |
| Codex | 26 (`.agents/skills/`) | Listed all third-party skills, read `AGENTS.md` and stated its role correctly (checked before the custom skills were added) |
| AGY | 26 in `.agents/skills/` | Lists the auto-invocable ones; the 5 🔒 skills (`grill-with-docs`, `handoff`, `retro`, `to-questionnaire`, `to-tickets`) were only used by name in our runs. This is an observation, not a platform guarantee: AGY documents no field that blocks implicit invocation (see the 🔒 note in §2). Read `AGENTS.md` and stated its role correctly |

## 4. Custom skills (built 2026-12-14 with skill-creator)
| Skill | What it does | Location |
|---|---|---|
| **geo-business-consultant** | 5 modes: find gaps, write a BO question (options + reasoned recommendation), proposals P-xx, record BO answers as DEC-xx, write features with a source for each | `.claude/skills/` + `.agents/skills/` |
| **phase-gate** | Checks phase outputs, written approval, traceability both ways, and unsourced assumptions → report `docs/gates/GATE-0N-<date>.md` with a GO / GO with conditions / NO-GO verdict | Same |
| **release-readiness** | FE and BE builds, clean run, tests, bugs, feature coverage, release notes, delivery package → `READINESS_<version>.md`. Never tags or pushes | Same |

**Evals:** each case runs with and without the skill on a separate copy of the repo.
- [Iteration 1](evaluations/custom-skills-iteration-1.md): 3 basic cases — 100% vs 92%.
- [Iteration 2](evaluations/custom-skills-iteration-2.md): 3 harder cases — 100% vs 100%. `AGENTS.md` already prevents the mistakes; the skills make the outputs consistent (file location, naming, verdict wording).
- The cases themselves live in `evals/` inside each skill.

## 5. Rejected or deferred — and why
| Name | Decision | Reason (after verification) |
|---|---|---|
| `requirements-engineering`, `prd-writer`, `postgres-postgis-architect`, `leaflet-mapbox-gis`, `playwright-e2e-testing` | ❌ | **Do not exist** in the cited source (sickn33); only `database-design` does |
| sickn33/antigravity-awesome-skills (11k skills) | ❌ | Uneven quality, and its `geo-*` skills mean SEO, not GIS |
| UI UX Pro Max | ❌ Not needed | **Correction (2026-12-14):** its SKILL.md does document RTL (`--rtl`, `--rtl=full`); our earlier reason was wrong. Still not installed: it overlaps with Impeccable, which already covers design, critique and audit on all three agents, and it brings many Python scripts. MIT |
| TerraLabAI/geoai-skills (collection) | 🔎 Per skill | **Correction:** not desktop-only. `qgis`, `remote-sensing`, `object-detection` do not fit a web app; `gis-data`, `cartography`, `spatial-sql`, `spatial-analysis` are relevant — see §8. MIT |
| Full BMAD and BMAD TEA | 📖 Reference | **Correction:** the license is clear (MIT, with a trademark notice). Deferred because it is heavy: TEA 4.x needs BMad v7 core, `uv` and Node 22.20+, and brings a competing workflow. Its test-design/NFR/trace ideas are used as a reference for our QA workflow |
| Full superpowers plugin | ⏸️ | Adds a bootstrap hook and imposes a competing workflow. Only specific skills are used |
| spec-kit for Codex/AGY | ⏸️ | Those integrations are not multi-install safe per spec-kit's documentation |
| `speckit-implement`, `speckit-converge` | ⛔ Before approval | Implementation is not allowed before explicit approval of Engineering Planning and the Technical Specification (DEC-48) |
| gstack | ❌ | Pushes and opens PRs on its own, and overlaps with others |
| superpowers `brainstorming`, `using-git-worktrees` | ❌ | Do not fit our flow |

## 6. Work split between agents

How tasks move between agents (routing, briefs, review, landing): [`orchestration.md`](orchestration.md).
| Phase | Owner | Reviewer | Approval |
|---|---|---|---|
| 00 Recording transcription / guidance reconciliation | AGY | Claude; Human Owner resolves uncertain or conflicting guidance | Human Owner; business approvals retain their existing authority |
| 01 Business | Claude | Codex (read-only) + AGY (research) | Business Owner |
| 02 Design | AGY | Claude + Codex | Business Owner |
| 03 Planning | Claude | Codex + AGY | Management |
| 04 Implementation | Codex | Claude | Human Owner |
| 05 QA | AGY + Human Owner | Claude | Human Owner |
| 06 Release | Codex | Claude | Human Owner |

Recording transcription is an assigned responsibility, not a newly installed skill or a completed capability evaluation. AGY reviews full-duration coverage and uncertain passages, keeps raw evidence private under DEC-04, and hands timestamped guidance to Claude for review. See AGENTS.md for handling rules. Existing logs describing Claude's earlier transcription remain historical evidence.

## 7. Skill register (status)

Status words: **Installed** (files in the repo) → **Verified** (the agent lists it / read it) → **Evaluated** (with/without runs recorded) → **Ready** (needed for the current phase and checked). "Ready" means ready for its phase, not that the phase's work is done.

| Skill | Kind | Source @ pinned commit | License | Agents | Phase | Status |
|---|---|---|---|---|---|---|
| geo-business-consultant | Custom skill | this repo | Project | Claude, Codex, AGY | 01 | Evaluated (Claude: 2 iterations; cross-agent round 2026-12-14) · Ready |
| phase-gate | Custom skill | this repo | Project | Claude, Codex, AGY | All | Evaluated (Claude: 2 iterations; cross-agent round 2026-12-14) · Ready |
| release-readiness | Custom skill | this repo | Project | Claude, Codex, AGY | 06 | Evaluated (2 iterations, Claude only) |
| research, grilling, domain-modeling, grill-with-docs, to-questionnaire, handoff | Skill | mattpocock/skills @ dc4eb4d | MIT | Claude, Codex, AGY | 00–01 | Verified · Ready |
| prototype, codebase-design, to-tickets, tdd, diagnosing-bugs, code-review, pr, retro | Skill | mattpocock/skills @ dc4eb4d | MIT | Claude, Codex, AGY | 02–06 | Verified |
| competitor-analysis, create-prd | Skill | phuryn/pm-skills @ 9af7bfd | MIT | Claude, AGY | 01 | Verified · Ready |
| verification-before-completion | Skill | obra/superpowers @ 522986d | MIT | Claude, Codex, AGY | All | Verified · Ready |
| security-threat-model, security-best-practices, gh-fix-ci | Skill | openai/skills @ 49f948f | Per-skill `LICENSE.txt` (kept in each folder) | Codex | 03–06 | Verified. Note: upstream repo is now deprecated in favour of openai/plugins; our pinned copies stay as they are |
| web-design-guidelines | Skill | Project-written `SKILL.md` (2026-12-14, A-08) + rules from vercel-labs/web-interface-guidelines @ 434b7f9 | Rules: MIT (Vercel Labs) | Codex | 02 | Verified |
| playwright-cli | Skill (tool installed in Phase 05) | microsoft/playwright-cli @ 08f3db1 | Apache-2.0 | Codex, AGY | 05 | Installed; tool not installed yet |
| impeccable | Skill (engine downloaded on first use; no hooks) | pbakaus/impeccable @ f62fb69 | Apache-2.0 | Claude, AGY | 02 | Verified |
| speckit-* (9) | Skill set | github/spec-kit 1.5.0 (`claude` integration) | MIT | Claude | 01–03 | Installed; constitution written |
| codex-delegate, agy-delegate, skill-creator | Local skill (user profile, not in repo) | local | — | Claude | All | Verified; not reproducible from this repo |
| postman:api-testing | Plugin (local) | Postman plugin | — | Claude | 05 | Available locally; not in repo |

**Future QA capabilities (Proposed — not built, not installed).** From the QA skills research review ([`qa-skills-research-review.md`](qa-skills-research-review.md) §4). Each starts only after its phase gate, assumes no technology, and must beat the `AGENTS.md`-only baseline in a ≥3-run cross-agent eval before it is marked Evaluated. **Hold (DEC-69):** no QA skill or tool from this table or the candidates below (including `skill-scanner`) is installed or built before the BO approves Business Analysis v1.0, unless a specific current blocker justifies it and the Human Owner approves it.

| Capability | Kind | Phase | Condition | Status |
|---|---|---|---|---|
| safe-test-execution | Custom skill + runtime guard (operation allowlist, run ledger, fail-closed) | Design 03 · build 04 | Before the first test on any shared environment | Proposed |
| qa-verdict-and-evidence | Custom skill + verdict schema (execution verdict ≠ defect ≠ publication eligibility; manual reproduction twice before publication) | 04–05 | — | Proposed |
| rbac-matrix-testing | Custom skill or reference (decided by eval) | 04–05 | Roles Administrator and Viewer as recorded in the decisions log | Proposed |
| gis-spatial-testing | Reference first (`references/gis-engineering.md` §9); skill only if evals show a gap | 03 fixtures · 05 | Distance-method ADR; nearby-asset threshold decided | Proposed |
| workflow-state-testing | Reference section first; custom skill only if evals show a gain | 04–05 | Asset status changes are sourced (BR-3); scope set by the decisions for Q-15/Q-16/Q-42/Q-43 | Proposed, scaled to decisions |
| github-qa-sync | Custom skill, manual-only | 05–06 | Only if the Human Owner approves GitHub issues for bugs; writes after approval | Conditional |

**Limits of the evaluation:** iterations 1–2 ran each case once per configuration, on Claude only; a bounded cross-agent round (2026-12-14, 2 runs per agent on Claude, Codex and AGY) is in `evaluations/cross-agent-2026-12-14.md`. The results show consistent output form and location; they do not prove general superiority or behaviour on Codex and AGY. Next eval round: repeat runs, a Codex/AGY run per case, and cases for implicit approval, unverified research claims and traceability gaps. New QA skills use the criteria and cases E1–E15 in [`qa-skills-research-review.md`](qa-skills-research-review.md) §8 (≥3 runs per agent, deterministic graders, triggering evals for auto-invocable skills).

### 7.1 How each skill has actually been used (2026-12-14)

"Native" = loaded through the agent's own skill mechanism. "Applied" = the agent was told to read the `SKILL.md` and follow it. Both count as use; they are not the same thing.

| Skill | Used in a real project task | How | Evidence |
|---|---|---|---|
| geo-business-consultant | Yes: questionnaire v1.1–v1.4, gap analysis, reviews, response tracker | Applied (Claude, Codex, AGY). **Native call failed in Claude's session** ("Unknown skill"): the session's skill list was built when it started, before the skill existed; to be re-checked in a new session started in the repo | `docs/ai-usage-log.md`; SUBMISSION_READINESS review records |
| phase-gate | Yes: GATE-01 report; Codex final review | Applied | `docs/gates/GATE-01-2026-12-14.md` |
| verification-before-completion | Yes: every closeout and review | Applied (listed natively for Claude, not called through the tool) | Check results in SUBMISSION_READINESS |
| research, competitor-analysis | Yes: AGY research re-checks | Applied (AGY) | RESEARCH_NOTES §5 |
| release-readiness | No (evaluation fixtures only) | — | `evaluations/` |
| codex-delegate, agy-delegate | Yes: every Codex/AGY run | codex-delegate native in Claude; agy-delegate's relay script run per its instructions | `docs/ai-usage-log.md` |
| skill-creator | Yes: built and evaluated the 3 custom skills | Native | `evaluations/custom-skills-iteration-*.md` |
| All other installed skills | Not yet (future phases) | — | — |

Cross-agent evaluation of the custom skills: [`evaluations/cross-agent-2026-12-14.md`](evaluations/cross-agent-2026-12-14.md).

### 7.2 Reproducing this setup on a clean machine

What the repository already gives you: all project skills (`.claude/skills/` for Claude, `.agents/skills/` for Codex and Antigravity), `AGENTS.md`/`CLAUDE.md`, spec-kit files under `.specify/`, pinned third-party sources in `skills-lock.json`, licences in `LICENSES/`.

| Need | Versions used here | How to get it | Notes |
|---|---|---|---|
| Git, GitHub CLI | — | Standard install | `gh` only for read-only checks unless the Human Owner approves |
| Claude Code | desktop app / CLI | Anthropic | Start the session **in the repository folder** so project skills load |
| Codex CLI | codex-cli 0.166.0 | `npm i -g @openai/codex`, then `codex login` | Read-only reviews use its sandbox |
| Antigravity CLI (`agy`) | 1.5.30 | Google Antigravity | On Windows its folder may need to be added to `PATH` for Node child processes |
| Node.js | 22.x (`npx skills` needs 22.20+) | nodejs.org | Only needed to re-install skills or run the relays |
| Python | 3.12+ (3.13.7 here) | python.org | spec-kit CLI `specify-cli==1.5.0` |
| codex-delegate, agy-delegate | local user skills (MIT per their `SKILL.md`) | Not in this repository: install from their own source into the Claude user skills folder | **Limitation:** not reproducible from this repo alone. Without them, `codex exec` / `agy` can be run by hand as a fallback, using the same brief, read-only permissions and inputs. This fallback has not been compared with the relay runs, so equivalent results are not claimed |
| skill-creator | Anthropic plugin | Claude plugin catalog | Only to rebuild or re-evaluate custom skills |
| Postman plugin | local plugin | Claude plugin catalog | Phase 05 only |

No credentials, tokens or machine paths are needed in the repository; each CLI authenticates on its own.

## 8. Candidates (not installed — each needs review of its SKILL.md and scripts and the Human Owner's approval)

Checked on GitHub on 2026-12-14 (existence and license only; files not yet audited).

| Candidate | Source | License | Decision | When | Why |
|---|---|---|---|---|---|
| skill-scanner | getsentry/skills @ c6bfe45 | Apache-2.0 | **Adopt next — prepared, needs approval** | Before installing or updating any skill | Reviews skills for prompt injection, risky scripts and permissions. `scripts/scan_skill.py` uses stdlib + `pyyaml` and makes no network calls; `uv run` would fetch `pyyaml` at run time, so run it with a pinned `pyyaml` instead. Its `allowed-tools` pre-approves Bash on Claude. No Windows support statement upstream. Findings are advisory. Safe adoption steps: [`qa-skills-research-review.md`](qa-skills-research-review.md) §6.1 |
| gis-data | TerraLabAI/geoai-skills | MIT | **Reference** | Phase 01/03 | CRS, axis order, data sources, validation, licensing |
| cartography | TerraLabAI/geoai-skills | MIT | **Reference (web parts)** | Phase 02 | Web maps (MapLibre/Leaflet), legibility, attribution; skip print/desktop parts |
| spatial-analysis | TerraLabAI/geoai-skills | MIT | **Reference** | Phase 03/05 | Spatial checks and test cases |
| spatial-sql | TerraLabAI/geoai-skills | MIT | **Conditional** | If PostGIS or DuckDB spatial is chosen in Phase 03 | Spatial queries and indexes |
| supabase-postgres-best-practices | supabase/agent-skills | MIT | **Conditional** | If PostgreSQL is chosen | Schema, indexes, queries, concurrency; does not require Supabase Cloud |
| gha-security-review | getsentry/skills | Apache-2.0 | **Conditional** | When GitHub Actions are added | Workflow permissions, secrets exposure, pinned actions (the repo is public) |
| security-review | getsentry/skills | Apache-2.0 | **Defer** | Only if a second independent review is justified | Overlaps with openai security skills |
| k6 (preferred) / k6-perf-test-website | grafana/skills @ 8fb72a5 | Apache-2.0 | **Conditional (adapt)** | Before Phase 05 performance tests | `k6-perf-test-website` is written for public websites. The base `k6` skill "validates every script by running it", i.e. it generates load: run only against the isolated test environment with the approved workload (BO targets: pages ≤3 s, search/filter ≤2 s at 50 users / 10,000 assets; 50 users ≠ 50 concurrent users) |
| docker-compose-patterns | docker/skills | Apache-2.0 | **Conditional** | If Docker delivery is approved in Phase 03 | Running FE + BE + DB together |
| rtl-i18n-check | mohammad-abbasi-sh/rtl-i18n-check @ a78ddbc | MIT | **Conditional** | Phase 04–05, once Arabic locale files exist in a supported format (.json/.arb/.xml/.po/.yaml) | Deterministic stdlib-only Python checks for bidi, digits, plurals, placeholders. Single maintainer; unsourced claims in its SKILL.md; manual copy only. Scanner and code read first |
| Playwright Test Agents (planner/generator/healer) | Playwright | Apache-2.0 | **Defer** | Phase 05 | The healer may skip tests; allowed only with no automatic skip or assertion weakening and human review of any change |
| Stack-specific skills (React, .NET, Node, …), Esri ArcGIS skills, Ant Design CLI skill | official sources | — | **Defer** | After the stack ADR | Not installed before the technology is chosen. If chosen: Esri `gather-arcgis-application-requirements` (description starts "MANDATORY") manual-only; the `antd` skill auto-installs its CLI globally and pre-approves that in `allowed-tools`, so both are removed before use |

**Project references (checklists, not new skills unless evals show they are needed):**
- Written: [GIS engineering](references/gis-engineering.md) · [Test engineering](references/test-engineering.md) (risk-based, ISTQB techniques, BMAD TEA ideas, respects G11; includes the performance approach) · [API contract review](references/api-contract-review.md) (OpenAPI + OWASP API Top 10) · [CI/CD and deployment](references/cicd-deployment.md) (secure GitHub Actions, environments, backup/restore, rollback, release)

**Open items:** check that `.claude/skills` and `.agents/skills` copies of the custom skills do not drift. Checked 2026-12-14 on `90530d3`: all skills present in both folders are identical except `evals/`, which is kept only in the `.claude` copies (by design: evals are run from Claude). Re-check after any skill edit:
```powershell
foreach ($s in 'geo-business-consultant','phase-gate','release-readiness') { git diff --no-index --stat -- ".claude/skills/$s/SKILL.md" ".agents/skills/$s/SKILL.md" }
```
No output means no drift. `THIRD_PARTY_NOTICES.md` is complete for the current skills (closeout A-07, A-08); update it whenever a skill is added.

