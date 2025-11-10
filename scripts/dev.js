#!/usr/bin/env node

/**
 * Dev server wrapper to ensure proper TTY detection in non-standard terminals
 * Fixes RangeError in Next.js 16 Turbopack logger when process.stdout.columns is undefined
 */

const { spawn } = require('child_process');
const path = require('path');

// Path to our preload patch script
const patchScript = path.join(__dirname, 'patch-terminal.js');

// Path to Next.js binary
const nextBin = path.join(__dirname, '..', 'node_modules', '.bin', process.platform === 'win32' ? 'next.cmd' : 'next');

// Spawn Next.js with NODE_OPTIONS to preload our patch in all processes (including workers)
// Use forward slashes for cross-platform compatibility in NODE_OPTIONS
const patchScriptPosix = patchScript.replace(/\\/g, '/');

// On Windows, we need shell to execute .cmd files, but we should avoid passing args
// when shell is true. Instead, we'll construct the command as a single string.
const spawnOptions = {
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_OPTIONS: `--require ${patchScriptPosix} ${process.env.NODE_OPTIONS || ''}`.trim(),
    FORCE_COLOR: '1'
  }
};

// Forward additional command-line arguments to Next.js
const args = process.argv.slice(2);  // Skip 'node' and script path

let child;
if (process.platform === 'win32') {
  // On Windows, execute the command as a single string to avoid deprecation warning
  const cmdArgs = ['dev', ...args].join(' ');
  child = spawn(`"${nextBin}" ${cmdArgs}`, {
    ...spawnOptions,
    shell: true
  });
} else {
  // On Unix, execute directly without shell
  child = spawn(nextBin, ['dev', ...args], spawnOptions);
}

child.on('exit', (code) => {
  process.exit(code || 0);
});

// Handle termination signals
process.on('SIGINT', () => {
  child.kill('SIGINT');
});

process.on('SIGTERM', () => {
  child.kill('SIGTERM');
});
