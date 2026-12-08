#!/usr/bin/env node
// recipes-test.mjs — Positive and negative (Red/Break) tests for all 5 L3 recipes.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkGeneratedBundle } from '../recipes/01-generated-artifact-freshness/example.mjs';
import { checkColorBaseline } from '../recipes/02-numeric-baseline-ratchet/example.mjs';
import { checkSymmetricCleanup } from '../recipes/03-symmetric-cleanup-closure/example.mjs';
import { checkDisclosureInventory } from '../recipes/04-disclosure-inventory-sync/example.mjs';
import { checkCliFlagParity, checkScriptParser, withIsolatedSandbox } from '../recipes/05-cross-platform-script-gates/example.mjs';

let pass = 0;
let fail = 0;
function ok(cond, name, extra) {
  if (cond) {
    pass++;
    console.log(`  PASS ${name}`);
  } else {
    fail++;
    console.log(`  FAIL ${name}${extra !== undefined ? ` :: ${JSON.stringify(extra)}` : ''}`);
  }
}

const root = mkdtempSync(join(tmpdir(), 'rgk-recipes-'));
try {
  /* Recipe 01: Generated artifact freshness */
  {
    const srcDir = join(root, 'r1/src');
    mkdirSync(srcDir, { recursive: true });
    writeFileSync(join(srcDir, '01-a.js'), 'const a = 1;\n', 'utf8');
    writeFileSync(join(srcDir, '02-b.js'), 'const b = 2;\n', 'utf8');
    const bundlePath = join(root, 'r1/bundle.js');
    writeFileSync(bundlePath, 'const a = 1;\nconst b = 2;\n', 'utf8');
    ok(checkGeneratedBundle({ srcDir, manifest: ['01-a.js', '02-b.js'], bundlePath }).ok, 'R01: fresh bundle passes');

    writeFileSync(bundlePath, 'const a = 1;\nconst b = 2;\n// hand-edit\n', 'utf8');
    ok(!checkGeneratedBundle({ srcDir, manifest: ['01-a.js', '02-b.js'], bundlePath }).ok, 'R01: drifted bundle fails');

    writeFileSync(bundlePath, 'const a = 1;\nconst b = 2;\n', 'utf8');
    writeFileSync(join(srcDir, '03-orphan.js'), 'const c = 3;\n', 'utf8');
    ok(!checkGeneratedBundle({ srcDir, manifest: ['01-a.js', '02-b.js'], bundlePath }).ok, 'R01: unregistered orphan fails');
  }

  /* Recipe 02: Numeric baseline ratchet */
  {
    const r2Dir = join(root, 'r2');
    mkdirSync(r2Dir, { recursive: true });
    const targetFile = join(r2Dir, 'ui.js');
    const baselinePath = join(r2Dir, 'baseline.json');
    writeFileSync(targetFile, 'const ok = "var(--c, #2dd4bf)";\nconst debt = "#111";\n', 'utf8');
    writeFileSync(baselinePath, JSON.stringify({ schemaVersion: 1, files: { 'ui.js': 1 } }), 'utf8');
    ok(checkColorBaseline({ repoRoot: r2Dir, baselinePath }).ok, 'R02: matches baseline and exempts var() fallback');

    writeFileSync(targetFile, 'const debt = "#111";\nconst extra = "#222";\n', 'utf8');
    ok(!checkColorBaseline({ repoRoot: r2Dir, baselinePath }).ok, 'R02: exceeding baseline fails');
    ok(!checkColorBaseline({ repoRoot: r2Dir, baselinePath, updateBaseline: true, priorFailed: true }).ok, 'R02: refuses --update-baseline on failure');

    // Debt drops to 0 -> tighten succeeds
    writeFileSync(targetFile, 'const clean = "var(--c, #2dd4bf)";\n', 'utf8');
    const tightened = checkColorBaseline({ repoRoot: r2Dir, baselinePath, updateBaseline: true });
    const nextBl = JSON.parse(readFileSync(baselinePath, 'utf8'));
    ok(tightened.ok && nextBl.files['ui.js'] === 0, 'R02: tightens baseline cleanly when debt drops');
  }

  /* Recipe 03: Symmetric cleanup closure */
  {
    const prod = 'el.id = "app-hud"; modal.setAttribute("id", "app-modal");';
    const goodClean = 'remove("#app-hud"); remove("#app-modal");';
    ok(checkSymmetricCleanup({ producerSrc: prod, teardownASrc: goodClean, teardownBSrc: goodClean }).ok, 'R03: symmetric teardown passes');
    ok(!checkSymmetricCleanup({ producerSrc: prod, teardownASrc: goodClean, teardownBSrc: 'remove("#app-hud");' }).ok, 'R03: missing teardown fails');
    ok(!checkSymmetricCleanup({ producerSrc: prod, teardownASrc: `${goodClean} remove("#extra-id");`, teardownBSrc: goodClean }).ok, 'R03: asymmetric extra cleanup fails');
  }

  /* Recipe 04: Disclosure inventory sync */
  {
    const code = 'const K = "__app-cache"; localStorage.setItem(K, "v"); localStorage.getItem("__app-pref");';
    ok(
      checkDisclosureInventory({
        codeSrc: code,
        keyPrefix: '__app-',
        disclosedKeys: ['__app-cache'],
        reviewedAllowlist: ['__app-pref'],
        docs: { 'SECURITY.md': 'Caches data in __app-cache locally.' },
      }).ok,
      'R04: exact inventory closure & doc disclosure passes',
    );
    ok(
      !checkDisclosureInventory({
        codeSrc: `${code} localStorage.setItem("__app-leak", "1");`,
        keyPrefix: '__app-',
        disclosedKeys: ['__app-cache'],
        reviewedAllowlist: ['__app-pref'],
        docs: { 'SECURITY.md': '__app-cache' },
      }).ok,
      'R04: undisclosed key in code fails',
    );
    ok(
      !checkDisclosureInventory({
        codeSrc: code,
        keyPrefix: '__app-',
        disclosedKeys: ['__app-cache'],
        reviewedAllowlist: ['__app-pref'],
        docs: { 'SECURITY.md': 'omits key name' },
      }).ok,
      'R04: missing key in SECURITY.md fails',
    );
  }

  /* Recipe 05: Cross-platform script gates & sandbox */
  {
    const shGood = join(root, 'good.sh');
    const shBad = join(root, 'bad.sh');
    writeFileSync(shGood, '#!/bin/sh\necho ok\n', 'utf8');
    writeFileSync(shBad, '#!/bin/sh\nif [ -n "x" ; then\n', 'utf8');
    ok(checkScriptParser(shGood, 'sh').ok, 'R05: valid POSIX shell passes sh -n');
    ok(!checkScriptParser(shBad, 'sh').ok, 'R05: malformed shell fails sh -n');
    ok(!checkCliFlagParity({ docText: 'run --json', scriptText: 'run --help', expectedFlags: ['--json'] }).ok, 'R05: detects missing CLI flag');
    let insideDir = '';
    withIsolatedSandbox('rgk-r5-', ({ sandboxRoot, env }) => {
      insideDir = sandboxRoot;
      ok(env.SKIP_SUPERVISOR === '1' && env.HOME === sandboxRoot, 'R05: isolated sandbox sets HOME & SKIP_SUPERVISOR');
    });
    ok(!readFileSync && false || insideDir !== '' && !await import('node:fs').then((fs) => fs.existsSync(insideDir)), 'R05: sandbox cleans temp dir');
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}

console.log(`\nSUMMARY recipes-test: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
