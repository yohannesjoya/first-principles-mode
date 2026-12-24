#!/usr/bin/env node
'use strict';
// UserPromptSubmit: handle /fp commands, then add a one-line reminder so the
// mode survives long sessions and context compaction.

const {
  readLevel, writeLevel, loadCoreRule, parseCommand, escalationSignal, emit, readPayload,
} = require('./fp-lib');

const REMINDER = {
  full: 'FIRST PRINCIPLES MODE (full): triage silently (L0 copy, L1 one assumption line, L2 run the first-principles skill). Algorithm guard before adding or automating. No fact without a source. End with a next step.',
  light: 'FIRST PRINCIPLES MODE (light): triage silently, L0 or L1 only. Algorithm guard before adding or automating. No fact without a source.',
};

readPayload().then((data) => {
  const prompt = data.prompt || '';

  // Never style unattended scheduled tasks.
  if (/<scheduled-task\b/i.test(prompt)) return;

  const command = parseCommand(prompt);
  if (command && command.level) {
    const before = readLevel();
    const saved = writeLevel(command.level);
    let context = saved
      ? `First Principles Mode set to "${command.level}" (was "${before}"). Confirm this to the user in one short line.`
      : `First Principles Mode could not save the level "${command.level}". Tell the user the state file is not writable.`;
    // Turning the mode on mid-session: deliver the rule now, since the
    // SessionStart injection was skipped while it was off.
    if (saved && before === 'off' && command.level !== 'off') {
      const rule = loadCoreRule();
      if (rule) context += '\n\n' + rule;
    }
    emit('UserPromptSubmit', context);
    return;
  }
  if (command && command.status) {
    emit('UserPromptSubmit', `First Principles Mode is "${readLevel()}". Options: off, light, full. Tell the user in one short line.`);
    return;
  }

  const level = readLevel();
  if (level === 'off') return;

  let context = REMINDER[level] || REMINDER.full;
  const signal = escalationSignal(prompt);
  if (signal === 'depth') {
    context += ' The user asked for depth: use L2 this turn.';
  } else if (signal === 'stuck' && level === 'full') {
    context += ' The prompt suggests a stuck or "impossible" problem: consider L2.';
  }
  emit('UserPromptSubmit', context);
});
