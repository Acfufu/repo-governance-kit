#!/usr/bin/env node
// example.mjs — Recipe 03: Symmetric registration vs dual-teardown closure check.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

function setEquals(a, b) {
  if (a.size !== b.size) return false;
  for (const item of a) if (!b.has(item)) return false;
  return true;
}

/** Extract matches of group 1 across `src`. */
export function collectTokens(src, regex) {
  const rx = new RegExp(regex.source, regex.flags.includes('g') ? regex.flags : `${regex.flags}g`);
  const set = new Set();
  let m;
  while ((m = rx.exec(src)) !== null) {
    if (m[1]) set.add(m[1]);
    if (m[0].length === 0) rx.lastIndex++;
  }
  return set;
}

/**
 * Verify every token registered in `producerSrc` is removed in BOTH
 * `teardownASrc` and `teardownBSrc`, and both teardown sets match exactly.
 */
export function checkSymmetricCleanup({
  producerSrc,
  teardownASrc,
  teardownBSrc,
  registerRegex = /(?:\.id\s*=\s*|setAttribute\(\s*['"]id['"]\s*,\s*)['"]([a-z0-9-]+)['"]/g,
  cleanupRegex = /['"#]([a-z0-9-]+)['"]/g,
}) {
  const produced = collectTokens(producerSrc, registerRegex);
  const cleanedA = collectTokens(teardownASrc, cleanupRegex);
  const cleanedB = collectTokens(teardownBSrc, cleanupRegex);

  const missingA = [...produced].filter((id) => !cleanedA.has(id));
  const missingB = [...produced].filter((id) => !cleanedB.has(id));
  const onlyA = [...cleanedA].filter((id) => !cleanedB.has(id));
  const onlyB = [...cleanedB].filter((id) => !cleanedA.has(id));

  const checks = [
    {
      ok: missingA.length === 0,
      name: `teardownA covers all ${produced.size} registered token(s)`,
      extra: missingA,
    },
    {
      ok: missingB.length === 0,
      name: `teardownB covers all ${produced.size} registered token(s)`,
      extra: missingB,
    },
    {
      ok: setEquals(cleanedA, cleanedB),
      name: `teardownA and teardownB cleanup sets are strictly symmetric (${cleanedA.size} tokens)`,
      extra: { onlyA, onlyB },
    },
  ];
  return { ok: checks.every((c) => c.ok), checks };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log('Recipe 03 exports checkSymmetricCleanup({ producerSrc, teardownASrc, teardownBSrc }).');
}
