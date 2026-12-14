# Development Lifecycle — Six Phases

Source: the assignment + [`docs/00-assignment/VERBAL_GUIDANCE.md`](../docs/00-assignment/VERBAL_GUIDANCE.md). Every phase has written outputs in `docs/` and an approval before the next phase starts.

| Phase | Outputs | Main skills | Gate | Evaluated on |
|---|---|---|---|---|
| **01 Business Analysis** | Competitor research · BO questions (options + pros/cons + recommendation) · log of BO answers · features `F-xx` with acceptance criteria (Given/When/Then) · scope in/out · NFRs · glossary | research, competitor-analysis, grilling, domain-modeling, to-questionnaire, create-prd, speckit-specify/clarify/checklist, geo-business-consultant | **Approved Business**, written, from the BO: each answer is recorded as a DEC-xx when it arrives, then the complete document is approved once, by version. Approving single answers does not approve the document | No assumptions; quality of questions and proposals; completeness of features |
| **02 Product Design** | User flows · screens `D-xx` linked to F-xx · prototype (RTL + LTR, desktop + mobile) · simple design system | prototype, impeccable, web-design-guidelines | **Approved Design** | Link to features; simplicity; UX in the field |
| **03 Engineering Planning** | Architecture · ADRs (stack, map, DB, auth, hosting) · data model · API contract · test strategy · tasks `T-xx` · **Technical Specification** | speckit-plan/tasks/analyze, codebase-design, domain-modeling, security-threat-model, to-tickets, phase-gate | ⛔ **Management review — STOP** | Quality and justification of decisions; avoiding complexity |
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
