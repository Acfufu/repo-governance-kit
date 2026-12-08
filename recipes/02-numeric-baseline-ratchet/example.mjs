#!/usr/bin/env node
// example.mjs — Recipe 02: Reusable numeric debt ratchet (color literals or arbitrary markers).
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateBaselineRatchet, scanPatternInSource } from '../../core/baseline-ratchet.mjs';

export const COLOR_LITERAL_RE =
  /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\b|\brgba?\([^)]*\)|\bhsla?\([^)]*\)|\boklch\([^)]*\)/g;

/** Strip balanced `var(--custom-prop, fallback)` expressions so token fallbacks are exempted. */
export function stripVarFallbacks(str) {
  let out = '';
  let i = 0;
  while (i < str.length) {
    if (str.startsWith('var(', i)) {
      const m = /^var\(\s*--[a-zA-Z0-9_-]+\s*,/.exec(str.slice(i));
      if (m) {
        let depth = 0;
        let j = i + 3;
        for (; j < str.length; j++) {
          if (str[j] === '(') depth++;
          else if (str[j] === ')') {
            depth--;
            if (depth === 0) break;
          }
        }
        if (depth === 0 && j < str.length) {
          out += 'var(--X)';
          i = j + 1;
          continue;
        }
      }
    }
    out += str[i++];
  }
  return out;
}

/** Scan a source string for bare color literals outside comments and `var(--*, fallback)`. */
export function scanBareColors(src, relPath = '<file>') {
  const preStripped = src
    .split(/\r?\n/)
    .map((line) => stripVarFallbacks(line))
    .join('\n');
  return scanPatternInSource(preStripped, relPath, COLOR_LITERAL_RE, {
    exemptLineRegexes: [/--[a-zA-Z0-9_-]+\s*:\s*[^;}]+/g],
  });
}

/** Run synthetic scanner self-test + baseline evaluation against `baselinePath`. */
export function checkColorBaseline({ repoRoot, baselinePath, updateBaseline = false, priorFailed = false }) {
  const synthetic = [
    '// comment #deadbeef rgba(1,2,3,.4)',
    '--color-brand: #112233;',
    'const ok = "color: var(--color-brand, #2dd4bf);";',
    'const bad = "color: #ff00aa; background: rgba(1,2,3,.5);";',
  ].join('\n');
  const selfHits = scanBareColors(synthetic, '<synthetic>');
  const selfOk =
    selfHits.length === 2 &&
    selfHits[0].match === '#ff00aa' &&
    selfHits[1].match === 'rgba(1,2,3,.5)';

  const evalRes = evaluateBaselineRatchet({
    repoRoot,
    baselinePath,
    scanFn: scanBareColors,
    updateBaseline,
    priorFailed: priorFailed || !selfOk,
  });

  return {
    ok: selfOk && evalRes.ok,
    selfOk,
    ...evalRes,
    checks: [
      { ok: selfOk, name: 'self-test: scanner exempts comments, CSS token defs & var() fallbacks' },
      ...evalRes.checks,
    ],
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log('Recipe 02 exports scanBareColors() and checkColorBaseline({ repoRoot, baselinePath }).');
}
