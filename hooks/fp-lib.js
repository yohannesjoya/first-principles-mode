'use strict';
// Shared helpers for the First Principles Mode hooks.
// No dependencies beyond Node's standard library.

const fs = require('fs');
const path = require('path');
const os = require('os');

const LEVELS = ['off', 'light', 'full'];
const DEFAULT_LEVEL = 'full';

// Phrases that suggest a big, new, or stuck problem. A match nudges the
// model toward L2 for this turn; the model still makes the final call.
const ESCALATION_PATTERNS = [
  /\bstuck\b/,
  /\bimpossible\b/,
  /\btoo (?:expensive|slow|hard|costly)\b/,
  /\balways (?:been )?done (?:it )?(?:this|that) way\b/,
  /\bwhy (?:does|do|is) (?:it|this|that) (?:cost|take)\b/,
  /\bstill (?:failing|broken|not working)\b/,
  /\btried everything\b/,
  /\b(?:can't|cannot) be (?:done|cheaper|faster)\b/,
];

// Phrases where the user explicitly asks for depth.
// Mentioning the words alone ("first principles mode") must not trigger.
const DEPTH_PATTERNS = [
  /\b(?:use|apply|using|from|with|via) first[- ]principles?\b(?! mode)/,
  /\bfirst[- ]principles? (?:this|it|that)\b/,
  /\bgo deep(?:er)?\b/,
  /\bboil (?:it|this) down\b/,
];

function stateDir() {
  return process.env.CLAUDE_PLUGIN_DATA
    || process.env.CLAUDE_CONFIG_DIR
    || path.join(os.homedir(), '.claude');
}

function statePath() {
  return path.join(stateDir(), '.first-principles-level');
}

function defaultLevel() {
  const env = (process.env.FP_DEFAULT_LEVEL || '').trim().toLowerCase();
  return LEVELS.includes(env) ? env : DEFAULT_LEVEL;
}

function readLevel() {
  try {
    const value = fs.readFileSync(statePath(), 'utf8').trim().toLowerCase();
    if (LEVELS.includes(value)) return value;
  } catch (_) { /* no state yet */ }
  return defaultLevel();
}

function writeLevel(level) {
  if (!LEVELS.includes(level)) return false;
  try {
    fs.mkdirSync(stateDir(), { recursive: true });
    fs.writeFileSync(statePath(), level + '\n');
    return true;
  } catch (_) {
    return false;
  }
}

function loadCoreRule() {
  const file = path.join(__dirname, '..', 'rules', 'fp-core.md');
  try {
    return fs.readFileSync(file, 'utf8').trim();
  } catch (_) {
    return null;
  }
}

function normalize(prompt) {
  return String(prompt || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

// Returns { level } when the prompt is an /fp command (typed or as a
// slash-command envelope), { status: true } for "/fp status", else null.
function parseCommand(prompt) {
  const p = normalize(prompt);
  let name = null;
  let args = '';
  const envName = /<command-name>\s*([^<\s]+)\s*<\/command-name>/.exec(p);
  if (envName) {
    name = envName[1];
    const envArgs = /<command-args>\s*([^<]*?)\s*<\/command-args>/.exec(p);
    args = envArgs ? envArgs[1].trim() : '';
  } else {
    const typed = /^(\/\S+)(?:\s+(.*))?$/.exec(p);
    if (typed) {
      name = typed[1];
      args = (typed[2] || '').trim();
    }
  }
  if (name !== '/fp' && name !== '/first-principles:fp') return null;
  const arg = args.split(' ')[0] || 'status';
  if (LEVELS.includes(arg)) return { level: arg };
  if (arg === 'on') return { level: 'full' };
  return { status: true };
}

function escalationSignal(prompt) {
  const p = normalize(prompt);
  if (DEPTH_PATTERNS.some((re) => re.test(p))) return 'depth';
  if (ESCALATION_PATTERNS.some((re) => re.test(p))) return 'stuck';
  return null;
}

function emit(eventName, context) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: eventName, additionalContext: context },
  }));
}

// Read the hook payload from stdin. Resolves with the parsed object, or {}
// on empty or malformed input, so a hook never crashes the session.
function readPayload() {
  return new Promise((resolve) => {
    let raw = '';
    let done = false;
    let timer = null;
    const finish = () => {
      if (done) return;
      done = true;
      if (timer) clearTimeout(timer);
      // Stop reading so the process can exit on its own once output flushes.
      process.stdin.pause();
      process.stdin.unref && process.stdin.unref();
      try { resolve(raw.trim() ? JSON.parse(raw) : {}); } catch (_) { resolve({}); }
    };
    if (process.stdin.isTTY) return finish();
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => {
      raw += chunk;
      try { JSON.parse(raw); finish(); } catch (_) { /* wait for more */ }
    });
    process.stdin.on('end', finish);
    process.stdin.on('error', finish);
    timer = setTimeout(finish, 3000);
  });
}

module.exports = {
  LEVELS,
  readLevel,
  writeLevel,
  loadCoreRule,
  parseCommand,
  escalationSignal,
  emit,
  readPayload,
  statePath,
};
