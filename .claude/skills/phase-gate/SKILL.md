---
name: phase-gate
description: Check whether a GeoAssets lifecycle phase is complete and approved before moving to the next one, and produce a GO / NO-GO gate report with blockers. Checks required outputs, written approvals, traceability IDs (F/D/T/TC/B), unapproved assumptions, and the mandatory STOP before implementation. Use this whenever someone asks "are we ready for design/planning/implementation?", "can we move on?", "is phase 0X done?", "check the gate", before starting any new phase, before showing the technical specification to management, or before any code is written — even if they don't say "gate".
---

# GeoAssets Phase Gate

The assignment is graded on the quality of **each phase on its own** and on the chain between them (Feature → Design → Task → Bug → Release). Management also asked us to stop after the Technical Specification for review. A gate exists so that a phase is never declared done on a feeling: it is done when its outputs exist, they trace back, and the right person approved them in writing.

Your job is to inspect the repo and return an honest verdict. You do not fix things in this skill — you list what blocks the gate and who must act. Being strict here is the point; a gate that always says GO is useless.

## Inputs
- `methodology/lifecycle.md` — outputs and gate for each phase.
- `AGENTS.md` — non-negotiable rules.
- `docs/decisions-log.md` — approvals (DEC-xx).
- The phase folder: `docs/0N-*/`, plus `specs/` for spec-kit artifacts.

## Procedure
1. **Identify the phase** being closed (ask only if it truly cannot be inferred).
2. **Required outputs:** for each output listed for that phase in `lifecycle.md`, find the file. Mark ✅ present and substantive, ⚠️ present but thin/draft, ❌ missing. A template with placeholders counts as ❌.
3. **Approval:** find the written approval for the phase's gate (DEC-xx or a recorded BO/management reply with date and channel). A verbal "looks good" not written down is ❌. The approver must be the right role:
   - 01 Business → Business Owner
   - 02 Design → Business Owner
   - 03 Planning → the manager as BO / management (DEC-48; this is the STOP gate before implementation)
   - 04 Implementation → Human Owner review per PR
   - 05 QA → exit criteria met (no open Critical or High bugs unless the Human Owner accepted each one in writing as a DEC-xx; same policy as release-readiness)
   - 06 Release → runnable build verified
4. **Traceability:** sample every ID in the phase outputs and check it points back:
   - F-xx cites BR line, DEC-xx or approved P-xx.
   - D-xx (screen) cites F-xx. T-xx cites F-xx (and D-xx if UI). TC-xx cites F-xx. B-xx cites TC-xx and T-xx/F-xx. Release notes list F-xx.
   - Also check the other direction for Phases 03+: every approved F-xx has at least one T-xx (and later TC-xx). List orphans both ways.
5. **Assumption scan:** look for business rules stated as facts that have no source (numbers, limits, roles, workflows). Each one is a blocker until it becomes a BO question or a cited decision.
6. **Phase-specific checks:**
   - 03: technology choices have ADRs with alternatives; NFRs from the BR (bilingual, mobile, 50 users / 10k assets, security) are addressed; tasks have tests/validations listed; `speckit-analyze` (if spec-kit is used) shows no critical issues.
   - 02 → 03 overlap (DEC-48): Engineering Planning may start while the BO's visual review of Product Design is still open, so "can we start planning?" is GO once gate 01 is GO and the design is out for review; report the open design approval as a condition, not a blocker. This overlap never applies to 01 → 02 (Business Analysis must be approved first) or to 03 → 04.
   - Before 04: confirm a DEC records explicit approval of Engineering Planning and the Technical Specification (DEC-48). If not, the verdict for "can we implement?" is NO-GO regardless of anything else — say this first.
   - 05: every F-xx has a TC-xx with a result; bugs have severity and status.
   - 06: build and run instructions were actually executed, with evidence.
7. **Evidence:** a claim like "tests pass" needs the command output or a link to it.

## Output — always this format
Write the report to `docs/gates/GATE-0N-<yyyy-mm-dd>.md` and summarize it in chat.

```markdown
# Gate 0N → 0(N+1): GO | GO with conditions | NO-GO
Date: <date> · Checked by: <agent> · Approver needed: <role>

## Blockers (must fix before GO)
| # | Issue | Evidence (file/line) | Owner | Action |

## Outputs
| Output | Status | File |

## Approval
<DEC-xx / missing>

## Traceability
- Orphans (no source): …
- Uncovered (no downstream): …

## Conditions / risks (non-blocking)
…
```

Verdict rules: any ❌ required output, missing approval, or unsourced business rule → **NO-GO**. Only ⚠️ items → **GO with conditions** (list them). Everything ✅ → **GO**. Never upgrade a verdict because of time pressure; instead state what the fastest path to GO is.
