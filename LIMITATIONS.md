# Limitations

First principles thinking is a strong tool, not a universal one. Each limitation below has a mitigation, and each mitigation points to where it lives in this project.

| # | Limitation | What goes wrong | Mitigation | Where |
|---|---|---|---|---|
| 1 | **Overuse** | The method takes more effort than copying. Run on every request, it wastes time and tokens and annoys people. | Silent triage. Most requests stay at L0 and add nothing. When torn between levels, pick the lower one. Evals measure false alarms on trivial tasks. | `rules/fp-core.md`, `evals/cases.json` (trivial cases) |
| 2 | **False facts** | A model labels a guess as a fact, so the "first principles" rest on nothing. | Evidence rule: no fact without a source (measured, documented, user data, derived). | `rules/fp-core.md` rule 2, skill step 3 |
| 3 | **Agreeing with the user** | The model accepts the user's framing and assumptions as given. | Claims from the user are assumptions until checked, like any other claim. | `rules/fp-core.md` rule 2 |
| 4 | **Deleting a fence** | "Delete" removes something whose purpose nobody remembers, and it turns out to guard safety, security, law, or data. | Before deleting: check it is reversible or covered by a test; confirm the purpose of anything guarding safety, law, security, or data. | Skill step 7 |
| 5 | **Physics is not the only real limit** | Treating every non-physical limit as fake leads to ignoring law, budgets, deadlines, and people. | Real limits include physics, law, money, time, and people's capacity. | `rules/fp-core.md` rule 3, skill step 4 |
| 6 | **Materials cost is a floor, not a price** | A raw-materials estimate ignores labor, tooling, scale, risk, and margin, so the "gap" is overstated. | The gap is a hypothesis to test, and the skill must name what fills it before promising savings. | Skill step 5 |
| 7 | **Hero and survivorship bias** | The famous examples are successes. Many teams reasoned from first principles and still failed. | The method ends in a small test with kill criteria, not a conclusion. This document states the limits plainly. | Skill step 6, this file |
| 8 | **Analysis paralysis** | Endless questioning blocks progress. | Every answer ends with a concrete next step. Unverifiable claims proceed as marked assumptions. | `rules/fp-core.md` rule 4, skill guardrails |
| 9 | **Always-on cost** | A long rule injected on every turn costs tokens and dilutes other instructions. | The full rule loads once per session (under 450 words, enforced by a test). Each turn adds one line. The full method loads only at L2, as a skill. | `hooks/`, `tests/hooks.test.js` |

## Known gaps in v0.1

- **Triage is the model's judgment.** The keyword signal in the prompt hook is a nudge, not a classifier. Misjudged levels are possible; report them as issues with the prompt that caused them.
- **Evals are small.** Twelve cases and an LLM judge give a signal, not proof. Judge bias is possible. Results in the README state the model and date used.
- **Claude Code only.** `AGENTS.md` offers the core rule for other agents, without hooks, levels, or the off switch.
- **English only.** Escalation keywords are English.
