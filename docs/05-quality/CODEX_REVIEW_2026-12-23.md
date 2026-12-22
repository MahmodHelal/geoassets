# Second independent review by Codex: the rest of the application

2026-12-23 · Commit `b50fd59` · Reviewer: Codex (read-only) · Checked by: Claude, who wrote the code · Severities are proposals for the Human Owner

With the reviews of T-05 and of 2026-12-22, someone other than the author has now read the API, the web application and the delivery scripts once. Codex reported 32 findings. **27 bugs came out of them (B-43 to B-69: 4 High, 15 Medium, 8 Low), and all are fixed** (PR #36). What happened, the fix and the test of each are in the [bug register](BUG_REGISTER.md).

## Findings and bugs
| Codex | Bug | Severity |
|---|---|---|
| WEB-01 | B-43 | High |
| WEB-02 | B-44 | High |
| WEB-03 | B-45 | Medium |
| WEB-04 | B-46 | High |
| WEB-05 | B-47 | Medium |
| WEB-06 | B-48 | Medium |
| WEB-07 | B-49 | Medium |
| WEB-08 | B-50 | Medium |
| WEB-09 | B-51 | Medium |
| WEB-10 | B-52 | Medium |
| WEB-11 | B-53 | Medium |
| WEB-12, R-10 | B-54 | Medium |
| WEB-13 | B-55 | Medium |
| WEB-14 | B-56 | Medium |
| WEB-15 | B-57 | Medium |
| WEB-16 | B-58 | Medium |
| WEB-17 | B-59 | Low |
| WEB-18 | B-60 | Low |
| WEB-19 | B-61 | Low |
| R-01 | B-62 | High |
| R-02 | B-63 | Low |
| R-03 | B-64 | Medium |
| R-05 | B-65 | Low |
| R-06, R-08 | B-66 | Medium |
| R-07 | B-67 | Low |
| R-09 | B-68 | Low |
| R-13 | B-69 | Low |

B-44 was caused by the fix for B-33 of the day before. That is why the fixes of this round were reviewed too.

## Review of these fixes
Codex read the fixes before they were merged and reported 12 more cases (FX-01 to FX-12), 4 of them rated High. They were combinations the first version of the fixes missed, for example a lost answer followed by the end of the session. All 12 were changed before the merge, so they have no bug numbers of their own. Ten of them have a new test, written together with the change; FX-10 (the map is hidden in the middle of a zoom) and FX-12 (someone creates the backup's folder by hand while it runs) have no test.

**These last changes had no further independent review.** They passed the full test run.

## Notes, not bugs
| Codex | Why |
|---|---|
| R-04 | The app could trust a forged device address, but only from a program on the same computer: its port is not open to the network, and Caddy ignores a forged address |
| R-11 | An id in capital letters: only through direct API calls, the screens never send it. Accepted now as well |
| R-12 | A session can end up to 1 minute before the 60 minutes. This is how the design saves database writes |

## Not covered
Codex did not run the application. It did not check real devices, Safari or macOS.
