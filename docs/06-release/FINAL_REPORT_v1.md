# GeoAssets: final report (DRAFT)

Assignment: AI-Assisted Software Development · 2026-12-23 · Drafted by Claude from the project records, to be completed by Mahmoud

> **Not ready to send.** Parts marked **[Mahmoud]** can only come from you. The release is still [NOT READY](READINESS_v1.0.md). Arabic copy: [FINAL_REPORT_v1_AR.md](client-copy-ar/FINAL_REPORT_v1_AR.md).

## 1. Result
GeoAssets is a web application for registering field assets on a map, in Arabic and English, on desktop and phone sizes. All 15 approved features are built, and it starts with one command.

| | Result |
|---|---|
| Features | 15 of 15 |
| Automated tests | 309 unit and API tests; browser tests on Edge (266), Chrome (266) and Firefox (119); 0 failed |
| Acceptance criteria with a test case | 76 of 76 |
| Bugs | 70 found, 70 closed |
| Speed with 10,000 assets | Slowest page 0.4 s on desktop and 2.1 s on a simulated phone network (target 3 s); slowest search 0.4 s (target 2 s) |
| Backup and restore | Tried and passed |

**Not finished:** a test on a real phone, creating the first Administrator by hand on a clean installation, and the Business Owner's visual approval of the design. Safari is not tested and is recorded as a known limit of v1.0 (DEC-99).

## 2. How the work was done
| Phase | Dates (December 2026) | State |
|---|---|---|
| 01 Business Analysis | 14 to 15 | Approved (DEC-72) |
| 02 Product Design | 15 to 16 | Functional direction approved (DEC-89); [visual approval missing](../gates/GATE-02-2026-12-22.md) |
| 03 Engineering Planning | 15 to 16, peer review by the 20th | Approved (DEC-90, DEC-94) |
| 04 Implementation | 20 to 22 | Built; [PR review not recorded](../gates/GATE-04-2026-12-22.md) |
| 05 Testing | 22 to 23 | Automated part complete; [three checks left](../gates/GATE-05-2026-12-22.md) |
| 06 Release | 22 to 23, in progress | [NOT READY](READINESS_v1.0.md) |

The kick-off meeting was on 8 December. Three AI tools were used:
- **Claude** led the work: analysis, design, planning, most of the code, tests and documents.
- **Codex** wrote the first three tasks and made independent reviews.
- **Antigravity** checked the research and the meeting transcripts.

Mahmoud took the questions to the Business Owner, passed on the answers, and decided on downloads, merges and how the tools were used.

## 3. Time
| What | Value | Kind |
|---|---|---|
| Kick-off meeting | 2 h 46 min | Measured |
| AI writing time for the 27 tasks | about 5 h | Sum of the time log; mostly approximate |
| Planned AI time for the same tasks | 18 h 45 min, before the rework buffer | Estimate (execution plan) |
| First task PR to last task PR merged | 20 December 16:19 to 22 December 00:35 UTC | Measured (GitHub) |
| AI time for analysis, design, planning and testing | Not measured per phase | — |
| **Human working time per phase** | **[Mahmoud]** | Not recorded |

The AI time was a little over a quarter of the plan. This is **not** a measure of time saved: there is nothing to compare with, human time was not recorded, and the plan's estimates were probably too high.

## 4. Challenges
1. **The Kingdom's boundary.** The first map data left a gap between the coast and the territorial sea, so valid points were refused. A test found it, and a further data source was added (DEC-95).
2. **Two people or two requests at once.** Tests that ran requests in parallel found faults that normal use would rarely show, such as a retry being warned about its own asset.
3. **Phone layout.** On a small screen a message covered the map and stopped the user from placing a point. The browser tests at phone size found it.
4. **Delivery.** Backup and restore failed in several ways on other systems until they were really tried on Windows and Linux.
5. **Tool limits.** Codex reached its usage limit on the first day of coding, so Claude wrote the remaining 24 tasks. Codex reviewed them only afterwards.

## 5. What AI did well, and where it failed
**Well**
- Turning approved requirements into code and tests quickly, with the link from feature to test kept.
- Finding its own mistakes when tests were written first and run on the real database and browsers.

**Badly**
- **Its own code looked correct to it.** Three independent reviews by Codex found 47 defects in Claude's code, 8 of them High, after its own tests had passed. One of them was caused by an earlier fix.
- **Records fell behind.** Bugs were not logged when found, some log entries were missing, and the phase gates 02, 04 and 05 were written only at the end.
- **"Built" was not "ready".** After all 27 tasks were built and merged, the readiness check still found 6 blockers.
- **It noticed a wrong date format on 21 December and only mentioned it in a note.** It was treated as a bug a day later (B-26).

## 6. Lessons
- Ask for an independent review of the riskiest parts before calling them finished.
- Log bugs and human time on the same day.
- Try delivery steps early, on a clean machine.
- Test on a real phone before the end.
- Look at the real screen with the real map early. The tests used a blank map and missed that the map server could block the application (B-70).

## 7. [Mahmoud] Your experience
Suggested points, two or three sentences each:
- What was it like to direct AI through all the phases? Where did you have to step in?
- Which decision or correction of yours changed the result most?
- What would you do differently, and would you use this method again?

## Evidence
[Readiness](READINESS_v1.0.md) · [Test report](../05-quality/TEST_REPORT_v1.md) · [Bugs](../05-quality/BUG_REGISTER.md) · [Performance](../05-quality/perf-2026-12-22.md) · [Time log](../time-log.md) · [AI usage log](../ai-usage-log.md) · [Decisions](../decisions-log.md) · [Skills used](../../methodology/skill-selection.md)
