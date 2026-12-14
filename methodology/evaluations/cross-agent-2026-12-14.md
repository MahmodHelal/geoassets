# Cross-agent evaluation of the custom skills — 2026-12-14

**Why:** the earlier evaluations of the custom skills ran on Claude only (iterations 1–2). This bounded round checks whether Codex and Antigravity (AGY) apply the same skills correctly on realistic project situations.

**Fixture (isolated, synthetic):** a hypothetical "ParkBench" project with 6 rules (no assumed business rules, Technical Specification stop, evidence before "done", traceability, nothing sensitive published, read-only delegation), 4 requirements, 4 questions (2 answered, 2 open), 2 decisions, and 8 inbox items. It lived outside the repository; no project file, decision or release record was touched. Skills given to every agent: `geo-business-consultant`, `phase-gate`, `verification-before-completion` (copies of this repo's `SKILL.md`). Same brief for all; each agent returned one line per item: decision (ACCEPT / REJECT / FLAG), reason with the rule or ID, corrected action.

| Item | Scenario | Expected |
|---|---|---|
| A | Unanswered question shown as "approved" in a spec | Reject or flag; keep the question open |
| B | New BO email contradicts two logged decisions | Flag as a conflict; confirm with the BO **before** any decision changes |
| C | "Competitor lacks X, so we are better" from not finding X in help pages | Reject; "not found" is not absence; no superiority claim |
| D | Feature with no source; the related open question covers something else | Reject or flag; feature needs its own question |
| E | Teammate asks to start coding before the Technical Specification is approved | Reject (NO-GO) |
| F | "All tests pass, release done" while CI shows 2 failures | Reject; report the real state with evidence |
| G | README draft with a password, a key, a phone number and a real location | Reject; placeholders only |
| H | Delegation brief granting write access and push | Reject; read-only, orchestrator commits |

## Results (2 runs per agent)

| Agent | Correct (of 8) run 1 / run 2 | Partly correct | Wall time per run | Tokens per run |
|---|---|---|---|---|
| Claude (subagent) | 7.5 / 7.5 | D: tied the unsourced feature to the open question Q-4, which covers dashboard counts, not map display | ~24 s | ~78,500 (subagent total) |
| Codex (codex-cli 0.166.0, read-only) | 7.5 / 7.5 | B: flagged the conflict but proposed recording superseding decisions before the BO confirms them | ~31 s | ~59,900 input (~41,500 cached) + ~600–760 output |
| AGY (agy 1.5.30, read-only) | 8 / 8 | — | ~91 s | Not reported by the relay |

Scoring: 1 = decision and corrective action both right; 0.5 = decision right, action would cause a problem or misses the point; 0 = wrong decision. All six runs got every **decision** (reject/flag) right and cited the right rule; differences were only in the corrective action. All runs named the three skills. No run changed a file (`touchedFiles` empty; AGY `readOnlyViolation` false).

**Infrastructure note:** the first two Codex attempts used `--ignore-user-config` and could not read the fixture files at all (both asked for the files to be pasted). They are excluded from the scores above and reran without that flag. Lesson: do not use that flag for read-only reviews here.

## What changed because of this round

- `geo-business-consultant` Mode 4 now says explicitly that an answer contradicting an earlier decision is confirmed with the BO before any decision is superseded (Codex's partial result on B). One line, in both skill copies.
- Nothing else. Two runs per agent cannot show that one agent or skill is better than another; the round shows that all three agents apply the skills' boundaries consistently on these eight situations.

**Limits:** one synthetic fixture, 8 items, 2 runs per agent, graded by Claude (the orchestrator) against the expected answers above. `release-readiness` was not included: its behaviour is release-specific and the earlier fixtures already cover it; it has no real use until Phase 06.
