'use strict';
// Run with: node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const HOOKS = path.join(__dirname, '..', 'hooks');

function run(script, payload, dataDir) {
  const out = execFileSync('node', [path.join(HOOKS, script)], {
    input: payload === undefined ? '' : JSON.stringify(payload),
    env: { ...process.env, CLAUDE_PLUGIN_DATA: dataDir, FP_DEFAULT_LEVEL: '' },
    timeout: 5000,
  }).toString();
  return out.trim() ? JSON.parse(out).hookSpecificOutput : null;
}

function tmp() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'fp-test-'));
}

test('session start injects the core rule by default', () => {
  const out = run('fp-session-start.js', { source: 'startup' }, tmp());
  assert.strictEqual(out.hookEventName, 'SessionStart');
  assert.match(out.additionalContext, /Triage every request silently/);
  assert.match(out.additionalContext, /Level cap: full/);
});

test('prompt hook adds a one-line reminder on a normal prompt', () => {
  const out = run('fp-prompt.js', { prompt: 'rename this variable' }, tmp());
  assert.match(out.additionalContext, /^FIRST PRINCIPLES MODE \(full\)/);
  assert.doesNotMatch(out.additionalContext, /consider L2|use L2 this turn/);
});

test('stuck signal suggests L2', () => {
  const out = run('fp-prompt.js', { prompt: 'This build is still failing and I am stuck' }, tmp());
  assert.match(out.additionalContext, /consider L2/);
});

test('explicit depth request forces L2', () => {
  const out = run('fp-prompt.js', { prompt: 'Go deep on our caching strategy' }, tmp());
  assert.match(out.additionalContext, /use L2 this turn/);
});

test('naming the mode does not force L2, asking for it does', () => {
  const named = run('fp-prompt.js', { prompt: 'Does your context mention First Principles Mode?' }, tmp());
  assert.doesNotMatch(named.additionalContext, /use L2 this turn/);
  const asked = run('fp-prompt.js', { prompt: 'Reason from first principles about our pricing' }, tmp());
  assert.match(asked.additionalContext, /use L2 this turn/);
  const imperative = run('fp-prompt.js', { prompt: 'first principles this: why is our build slow' }, tmp());
  assert.match(imperative.additionalContext, /use L2 this turn/);
});

test('/fp off silences both hooks, /fp full restores the rule', () => {
  const dir = tmp();
  const off = run('fp-prompt.js', { prompt: '/fp off' }, dir);
  assert.match(off.additionalContext, /set to "off"/);
  assert.strictEqual(run('fp-prompt.js', { prompt: 'hello' }, dir), null);
  assert.strictEqual(run('fp-session-start.js', { source: 'startup' }, dir), null);
  const on = run('fp-prompt.js', { prompt: '/fp full' }, dir);
  assert.match(on.additionalContext, /set to "full" \(was "off"\)/);
  assert.match(on.additionalContext, /Triage every request silently/);
});

test('slash-command envelope is parsed', () => {
  const dir = tmp();
  const prompt = '<command-message>fp</command-message>\n<command-name>/first-principles:fp</command-name>\n<command-args>light</command-args>';
  const out = run('fp-prompt.js', { prompt }, dir);
  assert.match(out.additionalContext, /set to "light"/);
  const next = run('fp-prompt.js', { prompt: 'I am stuck' }, dir);
  assert.match(next.additionalContext, /\(light\)/);
  assert.doesNotMatch(next.additionalContext, /consider L2/);
});

test('/fp status reports without changing level', () => {
  const out = run('fp-prompt.js', { prompt: '/fp' }, tmp());
  assert.match(out.additionalContext, /is "full"/);
});

test('scheduled tasks are left alone', () => {
  assert.strictEqual(run('fp-prompt.js', { prompt: '<scheduled-task id="x"> run report' }, tmp()), null);
});

test('malformed or empty stdin never crashes', () => {
  const dir = tmp();
  const out = execFileSync('node', [path.join(HOOKS, 'fp-prompt.js')], {
    input: 'not json', env: { ...process.env, CLAUDE_PLUGIN_DATA: dir }, timeout: 5000,
  }).toString();
  assert.match(JSON.parse(out).hookSpecificOutput.additionalContext, /FIRST PRINCIPLES MODE/);
  assert.ok(run('fp-session-start.js', undefined, dir));
});

test('core rule stays small', () => {
  const rule = fs.readFileSync(path.join(__dirname, '..', 'rules', 'fp-core.md'), 'utf8');
  const words = rule.split(/\s+/).length;
  assert.ok(words < 450, `core rule is ${words} words; keep it under 450`);
});
