#!/usr/bin/env node
// example.mjs — Recipe 01: Generated artifact freshness, manifest closure, and module line-cap ratchet.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Validate a modular concatenation build (`srcDir` + ordered `manifest` -> `bundlePath`).
 * Returns `{ ok, checks }` with granular pass/fail assertions.
 */
export function checkGeneratedBundle({
  srcDir,
  manifest,
  bundlePath,
  ext = '.js',
  maxModuleLines = 1200,
  requireAscending = true,
}) {
  const checks = [];
  const onDisk = existsSync(srcDir)
    ? readdirSync(srcDir).filter((f) => f.endsWith(ext)).sort()
    : [];
  const sortedManifest = [...manifest].sort();

  checks.push({
    ok: onDisk.length === manifest.length && JSON.stringify(onDisk) === JSON.stringify(sortedManifest),
    name: `src/ files (${onDisk.length}) match manifest (${manifest.length}) 1:1`,
    extra: {
      orphans: onDisk.filter((f) => !manifest.includes(f)),
      missing: manifest.filter((f) => !onDisk.includes(f)),
    },
  });

  checks.push({
    ok: new Set(manifest).size === manifest.length,
    name: `manifest lists ${manifest.length} unique module(s)`,
  });

  if (requireAscending) {
    checks.push({
      ok: manifest.every((f, i) => i === 0 || manifest[i - 1] < f),
      name: 'manifest order is strictly ascending',
    });
  }

  const parts = [];
  const unterminated = [];
  const oversized = [];
  for (const name of manifest) {
    const abs = join(srcDir, name);
    if (!existsSync(abs)) continue;
    const text = readFileSync(abs, 'utf8');
    if (!text.endsWith('\n')) unterminated.push(name);
    const lines = text.split(/\r?\n/).length - (text.endsWith('\n') ? 1 : 0);
    if (lines > maxModuleLines) oversized.push(`${name}:${lines}`);
    parts.push(text);
  }

  checks.push({
    ok: unterminated.length === 0,
    name: 'every module ends with trailing newline',
    extra: unterminated,
  });

  checks.push({
    ok: oversized.length === 0,
    name: `no module exceeds ${maxModuleLines} lines`,
    extra: oversized,
  });

  const expectedBundle = parts.join('');
  const actualBundle = existsSync(bundlePath) ? readFileSync(bundlePath, 'utf8') : null;
  checks.push({
    ok: actualBundle === expectedBundle,
    name: 'committed bundle is byte-identical to fresh concat(manifest)',
    extra: actualBundle === null ? 'bundle missing' : actualBundle === expectedBundle ? undefined : `drift (${actualBundle.length} vs ${expectedBundle.length} bytes)`,
  });

  return { ok: checks.every((c) => c.ok), checks };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log('Recipe 01 exports checkGeneratedBundle({ srcDir, manifest, bundlePath, maxModuleLines }).');
}
