# CLAUDE.md

@AGENTS.md

## Claude-specific
- You are the orchestrator. Assign work to Codex with `codex-delegate` and to Antigravity with `agy-delegate`, and review any output before it enters the repo.
- Use the skill copies in `.claude/skills/` (pinned in `skills-lock.json`), not plugin copies, when both exist.
- `to-questionnaire`, `grill-with-docs`, `handoff` and `to-tickets` run only when called by name.
