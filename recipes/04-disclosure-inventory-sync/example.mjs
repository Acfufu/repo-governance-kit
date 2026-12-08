#!/usr/bin/env node
// example.mjs — Recipe 04: Code inventory vs SECURITY.md/README disclosure alignment.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripLineComments } from '../../core/baseline-ratchet.mjs';

function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split(/\r?\n/)
    .map(stripLineComments)
    .join('\n');
}

/** Extract direct/indirect localStorage keys and prefix-matched literals from JS source. */
export function extractStorageKeys(src, keyPrefix = '__app-') {
  const clean = stripComments(src);
  const vars = new Map();
  for (const m of clean.matchAll(/\b(?:var|let|const)\s+([A-Za-z0-9_$]+)\s*=\s*['"]([^'"]+)['"]/g)) {
    vars.set(m[1], m[2]);
  }
  const keys = new Set();
  for (const m of clean.matchAll(/localStorage\.(?:getItem|setItem|removeItem)\(\s*([^,)]+)/g)) {
    const arg = m[1].trim();
    const lit = arg.match(/^['"]([^'"]+)['"]$/);
    if (lit) {
      keys.add(lit[1]);
      continue;
    }
    for (const id of arg.matchAll(/\b([A-Za-z_$][A-Za-z0-9_$]*)\b/g)) {
      if (vars.has(id[1])) keys.add(vars.get(id[1]));
    }
  }
  const escaped = keyPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const m of clean.matchAll(new RegExp(`['"](${escaped}[a-z0-9-]+)['"]`, 'g'))) {
    keys.add(m[1]);
  }
  return keys;
}

/** Verify code keys match `disclosedKeys ∪ reviewedAllowlist` and every disclosed key appears in `docs`. */
export function checkDisclosureInventory({
  codeSrc,
  keyPrefix = '__app-',
  disclosedKeys = [],
  reviewedAllowlist = [],
  docs = {},
}) {
  const synCode = [
    `// ${keyPrefix}comment-ignored`,
    `const K = "${keyPrefix}indirect";`,
    'localStorage.getItem(K);',
    'localStorage.setItem("direct-key", "1");',
  ].join('\n');
  const syn = extractStorageKeys(synCode, keyPrefix);
  const selfOk = syn.has(`${keyPrefix}indirect`) && syn.has('direct-key') && !syn.has(`${keyPrefix}comment-ignored`);

  const found = extractStorageKeys(codeSrc, keyPrefix);
  const expected = new Set([...disclosedKeys, ...reviewedAllowlist]);
  const undisclosed = [...found].filter((k) => !expected.has(k)).sort();
  const stale = [...expected].filter((k) => !found.has(k)).sort();

  const checks = [
    { ok: selfOk, name: 'self-test: storage extractor catches direct & indirect keys while ignoring comments' },
    {
      ok: undisclosed.length === 0 && stale.length === 0,
      name: `all ${found.size} code key(s) match disclosed + reviewed allowlist`,
      extra: { undisclosed, stale },
    },
  ];

  for (const [docName, docTxt] of Object.entries(docs)) {
    const missing = disclosedKeys.filter((k) => !docTxt.includes(k));
    checks.push({
      ok: missing.length === 0,
      name: `${docName} discloses all ${disclosedKeys.length} sensitive/content key(s)`,
      extra: missing,
    });
  }

  return { ok: checks.every((c) => c.ok), checks };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log('Recipe 04 exports extractStorageKeys() and checkDisclosureInventory().');
}
