/**
 * Preload script to patch terminal-related issues in Next.js 16 Turbopack
 * This runs before any other code, including in worker processes
 */

// Patch String.repeat to handle negative/invalid counts gracefully
const originalRepeat = String.prototype.repeat;
String.prototype.repeat = function(count) {
  if (count < 0 || isNaN(count) || !isFinite(count)) {
    return '';
  }
  return originalRepeat.call(this, count);
};

// Ensure process.stdout has dimensions
if (!process.stdout.columns) {
  Object.defineProperty(process.stdout, 'columns', {
    value: 120,
    writable: true,
    configurable: true,
    enumerable: true
  });
}

if (!process.stdout.rows) {
  Object.defineProperty(process.stdout, 'rows', {
    value: 30,
    writable: true,
    configurable: true,
    enumerable: true
  });
}

// Mark as TTY
if (!process.stdout.isTTY) {
  Object.defineProperty(process.stdout, 'isTTY', {
    value: true,
    writable: false,
    configurable: true,
    enumerable: true
  });
}

