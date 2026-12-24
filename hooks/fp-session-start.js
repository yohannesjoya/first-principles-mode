#!/usr/bin/env node
'use strict';
// SessionStart: inject the full core rule once, unless the mode is off.

const { readLevel, loadCoreRule, emit, readPayload } = require('./fp-lib');

function levelNote(level) {
  return level === 'light'
    ? 'Level cap: light. Use L0 or L1 only. Use L2 only when the user asks for depth.'
    : 'Level cap: full. L0, L1, and L2 are all available.';
}

readPayload().then(() => {
  const level = readLevel();
  if (level === 'off') return;
  const rule = loadCoreRule();
  if (!rule) return;
  emit('SessionStart', rule + '\n\n' + levelNote(level)
    + '\nThe user can change this with /fp off | light | full.');
});
