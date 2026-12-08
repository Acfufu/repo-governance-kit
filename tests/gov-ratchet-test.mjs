#!/usr/bin/env node
// gov-ratchet-test.mjs — Adversarial tests for core/gov-ratchet.mjs.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deepMerge, DEFAULT_CONFIG } from '../core/config.mjs';
import { inspectWorkflowSecurity, runGovRatchet } from '../core/gov-ratchet.mjs';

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

function withTempRepo(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'rgk-ratchet-'));
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function seedValidMinimalRepo(dir) {
  writeFileSync(join(dir, 'AGENTS.md'), 'See LESSONS.md, docs/DECISIONS.md, and retro-digest.\n', 'utf8');
  writeFileSync(join(dir, 'CLAUDE.md'), '@AGENTS.md\n@LESSONS.md\n', 'utf8');
  mkdirSync(join(dir, 'docs'), { recursive: true });
  writeFileSync(join(dir, 'docs/DECISIONS.md'), '# Decisions\n', 'utf8');
  writeFileSync(
    join(dir, 'LESSONS.md'),
    '# LESSONS\n\n## Active Lessons\n\n1. **Good entry**\n   - Rule.\n   - Seen 1× / 1d (2026-12-08).\n',
    'utf8',
  );
}

console.log('1. dogfooding repo-governance-kit itself:');
{
  const cfg = JSON.parse(await import('node:fs').then((fs) => fs.readFileSync(join(KIT_ROOT, '.governance.json'), 'utf8')));
  const res = runGovRatchet(KIT_ROOT, deepMerge(DEFAULT_CONFIG, cfg));
  ok(res.ok && res.failed === 0, `repo-governance-kit passes own gov-ratchet (${res.passed} passed)`, res.sections.flatMap((s) => s.checks.filter((c) => !c.ok)));
}

console.log('2. adversarial LESSONS & CLAUDE wiring checks:');
withTempRepo((dir) => {
  seedValidMinimalRepo(dir);
  const cfg = deepMerge(DEFAULT_CONFIG, { memory: { lessons: { maxLines: 12, warnLines: 9 } } });
  ok(runGovRatchet(dir, cfg).ok, 'valid minimal repo passes');

  // Legacy single-axis Seen line must fail
  writeFileSync(join(dir, 'LESSONS.md'), '# LESSONS\n\n## Active Lessons\n\n1. **Old format**\n   - Seen 3× (2026-12-08).\n', 'utf8');
  const legacyRes = runGovRatchet(dir, cfg);
  ok(!legacyRes.ok, 'rejects legacy single-axis Seen line');

  // D > N must fail
  writeFileSync(join(dir, 'LESSONS.md'), '# LESSONS\n\n## Active Lessons\n\n1. **Bad D**\n   - Seen 1× / 2d (2026-12-01, 2026-12-02).\n', 'utf8');
  ok(!runGovRatchet(dir, cfg).ok, 'rejects Seen where D > N');

  // Line cap breach must fail
  writeFileSync(join(dir, 'LESSONS.md'), `# LESSONS\n${'\n'.repeat(15)}## Active Lessons\n`, 'utf8');
  ok(!runGovRatchet(dir, cfg).ok, 'rejects LESSONS.md exceeding maxLines');

  // HTML comment examples inside Active Lessons must be ignored
  writeFileSync(
    join(dir, 'LESSONS.md'),
    '# LESSONS\n\n## Active Lessons\n\n<!--\n1. **Example title**\n   - Seen 1× / 1d (YYYY-MM-DD).\n-->\n',
    'utf8',
  );
  ok(runGovRatchet(dir, cfg).ok, 'ignores HTML comment placeholder blocks inside Active Lessons');

  // CLAUDE importing DECISIONS.md must fail context-budget check
  seedValidMinimalRepo(dir);
  writeFileSync(join(dir, 'CLAUDE.md'), '@AGENTS.md\n@LESSONS.md\n@docs/DECISIONS.md\n', 'utf8');
  ok(!runGovRatchet(dir, cfg).ok, 'rejects CLAUDE.md importing docs/DECISIONS.md');
});

console.log('3. workflow security & CI/Release alignment:');
{
  const unsafeTriage = 'permissions:\n  contents: write\nsteps:\n  - uses: actions/checkout@v4\n  - run: echo "${{ github.event.pull_request.title }}"\n';
  const unsafeRelease = 'on:\n  pull_request_target:\n';
  const findings = inspectWorkflowSecurity(unsafeTriage, unsafeRelease);
  ok(findings.filter((f) => !f.ok).length === 5, 'flags all 5 unsafe workflow invariants', findings);

  withTempRepo((dir) => {
    seedValidMinimalRepo(dir);
    mkdirSync(join(dir, '.github/workflows'), { recursive: true });
    writeFileSync(join(dir, '.github/workflows/ci.yml'), 'jobs:\n  test:\n    name: Core Suite\n    runs-on: ubuntu-latest\n', 'utf8');
    writeFileSync(join(dir, '.github/workflows/release.yml'), 'on:\n  push:\n    tags: ["v*"]\npermissions:\n  checks: read\ndraft: true\nchecks.listForRef\n', 'utf8');
    const cfg = deepMerge(DEFAULT_CONFIG, { workflows: { enforceCiReleaseAlignment: true, enforceWorkflowSecurity: true } });
    const res = runGovRatchet(dir, cfg);
    ok(!res.ok, 'rejects release.yml omitting CI job name "Core Suite"');
  });
}

console.log('4. tracked hygiene & zero-dep root inside git repo:');
withTempRepo((dir) => {
  seedValidMinimalRepo(dir);
  mkdirSync(join(dir, 'src'), { recursive: true });
  writeFileSync(join(dir, 'src/package.json'), '{}\n', 'utf8');
  spawnSync('git', ['init', '-b', 'main'], { cwd: dir });
  spawnSync('git', ['add', '.'], { cwd: dir });
  const cfg = deepMerge(DEFAULT_CONFIG, { hygiene: { zeroDependencyRoots: ['src/'] } });
  const res = runGovRatchet(dir, cfg);
  ok(!res.ok, 'rejects tracked package.json inside zeroDependencyRoots');
});

console.log(`\nSUMMARY gov-ratchet-test: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
