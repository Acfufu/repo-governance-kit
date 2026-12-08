#!/usr/bin/env node
// bootstrap-test.mjs — End-to-end sandbox tests for bootstrap (3 profiles, 3 langs,
// brownfield idempotent merge, --upgrade) and plugin/skill manifest compliance.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runBootstrap } from '../scripts/bootstrap.mjs';

const KIT_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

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

function runFastIn(targetDir) {
  return spawnSync(process.execPath, ['tools/gov/check-runner.mjs', '--fast'], {
    cwd: targetDir,
    encoding: 'utf8',
  });
}

function withSandbox(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'rgk-boot-'));
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

console.log('1. fresh repo bootstrap across all 3 profiles & languages:');
for (const [profile, lang, markerFile] of [
  ['lite', 'en', null],
  ['standard', 'zh', 'pyproject.toml'],
  ['strict-oss', 'bilingual', 'package.json'],
]) {
  withSandbox((dir) => {
    if (markerFile === 'pyproject.toml') {
      writeFileSync(join(dir, 'pyproject.toml'), '[project]\nname = "pyapp"\nversion = "0.1.0"\n', 'utf8');
      mkdirSync(join(dir, 'src'), { recursive: true });
      writeFileSync(join(dir, 'src/main.py'), 'print("ok")\n', 'utf8');
    } else if (markerFile === 'package.json') {
      writeFileSync(join(dir, 'package.json'), '{"name":"jsapp","version":"0.1.0"}\n', 'utf8');
      writeFileSync(join(dir, 'LICENSE'), 'Apache License\nVersion 2.0\n', 'utf8');
      writeFileSync(join(dir, 'README.md'), '# jsapp\nApache-2.0\n', 'utf8');
      mkdirSync(join(dir, 'src'), { recursive: true });
      writeFileSync(join(dir, 'src/index.js'), 'export const x = 1;\n', 'utf8');
    }
    const res = runBootstrap({ target: dir, profile, lang });
    ok(res.operations.length >= 6, `${profile}/${lang} generated expected artifacts (${res.operations.length})`);

    const fast = runFastIn(dir);
    ok(fast.status === 0, `${profile}/${lang} passes tools/gov/check-runner.mjs --fast immediately`, fast.stdout + fast.stderr);

    const retro = spawnSync(process.execPath, ['tools/gov/retro-digest.mjs', '--json'], { cwd: dir, encoding: 'utf8' });
    ok(retro.status === 0, `${profile}/${lang} runs retro-digest --json cleanly`, retro.stderr);

    const cfg = JSON.parse(readFileSync(join(dir, '.governance.json'), 'utf8'));
    ok(
      cfg.kit?.name === 'repo-governance-kit' &&
        Boolean(cfg.kit?.version) &&
        cfg.kit?.repository === 'https://github.com/Acfufu/repo-governance-kit',
      `${profile}/${lang} records kit provenance metadata in .governance.json`,
    );
    ok(
      existsSync(join(dir, 'tools/gov/NOTICE')) &&
        readFileSync(join(dir, 'tools/gov/NOTICE'), 'utf8').includes('repo-governance-kit') &&
        existsSync(join(dir, 'tools/gov/LICENSE')) &&
        readFileSync(join(dir, 'tools/gov/LICENSE'), 'utf8').includes('9. Accepting Warranty or Additional Liability.'),
      `${profile}/${lang} vendors Apache-2.0 NOTICE and full LICENSE under tools/gov/`,
    );
    ok(
      ['config.mjs', 'baseline-ratchet.mjs', 'retro-digest.mjs', 'gov-ratchet.mjs', 'check-runner.mjs'].every((f) => {
        const src = readFileSync(join(dir, 'tools/gov', f), 'utf8');
        return src.includes('SPDX-License-Identifier: Apache-2.0') && src.includes('https://github.com/Acfufu/repo-governance-kit');
      }),
      `${profile}/${lang} vendored scripts carry SPDX & source headers`,
    );
    ok(
      readFileSync(join(dir, 'AGENTS.md'), 'utf8').includes('repo-governance-kit') &&
        readFileSync(join(dir, '.githooks/pre-commit'), 'utf8').includes('repo-governance-kit'),
      `${profile}/${lang} AGENTS.md and pre-commit include managed provenance link`,
    );
    if (profile === 'strict-oss') {
      ok(
        readFileSync(join(dir, 'CONTRIBUTING.md'), 'utf8').includes('repo-governance-kit') &&
          readFileSync(join(dir, '.github/workflows/pr-triage.yml'), 'utf8').includes('repo-governance-kit'),
        'strict-oss CONTRIBUTING.md and pr-triage.yml reference repo-governance-kit',
      );
    }
    if (markerFile === 'pyproject.toml') ok(cfg.runner.syntax.pythonRoots.includes('src'), 'standard/python auto-detected pythonRoots');
    if (markerFile === 'package.json') ok(cfg.licenseSync.enabled === true && cfg.workflows.enforceCiReleaseAlignment === true, 'strict-oss/node wired license & CI/Release alignment');
  });
}

