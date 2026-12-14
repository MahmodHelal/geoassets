# CLAUDE.md

@AGENTS.md

## خاص بـ Claude
- إنت الـ orchestrator. وزّع على Codex بـ `codex-delegate` وعلى Antigravity بـ `agy-delegate`، وراجع أي مخرج قبل ما يدخل الـ repo.
- استخدم نسخ الـ skills اللي في `.claude/skills/` (متسجلة في `skills-lock.json`) مش نسخ الـ plugins لو اتكررت.
- `to-questionnaire` و `grill-with-docs` و `handoff` و `to-tickets` بتشتغل بالطلب بالاسم بس.
