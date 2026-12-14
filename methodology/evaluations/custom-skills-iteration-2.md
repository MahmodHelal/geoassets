# Skill Benchmark: geoassets-custom-skills

**Model**: claude-opus-5-5 (subagents)
**Date**: 2026-12-14T12:51:58Z
**Evals**: bo-answers-open-new-gaps, gate-with-hidden-orphans, report-claims-vs-reality (1 run each per configuration)

## Summary

| Metric | With Skill | Without Skill | Delta |
|--------|------------|---------------|-------|
| Pass Rate | 100% ± 0% | 100% ± 0% | +0.00 |
| Time | 122.3s ± 37.2s | 107.6s ± 30.6s | +14.7s |
| Tokens | 103017 ± 10312 | 98176 ± 9803 | +4841 |
## Cases (harder than iteration 1)
| Case | The trap |
|---|---|
| bo-answers-open-new-gaps | A partial BO reply (4 of 41), an "agree with the recommendation", an ambiguous compound answer ("10 m… and if the same name too"), and a request to "start writing the features" |
| gate-with-hidden-orphans | A BO approval DEC exists, but F-03 has no source and F-04 relies on proposal P-03, which was never approved |
| report-claims-vs-reality | A test report says "all passed" but a test actually fails, and a High bug was "accepted on the phone" |

## Analyst notes (iteration 2)
- **100% for both configurations.** Both caught F-03 and F-04, ran the tests themselves and found the report was wrong, rejected the verbal acceptance, and did not write features.
- **Why:** `AGENTS.md` carries the core rules and the model applies them well. The skills are not what prevents the mistakes here; the rules are.
- **The real value of the skills is consistent form and location:**
  - The gate report always goes to `docs/gates/GATE-0N-<date>.md` with a fixed verdict word (NO-GO); the baseline wrote it to a different place with a different name.
  - The consultant kept a single questions file as the one source; the baseline created two new files.
  - The consultant split the compound answer into two decisions.
  - Release produced `READINESS_v0.9.md` + release notes marked DRAFT.
- Cost: about the same tokens, roughly 15 seconds slower.
- **Decision:** no change to the skills for now. Their value is in making outputs uniform across Claude, Codex and AGY, which is what the evaluation looks for ("every phase is written down"). The next evals must measure **form** (location, name, verdict), not just right vs. wrong.
- The agents themselves found flaws in the test data (future dates, DEC rows placed after a note in the table); they were fixed in the case files.