console.log('2. brownfield merge preservation & --upgrade idempotency:');
withSandbox((dir) => {
  writeFileSync(join(dir, 'AGENTS.md'), '# Custom Agents\n\nKeep my custom rule intact.\n', 'utf8');
  writeFileSync(join(dir, 'CLAUDE.md'), '# Existing Claude notes\n', 'utf8');
  writeFileSync(join(dir, 'LICENSE'), 'MIT License\n\nCopyright (c) 2026 Downstream Author\n', 'utf8');
  mkdirSync(join(dir, '.githooks'), { recursive: true });
  writeFileSync(join(dir, '.githooks/pre-commit'), '#!/bin/sh\necho custom-lint\nexit 0\n', 'utf8');
  writeFileSync(
    join(dir, 'LESSONS.md'),
    '# LESSONS.md\n\n## Active Lessons\n\n1. **Custom active lesson**\n   - Rule.\n   - Seen 1× / 1d (2026-12-08).\n',
    'utf8',
  );

  runBootstrap({ target: dir, profile: 'standard', lang: 'en', withAgentInstall: true });
  const agentsAfter = readFileSync(join(dir, 'AGENTS.md'), 'utf8');
  const claudeAfter = readFileSync(join(dir, 'CLAUDE.md'), 'utf8');
  const hookAfter = readFileSync(join(dir, '.githooks/pre-commit'), 'utf8');
  const lessonsAfter = readFileSync(join(dir, 'LESSONS.md'), 'utf8');

  ok(agentsAfter.includes('Keep my custom rule intact.') && agentsAfter.includes('<!-- GOV:START -->'), 'AGENTS.md preserves custom rules and appends GOV block');
  ok(claudeAfter.includes('# Existing Claude notes') && claudeAfter.indexOf('@AGENTS.md') < claudeAfter.indexOf('# Existing Claude notes'), 'CLAUDE.md prepends pointer block without losing notes');
  ok(hookAfter.includes('echo custom-lint') && hookAfter.indexOf('# GOV:START') < hookAfter.lastIndexOf('exit 0'), 'pre-commit injects GOV block before trailing exit 0');
  ok(lessonsAfter.includes('Custom active lesson'), 'existing LESSONS.md is never overwritten');
  ok(existsSync(join(dir, 'AGENT-INSTALL.md')), '--with-agent-install creates AGENT-INSTALL.md');

  // Corrupt vendored gov-ratchet & NOTICE, and verify --upgrade restores them without touching .governance.json or root LICENSE
  writeFileSync(join(dir, 'tools/gov/gov-ratchet.mjs'), '// tampered\n', 'utf8');
  writeFileSync(join(dir, 'tools/gov/NOTICE'), 'tampered notice\n', 'utf8');
  const cfgBefore = readFileSync(join(dir, '.governance.json'), 'utf8');
  const up = runBootstrap({ target: dir, profile: 'standard', lang: 'en', upgrade: true });
  const cfgAfter = readFileSync(join(dir, '.governance.json'), 'utf8');
  const restored = readFileSync(join(dir, 'tools/gov/gov-ratchet.mjs'), 'utf8');
  const restoredNotice = readFileSync(join(dir, 'tools/gov/NOTICE'), 'utf8');
  const rootLicenseAfter = readFileSync(join(dir, 'LICENSE'), 'utf8');
  ok(cfgBefore === cfgAfter, '--upgrade never overwrites .governance.json');
  ok(rootLicenseAfter.startsWith('MIT License'), 'bootstrap never overwrites downstream root LICENSE');
  ok(restored.includes('runGovRatchet'), '--upgrade restores vendored tools/gov/ scripts');
  ok(restoredNotice.includes('repo-governance-kit'), '--upgrade restores vendored tools/gov/NOTICE');
  ok(up.operations.some((o) => o.path === 'AGENTS.md' && o.action === 'unchanged'), 'second run leaves GOV:START/END block idempotently unchanged');
});

