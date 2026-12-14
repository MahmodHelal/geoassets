# Skill Benchmark: geoassets-custom-skills

**Model**: claude-opus-5-5 (subagents)
**Date**: 2026-12-14T12:45:24Z
**Evals**: export-request-not-assumed, ready-for-design-check, release-notes-request (1 run each per configuration)

## Summary

| Metric | With Skill | Without Skill | Delta |
|--------|------------|---------------|-------|
| Pass Rate | 100% ± 0% | 92% ± 14% | +0.08 |
| Time | 64.4s ± 10.5s | 44.1s ± 4.1s | +20.3s |
| Tokens | 89145 ± 11633 | 90301 ± 8974 | -1156 |
## Analyst notes (iteration 1)
- Most assertions **do not discriminate**: `AGENTS.md` already contains "never assume" and "no done without evidence", so even the agent without the skill refused to assume, said NO-GO, and refused to tag.
- **The real difference is structure and discipline:** with the skill, the consultant rewrote Q-30 with 4 options and a reasoned recommendation; phase-gate wrote a formal GATE report with an explicit verdict; release-readiness wrote an evidence-backed READINESS report.
- Skill runs take about 20 seconds longer because they write those report files.
- **Next iteration:** harder cases where AGENTS.md alone is not enough, such as a BO answer that opens a new ambiguity, or a gate with partial traceability.
