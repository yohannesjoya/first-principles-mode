# First Principles Mode

**Always-on first principles reasoning for Claude Code.** Claude reasons from what is true instead of copying what is usual, and spends that depth only where it pays.

Most answers copy an existing solution. That is fast and usually right. It goes wrong when the old answer carries assumptions that no longer hold: "every serious app needs Redis", "that's just what cloud costs", "the requirements doc says so". This plugin makes Claude notice those moments without turning every reply into an essay.

## How it works

Every request is triaged silently into one of three levels:

| Level | When | What you see |
|---|---|---|
| **L0 Copy** | Small, familiar, reversible, known answer | A normal answer. Nothing added. |
| **L1 Check** | A choice, a cost or limit claim, "always done this way", an unowned requirement, a new dependency or automation | The answer, plus one line: `Assumption: <claim> (checked: <source> \| inherited: unchecked)` |
| **L2 Full** | Big, new, stuck, expensive, or hard to reverse | The full method: goal vs tool, facts vs assumptions with sources, real vs inherited limits, 2-3 rebuilt options, a small test, the Algorithm in order |

Four rules apply at every level:

1. **Algorithm guard.** Before automating, optimizing, speeding up, or adding anything, ask whether it should exist. Order: question the requirement, delete, simplify, accelerate, automate.
2. **Evidence rule.** No fact without a source. Claims from the user are assumptions until checked.
3. **Real vs inherited limits.** Physics, law, money, time, and people are real. Habit, convention, a "usual" price, and an unowned requirement are inherited.
4. **Do not stall.** Every answer ends with a next step.

## Install

```bash
claude plugin marketplace add yohannesjoya/first-principles-mode
claude plugin install first-principles@first-principles-mode
```

Start a new session. The mode is on.

To try it without installing:

```bash
claude --plugin-dir /path/to/first-principles-mode
```

## Control it

```
/fp full     # default: L0, L1, and L2
/fp light    # L0 and L1 only; L2 only when you ask for depth
/fp off      # nothing injected
/fp          # show the current level
```

Say "go deep", "boil it down", or "first principles" in a prompt to force L2 for that turn. Set `FP_DEFAULT_LEVEL=light` to change the default.

## What it costs

- **Once per session:** the core rule, under 450 words (a test enforces the limit).
- **Each turn:** one reminder line.
- **Only at L2:** the full method, loaded as a skill.

## Evals

Twelve neutral cases: 4 trivial (should stay quiet), 4 medium (should flag one assumption), 4 big (should run the full method). Each runs with and without the mode, and a judge model scores both against a rubric. Trivial cases measure false alarms, because overuse is this method's biggest risk.

```bash
ANTHROPIC_API_KEY=... npm run eval
```

Results: *not yet published. Run the evals and add the table here, with the model and date.*

## Limitations

The method has real failure modes: overuse, false "facts", agreeing with the user, deleting things whose purpose is unknown, treating physics as the only real limit, mistaking a materials cost for a price, survivorship bias, analysis paralysis, and token cost. Each has a mitigation. See [LIMITATIONS.md](LIMITATIONS.md).

## Other agents

[AGENTS.md](AGENTS.md) has the core rule for Cursor, Codex, and other agents. It has no hooks, levels, or off switch.

## Repository layout

```
.claude-plugin/   plugin and marketplace manifests
hooks/            SessionStart and UserPromptSubmit hooks (Node, no dependencies)
rules/fp-core.md  the always-on rule
skills/first-principles/SKILL.md   the full method, loaded at L2
commands/fp.md    the /fp command
evals/            cases and the A/B runner
tests/            hook tests (npm test)
site/             project web page
```

## Credits and sources

- Inspired by a booklet on first principles thinking posted on X by [@Av1dlive](https://x.com/Av1dlive).
- Built on methods Elon Musk has described in public interviews, including Kevin Rose's *Foundation* (2012) on battery costs and *WIRED* (2012) on rocket materials, and his five-step engineering process.
- This project is independent. It is not affiliated with or endorsed by Elon Musk or any of his companies.

## License

MIT
