---
description: Set First Principles Mode level (off, light, full) or show it
argument-hint: "[off|light|full|status]"
---

The First Principles Mode hook has already handled `/fp $ARGUMENTS` and added a note to your context saying what changed.

Confirm the result to the user in one short line, using that note. Do nothing else.

Levels:
- `full`: silent triage with all three levels (L0 copy, L1 check, L2 full method). Default.
- `light`: L0 and L1 only. L2 only when the user asks for depth.
- `off`: no injection at all.
