# Independent review by Codex: saving assets and delivery

2026-12-22 · Commit `be7f378` · Reviewer: Codex (read-only) · Checked by: Claude, who wrote the code · Severities are proposals for the Human Owner

Codex reported 32 findings on T-11, T-13 and T-27. Each one was checked before it was accepted here. All 13 bugs were fixed the same day (PR #34); the [bug register](BUG_REGISTER.md) shows how each was retested. This page keeps the state before the fixes.

## Confirmed by running it
Screens: the web application in Edge at desktop size. Scripts: Bash on Windows, in a separate Docker project with test data. The PowerShell scripts had the same faults in the code but were not run before the fix.

| Bug | Codex | Severity | What happens | Where |
|---|---|---|---|---|
| B-30 | DEL-01 | High | Restore on a system that has data but no photos deletes that data and reports success. The spec allows restore only into an empty system | Scripts |
| B-31 | R-03 | High | Ask for the device location in the new-asset form, cancel, then edit another asset: when the location arrives it moves that asset. Saving only a note stored the wrong location | Screen |
| B-32 | R-18 | Medium | Save an empty form, then type the name: after the first letter the cursor jumps to the category | Screen |
| B-33 | R-05 | Medium | The answer to a save is lost, the user changes the name and saves again: "saved" is shown but the change is dropped | Screen |
| B-34 | R-04 | Medium | Two people save at the same point at the same moment: both are saved and neither sees the nearby warning | Screen |
| B-35 | R-11 | Medium | An asset deleted by someone else still shows its old data and the Edit button beside "not found" | Screen |
| B-36 | R-12 | Low | Changing the category and changing it back shows the old nearby warning without a new check | Screen |
| B-37 | DEL-02 | Medium | Backup keeps the last 7 folders of any kind, so it deletes unrelated folders inside `backups/` | Scripts |
| B-38 | DEL-04, DEL-09 | Medium | A restore that fails (damaged file, or a full path with Bash) leaves half-restored data, and a second try can be refused | Scripts |

## Confirmed by reading the code only
| Bug | Codex | Severity | What happens |
|---|---|---|---|
| B-39 | DEL-06 | Medium | Behind the HTTPS address all devices count as one, so 100 failed sign-ins by anyone block everyone for 15 minutes. DEC-78 sets the limit per address |
| B-40 | DEL-03, DEL-07, DEL-08, DEL-10 | Medium | Backup: two runs at once can mix data; a failed clean-up deletes the new backup (Bash); a failed restart is reported as success (PowerShell); on Linux a private backup folder cannot be checked after restore |
| B-41 | R-01, R-07, R-08, R-09, R-10 | Medium | Rare failures at the moment of saving: a lost database connection can delete a saved photo; a clean-up error or a category deleted at that moment gives a general error; a photo being replaced can fail to load once; the answer can contain the next user's edit |
| B-42 | DEL-13, DEL-14 | Low | The README's development steps start only the web part; the health answer lacks the `db` field in the spec |

## For a decision
- **DEL-05, database password in the repository.** It is a known local default, and the port is open only on the same computer. The spec says no secrets are committed. Recommendation: accept for local delivery and record it, or read it from `.env`.
- **DEL-12, Administrator command log.** Its log lines appear in the terminal only, not in the application log. Recommendation: accept for v1.0.

## Notes, not bugs
| Codex | Why |
|---|---|
| R-13, R-14, R-15, R-16 | Only through direct API calls; the screens never send such requests |
| R-02 | Needs a database row locked by hand for more than an hour |
| R-06 | Needs about 1,700 assets of one category within 10 metres |
| R-17 | Needs a photo file whose extension the computer does not know as an image |
| DEL-11 | Needs a photo name changed by hand in the database |

## Not covered
Codex did not run the application. It did not check extreme images, Caddy with real devices, or the scripts on macOS.
