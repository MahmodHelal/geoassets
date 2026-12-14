---
name: web-design-guidelines
description: Check GeoAssets UI files (screens, components, styles) against the bundled Web Interface Guidelines and report each problem as file:line. Use for an accessibility, UX or design-quality review of UI work in Phase 02 and later, for example "review this screen" or "check accessibility".
---

# Web design guidelines review (GeoAssets)

Written for the GeoAssets project. The rules themselves are third-party: `references/command.md` is a copy of `command.md` from vercel-labs/web-interface-guidelines at commit `434b7f91364665f2f733b310ec54809bf8f37937` (MIT, Copyright (c) 2025 Vercel Labs; licence text in `LICENSES/MIT-vercel-labs_web-interface-guidelines.txt` at the repository root). SHA-256 of the copy: `d246b026f4f29b5823a9cc857f9edf3d2507002e055e32040cadeaf3b38e0234`.

## Steps

1. Read `references/command.md` in full. Use only this local copy; do not fetch rules from the network.
2. Read the files the user named. If none were named, ask which files or folders to review.
3. Check each file against every rule. In that file, `$ARGUMENTS` stands for the files under review.
4. Report findings in the output format that file defines (`file:line` and the problem). Report only what you saw in the code.

## GeoAssets additions

- Check both directions: Arabic right-to-left and English left-to-right.
- Check both desktop and a mobile width.
- A finding is not a decision. Follow the project lifecycle (`AGENTS.md`) for what to change.

## Updating the rules

Replacing `references/command.md` with a newer upstream version is a change to a third-party file. Review the new text, record the new commit and SHA-256 here and in `THIRD_PARTY_NOTICES.md`, and get the Human Owner's approval first.
