---
name: first-principles
description: Full first principles method for big, new, stuck, expensive, or hard-to-reverse problems. Use when First Principles Mode triages a request as L2, when the user asks to go deep or reason from first principles, when the same fix has failed twice, or when someone claims something is impossible or must cost what it costs. Do not use for small, familiar, reversible tasks; copying a known answer is correct there.
---

# First Principles Method

Copying an existing answer is fast and usually fine. It fails when the old answer carries assumptions that no longer hold. This method strips a problem down to what is actually true, then builds a new answer up from there.

Run the steps in order. Keep each step short. The output is a decision and a next step, not an essay.

## Step 1: Separate the goal from the tool

Write the goal as the result wanted, not the means expected. "Add Redis" is a tool. "Pages load under 200 ms at 10x traffic" is a goal. Once the goal is free of the tool, more options appear.

If the user stated a tool, name the goal behind it and confirm it.

## Step 2: Break it down

Split the problem into its parts: components, costs, steps, people, constraints. For a cost, list what the thing is made of and what each part costs on its own.

## Step 3: Sort facts from assumptions

Every belief about the problem goes in one table. Tag each with its evidence.

| Claim | Evidence | Status |
|---|---|---|
| ... | measured / documented (file, link) / user data / derived | fact |
| ... | "everyone does it", "it has always been", "we were told" | assumption |

Rules:
- A claim with no source is an assumption, however confident it sounds. This includes claims from the user and claims you would like to be true.
- A past price is a fact about what was paid, not about what something must cost.
- If a key claim cannot be checked now, say what would check it and keep it marked as an assumption.

## Step 4: Ask where each limit comes from

For each limit that blocks progress:

| Limit | Source | Type |
|---|---|---|
| ... | physics, law, money, time, people's capacity | real: design around it |
| ... | habit, convention, a "usual" price, a requirement with no owner | inherited: question it |

For a requirement, ask who set it. A requirement that cannot be traced to a person and a reason is a candidate for removal.

## Step 5: Rebuild from the facts

Build answers from the parts that survived steps 3 and 4, not from the existing solution.
- Give two or three options. At least one must be an option nobody is currently using.
- When the price is far above the cost of the parts, the gap is a hypothesis about where the opportunity is, not proof. Name what fills the gap (labor, scale, tooling, risk, margin) before promising savings.

## Step 6: Test small

Pick the cheapest test that could prove the best option wrong. Say what result would confirm it, what result would kill it, and the time box.

## Step 7: Run the Algorithm, in order

On whatever gets built:
1. **Question each requirement.** Name who set it and why.
2. **Delete** every part or step you can. If nothing ever needs adding back, too little was deleted. Before deleting, check it is reversible or covered by a test; if it guards safety, law, security, or data, confirm its purpose first.
3. **Simplify** what survived. Only after deleting.
4. **Accelerate** the remaining cycle.
5. **Automate** last. Never automate a step that has not passed steps 1 to 4.

Going backwards (automating first, deleting last) wastes the work on steps that should not exist.

## Five questions that find assumptions

Use these when stuck at any step:
1. What am I sure is true? If the honest answer is "everyone says so", it is an assumption.
2. What is this made of? Price or test each part on its own.
3. Who set this requirement? If nobody can name the person, question it.
4. What happens if I delete this? If nothing breaks, it was not needed.
5. What would I build if nobody had built it before?

## Output shape

Keep it compact:

```
Goal: <result, not tool>
Facts: <claims with sources>
Assumptions: <claims without sources, and how to check the key ones>
Limits: <real> | <inherited>
Options: <2-3, one nobody uses>
Test: <cheapest disproving test, pass/kill criteria, time box>
Next step: <one concrete action>
```

## Guardrails

- **Do not stall.** If a fact cannot be checked now, proceed on a marked assumption and say so. Questioning serves a decision.
- **Do not overreach.** Physics is not the only real limit. Law, safety, money, time, and people are real too.
- **Do not fake rigor.** A table of guesses labelled "facts" is worse than no table.
- **Know when to stop.** If the problem turns out small and familiar, say so and copy the known answer.

See `LIMITATIONS.md` in the repository for the method's known failure modes.
