# Development Lifecycle — Six Phases

Source: the assignment + [`docs/00-assignment/VERBAL_GUIDANCE.md`](../docs/00-assignment/VERBAL_GUIDANCE.md). Every phase has written outputs in `docs/` and an approval before the next phase starts, with one exception set by the BO (DEC-48): **Engineering Planning may start in parallel with the visual review of Product Design, without waiting for design approval.** Business Analysis must still be approved before Product Design starts, and Implementation does not start before Engineering Planning and the Technical Specification are explicitly approved. Approver of the business, the design and the engineering plan: the manager, as Business Owner (DEC-48).

| Phase | Outputs | Main skills | Gate | Evaluated on |
|---|---|---|---|---|
| **01 Business Analysis** | Competitor research · BO questions (options + pros/cons + recommendation) · log of BO answers · features `F-xx` with acceptance criteria (Given/When/Then) · scope in/out · NFRs · glossary | research, competitor-analysis, grilling, domain-modeling, to-questionnaire, create-prd, speckit-specify/clarify/checklist, geo-business-consultant | **Approved Business**, written, from the BO: each answer is recorded as a DEC-xx when it arrives, then the complete document is approved once, by version. Approving single answers does not approve the document | No assumptions; quality of questions and proposals; completeness of features |
| **02 Product Design** | User flows · screens `D-xx` linked to F-xx · prototype (RTL + LTR, desktop + mobile) · simple design system | prototype, impeccable, web-design-guidelines | **Approved Design** (BO visual review, DEC-61; Phase 03 may start during this review, DEC-48) | Link to features; simplicity; UX in the field |
| **03 Engineering Planning** | Architecture · ADRs (stack, map, DB, auth, hosting) · data model · API contract · test strategy · tasks `T-xx` · **Technical Specification** | speckit-plan/tasks/analyze, codebase-design, domain-modeling, security-threat-model, to-tickets, phase-gate | ⛔ **Explicit BO/management approval of Engineering Planning and the Technical Specification — STOP before implementation** (DEC-48) | Quality and justification of decisions; avoiding complexity |
| **04 Implementation** | Code · unit tests before code · one PR per task linked to its issue · green CI | codex-delegate, tdd, diagnosing-bugs, code-review, verification-before-completion | Review of every PR | Code quality; control over AI output |
| **05 Testing & QA** | Test cases `TC-xx` · E2E (Playwright) + API (Postman) · bugs `B-xx` · retests · traceability · test report | playwright-cli, Playwright Test, postman, security-best-practices | Exit criteria: no open Critical or High bugs unless the Human Owner accepted each one in writing as a DEC-xx (same policy as the constitution and `release-readiness`) | Requirement coverage; bug quality |
| **06 Release** | FE and BE builds · run instructions · release notes listing features · tag | pr, retro, release-readiness | A working build | It actually runs and is complete |
| **Final submission** | Running app · repo with history · outputs of every phase · skills and instructions · report (experience, time, challenges, results) | — | — | Time and effort management |

## Project references
- [GIS engineering](references/gis-engineering.md) — phases 01–05
- [Test engineering](references/test-engineering.md) — phases 01, 03–05
- [API contract review](references/api-contract-review.md) — phases 03–05
- [CI/CD and deployment](references/cicd-deployment.md) — phases 03, 04, 06

## ID scheme (traceability)
`F-xx` Feature → `D-xx` Screen → `T-xx` Task → `TC-xx` Test case → `B-xx` Bug → Release notes.
`Q-xx` question to the BO · `P-xx` proposal · `DEC-xx` approved decision.

