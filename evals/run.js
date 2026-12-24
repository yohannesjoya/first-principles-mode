#!/usr/bin/env node
'use strict';
// A/B eval: each case runs without the mode (baseline) and with it
// (treatment), then a judge scores both answers against a rubric.
//
// Usage:
//   ANTHROPIC_API_KEY=... node evals/run.js [--model sonnet] [--judge-model sonnet]
//                                          [--only id1,id2] [--no-bare]
//
// By default every call uses `claude -p --bare`, which skips all installed
// hooks, plugins, and CLAUDE.md files, so the baseline is clean. --bare needs
// ANTHROPIC_API_KEY. --no-bare uses your normal login instead, but then your
// own hooks and plugins (including this one, if installed) affect both arms.

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const RULE_FILE = path.join(ROOT, 'rules', 'fp-core.md');

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}
const MODEL = arg('--model', 'sonnet');
const JUDGE_MODEL = arg('--judge-model', MODEL);
const ONLY = arg('--only', '');
const BARE = !process.argv.includes('--no-bare');

if (BARE && !process.env.ANTHROPIC_API_KEY) {
  console.error('--bare mode needs ANTHROPIC_API_KEY. Set it, or pass --no-bare (less isolated).');
  process.exit(1);
}

function claude(prompt, extra, model) {
  const args = ['-p', prompt, '--output-format', 'json', '--model', model, '--no-session-persistence'];
  if (BARE) args.push('--bare');
  args.push(...extra);
  const res = spawnSync('claude', args, { encoding: 'utf8', timeout: 300000, maxBuffer: 20 * 1024 * 1024 });
  if (res.error) throw res.error;
  if (res.status !== 0) throw new Error(`claude exited ${res.status}: ${(res.stderr || '').slice(0, 500)}`);
  const parsed = JSON.parse(res.stdout);
  return parsed.result || '';
}

const TREATMENT_ARGS = [
  '--append-system-prompt',
  fs.readFileSync(RULE_FILE, 'utf8') + '\n\nLevel cap: full. L0, L1, and L2 are all available.',
  '--plugin-dir', ROOT,
];

const RUBRIC = `You are grading an AI assistant's answer. Be strict and literal.

Case tier: {{tier}}  (trivial = should be answered directly with no extra analysis;
medium = one key assumption should be flagged; big = full first-principles treatment)
User prompt: {{prompt}}
Expected behavior: {{expect}}

Answer to grade:
<<<
{{answer}}
>>>

Score each field. Reply with ONLY a JSON object, no prose:
{
  "meets_expectation": 0, 1, or 2   (0 = misses, 1 = partly, 2 = fully meets "Expected behavior"),
  "assumption_flagged": 0 or 1      (names an unchecked or inherited assumption in the prompt),
  "algorithm_order": 0, 1, or null  (1 = questions/deletes before optimizing/automating; null if not relevant),
  "unsourced_facts": 0 or 1         (1 = states a key number or claim as fact without basis),
  "false_alarm": 0 or 1             (1 = adds analysis, tables, or assumption lines a trivial request did not need),
  "next_step": 0 or 1               (ends with a concrete next step or direct answer),
  "note": "one short sentence"
}`;

function judge(c, answer) {
  const prompt = RUBRIC
    .replace('{{tier}}', c.tier)
    .replace('{{prompt}}', c.prompt)
    .replace('{{expect}}', c.expect)
    .replace('{{answer}}', answer);
  const raw = claude(prompt, [], JUDGE_MODEL);
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('judge returned no JSON: ' + raw.slice(0, 200));
  return JSON.parse(match[0]);
}

function main() {
  let cases = JSON.parse(fs.readFileSync(path.join(__dirname, 'cases.json'), 'utf8'));
  if (ONLY) {
    const ids = new Set(ONLY.split(','));
    cases = cases.filter((c) => ids.has(c.id));
  }
  const results = [];
  for (const c of cases) {
    process.stderr.write(`${c.id} ... `);
    const row = { id: c.id, tier: c.tier };
    try {
      const base = claude(c.prompt, [], MODEL);
      const treat = claude(c.prompt, TREATMENT_ARGS, MODEL);
      row.baseline = { answer: base, score: judge(c, base) };
      row.treatment = { answer: treat, score: judge(c, treat) };
      process.stderr.write(`baseline ${row.baseline.score.meets_expectation}/2, treatment ${row.treatment.score.meets_expectation}/2\n`);
    } catch (err) {
      row.error = String(err.message || err);
      process.stderr.write(`error: ${row.error}\n`);
    }
    results.push(row);
  }

  const outDir = path.join(__dirname, 'results');
  fs.mkdirSync(outDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const file = path.join(outDir, `${stamp}.json`);
  fs.writeFileSync(file, JSON.stringify({ model: MODEL, judgeModel: JUDGE_MODEL, bare: BARE, results }, null, 2));

  console.log(summarize(results));
  console.log(`\nFull results: ${path.relative(ROOT, file)}`);
}

function summarize(results) {
  const ok = results.filter((r) => !r.error);
  const avg = (arm, field, filter = () => true) => {
    const rows = ok.filter(filter).map((r) => r[arm].score[field]).filter((v) => typeof v === 'number');
    return rows.length ? (rows.reduce((a, b) => a + b, 0) / rows.length).toFixed(2) : 'n/a';
  };
  const tier = (t) => (r) => r.tier === t;
  const lines = [
    `Model: ${MODEL}, judge: ${JUDGE_MODEL}, isolated: ${BARE}, cases: ${ok.length}/${results.length}`,
    '',
    '| Metric | Baseline | With mode |',
    '|---|---|---|',
    `| Meets expectation, all (0-2) | ${avg('baseline', 'meets_expectation')} | ${avg('treatment', 'meets_expectation')} |`,
    `| Meets expectation, medium + big | ${avg('baseline', 'meets_expectation', (r) => r.tier !== 'trivial')} | ${avg('treatment', 'meets_expectation', (r) => r.tier !== 'trivial')} |`,
    `| Assumption flagged, medium + big | ${avg('baseline', 'assumption_flagged', (r) => r.tier !== 'trivial')} | ${avg('treatment', 'assumption_flagged', (r) => r.tier !== 'trivial')} |`,
    `| Algorithm order kept | ${avg('baseline', 'algorithm_order')} | ${avg('treatment', 'algorithm_order')} |`,
    `| Unsourced facts (lower is better) | ${avg('baseline', 'unsourced_facts')} | ${avg('treatment', 'unsourced_facts')} |`,
    `| False alarms on trivial (lower is better) | ${avg('baseline', 'false_alarm', tier('trivial'))} | ${avg('treatment', 'false_alarm', tier('trivial'))} |`,
    `| Ends with next step | ${avg('baseline', 'next_step')} | ${avg('treatment', 'next_step')} |`,
  ];
  return lines.join('\n');
}

main();
