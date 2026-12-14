---
name: release-readiness
description: Verify that a GeoAssets release is genuinely ready to hand over — frontend and backend builds, a clean run from the instructions, tests and open bugs, feature coverage, release notes, and the final delivery package (repo, phase outputs, skills, report with time spent). Produces a READY / NOT READY checklist backed by real command evidence. Use this whenever someone says "are we ready to release/deliver/submit?", "prepare the release", "write release notes", "final check", "tag a version", or is about to hand the project to management — even if they only ask for release notes.
---

# GeoAssets Release Readiness

Management defined release as a frontend build plus a backend build, and the final delivery as a **runnable** integrated application with the full repo, every phase output, all skills/instructions used, and a short report (experience, **time spent**, challenges, results). The release is judged on whether it actually works, not on an agent saying it does.

So every item in this checklist is verified by running something or opening a file — and the evidence goes into the report. If you cannot run a step, mark it ❓ with the reason; do not mark it ✅.

## Procedure

### 1. Build (evidence: command + exit code + last lines)
- Clean checkout state: `git status` shows no uncommitted changes; note the commit SHA.
- Frontend build and backend build using the commands documented in the README. If the README has no commands, that is itself a blocker.
- Record build warnings that matter (security, deprecated, failed assets).

### 2. Run from scratch
Follow the run instructions exactly as a new person would (e.g. `docker compose up`, env example file, seed data). Then smoke-test the critical paths in a browser (use playwright-cli if available):
- Log in as Admin and as Viewer; Viewer cannot modify (RBAC).
- Add an asset on the map with photo, edit it, change status.
- Search/filter; dashboard numbers match the data.
- Arabic RTL and English LTR both render; mobile width works.
Any step that fails, or needs undocumented knowledge to get working, is a blocker.

### 3. Quality
- Unit + E2E + API test results (command output). Note pass/fail counts.
- Open bugs: list by severity. Any open Critical/High → NOT READY unless the Human Owner accepted it in writing (DEC-xx).
- Security basics: no secrets in the repo (`git grep` for keys/passwords/tokens), default credentials changed or documented as demo-only.

### 4. Feature coverage
Build the matrix from approved features: F-xx → T-xx (done?) → TC-xx (passed?) → in this release? Features not delivered are listed explicitly as "not in this release", never silently omitted.

### 5. Release notes
Write `docs/06-release/RELEASE_NOTES_<version>.md`:
```markdown
# GeoAssets <version> — <date>
Commit: <sha>
## Features delivered
- F-xx <title> (T-xx, TC-xx ✅)
## Not in this release
- F-xx … (reason)
## Known issues
- B-xx <severity> <summary> (workaround)
## How to run
<short, tested commands>
```

### 6. Delivery package (final submission only)
- [ ] Repo history shows the phases (not one giant commit).
- [ ] Every phase folder has its outputs and its gate report (`docs/gates/`).
- [ ] Skills: `skills-lock.json`, custom skills in `.claude/skills` and `.agents/skills`, `methodology/skill-selection.md`.
- [ ] `docs/time-log.md` complete; `docs/ai-usage-log.md` and `docs/decisions-log.md` up to date.
- [ ] Final report: experience, time per phase (from the time log), challenges, results, and what AI did well/badly.

## Output
Write `docs/06-release/READINESS_<version>.md`, then summarize in chat:

```markdown
# Release readiness <version>: READY | READY with known issues | NOT READY
| Area | Status | Evidence |
|---|---|---|
| FE build | ✅/❌/❓ | <command, exit code> |
| BE build | | |
| Clean run | | |
| Smoke test | | |
| Tests | | |
| Open bugs | | |
| Feature coverage | | |
| Release notes | | |
| Delivery package | | |
## Blockers
## Accepted known issues (with DEC-xx)
```

Do not tag, push, or create a GitHub release from this skill. Prepare the commands and ask the Human Owner — publishing is their call.
