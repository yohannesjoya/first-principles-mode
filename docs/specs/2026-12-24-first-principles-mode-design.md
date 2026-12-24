# First Principles Mode: design (v0.1)

## Intent

An always-on Claude Code mode that makes Claude reason from verified facts instead of copying by analogy, while respecting the method's own rule that small problems should just be copied.

## Goals

- Always on after install, with a per-user level switch (`/fp off | light | full`).
- Low cost: full rule once per session, one line per turn, full method only when needed.
- Covers the whole method: analogy vs first principles, goal vs tool, facts vs assumptions, real vs inherited limits, rebuild, small test, and the question-delete-simplify-accelerate-automate order.
- States its limitations and mitigates each.
- Evals that measure both benefit and false alarms.

## Non-goals (v0.1)

- Adapters for other agents beyond a plain `AGENTS.md` copy of the rule.
- A persona imitating any person.
- Telemetry or a backend.

## Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| A. Claude Code plugin with hooks, skill, command | True always-on, levels, low token cost; Claude Code only | **Chosen** |
| B. Rule file only (CLAUDE.md / AGENTS.md) | Trivial to build and portable; no levels, fades in long sessions, no differentiation | Included as a free extra (`AGENTS.md`) |
| C. A plus adapters for other agents | Widest reach; roughly double the work | Deferred to v2 |

## Design

- **SessionStart hook** injects `rules/fp-core.md` plus a level note. Silent when level is `off`.
- **UserPromptSubmit hook** handles `/fp` (typed or slash-command envelope), injects a one-line reminder, and adds an L2 nudge when the prompt contains escalation phrases ("stuck", "impossible", "too expensive") or explicit depth requests ("go deep", "from first principles"). Naming the mode alone does not trigger.
- **State**: level stored in `$CLAUDE_PLUGIN_DATA/.first-principles-level` (fallback `~/.claude`). Default `full`, overridable with `FP_DEFAULT_LEVEL`.
- **Triage** (in the rule): L0 copy, L1 one assumption line, L2 full method via the `first-principles` skill. Ties go to the lower level.
- **Rules at every level**: Algorithm guard (only when adding, optimizing, or automating), evidence rule, real vs inherited limits, always end with a next step.
- **Evals**: 12 neutral cases (4 trivial, 4 medium, 4 big), baseline vs treatment via `claude -p --bare`, judged by rubric.

## Content and credit

- The source booklet came from a post on X by another author. Its text and diagrams are not shipped. All wording and diagrams are original; the author is credited; claims rest on public Musk interviews (Kevin Rose 2012, WIRED 2012) and his five-step process.
- No name of a real person in the plugin or repo name. Explicit non-endorsement line.

## Verification done

- `claude plugin validate .` passes (warning: no icon).
- 11 hook tests pass (`npm test`).
- Live session with `--plugin-dir`: rule and reminder present in context.
- Smoke test: a trivial prompt got a plain answer; the Redis prompt got setup steps plus `Assumption: 200 daily users need Redis (inherited: unchecked)` and a measure-first next step. Not isolated from the tester's own plugins.

## Open

- Owner handle, X author credit, copyright holder name, plugin icon.
- First isolated eval run (needs `ANTHROPIC_API_KEY`) and publishing results.