## Requirement status
`Proposed` (ours) → `Asked` (sent to the BO) → `Approved` / `Rejected` / `Deferred` (the BO's written answer).
A requirement that is not `Approved` does not enter the spec.

## Deliberately deferred
- Governance (epics, boards) — G8.
- Full Quality Matrix — G11.

## Capability coverage by phase (checked 2026-12-14)

Readiness: **Ready** = in use or checked for the current phase · **Planned** = skill/reference in place, activates in that phase · **Gap** = nothing in place yet; the smallest remedy is named. Nothing here is implemented early: Planned capabilities start only after their phase's gate. Owners and reviewers follow [`orchestration.md`](orchestration.md); R = reference in `references/`.

| Phase | Capability | Owner → reviewer | Skill / reference / workflow | Evidence required | Readiness |
|---|---|---|---|---|---|
| 01 | Requirements engineering, stakeholder clarification, scope management, decision traceability | Claude → Codex | geo-business-consultant, to-questionnaire; `BO_RESPONSES.md`, decisions log | Questions with options/recommendation; DEC rows; traceability table | Ready |
| 01 | Research and competitor evidence | AGY → Claude | research, competitor-analysis | Source URL, date, evidence status per claim | Ready |
| 01 | Domain modeling, glossary | Claude → Codex | domain-modeling, grilling, grill-with-docs | Glossary; ADRs where a term implies a design choice | Planned (after BO answers) |
| 01 | Acceptance criteria, NFRs | Claude → Codex | geo-business-consultant Mode 5, create-prd | F-xx with Given/When/Then; NFR list tied to Q answers | Planned (after BO answers) |
| 02 | User flows, information architecture, UX patterns, prototype review | AGY → Claude, Codex | prototype, impeccable | Flows and screens D-xx linked to F-xx; BO-approved prototype | Planned |
| 02 | Design system, responsive, Arabic RTL / English LTR | AGY → Claude | impeccable; Q-52 answer; R gis-engineering §5 | Screens in both directions, desktop and mobile width | Planned |
| 02 | GIS map usability; error, empty, loading, permission states | AGY → Codex | R gis-engineering §5; web-design-guidelines | State list per screen; map legibility at 10,000 assets | Planned |
| 02 | Accessibility | Codex → Claude | web-design-guidelines; Q-36 answer | file:line findings; level agreed in Q-36 | Planned |
| 03 | Architecture alternatives, ADRs, frontend/backend planning | Claude → Codex, AGY | codebase-design, domain-modeling, speckit-plan | ADR per choice with alternatives and reason (stack, map, DB, auth, hosting) | Planned |
| 03 | API contracts | Claude → Codex | R api-contract-review | OpenAPI contract reviewed against the checklist | Planned |
| 03 | Database model, integrity, migrations, file and photo storage | Claude → Codex | domain-modeling; R cicd-deployment (migrations), R api-contract-review (uploads, EXIF) | Data model; migration plan; storage decision (Q-13, Q-37) | Planned |
| 03 | GIS calculations and spatial queries (CRS, distances in metres) | Claude → Codex | R gis-engineering; candidate skills gis-data, spatial-sql (conditional) | ADR on storage CRS and distance method; spatial test cases | Planned |
| 03 | Authentication, authorization, threat model | Codex → Claude | security-threat-model; Q-05–Q-09, Q-37 answers | Threat model; role/permission matrix | Planned |
| 03 | Performance, logging, recovery, deployment strategy | Claude → Codex | R test-engineering (performance), R cicd-deployment (logging, backup, rollback) | Targets from Q-33/Q-34/Q-50; deployment ADR | Planned |
| 03 | Test strategy; task decomposition with traceability | Claude → Codex | R test-engineering; speckit-tasks, speckit-analyze, to-tickets | Test strategy; T-xx linked to F-xx; ⛔ management approval of the Technical Specification | Planned |
| 04 | Coding standards | Claude → Codex | codebase-design, code-review | Written standards chosen with the stack ADR | **Gap** until the stack ADR; remedy: write them in Phase 03, no skill needed |
| 04 | TDD, unit and integration tests, debugging, code review, evidence-based verification | Codex → Claude | tdd, diagnosing-bugs, code-review, verification-before-completion, codex-delegate | Tests before code; reviewed diff; fresh test output | Planned |
| 04 | Safe test execution on shared environments (server-side permissions, operation allowlist, run ledger, fail-closed; agent hooks only as an extra layer) | Codex → Claude | proposed safe-test-execution ([QA skills review](qa-skills-research-review.md) §4) | Guard and ledger in place before the first test on a shared environment; safety eval cases pass | **Gap** until Phase 04; remedy named, nothing built early |
| 04 | Secure development, migrations, localization | Codex → Claude | security-best-practices (stack-dependent, see register), R cicd-deployment | Security checklist per PR; Arabic/English strings | Planned (stack-dependent) |
| 05 | Risk-based testing, static testing, test planning and design techniques | AGY + Human Owner → Claude | R test-engineering | Risk list; TC-xx with technique named | Planned |
| 05 | API and contract, UI and E2E, responsive and browser | Codex, AGY → Claude | Playwright Test, playwright-cli, postman:api-testing (local); R api-contract-review | Run reports; browser list from Q-49 | Planned |
| 05 | GIS correctness, data integrity, backup and recovery | Codex → Claude | R gis-engineering, R cicd-deployment | Distance and boundary tests; restore drill | Planned |
| 05 | Security, accessibility, localization testing | Codex, AGY → Claude | security-best-practices, web-design-guidelines; R test-engineering | Findings with evidence | Planned |
| 05 | Performance testing | Codex → Claude | R test-engineering; candidate k6 skill (conditional) | Results against Q-33/Q-34 targets | Planned |
| 05 | Defect reporting, retest, regression, UAT, test completion and release recommendation | Human Owner + AGY → Claude | R test-engineering; phase-gate; proposed qa-verdict-and-evidence | B-xx with evidence; execution verdict kept apart from defect status and publication eligibility; manual reproduction twice by the Human Owner before a bug is published; UAT sign-off; test report | Planned |
| 06 | FE and BE builds, reproducible setup, configuration, clean-environment check, smoke test | Codex → Claude | release-readiness; R cicd-deployment | Build logs; clean run from the instructions | Planned |
| 06 | Secure CI/CD, database migration, backup and rollback | Codex → Claude | gh-fix-ci; R cicd-deployment; candidate gha-security-review (conditional) | Pipeline with pinned actions; rollback tested | Planned |
| 06 | Release notes, known limitations, user documentation, handover | Claude → Human Owner | release-readiness, pr; Q-51 answer | Release notes listing F-xx; user guide if approved | Planned |
| 06 | Assignment experience report (time, effort, AI effect) | Claude → Human Owner | retro; `docs/time-log.md`, `docs/ai-usage-log.md` | Measured values, estimates and unknowns kept apart | Planned (measurement in place) |
