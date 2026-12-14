# AI Usage Log

| Date | Agent | Task | Output | Human review / correction |
|---|---|---|---|---|
| 2026-12-14 | Claude | Local transcription of the recordings (faster-whisper on the machine; nothing uploaded to any service) | Internal transcripts (not published) | Transcripts contain hearing errors; used for meaning only |
| 2026-12-14 | ChatGPT → Claude | Master prompt | `methodology/MASTER_PROMPT_v2.md` | Claude found 5 mismatches with the guidance (incl. the Features chain and the deferred Quality Matrix); fixed |
| 2026-12-14 | ChatGPT → Claude | Competitor research | `docs/01-business/research/RESEARCH_NOTES.md` | One competitor does not exist (removed), "Data Quality Center" was invented, the feature matrix was empty |
| 2026-12-14 | Claude | BO questions | `docs/01-business/BO_QUESTIONS_v1.md` | Human Owner review before sending |
| 2026-12-14 | Claude + 2 other AI assistants | Skills research | `methodology/skill-selection.md` | 5 skills in one answer do not exist; the RTL claim for UI UX Pro Max is unproven |
| 2026-12-14 | Codex + AGY | Confirm they see the skills (read-only) | — | Both see the project skills |
| 2026-12-14 | Claude → Codex + AGY | Install the remaining skills (phases 02–06) and confirm each agent reads AGENTS.md and sees its skills | `skills-lock.json` | AGY hides the 5 manual-only skills from its list; expected |
| 2026-12-14 | Claude (skill-creator) + 6 subagents | Build the 3 custom skills and run evals (with/without the skill) | `.claude/skills/{geo-business-consultant,phase-gate,release-readiness}`, `methodology/evaluations/` | Evals showed AGENTS.md alone prevents assumptions; the skills add structure and reports. Harder cases needed |
| 2026-12-14 | Claude + 6 subagents | Eval iteration 2 with harder cases | `methodology/evaluations/custom-skills-iteration-2.md` | 100% for both: AGENTS.md does the core work; the skills make output location and format consistent |
| 2026-12-14 | ChatGPT (review) → Claude | Skills coverage audit; constitution v1.0.0; skill register and corrections | `.specify/memory/constitution.md`, `methodology/skill-selection.md` | Claims checked on GitHub: UI UX Pro Max RTL, BMAD TEA MIT and GeoAI web skills were right (our reasons corrected); "custom skills/evals missing" was based on an older commit |
| 2026-12-14 | Claude | GIS, test engineering and API contract references | `methodology/references/` | Written from the BR, open BO questions and the constitution; no values decided — all pending Q-xx or Phase 03 ADRs |
| 2026-12-14 | Claude | CI/CD and deployment reference | `methodology/references/cicd-deployment.md` | No pipeline created (blocked until the Technical Specification is approved); hosting and tools left to Phase 03 ADRs |
| 2026-12-14 | Claude (geo-business-consultant skill) | Gap analysis of the BR against the BO questions, with field scenarios | `docs/01-business/GAP_ANALYSIS_v1.md`; Q-42–Q-51 added to both question files | First recorded use of the skill on the real questions (the original 41 were written before the skills existed). Needs Human Owner review; Codex review not done yet |
| 2026-12-14 | Claude | Convert the repository to English; keep the Arabic originals and a client copy of the BO questions | Whole repo | Reviewed every file for leftover Arabic, broken links and stale facts |