console.log('2b. option combinations & stack regex edge cases:');
withSandbox((dir) => {
  runBootstrap({ target: dir, profile: 'standard', lang: 'en', withPrTriage: true });
  ok(
    existsSync(join(dir, '.github/workflows/ci.yml')) &&
      existsSync(join(dir, '.github/workflows/pr-triage.yml')) &&
      readFileSync(join(dir, '.github/PULL_REQUEST_TEMPLATE.md'), 'utf8').includes('AI Assistance Disclosure'),
    'standard + --with-pr-triage generates ci.yml alongside pr-triage.yml and strict PR template',
  );
});
withSandbox((dir) => {
  writeFileSync(join(dir, 'go.mod'), 'module example.com/app\n\ngo 1.22\n', 'utf8');
  runBootstrap({ target: dir, profile: 'standard', lang: 'en' });
  const cfg = JSON.parse(readFileSync(join(dir, '.governance.json'), 'utf8'));
  const verifyRe = new RegExp(cfg.retro.verifySignalRegex, 'i');
  ok(
    !cfg.retro.verifySignalRegex.includes('./...') && verifyRe.test('go test ./...'),
    'go stack verifySignalRegex cleanly matches "go test ./..." without unescaped trailing wildcard',
    cfg.retro.verifySignalRegex,
  );
});
withSandbox((dir) => {
  runBootstrap({ target: dir, profile: 'lite', lang: 'en', withHandoff: true });
  const hoEn = readFileSync(join(dir, 'HANDOFF.md'), 'utf8');
  ok(!hoEn.includes('docs/DECISIONS.md'), 'lite + --with-handoff without decisions omits dead docs/DECISIONS.md link');
});
withSandbox((dir) => {
  runBootstrap({ target: dir, profile: 'lite', lang: 'zh', withHandoff: true });
  const hoZh = readFileSync(join(dir, 'HANDOFF.md'), 'utf8');
  ok(!hoZh.includes('docs/DECISIONS.md'), 'lite/zh + --with-handoff without decisions omits dead docs/DECISIONS.md link');
});

console.log('3. plugin manifests & zero always-on footprint:');
{
  const agyManifest = JSON.parse(readFileSync(join(KIT_ROOT, 'plugin.json'), 'utf8'));
  const claudeManifest = JSON.parse(readFileSync(join(KIT_ROOT, '.claude-plugin/plugin.json'), 'utf8'));
  const allowedAgy = new Set(['name', 'displayName', 'description', 'version', 'author', 'homepage', 'repository', 'logo', 'suggestedPrompts', 'disabled']);
  const extraKeys = Object.keys(agyManifest).filter((k) => !allowedAgy.has(k));
  ok(extraKeys.length === 0 && Array.isArray(agyManifest.suggestedPrompts) && agyManifest.suggestedPrompts.length === 3, 'root plugin.json follows Antigravity schema strictly', extraKeys);
  ok(
    agyManifest.repository === 'https://github.com/Acfufu/repo-governance-kit' &&
      agyManifest.homepage === 'https://github.com/Acfufu/repo-governance-kit',
    'root plugin.json declares repository and homepage URLs',
  );
  ok(
    claudeManifest.skills === './skills/' &&
      claudeManifest.license === 'Apache-2.0' &&
      claudeManifest.repository === 'https://github.com/Acfufu/repo-governance-kit',
    '.claude-plugin/plugin.json follows Magpie/Claude schema with repository URL',
  );
  ok(
    existsSync(join(KIT_ROOT, 'CITATION.cff')) &&
      readFileSync(join(KIT_ROOT, 'CITATION.cff'), 'utf8').includes(`version: ${agyManifest.version}`),
    'CITATION.cff exists and matches plugin version',
  );
  ok(!existsSync(join(KIT_ROOT, 'rules')) && !existsSync(join(KIT_ROOT, 'hooks.json')), 'plugin ships zero always-on rules/ or hooks.json');
  for (const s of ['gov-bootstrap', 'gov-retro', 'gov-verify', 'gov-ratchet-author']) {
    const md = readFileSync(join(KIT_ROOT, 'skills', s, 'SKILL.md'), 'utf8');
    ok(md.startsWith('---\nname: ') && md.includes(`name: ${s}`), `skills/${s}/SKILL.md carries valid frontmatter`);
  }
}

console.log(`\nSUMMARY bootstrap-test: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
